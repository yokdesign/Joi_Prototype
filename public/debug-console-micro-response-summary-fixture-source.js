(function (root) {
  "use strict";

  var VERSION = "micro-response-summary-fixture-source-v1";
  var PAYLOAD_KEY = "__joiDebugConsoleMicroResponseTraceSummary";
  var SOURCE_TYPE = "micro_response_debug_summary_fixture_source";
  var OPC_PATH_PREFIX = ["/data", "joi-voice-lab"].join("/");
  var MAX_SCAN_DEPTH = 6;

  var FORBIDDEN_KEYS = Object.freeze([
    "raw_transcript",
    "transcript",
    "user_text",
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

  var SIDE_EFFECT_COUNTER_KEYS = Object.freeze([
    "runtime_effect_count",
    "playback_started_count",
    "client_event_emitted_count"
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

  function deepFreeze(value) {
    if (!isRecord(value) && !Array.isArray(value)) return value;
    Object.keys(value).forEach(function (key) {
      deepFreeze(value[key]);
    });
    return Object.freeze(value);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function numberValue(value) {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  function mergeRecord(base, override) {
    var result = clone(base || {});
    if (!isRecord(override)) return result;
    Object.keys(override).forEach(function (key) {
      if (isRecord(result[key]) && isRecord(override[key])) {
        result[key] = mergeRecord(result[key], override[key]);
        return;
      }
      result[key] = override[key];
    });
    return result;
  }

  function defaultCounters() {
    return {
      dry_run_total: 7,
      would_allow_count: 2,
      would_suppress_count: 3,
      would_delay_count: 1,
      blocked_by_gate_count: 1,
      no_candidate_count: 0,
      suppress_by_user_speaking_count: 2,
      suppress_by_main_voice_active_count: 1,
      suppress_by_self_echo_risk_count: 1,
      suppress_by_vad_risk_count: 0,
      caution_asset_suppressed_count: 1,
      trace_validation_error_count: 0,
      provider_no_candidate_count: 0,
      mixer_suppressed_count: 2,
      no_self_trigger_suppressed_count: 1,
      runtime_effect_count: 0,
      playback_started_count: 0,
      client_event_emitted_count: 0
    };
  }

  function defaultPayload() {
    return {
      debug_summary_type: "micro_response_trace_metrics_debug_summary",
      source: "fixture",
      source_label: "Fixture data",
      dry_run_only: true,
      fixture_only: true,
      not_live_runtime_data: true,
      observer_only: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      trace_count: 7,
      counters: defaultCounters(),
      final_action_breakdown: {
        would_allow: 2,
        would_suppress: 3,
        would_delay: 1,
        blocked_by_gate: 1
      },
      reason_breakdown: {
        dry_run_allowed: 2,
        user_speaking_suppressed: 2,
        main_voice_active_delayed: 1,
        caution_asset_suppressed: 1,
        no_self_trigger_suppressed: 1
      },
      suppression_reason_breakdown: {
        user_speaking_suppressed: 2,
        main_voice_active_delayed: 1,
        self_echo_risk_suppressed: 1,
        caution_asset_suppressed: 1
      },
      selected_category_breakdown: {
        acknowledgement: 3,
        presence: 2,
        pause: 1,
        neutral: 1
      },
      selected_asset_id_breakdown: {
        "08c_r2_ack_zh_soft_001.wav": 2,
        "08c_r2_presence_zh_soft_003.wav": 2,
        "08c_pause_zh_soft_001.wav": 1
      },
      telemetry_label_breakdown: {
        internal_evidence_only: 7,
        "mixer_action:suppress": 2,
        "no_self_trigger:suppress": 1,
        "runtime_effect:false": 7
      },
      redaction_status: "fixture_summary_only",
      validation: {
        ok: true,
        error_count: 0,
        warning_count: 0
      },
      updated_at: "fixture-dev-only",
      note: "dry_run_fixture_only_no_runtime_or_client_event"
    };
  }

  function containsForbiddenWording(value) {
    var lower = String(value || "").toLowerCase();
    return forbiddenWording().some(function (word) {
      return lower.indexOf(word) >= 0;
    });
  }

  function validateMicroResponseDebugSummarySourcePayload(payload) {
    var issues = [];
    var seen = [];

    if (!isRecord(payload)) {
      return makeResult(false, {
        issues: Object.freeze([issue("payload_must_be_object", "$", "Fixture summary payload must be an object.")])
      });
    }

    if (payload.dry_run_only !== true) {
      issues.push(issue("dry_run_only_not_true", "$.dry_run_only", "Fixture source must remain dry-run only."));
    }
    if (payload.fixture_only !== true) {
      issues.push(issue("fixture_only_not_true", "$.fixture_only", "Fixture source must be explicitly marked fixture-only."));
    }
    if (payload.source !== "fixture") {
      issues.push(issue("source_not_fixture", "$.source", "Fixture source must not claim live data."));
    }
    SIDE_EFFECT_KEYS.forEach(function (key) {
      if (payload[key] !== false) {
        issues.push(issue("side_effect_flag_not_false", "$." + key, "Fixture source must not claim runtime, playback, or client effects."));
      }
    });

    function scan(value, path, key, depth) {
      var normalizedKey = String(key || "").toLowerCase();
      if (normalizedKey && FORBIDDEN_KEYS.indexOf(normalizedKey) >= 0) {
        issues.push(issue("forbidden_payload_key", path, "Fixture source payload must not contain raw transcript, audio, or local path fields."));
      }
      if (normalizedKey && SIDE_EFFECT_KEYS.indexOf(normalizedKey) >= 0 && value === true) {
        issues.push(issue("forbidden_truthy_side_effect_flag", path, "Fixture source must stay observation-only."));
      }
      if (typeof value === "string") {
        if (value.indexOf(OPC_PATH_PREFIX) >= 0) {
          issues.push(issue("forbidden_opc_local_path", path, "Fixture source must not expose OPC-local paths."));
        }
        if (containsForbiddenWording(value)) {
          issues.push(issue("forbidden_runtime_effect_wording", path, "Fixture source wording must not imply audio output."));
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

    var counters = isRecord(payload.counters) ? payload.counters : {};
    SIDE_EFFECT_COUNTER_KEYS.forEach(function (key) {
      if (numberValue(counters[key]) > 0) {
        issues.push(issue("side_effect_counter_nonzero", "$.counters." + key, "Fixture side-effect counters must remain zero."));
      }
    });

    return makeResult(issues.length === 0, {
      issues: Object.freeze(issues.slice())
    });
  }

  function loadMicroResponseDebugSummaryFixture(overrides) {
    return deepFreeze(mergeRecord(defaultPayload(), overrides || {}));
  }

  function createMicroResponseDebugSummaryFixtureSource(payload) {
    var fixturePayload = loadMicroResponseDebugSummaryFixture(payload || {});
    return Object.freeze({
      version: VERSION,
      source_type: SOURCE_TYPE,
      source: "fixture",
      source_label: "Fixture data",
      dry_run_only: true,
      fixture_only: true,
      getPayload: function () {
        return deepFreeze(clone(fixturePayload));
      },
      validate: function () {
        return validateMicroResponseDebugSummarySourcePayload(fixturePayload);
      }
    });
  }

  function getMicroResponseDebugSummaryForObserver(source) {
    var payload = source && typeof source.getPayload === "function" ? source.getPayload() : source;
    var validation = validateMicroResponseDebugSummarySourcePayload(payload);
    if (!validation.ok) {
      return makeResult(false, {
        reason: "invalid_fixture_payload",
        issues: validation.issues
      });
    }
    return makeResult(true, {
      source: "fixture",
      payload: deepFreeze(clone(payload)),
      issues: Object.freeze([])
    });
  }

  function installMicroResponseDebugSummaryFixture(sourceOrPayload) {
    var source = sourceOrPayload && sourceOrPayload.source_type === SOURCE_TYPE
      ? sourceOrPayload
      : createMicroResponseDebugSummaryFixtureSource(sourceOrPayload || {});
    var summary = getMicroResponseDebugSummaryForObserver(source);
    if (!summary.ok) return summary;
    root[PAYLOAD_KEY] = summary.payload;
    var observer = root.__joiMicroResponseTraceObserver__;
    var refreshResult = null;
    if (observer && typeof observer.refreshMicroResponseTraceObserver === "function") {
      refreshResult = observer.refreshMicroResponseTraceObserver(summary.payload);
    }
    return makeResult(true, {
      source: "fixture",
      installed: true,
      payload: summary.payload,
      observer_refreshed: !!(refreshResult && refreshResult.ok),
      observer_result: refreshResult
    });
  }

  var api = Object.freeze({
    version: VERSION,
    payloadKey: PAYLOAD_KEY,
    createMicroResponseDebugSummaryFixtureSource: createMicroResponseDebugSummaryFixtureSource,
    loadMicroResponseDebugSummaryFixture: loadMicroResponseDebugSummaryFixture,
    validateMicroResponseDebugSummarySourcePayload: validateMicroResponseDebugSummarySourcePayload,
    getMicroResponseDebugSummaryForObserver: getMicroResponseDebugSummaryForObserver,
    installMicroResponseDebugSummaryFixture: installMicroResponseDebugSummaryFixture
  });

  if (!root.__joiMicroResponseSummaryFixtureSource__) {
    root.__joiMicroResponseSummaryFixtureSource__ = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
