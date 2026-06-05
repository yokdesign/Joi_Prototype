(function (root) {
  "use strict";

  var VERSION = "micro-response-manual-review-observer-v1";
  var EXTENSION_ID = "micro_response_manual_review_observer";
  var DESCRIPTOR_KEY = "micro_response_manual_review_descriptor";
  var ROUTE_PREFIX = "/audio/tts-audio/micro_response_dev/";
  var LAB_PATH_PREFIX = ["/data", "joi-voice-lab"].join("/");
  var MAX_SCAN_DEPTH = 6;
  var SAFE_ID_RE = /^[A-Za-z0-9_-]{3,96}$/;
  var SAFE_WAV_RE = /^[A-Za-z0-9_-]{3,96}\.wav$/;

  var FORBIDDEN_KEY_COMPACTS = Object.freeze([
    "rawsourcepath",
    "rawdestinationpath",
    "sourcepath",
    "destinationpath",
    "sourcefilepath",
    "destinationfilepath",
    "localaudiopath",
    "audiopath",
    "audiofile",
    "rawaudio",
    "audiobytes",
    "audiobase64",
    "base64audio",
    "providerpayload",
    "wspayload",
    "clientmessage",
    "servermessage",
    "sessionrecord",
    "sessionpayload",
    "transcript",
    "rawtranscript",
    "prompt",
    "promptwav",
    "referenceaudio",
    "rawtext",
    "usertext",
    "assistanttext",
    "stacktrace"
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

  function textValue(value, fallback) {
    var text = typeof value === "string" ? value.trim() : "";
    return text || fallback || "";
  }

  function boolValue(value, fallback) {
    return typeof value === "boolean" ? value : fallback;
  }

  function containsUnsafeText(value) {
    var text = String(value || "");
    var lower = text.toLowerCase();
    return text.indexOf(LAB_PATH_PREFIX) >= 0 ||
      lower.indexOf("prompt_wav") >= 0 ||
      lower.indexOf("reference_audio") >= 0 ||
      lower.indexOf("data:audio") >= 0 ||
      lower.indexOf("audio_base64") >= 0 ||
      lower.indexOf("base64_audio") >= 0 ||
      lower.indexOf("raw_audio") >= 0;
  }

  function safeText(value, fallback) {
    var text = textValue(value, fallback || "");
    if (containsUnsafeText(text)) return "[redacted]";
    if (text.length > 96) return text.slice(0, 93) + "...";
    return text;
  }

  function scanForbiddenFields(value, path, key, depth, issues, seen) {
    var normalizedKey = compactKey(key);
    if (normalizedKey && FORBIDDEN_KEY_COMPACTS.indexOf(normalizedKey) >= 0) {
      issues.push(issue("forbidden_descriptor_field", path, "Manual review descriptor contains a forbidden field."));
    }
    if (typeof value === "string" && containsUnsafeText(value)) {
      issues.push(issue("forbidden_descriptor_value", path, "Manual review descriptor contains a forbidden value."));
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

  function decodeForSafety(value) {
    try {
      return decodeURIComponent(value);
    } catch (_err) {
      return value;
    }
  }

  function validatePlaybackUrl(value) {
    var issues = [];
    var url = textValue(value, "");
    var lower = url.toLowerCase();
    var decoded = decodeForSafety(url).toLowerCase();
    if (!url) {
      issues.push(issue("playback_url_missing", "$.safeDescriptor.playbackUrl", "Playback URL is missing."));
    }
    if (url.indexOf(ROUTE_PREFIX) !== 0) {
      issues.push(issue("playback_url_bad_prefix", "$.safeDescriptor.playbackUrl", "Playback URL must use the micro_response_dev route prefix."));
    }
    if (
      url.indexOf("..") >= 0 ||
      url.indexOf("\\") >= 0 ||
      decoded.indexOf("..") >= 0 ||
      decoded.indexOf("\\") >= 0 ||
      lower.indexOf("%2e") >= 0 ||
      lower.indexOf("%2f") >= 0 ||
      lower.indexOf("%5c") >= 0 ||
      lower.indexOf("%00") >= 0 ||
      lower.indexOf("http://") >= 0 ||
      lower.indexOf("https://") >= 0 ||
      lower.indexOf("file://") >= 0 ||
      lower.indexOf("data:") >= 0 ||
      lower.indexOf("/data") >= 0 ||
      /^[a-z]:\\/i.test(url)
    ) {
      issues.push(issue("playback_url_unsafe", "$.safeDescriptor.playbackUrl", "Playback URL contains unsafe path or protocol markers."));
    }
    var tail = url.slice(ROUTE_PREFIX.length);
    if (!SAFE_WAV_RE.test(tail)) {
      issues.push(issue("playback_url_filename_unsafe", "$.safeDescriptor.playbackUrl", "Playback URL filename is not a safe wav filename."));
    }
    return issues;
  }

  function readDescriptor(payload) {
    if (!isRecord(payload)) return null;
    if (isRecord(payload.payload)) {
      var diagnostics = isRecord(payload.payload.diagnostics) ? payload.payload.diagnostics : null;
      if (diagnostics && isRecord(diagnostics[DESCRIPTOR_KEY])) return diagnostics[DESCRIPTOR_KEY];
    }
    if (isRecord(payload.diagnostics) && isRecord(payload.diagnostics[DESCRIPTOR_KEY])) {
      return payload.diagnostics[DESCRIPTOR_KEY];
    }
    if (isRecord(payload.safeDescriptor) || Object.prototype.hasOwnProperty.call(payload, "status")) {
      return payload;
    }
    return null;
  }

  function descriptorBody(payload) {
    var descriptor = readDescriptor(payload);
    if (!isRecord(descriptor)) return null;
    return descriptor;
  }

  function nestedSafeDescriptor(descriptor) {
    return isRecord(descriptor.safeDescriptor) ? descriptor.safeDescriptor : null;
  }

  function validateMicroResponseManualReviewDescriptor(payload) {
    var descriptor = descriptorBody(payload);
    var issues = [];
    if (!descriptor) {
      return makeResult(false, {
        absent: true,
        issues: Object.freeze([issue("descriptor_absent", "$", "Manual review descriptor is absent.")])
      });
    }
    scanForbiddenFields(descriptor, "$", "", 0, issues, []);

    var registryId = textValue(descriptor.registryId, textValue(nestedSafeDescriptor(descriptor) && nestedSafeDescriptor(descriptor).registryId, ""));
    if (registryId && !SAFE_ID_RE.test(registryId)) {
      issues.push(issue("registry_id_unsafe", "$.registryId", "Registry id is not safe for display."));
    }

    var status = textValue(descriptor.status, "unknown");
    var nested = nestedSafeDescriptor(descriptor);
    var staged = descriptor.staged === true;
    var needsPlayableDescriptor = staged && status !== "disabled" && status.indexOf("blocked") !== 0;
    if (needsPlayableDescriptor && !nested) {
      issues.push(issue("safe_descriptor_missing", "$.safeDescriptor", "Ready manual review requires a safe descriptor."));
    }
    if (nested) {
      issues = issues.concat(validatePlaybackUrl(nested.playbackUrl));
      if (nested.stagedFileName && !SAFE_WAV_RE.test(String(nested.stagedFileName))) {
        issues.push(issue("staged_filename_unsafe", "$.safeDescriptor.stagedFileName", "Staged filename is not safe."));
      }
      ["devOnly", "manualOnly", "clientVisibleAudio"].forEach(function (key) {
        if (nested[key] !== true) {
          issues.push(issue(key + "_not_true", "$.safeDescriptor." + key, "Safe descriptor must preserve true review flags."));
        }
      });
      ["runtimeTriggered", "playbackStarted", "audioGenerated", "generatedAudio"].forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(nested, key) && nested[key] !== false) {
          issues.push(issue(key + "_not_false", "$.safeDescriptor." + key, "Safe descriptor side-effect flags must remain false."));
        }
      });
    }
    ["devOnly", "manualOnly", "clientVisibleAudio"].forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(descriptor, key) && descriptor[key] !== true) {
        issues.push(issue(key + "_not_true", "$." + key, "Review descriptor must preserve true review flags."));
      }
    });
    ["runtimeTriggered", "playbackStarted", "generatedAudio", "audioGenerated"].forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(descriptor, key) && descriptor[key] !== false) {
        issues.push(issue(key + "_not_false", "$." + key, "Review descriptor side-effect flags must remain false."));
      }
    });

    return makeResult(issues.length === 0, {
      absent: false,
      descriptor: descriptor,
      issues: Object.freeze(issues.slice())
    });
  }

  function stateLabel(descriptor, validation) {
    if (!descriptor) return "absent";
    if (!validation.ok) return "blocked";
    var status = textValue(descriptor.status, "unknown");
    if (status === "disabled" || descriptor.gateEnabled === false) return "disabled";
    if (status.indexOf("blocked") === 0) return "blocked";
    if (descriptor.staged !== true || !nestedSafeDescriptor(descriptor)) return "Playback unavailable until staging";
    return "manual review ready";
  }

  function formatMicroResponseManualReviewObserverView(payload) {
    var validation = validateMicroResponseManualReviewDescriptor(payload);
    var descriptor = validation.descriptor || descriptorBody(payload);
    var nested = descriptor ? nestedSafeDescriptor(descriptor) : null;
    var label = stateLabel(descriptor, validation);
    var ready = label === "manual review ready";
    var playbackUrl = ready && nested ? textValue(nested.playbackUrl, "") : "";
    return Object.freeze({
      title: "Micro-response manual review",
      subtitle: "Dev-only / Manual review / No runtime playback",
      state_label: label,
      empty_message: "No manual review descriptor available. Live descriptor source is deferred.",
      validation_ok: validation.ok,
      issues: validation.issues || [],
      status: descriptor ? safeText(descriptor.status, "unknown") : "absent",
      reason: descriptor ? safeText(descriptor.reason, "not provided") : "not provided",
      label: descriptor ? safeText(descriptor.label, "Manual review asset") : "Manual review asset",
      category: descriptor ? safeText(descriptor.category, "not provided") : "not provided",
      review_state: descriptor ? safeText(descriptor.reviewState || descriptor.review_state, "not provided") : "not provided",
      registry_id: descriptor ? safeText(descriptor.registryId || (nested && nested.registryId), "not provided") : "not provided",
      staged: descriptor && descriptor.staged === true ? "true" : "false",
      playback_url: playbackUrl,
      flags: {
        devOnly: descriptor ? String(boolValue(descriptor.devOnly, nested ? nested.devOnly === true : true)) : "true",
        manualOnly: descriptor ? String(boolValue(descriptor.manualOnly, nested ? nested.manualOnly === true : true)) : "true",
        clientVisibleAudio: descriptor ? String(boolValue(descriptor.clientVisibleAudio, nested ? nested.clientVisibleAudio === true : true)) : "true",
        generatedAudio: descriptor && (descriptor.generatedAudio === true || descriptor.audioGenerated === true) ? "violation" : "false",
        runtimeTriggered: descriptor && descriptor.runtimeTriggered === true ? "violation" : "false",
        playbackStarted: descriptor && descriptor.playbackStarted === true ? "violation" : "false"
      }
    });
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

  function renderMicroResponseManualReviewObserver(container, view) {
    if (!container) return makeResult(true, { rendered: false, reason: "missing_container_noop" });
    var doc = container.ownerDocument || root.document;
    if (!doc || typeof doc.createElement !== "function") {
      return makeResult(false, { rendered: false, reason: "document_unavailable" });
    }
    var safeView = view || formatMicroResponseManualReviewObserverView(null);
    clearElement(container);

    var card = createElement(doc, "section", "card micro-response-manual-review-observer");
    card.setAttribute("data-micro-response-manual-review-observer", "true");
    var head = createElement(doc, "div", "card-head");
    var titleWrap = createElement(doc, "div", "");
    titleWrap.appendChild(createElement(doc, "h2", "", safeView.title));
    titleWrap.appendChild(createElement(doc, "p", "summary-meta", safeView.subtitle));
    head.appendChild(titleWrap);
    card.appendChild(head);

    var pills = createElement(doc, "div", "toolbar");
    appendPill(pills, doc, safeView.state_label);
    appendPill(pills, doc, "Dev-only");
    appendPill(pills, doc, "Manual review");
    appendPill(pills, doc, "No runtime playback");
    appendPill(pills, doc, "generatedAudio=" + safeView.flags.generatedAudio);
    appendPill(pills, doc, "runtimeTriggered=" + safeView.flags.runtimeTriggered);
    appendPill(pills, doc, "playbackStarted=" + safeView.flags.playbackStarted);
    card.appendChild(pills);

    if (safeView.state_label === "absent") {
      card.appendChild(createElement(doc, "p", "summary-meta", safeView.empty_message));
    }
    if (safeView.state_label === "disabled") {
      card.appendChild(createElement(doc, "p", "summary-meta", "disabled; manual review descriptor gates are not enabled."));
    }
    if (safeView.state_label === "blocked") {
      card.appendChild(createElement(doc, "p", "notice warn", "blocked; unsafe or incomplete manual review descriptor was not rendered."));
    }
    if (safeView.state_label === "Playback unavailable until staging") {
      card.appendChild(createElement(doc, "p", "summary-meta", "Playback unavailable until staging completes and a safe descriptor is present."));
    }

    var grid = createElement(doc, "div", "stat-grid");
    appendStat(doc, grid, "Status", safeView.status);
    appendStat(doc, grid, "Registry id", safeView.registry_id);
    appendStat(doc, grid, "Label", safeView.label);
    appendStat(doc, grid, "Category", safeView.category);
    appendStat(doc, grid, "Review state", safeView.review_state);
    appendStat(doc, grid, "Staged", safeView.staged);
    appendStat(doc, grid, "devOnly", safeView.flags.devOnly);
    appendStat(doc, grid, "manualOnly", safeView.flags.manualOnly);
    appendStat(doc, grid, "clientVisibleAudio", safeView.flags.clientVisibleAudio);
    appendStat(doc, grid, "Reason", safeView.reason);
    card.appendChild(grid);

    if (safeView.state_label === "manual review ready") {
      var review = createElement(doc, "div", "summary");
      review.appendChild(createElement(doc, "div", "label", "Manual review ready"));
      review.appendChild(createElement(doc, "div", "summary-meta", "Safe URL: " + safeView.playback_url));
      var media = doc.createElement("audio");
      media.setAttribute("controls", "controls");
      media.setAttribute("preload", "none");
      media.setAttribute("src", safeView.playback_url);
      media.setAttribute("aria-label", "Manual micro-response review control");
      review.appendChild(media);
      card.appendChild(review);
    }

    if (safeView.issues.length > 0) {
      var issueBox = createElement(doc, "div", "summary");
      issueBox.appendChild(createElement(doc, "div", "label", "Validation issues"));
      safeView.issues.slice(0, 6).forEach(function (entry) {
        issueBox.appendChild(createElement(doc, "div", "summary-meta", entry.code + " at " + entry.path));
      });
      card.appendChild(issueBox);
    }

    container.appendChild(card);
    return makeResult(true, {
      rendered: true,
      validation_ok: safeView.validation_ok,
      state_label: safeView.state_label
    });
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

  function refreshMicroResponseManualReviewObserver(payload) {
    if (arguments.length > 0) {
      state.view = formatMicroResponseManualReviewObserverView(payload);
    }
    if (!state.view) {
      state.view = formatMicroResponseManualReviewObserverView(null);
    }
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (!api || !api.defaultSlot || typeof api.renderDebugConsoleExtensions !== "function") {
      return makeResult(false, { reason: "extension_slot_unavailable" });
    }
    prepareSlotContainer(api);
    return api.renderDebugConsoleExtensions(api.defaultSlot, Object.freeze({
      manual_review_only: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false
    }));
  }

  function registerMicroResponseManualReviewObserver() {
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (!api || !api.defaultSlot || typeof api.registerDebugConsoleExtension !== "function") {
      return makeResult(false, { reason: "extension_slot_unavailable" });
    }
    var result = api.registerDebugConsoleExtension(api.defaultSlot, {
      id: EXTENSION_ID,
      label: "Micro-response manual review",
      category: "debug-console",
      description: "Dev-only manual review / No runtime playback",
      version: VERSION,
      render: function (mount) {
        renderMicroResponseManualReviewObserver(mount, state.view);
      }
    });
    if (result.ok || result.reason === "duplicate_extension_id") {
      var renderResult = refreshMicroResponseManualReviewObserver();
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
    descriptorKey: DESCRIPTOR_KEY,
    validateMicroResponseManualReviewDescriptor: validateMicroResponseManualReviewDescriptor,
    formatMicroResponseManualReviewObserverView: formatMicroResponseManualReviewObserverView,
    renderMicroResponseManualReviewObserver: renderMicroResponseManualReviewObserver,
    registerMicroResponseManualReviewObserver: registerMicroResponseManualReviewObserver,
    refreshMicroResponseManualReviewObserver: refreshMicroResponseManualReviewObserver
  });

  if (!root.__joiMicroResponseManualReviewObserver__) {
    root.__joiMicroResponseManualReviewObserver__ = observerApi;
  }
  registerMicroResponseManualReviewObserver();
})(typeof window !== "undefined" ? window : globalThis);
