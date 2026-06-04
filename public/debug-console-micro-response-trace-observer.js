(function (root) {
  "use strict";

  var VERSION = "micro-response-trace-observer-v1";
  var EXTENSION_ID = "micro_response_trace_observer";
  var PAYLOAD_KEY = "__joiDebugConsoleMicroResponseTraceSummary";
  var SAFE_RENDER_PAYLOAD = Object.freeze({
    dry_run_only: true,
    observer_only: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false
  });
  var OPC_PATH_PREFIX = ["/data", "joi-voice-lab"].join("/");
  var MAX_SCAN_DEPTH = 6;

  var COUNTER_KEYS = Object.freeze([
    ["Total dry-runs", "dry_run_total"],
    ["Would allow", "would_allow_count"],
    ["Would suppress", "would_suppress_count"],
    ["Would delay", "would_delay_count"],
    ["Blocked by gate", "blocked_by_gate_count"],
    ["No candidate", "no_candidate_count"]
  ]);

  var FORBIDDEN_KEYS = Object.freeze([
    "raw_transcript",
    "transcript",
    "raw_user_text",
    "raw_text",
    "audio_base64",
    "base64_audio",
    "raw_audio",
    "audio_bytes",
    "local_audio_path",
    "audio_path",
    "audio_file",
    "opc_path",
    "reference_audio",
    "prompt_wav",
    "source_wav"
  ]);

  var SIDE_EFFECT_KEYS = Object.freeze([
    "runtime_effect",
    "playback_started",
    "client_event_emitted"
  ]);

  function forbiddenWording() {
    return [
      ["pl", "ayed"].join(""),
      ["sp", "oken"].join(""),
      ["sent", " to ", "client"].join(""),
      ["user", " heard ", "this"].join(""),
      ["triggered", " audio"].join(""),
      ["response", " was ", "played"].join("")
    ];
  }

  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function makeResult(ok, fields) {
    var result = { ok: !!ok };
    Object.keys(fields || {}).forEach(function (key) {
      result[key] = fields[key];
    });
    return Object.freeze(result);
  }

  function issue(code, path, message) {
    return Object.freeze({ code: code, path: path || "$", message: message });
  }

  function numberValue(value) {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  function textValue(value, fallback) {
    var text = typeof value === "string" ? value.trim() : "";
    return text || fallback || "";
  }

  function counterFrom(payload, key) {
    if (isRecord(payload) && isRecord(payload.counters)) {
      return numberValue(payload.counters[key]);
    }
    if (isRecord(payload)) {
      if (key === "dry_run_total" && typeof payload.trace_count === "number") {
        return numberValue(payload.trace_count);
      }
      return numberValue(payload[key]);
    }
    return 0;
  }

  function containsForbiddenWording(value) {
    var lower = String(value || "").toLowerCase();
    return forbiddenWording().some(function (word) {
      return lower.indexOf(word) >= 0;
    });
  }

  function sanitizeLabel(value) {
    var text = textValue(value, "unknown");
    if (text.indexOf(OPC_PATH_PREFIX) >= 0 || containsForbiddenWording(text)) {
      return "[redacted]";
    }
    if (text.length > 96) {
      return text.slice(0, 93) + "...";
    }
    return text;
  }

  function sortedBreakdownEntries(value, limit) {
    if (!isRecord(value)) return [];
    return Object.keys(value)
      .filter(function (key) { return Number.isFinite(value[key]) && value[key] > 0; })
      .sort(function (a, b) { return value[b] - value[a]; })
      .slice(0, limit || 5)
      .map(function (key) {
        return Object.freeze({ label: sanitizeLabel(key), count: numberValue(value[key]) });
      });
  }

  function validateMicroResponseTraceObserverPayload(payload) {
    var issues = [];
    var seen = [];

    if (payload === null || typeof payload === "undefined") {
      return makeResult(true, {
        empty: true,
        issues: Object.freeze([])
      });
    }

    function scan(value, path, key, depth) {
      var normalizedKey = String(key || "").toLowerCase();
      if (normalizedKey && FORBIDDEN_KEYS.indexOf(normalizedKey) >= 0) {
        issues.push(issue("forbidden_payload_key", path, "Unsafe observer payload field redacted."));
      }
      if (normalizedKey && SIDE_EFFECT_KEYS.indexOf(normalizedKey) >= 0 && value === true) {
        issues.push(issue("forbidden_truthy_side_effect_flag", path, "Observer payload must remain observation-only."));
      }
      if (typeof value === "string") {
        if (value.indexOf(OPC_PATH_PREFIX) >= 0) {
          issues.push(issue("forbidden_opc_local_path", path, "Observer payload must not expose OPC-local paths."));
        }
        if (containsForbiddenWording(value)) {
          issues.push(issue("forbidden_runtime_effect_wording", path, "Observer wording must not imply audio output."));
        }
      }
      if (!isRecord(value) && !Array.isArray(value)) return;
      if (depth >= MAX_SCAN_DEPTH || seen.indexOf(value) >= 0) return;
      seen.push(value);
      if (Array.isArray(value)) {
        value.forEach(function (item, index) {
          scan(item, path + "[" + index + "]", index, depth + 1);
        });
        return;
      }
      Object.keys(value).forEach(function (childKey) {
        scan(value[childKey], path + "." + childKey, childKey, depth + 1);
      });
    }

    scan(payload, "$", "", 0);

    var counters = isRecord(payload) && isRecord(payload.counters) ? payload.counters : {};
    ["runtime_effect_count", "playback_started_count", "client_event_emitted_count"].forEach(function (key) {
      if (numberValue(counters[key]) > 0) {
        issues.push(issue("side_effect_counter_nonzero", "$.counters." + key, "Side-effect counters must remain zero for a dry-run observer."));
      }
    });

    if (isRecord(payload) && payload.dry_run_only === false) {
      issues.push(issue("dry_run_only_not_true", "$.dry_run_only", "Observer payload must be dry-run only."));
    }

    return makeResult(issues.length === 0, {
      empty: false,
      issues: Object.freeze(issues.slice())
    });
  }

  function formatMicroResponseTraceObserverView(payload) {
    var validation = validateMicroResponseTraceObserverPayload(payload);
    var isEmpty = validation.empty === true;
    var counters = {};
    COUNTER_KEYS.forEach(function (entry) {
      counters[entry[1]] = counterFrom(payload, entry[1]);
    });
    var rawValidation = isRecord(payload) && isRecord(payload.validation) ? payload.validation : {};
    var validationOk = validation.ok && rawValidation.ok !== false;
    var view = {
      title: "Micro-response dry-run observer",
      subtitle: "Observer only / Internal scheduling preview / No audio playback",
      empty: isEmpty,
      counters: counters,
      redaction_status: textValue(isRecord(payload) ? payload.redaction_status : "", isEmpty ? "summary_missing" : "summary_only"),
      updated_at: textValue(isRecord(payload) ? payload.updated_at : "", "not provided"),
      validation_ok: validationOk,
      validation_error_count: numberValue(rawValidation.error_count) + validation.issues.length,
      source_label: textValue(isRecord(payload) ? payload.source_label : "", ""),
      fixture_only: isRecord(payload) && payload.fixture_only === true,
      runtime_export: isRecord(payload) && payload.source === "runtime_export",
      not_live_runtime_data: isRecord(payload) && payload.not_live_runtime_data === true,
      validation_warning_count: numberValue(rawValidation.warning_count),
      issues: validation.issues,
      top_suppression_reasons: sortedBreakdownEntries(isRecord(payload) ? payload.suppression_reason_breakdown || payload.reason_breakdown : {}, 5),
      selected_category_breakdown: sortedBreakdownEntries(isRecord(payload) ? payload.selected_category_breakdown : {}, 4),
      telemetry_label_breakdown: sortedBreakdownEntries(isRecord(payload) ? payload.telemetry_label_breakdown : {}, 4),
      side_effects: {
        runtime_effect: isRecord(payload) && payload.runtime_effect === true ? "violation" : "false",
        playback_started: isRecord(payload) && payload.playback_started === true ? "violation" : "false",
        client_event_emitted: isRecord(payload) && payload.client_event_emitted === true ? "violation" : "false"
      }
    };
    return Object.freeze(view);
  }

  function clearElement(element) {
    if (!element) return;
    if (typeof element.replaceChildren === "function") {
      element.replaceChildren();
      return;
    }
    while (element.firstChild && typeof element.removeChild === "function") {
      element.removeChild(element.firstChild);
    }
  }

  function createElement(doc, tagName, className, text) {
    var node = doc.createElement(tagName);
    if (className) node.className = className;
    if (typeof text !== "undefined") node.textContent = String(text);
    return node;
  }

  function appendStat(doc, grid, label, value) {
    var stat = createElement(doc, "div", "stat");
    stat.appendChild(createElement(doc, "div", "label", label));
    stat.appendChild(createElement(doc, "div", "value", value));
    grid.appendChild(stat);
  }

  function appendPill(row, doc, text) {
    row.appendChild(createElement(doc, "span", "pill", text));
  }

  function appendBreakdown(doc, card, title, entries) {
    var block = createElement(doc, "div", "summary");
    block.appendChild(createElement(doc, "div", "label", title));
    if (!entries.length) {
      block.appendChild(createElement(doc, "div", "summary-meta", "No entries"));
      card.appendChild(block);
      return;
    }
    entries.forEach(function (entry) {
      block.appendChild(createElement(doc, "div", "summary-meta", entry.label + " x " + entry.count));
    });
    card.appendChild(block);
  }

  function renderMicroResponseTraceObserver(container, payload) {
    if (!container) return makeResult(true, { rendered: false, reason: "missing_container_noop" });
    var doc = container.ownerDocument || root.document;
    if (!doc || typeof doc.createElement !== "function") {
      return makeResult(false, { rendered: false, reason: "document_unavailable" });
    }
    var view = formatMicroResponseTraceObserverView(payload);
    clearElement(container);

    var card = createElement(doc, "section", "card micro-response-trace-observer");
    card.setAttribute("data-micro-response-trace-observer", "true");
    var head = createElement(doc, "div", "card-head");
    var titleWrap = createElement(doc, "div", "");
    titleWrap.appendChild(createElement(doc, "h2", "", view.title));
    titleWrap.appendChild(createElement(doc, "p", "summary-meta", view.subtitle));
    head.appendChild(titleWrap);
    card.appendChild(head);

    var pills = createElement(doc, "div", "toolbar");
    appendPill(pills, doc, "Dry-run only");
    appendPill(pills, doc, "No audio playback");
    appendPill(pills, doc, "Observer only");
    appendPill(pills, doc, "Runtime effect: " + view.side_effects.runtime_effect);
    appendPill(pills, doc, "playback_started=" + view.side_effects.playback_started);
    appendPill(pills, doc, "Client event emitted: " + view.side_effects.client_event_emitted);
    if (view.fixture_only) {
      appendPill(pills, doc, sanitizeLabel(view.source_label || "Fixture data"));
    }
    if (view.runtime_export) {
      appendPill(pills, doc, sanitizeLabel(view.source_label || "Runtime export"));
      appendPill(pills, doc, "Not a playback event");
    }
    if (view.not_live_runtime_data) {
      appendPill(pills, doc, "Not live runtime data");
    }
    card.appendChild(pills);

    if (view.empty) {
      card.appendChild(createElement(doc, "p", "summary-meta", "No dry-run trace summary available"));
    }

    var grid = createElement(doc, "div", "stat-grid");
    COUNTER_KEYS.forEach(function (entry) {
      appendStat(doc, grid, entry[0], view.counters[entry[1]]);
    });
    card.appendChild(grid);

    appendBreakdown(doc, card, "Top suppression reasons", view.top_suppression_reasons);
    appendBreakdown(doc, card, "Selected category breakdown", view.selected_category_breakdown);
    appendBreakdown(doc, card, "Telemetry label breakdown", view.telemetry_label_breakdown);

    var validationText = view.validation_ok ? "Validation: OK" : "Validation warning: unsafe or non-dry-run payload redacted";
    card.appendChild(createElement(doc, "p", view.validation_ok ? "summary-meta" : "notice warn", validationText));
    card.appendChild(createElement(doc, "p", "summary-meta", "Redaction status: " + sanitizeLabel(view.redaction_status)));
    card.appendChild(createElement(doc, "p", "summary-meta", "Updated at: " + sanitizeLabel(view.updated_at)));

    if (view.issues.length > 0) {
      var issueBox = createElement(doc, "div", "summary");
      issueBox.appendChild(createElement(doc, "div", "label", "Validation issues"));
      view.issues.slice(0, 6).forEach(function (entry) {
        issueBox.appendChild(createElement(doc, "div", "summary-meta", entry.code + " at " + entry.path));
      });
      card.appendChild(issueBox);
    }

    container.appendChild(card);
    return makeResult(true, { rendered: true, validation_ok: view.validation_ok });
  }

  function readPayload() {
    return root[PAYLOAD_KEY] || null;
  }

  function prepareSlotContainer(api) {
    if (!api || !api.defaultSlot || typeof api.defaultSlot.getContainer !== "function") return null;
    var container = api.defaultSlot.getContainer();
    if (!container) return null;
    container.hidden = false;
    if (typeof container.removeAttribute === "function") {
      container.removeAttribute("hidden");
    }
    if (typeof container.className === "string" && container.className.indexOf("developer-zone") < 0) {
      container.className = (container.className ? container.className + " " : "") + "grid developer-zone";
    }
    return container;
  }

  function refreshMicroResponseTraceObserver(nextPayload) {
    if (arguments.length > 0) {
      root[PAYLOAD_KEY] = nextPayload;
    }
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (!api || !api.defaultSlot || typeof api.renderDebugConsoleExtensions !== "function") {
      return makeResult(false, { reason: "extension_slot_unavailable" });
    }
    prepareSlotContainer(api);
    return api.renderDebugConsoleExtensions(api.defaultSlot, SAFE_RENDER_PAYLOAD);
  }

  function registerMicroResponseTraceObserver() {
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (!api || !api.defaultSlot || typeof api.registerDebugConsoleExtension !== "function") {
      return makeResult(false, { reason: "extension_slot_unavailable" });
    }
    var result = api.registerDebugConsoleExtension(api.defaultSlot, {
      id: EXTENSION_ID,
      label: "Micro-response dry-run observer",
      category: "debug-console",
      description: "Observer only / No audio playback",
      version: VERSION,
      render: function (mount) {
        renderMicroResponseTraceObserver(mount, readPayload());
      }
    });
    if (result.ok || result.reason === "duplicate_extension_id") {
      var renderResult = refreshMicroResponseTraceObserver();
      return makeResult(renderResult.ok, {
        reason: result.reason || "registered",
        registered: result.ok === true,
        rendered: renderResult.rendered || 0
      });
    }
    return result;
  }

  var observerApi = Object.freeze({
    version: VERSION,
    extensionId: EXTENSION_ID,
    payloadKey: PAYLOAD_KEY,
    validateMicroResponseTraceObserverPayload: validateMicroResponseTraceObserverPayload,
    formatMicroResponseTraceObserverView: formatMicroResponseTraceObserverView,
    renderMicroResponseTraceObserver: renderMicroResponseTraceObserver,
    registerMicroResponseTraceObserver: registerMicroResponseTraceObserver,
    refreshMicroResponseTraceObserver: refreshMicroResponseTraceObserver
  });

  if (!root.__joiMicroResponseTraceObserver__) {
    root.__joiMicroResponseTraceObserver__ = observerApi;
  }
  registerMicroResponseTraceObserver();
})(typeof window !== "undefined" ? window : globalThis);
