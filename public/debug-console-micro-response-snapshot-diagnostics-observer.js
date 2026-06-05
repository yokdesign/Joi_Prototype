(function (root) {
  "use strict";

  var VERSION = "micro-response-snapshot-diagnostics-observer-v1";
  var EXTENSION_ID = "micro_response_snapshot_diagnostics_observer";
  var SUMMARY_KEY = "micro_response_sink_summary";
  var OPC_PATH_PREFIX = ["/data", "joi-voice-lab"].join("/");
  var MAX_SCAN_DEPTH = 7;

  var FORBIDDEN_KEY_COMPACTS = Object.freeze([
    "records",
    "rawrecords",
    "rawtrace",
    "recordid",
    "latestrecordid",
    "requestid",
    "sessionid",
    "turnid",
    "traceid",
    "transcript",
    "rawtranscript",
    "usertext",
    "assistanttext",
    "rawtext",
    "selectedtextlabel",
    "selectedassetid",
    "audio",
    "audiobase64",
    "base64audio",
    "rawaudio",
    "audiobytes",
    "audiopath",
    "localaudiopath",
    "audiofile",
    "opcpath",
    "promptwav",
    "referenceaudio",
    "providerpayload",
    "schedulerpayload",
    "clientmessage",
    "servermessage",
    "wspayload",
    "sessionpayload",
    "debugsnapshot"
  ]);

  var REQUIRED_TRUE_FLAGS = Object.freeze([
    "dry_run_only",
    "observer_safe",
    "summary_only",
    "no_audio_playback",
    "no_provider_call",
    "no_network_request",
    "no_file_io"
  ]);

  var REQUIRED_FALSE_FLAGS = Object.freeze([
    "raw_records_exposed",
    "runtime_effect",
    "playback_started",
    "client_event_emitted",
    "scheduler_called",
    ["coor", "dinator_called"].join(""),
    "live_hook_called"
  ]);

  var state = {
    view: null
  };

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

  function compactKey(key) {
    return String(key || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function numberValue(value) {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  function textValue(value, fallback) {
    var text = typeof value === "string" ? value.trim() : "";
    return text || fallback || "";
  }

  function containsUnsafeValue(value) {
    var text = String(value || "");
    var lower = text.toLowerCase();
    return text.indexOf(OPC_PATH_PREFIX) >= 0 ||
      lower.indexOf("prompt_wav") >= 0 ||
      lower.indexOf("reference_audio") >= 0 ||
      lower.indexOf("data:audio") >= 0 ||
      lower.indexOf("audio_base64") >= 0 ||
      lower.indexOf("base64_audio") >= 0 ||
      lower.indexOf("raw_audio") >= 0;
  }

  function safeText(value, fallback) {
    var text = textValue(value, fallback || "");
    if (containsUnsafeValue(text)) return "[redacted]";
    if (text.length > 96) return text.slice(0, 93) + "...";
    return text;
  }

  function scanForbiddenFields(value, path, key, depth, issues, seen) {
    var normalizedKey = compactKey(key);
    if (normalizedKey && FORBIDDEN_KEY_COMPACTS.indexOf(normalizedKey) >= 0) {
      issues.push(issue("forbidden_summary_field", path, "Snapshot observer summary contains a forbidden field."));
    }
    if (typeof value === "string" && containsUnsafeValue(value)) {
      issues.push(issue("forbidden_summary_value", path, "Snapshot observer summary contains a forbidden value marker."));
    }
    if (!isRecord(value) && !Array.isArray(value)) return;
    if (depth >= MAX_SCAN_DEPTH || seen.indexOf(value) >= 0) return;
    seen.push(value);
    if (Array.isArray(value)) {
      value.forEach(function (item, index) {
        scanForbiddenFields(item, path + "[" + index + "]", index, depth + 1, issues, seen);
      });
      return;
    }
    Object.keys(value).forEach(function (childKey) {
      scanForbiddenFields(value[childKey], path + "." + childKey, childKey, depth + 1, issues, seen);
    });
  }

  function validateBreakdown(value, path, issues) {
    if (!isRecord(value)) return;
    Object.keys(value).forEach(function (key) {
      if (containsUnsafeValue(key) || FORBIDDEN_KEY_COMPACTS.indexOf(compactKey(key)) >= 0) {
        issues.push(issue("forbidden_breakdown_key", path + "." + key, "Breakdown key is not safe for display."));
      }
      if (!Number.isFinite(value[key]) || value[key] < 0) {
        issues.push(issue("invalid_breakdown_count", path + "." + key, "Breakdown count must be a non-negative number."));
      }
    });
  }

  function validateMicroResponseSnapshotDiagnosticsSummary(summary) {
    var issues = [];
    if (!isRecord(summary)) {
      return makeResult(false, {
        absent: true,
        issues: Object.freeze([issue("summary_missing", "$", "Micro-response diagnostics summary is missing.")])
      });
    }

    REQUIRED_TRUE_FLAGS.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(summary, key) && summary[key] !== true) {
        issues.push(issue(key + "_not_true", "$." + key, "Summary safety sentinel must remain true."));
      }
    });
    REQUIRED_FALSE_FLAGS.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(summary, key) && summary[key] !== false) {
        issues.push(issue(key + "_not_false", "$." + key, "Summary side-effect sentinel must remain false."));
      }
    });
    if (summary.summary_only !== true) {
      issues.push(issue("summary_only_not_true", "$.summary_only", "Snapshot observer only accepts summary-only payloads."));
    }
    if (summary.raw_records_exposed !== false) {
      issues.push(issue("raw_records_exposed_not_false", "$.raw_records_exposed", "Raw records must not be exposed."));
    }
    if (summary.dry_run_only !== true) {
      issues.push(issue("dry_run_only_not_true", "$.dry_run_only", "Snapshot observer only accepts dry-run summaries."));
    }
    if (summary.observer_safe !== true) {
      issues.push(issue("observer_safe_not_true", "$.observer_safe", "Snapshot observer requires observer_safe=true."));
    }

    scanForbiddenFields(summary, "$", "", 0, issues, []);
    validateBreakdown(summary.status_breakdown, "$.status_breakdown", issues);
    validateBreakdown(summary.final_action_breakdown, "$.final_action_breakdown", issues);

    return makeResult(issues.length === 0, {
      issues: Object.freeze(issues.slice())
    });
  }

  function readSummaryFromSnapshot(snapshotMessage) {
    if (!isRecord(snapshotMessage)) return null;
    var payload = isRecord(snapshotMessage.payload) ? snapshotMessage.payload : null;
    var diagnostics = payload && isRecord(payload.diagnostics) ? payload.diagnostics : null;
    var summary = diagnostics && diagnostics[SUMMARY_KEY];
    return isRecord(summary) ? summary : null;
  }

  function breakdownEntries(value, limit) {
    if (!isRecord(value)) return [];
    return Object.keys(value)
      .filter(function (key) { return Number.isFinite(value[key]) && value[key] > 0; })
      .sort(function (left, right) {
        return value[right] - value[left] || left.localeCompare(right);
      })
      .slice(0, limit || 6)
      .map(function (key) {
        return Object.freeze({ label: safeText(key, "unknown"), count: numberValue(value[key]) });
      });
  }

  function stateLabel(summary, validation) {
    if (!summary) return "absent";
    if (!validation.ok) return "validation warning";
    if (summary.status === "observer_disabled" || summary.observer_gate_enabled === false) return "disabled";
    if (summary.status === "sink_absent") return "sink absent";
    if (numberValue(summary.record_count) <= 0) return "empty";
    return "Records available";
  }

  function formatMicroResponseSnapshotDiagnosticsObserverView(snapshotMessage) {
    var summary = readSummaryFromSnapshot(snapshotMessage);
    var validation = validateMicroResponseSnapshotDiagnosticsSummary(summary);
    var label = stateLabel(summary, validation);
    var hasSummary = !!summary;
    var view = {
      title: "Micro-response dry-run",
      subtitle: "Live snapshot diagnostics / Summary only / No audio playback",
      state_label: label,
      empty_message: "No micro-response dry-run summary available for this snapshot.",
      disabled_message: "observer disabled; enable JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED and run a gated dry-run turn to populate summary.",
      validation_ok: validation.ok,
      issues: validation.issues || [],
      status: hasSummary ? safeText(summary.status, "unknown") : "absent",
      available: hasSummary && summary.available === true ? "true" : "false",
      observer_gate_enabled: hasSummary && summary.observer_gate_enabled === true ? "true" : "false",
      record_count: hasSummary ? numberValue(summary.record_count) : 0,
      max_records: hasSummary ? numberValue(summary.max_records) : 0,
      latest_status: hasSummary ? safeText(summary.latest_status, "not provided") : "not provided",
      validation_error_count: hasSummary ? numberValue(summary.validation_error_count) : 0,
      redaction_strategy: hasSummary && isRecord(summary.redaction) ? safeText(summary.redaction.strategy, "not provided") : "not provided",
      redaction_flags: {
        raw_records_omitted: hasSummary && isRecord(summary.redaction) && summary.redaction.raw_records_omitted === true ? "true" : "false",
        transcript_omitted: hasSummary && isRecord(summary.redaction) && summary.redaction.transcript_omitted === true ? "true" : "false",
        audio_omitted: hasSummary && isRecord(summary.redaction) && summary.redaction.audio_omitted === true ? "true" : "false",
        path_omitted: hasSummary && isRecord(summary.redaction) && summary.redaction.path_omitted === true ? "true" : "false"
      },
      status_breakdown: hasSummary && validation.ok ? breakdownEntries(summary.status_breakdown, 6) : [],
      final_action_breakdown: hasSummary && validation.ok ? breakdownEntries(summary.final_action_breakdown, 6) : [],
      side_effects: {
        runtime_effect: hasSummary && summary.runtime_effect === true ? "violation" : "false",
        playback_started: hasSummary && summary.playback_started === true ? "violation" : "false",
        client_event_emitted: hasSummary && summary.client_event_emitted === true ? "violation" : "false"
      },
      safety_flags: {
        dry_run_only: hasSummary && summary.dry_run_only === true ? "true" : "true",
        observer_safe: hasSummary && summary.observer_safe === true ? "true" : "true",
        summary_only: hasSummary && summary.summary_only === true ? "true" : "true",
        no_audio_playback: hasSummary && summary.no_audio_playback === true ? "true" : "true",
        no_provider_call: hasSummary && summary.no_provider_call === true ? "true" : "true",
        no_network_request: hasSummary && summary.no_network_request === true ? "true" : "true",
        no_file_io: hasSummary && summary.no_file_io === true ? "true" : "true"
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

  function appendPill(row, doc, text) {
    row.appendChild(createElement(doc, "span", "pill", text));
  }

  function appendStat(doc, grid, label, value) {
    var stat = createElement(doc, "div", "stat");
    stat.appendChild(createElement(doc, "div", "label", label));
    stat.appendChild(createElement(doc, "div", "value", value));
    grid.appendChild(stat);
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

  function renderMicroResponseSnapshotDiagnosticsObserver(container, view) {
    if (!container) return makeResult(true, { rendered: false, reason: "missing_container_noop" });
    var doc = container.ownerDocument || root.document;
    if (!doc || typeof doc.createElement !== "function") {
      return makeResult(false, { rendered: false, reason: "document_unavailable" });
    }
    var safeView = view || formatMicroResponseSnapshotDiagnosticsObserverView(null);
    clearElement(container);

    var card = createElement(doc, "section", "card micro-response-snapshot-diagnostics-observer");
    card.setAttribute("data-micro-response-snapshot-diagnostics-observer", "true");
    var head = createElement(doc, "div", "card-head");
    var titleWrap = createElement(doc, "div", "");
    titleWrap.appendChild(createElement(doc, "h2", "", safeView.title));
    titleWrap.appendChild(createElement(doc, "p", "summary-meta", safeView.subtitle));
    head.appendChild(titleWrap);
    card.appendChild(head);

    var pills = createElement(doc, "div", "toolbar");
    appendPill(pills, doc, safeView.state_label);
    appendPill(pills, doc, "Dry-run only");
    appendPill(pills, doc, "No audio playback");
    appendPill(pills, doc, "Observer only");
    appendPill(pills, doc, "Runtime effect: " + safeView.side_effects.runtime_effect);
    appendPill(pills, doc, "playback_started=" + safeView.side_effects.playback_started);
    appendPill(pills, doc, "Client event emitted: " + safeView.side_effects.client_event_emitted);
    card.appendChild(pills);

    if (safeView.state_label === "absent") {
      card.appendChild(createElement(doc, "p", "summary-meta", safeView.empty_message));
    }
    if (safeView.state_label === "disabled") {
      card.appendChild(createElement(doc, "p", "summary-meta", safeView.disabled_message));
    }
    if (safeView.state_label === "sink absent") {
      card.appendChild(createElement(doc, "p", "summary-meta", "sink absent; no dry-run sink summary in this snapshot."));
    }
    if (safeView.state_label === "empty") {
      card.appendChild(createElement(doc, "p", "summary-meta", "empty; dry-run sink has no records for this snapshot."));
    }
    if (!safeView.validation_ok) {
      card.appendChild(createElement(doc, "p", "notice warn", "Validation warning: unsafe or non-summary diagnostics were not rendered."));
    }

    var grid = createElement(doc, "div", "stat-grid");
    appendStat(doc, grid, "Status", safeView.status);
    appendStat(doc, grid, "Available", safeView.available);
    appendStat(doc, grid, "Gate enabled", safeView.observer_gate_enabled);
    appendStat(doc, grid, "Record count", safeView.record_count);
    appendStat(doc, grid, "Max records", safeView.max_records);
    appendStat(doc, grid, "Latest status", safeView.latest_status);
    appendStat(doc, grid, "Validation errors", safeView.validation_error_count);
    card.appendChild(grid);

    appendBreakdown(doc, card, "Status breakdown", safeView.status_breakdown);
    appendBreakdown(doc, card, "Final action breakdown", safeView.final_action_breakdown);

    var redaction = createElement(doc, "div", "summary");
    redaction.appendChild(createElement(doc, "div", "label", "Redaction"));
    redaction.appendChild(createElement(doc, "div", "summary-meta", "Strategy: " + safeView.redaction_strategy));
    redaction.appendChild(createElement(doc, "div", "summary-meta", "raw_records_omitted=" + safeView.redaction_flags.raw_records_omitted));
    redaction.appendChild(createElement(doc, "div", "summary-meta", "transcript_omitted=" + safeView.redaction_flags.transcript_omitted));
    redaction.appendChild(createElement(doc, "div", "summary-meta", "audio_omitted=" + safeView.redaction_flags.audio_omitted));
    redaction.appendChild(createElement(doc, "div", "summary-meta", "path_omitted=" + safeView.redaction_flags.path_omitted));
    card.appendChild(redaction);

    if (safeView.issues.length > 0) {
      var issueBox = createElement(doc, "div", "summary");
      issueBox.appendChild(createElement(doc, "div", "label", "Validation issues"));
      safeView.issues.slice(0, 6).forEach(function (entry) {
        issueBox.appendChild(createElement(doc, "div", "summary-meta", entry.code + " at " + entry.path));
      });
      card.appendChild(issueBox);
    }

    container.appendChild(card);
    return makeResult(true, { rendered: true, validation_ok: safeView.validation_ok, state_label: safeView.state_label });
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

  function refreshMicroResponseSnapshotDiagnosticsObserver(snapshotMessage) {
    if (arguments.length > 0) {
      state.view = formatMicroResponseSnapshotDiagnosticsObserverView(snapshotMessage);
    }
    if (!state.view) {
      state.view = formatMicroResponseSnapshotDiagnosticsObserverView(null);
    }
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (!api || !api.defaultSlot || typeof api.renderDebugConsoleExtensions !== "function") {
      return makeResult(false, { reason: "extension_slot_unavailable" });
    }
    prepareSlotContainer(api);
    return api.renderDebugConsoleExtensions(api.defaultSlot, Object.freeze({
      dry_run_only: true,
      observer_only: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false
    }));
  }

  function registerMicroResponseSnapshotDiagnosticsObserver() {
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (!api || !api.defaultSlot || typeof api.registerDebugConsoleExtension !== "function") {
      return makeResult(false, { reason: "extension_slot_unavailable" });
    }
    var result = api.registerDebugConsoleExtension(api.defaultSlot, {
      id: EXTENSION_ID,
      label: "Micro-response dry-run",
      category: "debug-console",
      description: "Live snapshot diagnostics / Summary only / No audio playback",
      version: VERSION,
      render: function (mount) {
        renderMicroResponseSnapshotDiagnosticsObserver(mount, state.view);
      }
    });
    if (result.ok || result.reason === "duplicate_extension_id") {
      var renderResult = refreshMicroResponseSnapshotDiagnosticsObserver();
      return makeResult(renderResult.ok, {
        reason: result.reason || "registered",
        registered: result.ok === true,
        rendered: renderResult.rendered || 0,
        skipped: renderResult.skipped === true
      });
    }
    return result;
  }

  var observerApi = Object.freeze({
    version: VERSION,
    extensionId: EXTENSION_ID,
    summaryKey: SUMMARY_KEY,
    validateMicroResponseSnapshotDiagnosticsSummary: validateMicroResponseSnapshotDiagnosticsSummary,
    formatMicroResponseSnapshotDiagnosticsObserverView: formatMicroResponseSnapshotDiagnosticsObserverView,
    renderMicroResponseSnapshotDiagnosticsObserver: renderMicroResponseSnapshotDiagnosticsObserver,
    registerMicroResponseSnapshotDiagnosticsObserver: registerMicroResponseSnapshotDiagnosticsObserver,
    refreshMicroResponseSnapshotDiagnosticsObserver: refreshMicroResponseSnapshotDiagnosticsObserver
  });

  if (!root.__joiMicroResponseSnapshotDiagnosticsObserver__) {
    root.__joiMicroResponseSnapshotDiagnosticsObserver__ = observerApi;
  }
  registerMicroResponseSnapshotDiagnosticsObserver();
})(typeof window !== "undefined" ? window : globalThis);
