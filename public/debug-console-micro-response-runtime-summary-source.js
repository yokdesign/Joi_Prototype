(function (root) {
  "use strict";

  var VERSION = "micro-response-runtime-summary-source-v1";
  var PAYLOAD_KEY = "__joiDebugConsoleMicroResponseTraceSummary";
  var SOURCE_TYPE = "micro_response_runtime_summary_export_source";
  var SOURCE = "runtime_export";
  var OPC_PATH_PREFIX = ["/data", "joi-voice-lab"].join("/");
  var MAX_SCAN_DEPTH = 7;

  var REQUIRED_TRUE_FLAGS = Object.freeze([
    "dry_run_only",
    "no_audio_playback",
    "observer_safe"
  ]);

  var REQUIRED_FALSE_FLAGS = Object.freeze([
    "runtime_effect",
    "playback_started",
    "client_event_emitted"
  ]);

  var SIDE_EFFECT_COUNTER_KEYS = Object.freeze([
    "runtime_effect_count",
    "playback_started_count",
    "client_event_emitted_count"
  ]);

  var COUNTER_KEYS = Object.freeze([
    "dry_run_total",
    "would_allow_count",
    "would_suppress_count",
    "would_delay_count",
    "blocked_by_gate_count",
    "no_candidate_count",
    "suppress_by_user_speaking_count",
    "suppress_by_main_voice_active_count",
    "suppress_by_self_echo_risk_count",
    "suppress_by_vad_risk_count",
    "caution_asset_suppressed_count",
    "trace_validation_error_count",
    "provider_no_candidate_count",
    "mixer_suppressed_count",
    "no_self_trigger_suppressed_count",
    "runtime_effect_count",
    "playback_started_count",
    "client_event_emitted_count"
  ]);

  var BREAKDOWN_FIELDS = Object.freeze([
    "final_action_breakdown",
    "reason_breakdown",
    "telemetry_label_breakdown",
    "selected_category_breakdown",
    "selected_asset_id_breakdown",
    "suppression_reason_breakdown"
  ]);

  var FORBIDDEN_KEYS = Object.freeze([
    "raw_transcript",
    "transcript",
    "user_text",
    "raw_user_text",
    "raw_text",
    "long_text",
    "raw_trace",
    "audio_base64",
    "base64_audio",
    "raw_audio",
    "audio_bytes",
    "local_audio_path",
    "audio_path",
    "audio_file",
    "opc_path",
    "prompt_wav",
    "reference_audio",
    "source_wav",
    "playback_url",
    "played_audio_url"
  ]);

  var state = {
    installed: false,
    lastValidationOk: null,
    lastIssueCount: 0,
    lastUpdatedAt: null
  };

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

  function deepFreeze(value) {
    if (!isRecord(value) && !Array.isArray(value)) return value;
    Object.keys(value).forEach(function (key) {
      deepFreeze(value[key]);
    });
    return Object.freeze(value);
  }

  function numberValue(value) {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  function textValue(value, fallback) {
    var text = typeof value === "string" ? value.trim() : "";
    return text || fallback || "";
  }

  function containsForbiddenWording(value) {
    var lower = String(value || "").toLowerCase();
    return forbiddenWording().some(function (word) {
      return lower.indexOf(word) >= 0;
    });
  }

  function safeText(value, fallback) {
    var text = textValue(value, fallback || "");
    if (text.indexOf(OPC_PATH_PREFIX) >= 0 || containsForbiddenWording(text)) {
      return "[redacted]";
    }
    if (text.length > 96) {
      return text.slice(0, 93) + "...";
    }
    return text;
  }

  function cloneBreakdown(value) {
    var result = {};
    if (!isRecord(value)) return result;
    Object.keys(value).forEach(function (key) {
      var safeKey = safeText(key, "[redacted]");
      var count = numberValue(value[key]);
      if (count > 0) {
        result[safeKey] = (result[safeKey] || 0) + count;
      }
    });
    return result;
  }

  function counterFrom(payload, key) {
    if (isRecord(payload.counters) && Number.isFinite(payload.counters[key])) {
      return numberValue(payload.counters[key]);
    }
    if (Number.isFinite(payload[key])) {
      return numberValue(payload[key]);
    }
    if (key === "dry_run_total" && Number.isFinite(payload.trace_count)) {
      return numberValue(payload.trace_count);
    }
    return 0;
  }

  function scanForbiddenFields(payload) {
    var issues = [];
    var seen = [];

    function scan(value, path, key, depth) {
      var normalizedKey = String(key || "").toLowerCase();
      if (normalizedKey && FORBIDDEN_KEYS.indexOf(normalizedKey) >= 0) {
        issues.push(issue("forbidden_payload_key", path, "Runtime export summary must not contain raw transcript, audio, reference, or local path fields."));
      }
      if (normalizedKey.indexOf("transcript") >= 0 && normalizedKey.indexOf("hash") < 0 && normalizedKey.indexOf("length") < 0) {
        issues.push(issue("forbidden_transcript_field", path, "Runtime export summary must not expose transcript-like fields."));
      }
      if (typeof value === "string") {
        if (value.indexOf(OPC_PATH_PREFIX) >= 0) {
          issues.push(issue("forbidden_opc_local_path", path, "Runtime export summary must not expose OPC-local paths."));
        }
        if (value.indexOf("prompt_wav") >= 0 || value.indexOf("reference_audio") >= 0) {
          issues.push(issue("forbidden_reference_audio", path, "Runtime export summary must not reference prompt_wav or reference audio."));
        }
        if (containsForbiddenWording(value)) {
          issues.push(issue("forbidden_runtime_effect_wording", path, "Runtime export summary wording must not imply audio output."));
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
    return issues;
  }

  function validateMicroResponseRuntimeSummaryExportPayload(payload) {
    var issues = [];

    if (!isRecord(payload)) {
      return makeResult(false, {
        issues: Object.freeze([issue("payload_must_be_object", "$", "Runtime export summary payload must be an object.")])
      });
    }

    if (!Object.prototype.hasOwnProperty.call(payload, "source")) {
      issues.push(issue("source_missing", "$.source", "Runtime export adapter requires source=runtime_export."));
    } else if (payload.source === "fixture") {
      issues.push(issue("source_is_fixture", "$.source", "Fixture payloads must use the fixture source module, not the runtime export adapter."));
    } else if (payload.source !== SOURCE) {
      issues.push(issue("source_not_runtime_export", "$.source", "Runtime export adapter only accepts source=runtime_export."));
    }

    REQUIRED_TRUE_FLAGS.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(payload, key) && payload[key] !== true) {
        issues.push(issue(key + "_not_true", "$." + key, "Runtime export payload must preserve dry-run observer-safe true sentinels."));
      }
    });

    REQUIRED_FALSE_FLAGS.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(payload, key) && payload[key] !== false) {
        issues.push(issue(key + "_not_false", "$." + key, "Runtime export payload must not claim runtime, playback, or client effects."));
      }
    });

    var counters = isRecord(payload.counters) ? payload.counters : {};
    SIDE_EFFECT_COUNTER_KEYS.forEach(function (key) {
      if (counterFrom(payload, key) > 0 || numberValue(counters[key]) > 0) {
        issues.push(issue("side_effect_counter_nonzero", "$.counters." + key, "Runtime/client side-effect counters must remain zero."));
      }
    });

    if (isRecord(payload.validation) && payload.validation.ok === false) {
      issues.push(issue("source_validation_not_ok", "$.validation.ok", "Runtime export payload validation must be OK before Debug Console install."));
    }

    issues = issues.concat(scanForbiddenFields(payload));
    return makeResult(issues.length === 0, {
      issues: Object.freeze(issues.slice())
    });
  }

  function normalizeMicroResponseRuntimeSummaryExportPayload(payload) {
    var validation = validateMicroResponseRuntimeSummaryExportPayload(payload);
    if (!validation.ok) {
      state.lastValidationOk = false;
      state.lastIssueCount = validation.issues.length;
      return makeResult(false, {
        reason: "invalid_runtime_summary_export_payload",
        issues: validation.issues
      });
    }

    var counters = {};
    COUNTER_KEYS.forEach(function (key) {
      counters[key] = counterFrom(payload, key);
    });

    var normalized = {
      summary_version: safeText(payload.summary_version || payload.schema_version, "micro-response-runtime-trace-summary-export-v1"),
      export_type: safeText(payload.export_type, "micro_response_runtime_trace_summary_export"),
      debug_summary_type: safeText(payload.debug_summary_type, "micro_response_trace_metrics_debug_summary"),
      source: SOURCE,
      source_label: safeText(payload.source_label, "Runtime export"),
      dry_run_only: true,
      no_audio_playback: true,
      observer_safe: true,
      observer_only: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      trace_count: counterFrom(payload, "dry_run_total"),
      updated_at: safeText(payload.updated_at, "not provided"),
      redaction_status: safeText(payload.redaction_status, "runtime_export_summary_only"),
      validation: {
        ok: true,
        error_count: 0,
        warning_count: numberValue(isRecord(payload.validation) ? payload.validation.warning_count : 0)
      },
      counters: counters,
      dry_run_total: counters.dry_run_total,
      would_allow_count: counters.would_allow_count,
      would_suppress_count: counters.would_suppress_count,
      would_delay_count: counters.would_delay_count,
      blocked_by_gate_count: counters.blocked_by_gate_count,
      no_candidate_count: counters.no_candidate_count,
      suppress_by_user_speaking_count: counters.suppress_by_user_speaking_count,
      suppress_by_main_voice_active_count: counters.suppress_by_main_voice_active_count,
      suppress_by_self_echo_risk_count: counters.suppress_by_self_echo_risk_count,
      suppress_by_vad_risk_count: counters.suppress_by_vad_risk_count,
      caution_asset_suppressed_count: counters.caution_asset_suppressed_count,
      trace_validation_error_count: counters.trace_validation_error_count,
      provider_no_candidate_count: counters.provider_no_candidate_count,
      mixer_suppressed_count: counters.mixer_suppressed_count,
      no_self_trigger_suppressed_count: counters.no_self_trigger_suppressed_count,
      runtime_effect_count: counters.runtime_effect_count,
      playback_started_count: counters.playback_started_count,
      client_event_emitted_count: counters.client_event_emitted_count,
      display_labels: Object.freeze([
        "Runtime export",
        "Dry-run only",
        "No audio playback",
        "Runtime effect: false",
        "Client event emitted: false",
        "Observer only",
        "Not a playback event"
      ]),
      note: "dry_run_runtime_export_only_no_runtime_or_client_event"
    };

    BREAKDOWN_FIELDS.forEach(function (field) {
      normalized[field] = cloneBreakdown(payload[field]);
    });

    state.lastValidationOk = true;
    state.lastIssueCount = 0;
    state.lastUpdatedAt = normalized.updated_at;
    return makeResult(true, {
      source: SOURCE,
      payload: deepFreeze(normalized),
      issues: Object.freeze([])
    });
  }

  function installMicroResponseRuntimeSummaryExport(payload, options) {
    var normalized = normalizeMicroResponseRuntimeSummaryExportPayload(payload);
    if (!normalized.ok) return normalized;
    root[PAYLOAD_KEY] = normalized.payload;
    state.installed = true;
    var observer = root.__joiMicroResponseTraceObserver__;
    var refreshResult = null;
    if (observer && typeof observer.refreshMicroResponseTraceObserver === "function") {
      refreshResult = observer.refreshMicroResponseTraceObserver(normalized.payload);
    }
    return makeResult(true, {
      source: SOURCE,
      installed: true,
      explicit_manual_activation: true,
      payload: normalized.payload,
      observer_refreshed: !!(refreshResult && refreshResult.ok),
      observer_result: refreshResult || null,
      options: Object.freeze({ reason: safeText(options && options.reason, "manual_dev_install") })
    });
  }

  function clearMicroResponseRuntimeSummaryExport(options) {
    var current = root[PAYLOAD_KEY];
    var cleared = false;
    if (isRecord(current) && current.source === SOURCE) {
      try {
        delete root[PAYLOAD_KEY];
      } catch (_err) {
        root[PAYLOAD_KEY] = undefined;
      }
      cleared = true;
    }
    state.installed = false;
    var observer = root.__joiMicroResponseTraceObserver__;
    var refreshResult = null;
    if (observer && typeof observer.refreshMicroResponseTraceObserver === "function") {
      refreshResult = observer.refreshMicroResponseTraceObserver();
    }
    return makeResult(true, {
      source: SOURCE,
      cleared: cleared,
      observer_refreshed: !!(refreshResult && refreshResult.ok),
      observer_result: refreshResult || null,
      options: Object.freeze({ reason: safeText(options && options.reason, "manual_dev_clear") })
    });
  }

  function getMicroResponseRuntimeSummaryExportStatus() {
    var current = root[PAYLOAD_KEY];
    return Object.freeze({
      version: VERSION,
      source_type: SOURCE_TYPE,
      source: SOURCE,
      payload_key: PAYLOAD_KEY,
      installed: state.installed === true && isRecord(current) && current.source === SOURCE,
      inert_by_default: true,
      explicit_manual_activation_only: true,
      last_validation_ok: state.lastValidationOk,
      last_issue_count: state.lastIssueCount,
      last_updated_at: state.lastUpdatedAt
    });
  }

  var api = Object.freeze({
    version: VERSION,
    payloadKey: PAYLOAD_KEY,
    sourceType: SOURCE_TYPE,
    installMicroResponseRuntimeSummaryExport: installMicroResponseRuntimeSummaryExport,
    validateMicroResponseRuntimeSummaryExportPayload: validateMicroResponseRuntimeSummaryExportPayload,
    normalizeMicroResponseRuntimeSummaryExportPayload: normalizeMicroResponseRuntimeSummaryExportPayload,
    clearMicroResponseRuntimeSummaryExport: clearMicroResponseRuntimeSummaryExport,
    getMicroResponseRuntimeSummaryExportStatus: getMicroResponseRuntimeSummaryExportStatus
  });

  if (!root.__joiMicroResponseRuntimeSummarySource__) {
    root.__joiMicroResponseRuntimeSummarySource__ = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
