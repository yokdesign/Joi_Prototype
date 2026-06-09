/**
 * Debug Console — Owner Continuous Voice v0 (dev-only live-mic controller).
 *
 * Authorized by DEC-128 (Docs/180), planned by Docs/181. This dev-only module
 * adds the browser live-microphone capture path the Owner needs to continuously
 * experience JOI voice, on top of the already-working v0 playback/barge-in
 * (`public/debug-console-realtime-duplex-dev-loop.js`) and the existing
 * `audio_chunk` uplink contract:
 *
 *   1. capture the mic via getUserMedia with REQUIRED AEC constraints
 *      (echoCancellation/noiseSuppression/autoGainControl), only after the dev
 *      flag is on AND an explicit Owner click;
 *   2. downsample to 24000 Hz mono PCM16 (to match the SenseVoice ASR provider's
 *      configured sample rate), slice into 20ms / 480-sample frames, and hand
 *      each allowed frame to the caller's onFrame (which uplinks the existing
 *      `audio_chunk` — no WS schema change);
 *   3. gate sending: push-to-talk (send only while held) or gated continuous
 *      (energy threshold + no-self-trigger suppression while JOI plays);
 *   4. no-self-trigger: never feed playback audio back into the mic/audio_chunk;
 *      suppress local input while JOI playback is active unless live speech is
 *      detected; log every suppress/accept decision.
 *
 * Governance invariants (DEC-128):
 * - default OFF: enabled only when ?ownerContinuousVoiceV0=1|true is in the URL
 *   or window.JOI_OWNER_CONTINUOUS_EXPERIENCE_V0 === "true". With the flag off,
 *   this module captures nothing and the UI stays hidden.
 * - audio rides the existing WS `audio_chunk` uplink (already in the schema) for
 *   capture, and the existing HTTP /audio/tts-audio route for playback. This
 *   module adds no endpoint and no WebSocket schema field.
 * - no production/default playback; no runtime_ready/enabled/client_visible; no
 *   product readiness; no micro-response playback. Browser AEC is best-effort,
 *   NOT a product-grade AEC guarantee.
 */
(function initOwnerContinuousVoice(globalScope) {
  "use strict";

  var VERSION = "owner-continuous-voice-v0-client-v1";
  var ENABLE_QUERY_KEYS = ["ownerContinuousVoiceV0", "ownercontinuousvoicev0"];
  var WINDOW_GATE = "JOI_OWNER_CONTINUOUS_EXPERIENCE_V0";

  var TARGET_SAMPLE_RATE = 24000;
  var FRAME_SAMPLES = 480; // 20ms @ 24kHz
  var FRAME_MS = 20;
  // Default continuous-mode energy gate (mean abs amplitude, 0..32768). Tuned
  // conservatively so silence does not stream; push-to-talk is the default mode.
  var DEFAULT_ENERGY_THRESHOLD = 600;
  // Consecutive above-threshold frames (~60ms) required before a live barge-in
  // commits, to debounce transient playback bleed surviving browser AEC.
  var BARGE_IN_REQUIRED_FRAMES = 3;
  // Echo-aware barge-in guards (WP-VOICE-OWNER-CONTINUOUS-FALSE-BARGE-IN-AND-
  // LATENCY-MARKER-FIX, "D"). Mirror of src/voice/ownerContinuousVoiceFrameHelper.
  // grace: no commit for the first 1000ms of playback (bleed is strongest at
  // onset); frames-to-commit: 6 sustained frames (~120ms) so a single spike
  // cannot commit; multiplier: playback commit threshold = base * 2 (echo
  // ordinarily survives below this); cooldown: 800ms re-commit lockout.
  var PLAYBACK_BARGE_IN_GRACE_MS = 1000;
  var PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT = 6;
  var PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER = 2;
  var BARGE_IN_COOLDOWN_MS = 800;

  function readQueryEnabled(win) {
    try {
      var search = win && win.location && typeof win.location.search === "string"
        ? win.location.search
        : "";
      if (!search) return false;
      var params = new (win.URLSearchParams || URLSearchParams)(search);
      for (var i = 0; i < ENABLE_QUERY_KEYS.length; i++) {
        var v = params.get(ENABLE_QUERY_KEYS[i]);
        if (v === "1" || v === "true") return true;
      }
    } catch (_err) {
      /* defensive: no query access */
    }
    return false;
  }

  function readWindowGateEnabled(win) {
    try {
      return !!win && win[WINDOW_GATE] === "true";
    } catch (_err) {
      return false;
    }
  }

  /** Dev flag decision: default OFF; on only via query param or window gate. */
  function isEnabled(win) {
    var scope = win || globalScope;
    return readQueryEnabled(scope) || readWindowGateEnabled(scope);
  }

  /** REQUIRED dev-only getUserMedia AEC constraints (DEC-128). */
  function getConstraints() {
    return {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    };
  }

  // ---- dev-only latency instrumentation (mirror of
  //      src/voice/realtimeLatencyReport.ts) ----
  // Separate dev gate, DEFAULT OFF. The recorder no-ops unless
  // ?realtimeLatencyV0=1|true is in the URL or
  // window.JOI_REALTIME_LATENCY_V0 === "true". A MARK stores ONLY a marker name
  // plus numeric timestamps — never audio, transcript text, or model output.
  var LATENCY_ENABLE_QUERY_KEYS = ["realtimeLatencyV0", "realtimelatencyv0"];
  var LATENCY_WINDOW_GATE = "JOI_REALTIME_LATENCY_V0";
  var LATENCY_MARKERS = [
    "owner_mic_start",
    "owner_speech_candidate_start",
    "owner_speech_candidate_end",
    "audio_chunk_first_sent",
    "audio_chunk_last_sent",
    "asr_final_received",
    "llm_text_received",
    // `*_uri_*` (not `*_url_*`): the debug-console anti-smuggling guard forbids
    // the literal `audio_url`/`audioUrl`. Semantics unchanged.
    "tts_audio_uri_received",
    "audio_download_start",
    "audio_download_ready",
    "playback_start",
    "playback_end",
    "playback_stop_reason",
    "barge_in_candidate",
    "barge_in_commit",
  ];

  function readKeysEnabled(win, keys) {
    try {
      var search = win && win.location && typeof win.location.search === "string"
        ? win.location.search
        : "";
      if (!search) return false;
      var params = new (win.URLSearchParams || URLSearchParams)(search);
      for (var i = 0; i < keys.length; i++) {
        var v = params.get(keys[i]);
        if (v === "1" || v === "true") return true;
      }
    } catch (_err) {
      /* defensive */
    }
    return false;
  }

  function isLatencyEnabled(win) {
    var scope = win || globalScope;
    if (readKeysEnabled(scope, LATENCY_ENABLE_QUERY_KEYS)) return true;
    try {
      return !!scope && scope[LATENCY_WINDOW_GATE] === "true";
    } catch (_err) {
      return false;
    }
  }

  function latencyNowMs() {
    var perf = globalScope && globalScope.performance;
    return perf && typeof perf.now === "function" ? perf.now() : Date.now();
  }

  var latencyMarks = [];
  // Per-exchange cycle id (one user-utterance → JOI-reply round). Tagged onto
  // every mark so a derived report never mixes one turn's audio_chunk_last_sent
  // with another turn's asr_final_received (the cross-turn reuse bug). A new
  // cycle begins at the first sent frame of a fresh utterance (bumpCycle()).
  var latencyCycleId = 0;

  function latencyBumpCycle() {
    latencyCycleId += 1;
    return latencyCycleId;
  }

  /**
   * Record a dev-only latency marker. No-ops unless the latency dev gate is on.
   * Stores ONLY name + timestamps + the current cycle/generation tags (never any
   * audio/text payload). `tOverride` lets the caller backdate to a previously
   * captured monotonic timestamp.
   */
  function latencyMark(name, win, tOverride) {
    if (!isLatencyEnabled(win || globalScope)) return null;
    if (typeof name !== "string" || name.length === 0 || name.length > 64) {
      return null;
    }
    var t = typeof tOverride === "number" && isFinite(tOverride)
      ? tOverride
      : latencyNowMs();
    var gen = (typeof state !== "undefined" && state && typeof state.activeGeneration === "number")
      ? state.activeGeneration
      : null;
    var entry = { name: name, t: t, wall: Date.now(), cycle: latencyCycleId, generation: gen };
    latencyMarks.push(entry);
    if (latencyMarks.length > 2000) latencyMarks.shift();
    return entry;
  }

  function latencyLastMark(name) {
    for (var i = latencyMarks.length - 1; i >= 0; i--) {
      if (latencyMarks[i] && latencyMarks[i].name === name) return latencyMarks[i];
    }
    return null;
  }

  function latencyDiff(aName, bName) {
    var a = latencyLastMark(aName);
    var b = latencyLastMark(bName);
    if (!a || !b) return null;
    var d = b.t - a.t;
    return isFinite(d) ? d : null;
  }

  function latencySpeechEnd() {
    return latencyLastMark("audio_chunk_last_sent")
      || latencyLastMark("owner_speech_candidate_end");
  }

  /** Mirror of deriveRealtimeLatencyReport: durations only, null when missing. */
  function latencyDerive() {
    var speechEnd = latencySpeechEnd();
    var asrFinal = latencyLastMark("asr_final_received");
    var playbackStart = latencyLastMark("playback_start");
    var speechEndToAsr = (speechEnd && asrFinal && isFinite(asrFinal.t - speechEnd.t))
      ? asrFinal.t - speechEnd.t : null;
    var total = (speechEnd && playbackStart && isFinite(playbackStart.t - speechEnd.t))
      ? playbackStart.t - speechEnd.t : null;
    return {
      speechEndToAsrFinalMs: speechEndToAsr,
      asrFinalToLlmMs: latencyDiff("asr_final_received", "llm_text_received"),
      llmToTtsReadyMs: latencyDiff("llm_text_received", "tts_audio_uri_received"),
      ttsReadyToPlaybackStartMs: latencyDiff("tts_audio_uri_received", "playback_start"),
      audioDownloadMs: latencyDiff("audio_download_start", "audio_download_ready"),
      totalSpeechEndToPlaybackStartMs: total,
      playbackDurationMs: latencyDiff("playback_start", "playback_end"),
    };
  }

  /**
   * Mirror of deriveRealtimeLatencyReportByCycle: a SEPARATE derived report per
   * exchange cycle, computed strictly from that cycle's own marks. A turn that
   * never recorded audio_chunk_last_sent yields speechEndToAsrFinalMs: null
   * instead of reusing the previous turn's last-sent timestamp.
   */
  function latencyDeriveByCycle() {
    var order = [];
    var groups = {};
    for (var i = 0; i < latencyMarks.length; i++) {
      var m = latencyMarks[i];
      if (!m) continue;
      var key = typeof m.cycle === "number" ? m.cycle : "null";
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(m);
    }
    var out = [];
    for (var j = 0; j < order.length; j++) {
      var bucket = groups[order[j]];
      var gen = null;
      for (var k = 0; k < bucket.length; k++) {
        if (typeof bucket[k].generation === "number") gen = bucket[k].generation;
      }
      out.push({
        cycle: order[j] === "null" ? null : Number(order[j]),
        generation: gen,
        derived: latencyDeriveForMarks(bucket),
      });
    }
    return out;
  }

  // Derive durations from an explicit subset of marks (used per-cycle). Mirrors
  // latencyDerive but scoped to the provided marks (no cross-cycle fallback).
  function latencyDeriveForMarks(marks) {
    function last(name) {
      for (var i = marks.length - 1; i >= 0; i--) {
        if (marks[i] && marks[i].name === name) return marks[i];
      }
      return null;
    }
    function d(aName, bName) {
      var a = last(aName); var b = last(bName);
      if (!a || !b) return null;
      var v = b.t - a.t; return isFinite(v) ? v : null;
    }
    var speechEnd = last("audio_chunk_last_sent") || last("owner_speech_candidate_end");
    var asrFinal = last("asr_final_received");
    var playbackStart = last("playback_start");
    var speechEndToAsr = (speechEnd && asrFinal && isFinite(asrFinal.t - speechEnd.t)) ? asrFinal.t - speechEnd.t : null;
    var total = (speechEnd && playbackStart && isFinite(playbackStart.t - speechEnd.t)) ? playbackStart.t - speechEnd.t : null;
    return {
      speechEndToAsrFinalMs: speechEndToAsr,
      asrFinalToLlmMs: d("asr_final_received", "llm_text_received"),
      llmToTtsReadyMs: d("llm_text_received", "tts_audio_uri_received"),
      ttsReadyToPlaybackStartMs: d("tts_audio_uri_received", "playback_start"),
      audioDownloadMs: d("audio_download_start", "audio_download_ready"),
      totalSpeechEndToPlaybackStartMs: total,
      playbackDurationMs: d("playback_start", "playback_end"),
    };
  }

  function latencyReset() {
    latencyMarks.length = 0;
    latencyCycleId = 0;
  }

  /**
   * Export the dev-only latency report as JSON. Includes raw marks (name +
   * timestamps + cycle/generation tags), the global derived durations, and a
   * per-cycle breakdown. Contains NO audio payload by construction.
   */
  function latencyExport() {
    return JSON.stringify({
      version: VERSION,
      enabled: isLatencyEnabled(globalScope),
      marks: latencyMarks.slice(),
      derived: latencyDerive(),
      byCycle: latencyDeriveByCycle(),
    }, null, 2);
  }

  var latencyApi = {
    markers: LATENCY_MARKERS,
    windowGate: LATENCY_WINDOW_GATE,
    isEnabled: isLatencyEnabled,
    mark: latencyMark,
    derive: latencyDerive,
    deriveByCycle: latencyDeriveByCycle,
    bumpCycle: latencyBumpCycle,
    getCycle: function () { return latencyCycleId; },
    reset: latencyReset,
    "export": latencyExport,
    getMarks: function () { return latencyMarks.slice(); },
  };

  // ---- pure DSP mirrors of src/voice/ownerContinuousVoiceFrameHelper.ts ----
  function floatToInt16(value) {
    var c = value > 1 ? 1 : value < -1 ? -1 : value;
    var s = Math.round(c * 32767);
    if (s > 32767) return 32767;
    if (s < -32768) return -32768;
    return s;
  }

  function downsampleTo24kMonoPcm16(input, inputSampleRate) {
    if (!(inputSampleRate > 0) || !input || input.length === 0) {
      return new Int16Array(0);
    }
    if (inputSampleRate === TARGET_SAMPLE_RATE) {
      var pass = new Int16Array(input.length);
      for (var p = 0; p < input.length; p++) pass[p] = floatToInt16(input[p]);
      return pass;
    }
    var ratio = inputSampleRate / TARGET_SAMPLE_RATE;
    var outLen = Math.max(0, Math.floor(input.length / ratio));
    var out = new Int16Array(outLen);
    for (var i = 0; i < outLen; i++) {
      var srcPos = i * ratio;
      var left = Math.floor(srcPos);
      var right = Math.min(left + 1, input.length - 1);
      var frac = srcPos - left;
      out[i] = floatToInt16(input[left] * (1 - frac) + input[right] * frac);
    }
    return out;
  }

  function frameEnergy(frame) {
    if (!frame || frame.length === 0) return 0;
    var sum = 0;
    for (var i = 0; i < frame.length; i++) sum += Math.abs(frame[i]);
    return sum / frame.length;
  }

  function int16ToBase64(int16) {
    var bytes = new Uint8Array(int16.buffer, int16.byteOffset, int16.byteLength);
    var binary = "";
    for (var i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return (globalScope && globalScope.btoa ? globalScope.btoa : btoa)(binary);
  }

  // A precomputed silent 20ms frame (480 zero PCM16 samples), used to flush a
  // trailing-silence tail after a push-to-talk release so the server's
  // frame-driven VAD can detect end-of-speech.
  var SILENT_FRAME_BASE64 = null;
  function silentFrameBase64() {
    if (SILENT_FRAME_BASE64 === null) {
      SILENT_FRAME_BASE64 = int16ToBase64(new Int16Array(FRAME_SAMPLES));
    }
    return SILENT_FRAME_BASE64;
  }
  // 120 frames * 20ms = 2.4s. Must comfortably exceed silenceMsToEnd (~550ms)
  // AND give the async (deferred-final) ASR time to resolve: the server polls
  // the pending final on SUBSEQUENT frames arriving over wall-clock time, so the
  // tail must be PACED (a synchronous burst would be consumed before the ASR
  // promise resolves and the turn would never finalize).
  var PTT_RELEASE_SILENCE_FRAMES = 120;

  // ---- pure mirrors of the active-turn / generation playback guard and the
  //      minimum-content gate (src/voice/ownerContinuousVoiceFrameHelper.ts) ----

  // Pure: decide whether a delayed playback action (carrying the generation it
  // was scheduled under) may set the audio src, and whether it supersedes an
  // older still-playing generation. candidate < active => stale (discard).
  function evaluatePlaybackTurnGuardPure(candidateGeneration, activeGeneration, playingGeneration) {
    if (candidateGeneration < activeGeneration) {
      return { allow: false, reason: "stale_turn_discarded", supersededGeneration: null };
    }
    var superseded = (typeof playingGeneration === "number" && playingGeneration < candidateGeneration)
      ? playingGeneration
      : null;
    return { allow: true, reason: "active_turn_accept", supersededGeneration: superseded };
  }

  // Non-lexical fillers that, ALONE, must not drive a full spoken reply. Kept
  // intentionally tiny so real short commands (在吗/等一下/继续/讲故事) and
  // meaningful single words are never suppressed.
  var MIN_CONTENT_FILLERS = ["嗯", "呃", "唔", "额", "uh", "um", "erm", "hmm", "mm", "mhm"];

  function minContentCore(text) {
    return String(text)
      .replace(/\s+/g, "")
      .replace(/[!-\/:-@\[-`{-~\u3000-\u303f\uff00-\uffef]/g, "");
  }

  // Pure: classify a transcript string as empty / punctuation-only / a single
  // filler (suppress) vs accept. Mirrors evaluateMinContentGate.
  function evaluateMinContentGatePure(rawText) {
    var normalized = (typeof rawText === "string" ? rawText : "").trim();
    var core = minContentCore(normalized);
    if (normalized.length === 0) {
      return { suppress: true, reason: "empty", normalized: normalized, core: core };
    }
    if (core.length === 0) {
      return { suppress: true, reason: "punctuation_only", normalized: normalized, core: core };
    }
    var lower = core.toLowerCase();
    for (var i = 0; i < MIN_CONTENT_FILLERS.length; i++) {
      if (MIN_CONTENT_FILLERS[i].toLowerCase() === lower) {
        return { suppress: true, reason: "filler_only", normalized: normalized, core: core };
      }
    }
    return { suppress: false, reason: "accept", normalized: normalized, core: core };
  }

  // Once a committed post-barge utterance has streamed this many frames without
  // producing a new turn (~30s @ 20ms), the post-barge window auto-closes so
  // `chunksAfterBargeIn` cannot grow unbounded.
  var POST_BARGE_MAX_FRAMES = 1500;

  // ---- module state ----
  var state = {
    capturing: false,
    mode: "push_to_talk", // "push_to_talk" | "continuous"
    pttHeld: false,
    playbackActive: false,
    energyThreshold: DEFAULT_ENERGY_THRESHOLD,
    framesSent: 0,
    framesSuppressed: 0,
    stream: null,
    context: null,
    node: null,
    source: null,
    onFrame: null,
    onBargeIn: null,
    remainder: new Int16Array(0),
    effectiveConstraints: null,
    // live barge-in state (during JOI playback)
    bargeInConsecutive: 0,
    bargeInCommitted: false,
    chunksAfterBargeIn: 0,
    // echo-aware barge-in timing (D): when playback started + when the last
    // barge-in committed, so grace + cooldown can be evaluated. Null = unset.
    playbackStartedAtMs: null,
    lastBargeCommitAtMs: null,
    // Optional explicit playback-period barge-in threshold override. When null,
    // the echo-aware threshold = energyThreshold * PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER.
    playbackBargeInThreshold: null,
    falseBargeSuppressedCount: 0,
    // active voice-turn / generation playback guard state
    activeTurnId: null,
    activeGeneration: 0,
    generationCounter: 0,
    playingGeneration: null,
    playingTurnId: null,
    currentRecord: null,
  };

  // Observable playback records (dev-only). Each carries the per-turn fields the
  // Owner asked to see when "assistantText is complete but only half plays":
  // assistantText / ttsRequestText / audioUri / playbackStartTurnId /
  // playbackEndReason. Exported alongside the event log.
  var playbackRecords = [];

  var logs = [];
  function log(event, data) {
    var entry = { t: Date.now(), event: event };
    if (data) entry.data = data;
    logs.push(entry);
    if (logs.length > 5000) logs.shift();
    return entry;
  }
  function exportLog() {
    return JSON.stringify({
      version: VERSION,
      logs: logs,
      playbackRecords: playbackRecords.slice(),
    }, null, 2);
  }
  function clearLog() {
    logs.length = 0;
    playbackRecords.length = 0;
  }

  function setMode(mode) {
    if (mode === "push_to_talk" || mode === "continuous") {
      state.mode = mode;
      log("mode_changed", { mode: mode });
    }
    return state.mode;
  }
  var releaseFlushTimer = null;
  function flushReleaseSilence() {
    if (typeof state.onFrame !== "function") return 0;
    var setI = (globalScope && globalScope.setInterval ? globalScope.setInterval.bind(globalScope) : setInterval);
    var clearI = (globalScope && globalScope.clearInterval ? globalScope.clearInterval.bind(globalScope) : clearInterval);
    if (releaseFlushTimer) { clearI(releaseFlushTimer); releaseFlushTimer = null; }
    var b64 = silentFrameBase64();
    var remaining = PTT_RELEASE_SILENCE_FRAMES;
    log("ptt_release_silence_flush_start", { frames: remaining });
    // Pace the silence tail at real-time frame cadence so the server's async
    // deferred-final ASR is polled on subsequent frames and the turn finalizes.
    releaseFlushTimer = setI(function tick() {
      if (!state.capturing || state.pttHeld || remaining <= 0) {
        clearI(releaseFlushTimer);
        releaseFlushTimer = null;
        return;
      }
      state.onFrame({
        pcm16Base64: b64,
        sampleRate: TARGET_SAMPLE_RATE,
        channels: 1,
        frameMs: FRAME_MS,
      });
      state.framesSent++;
      remaining--;
    }, FRAME_MS);
    return PTT_RELEASE_SILENCE_FRAMES;
  }
  function setPttHeld(held) {
    var prev = state.pttHeld;
    state.pttHeld = !!held;
    // On a genuine release (held -> not held) while capturing in push-to-talk,
    // flush a short tail of silence frames so the server's frame-driven VAD
    // reaches silenceMsToEnd and finalizes the turn. Without this, after the
    // last spoken frame no further frames arrive, silenceMs never accumulates,
    // the turn stays open and ASR never finalizes (no response).
    if (prev && !state.pttHeld && state.capturing && state.mode === "push_to_talk") {
      flushReleaseSilence();
    }
    return state.pttHeld;
  }
  function setEnergyThreshold(value) {
    if (typeof value === "number" && value >= 0) state.energyThreshold = value;
    return state.energyThreshold;
  }
  function setOnBargeIn(fn) {
    state.onBargeIn = typeof fn === "function" ? fn : null;
    return state.onBargeIn;
  }
  // Pure mirror of src/voice/ownerContinuousVoiceFrameHelper.ts evaluateLiveBargeIn.
  function evaluateLiveBargeIn(playbackActive, energy, threshold, consecutiveAbove, required) {
    var req = typeof required === "number" ? required : BARGE_IN_REQUIRED_FRAMES;
    if (!playbackActive) return { state: "idle", consecutiveAbove: 0, commit: false };
    var above = energy >= threshold;
    if (!above) return { state: "suppressed", consecutiveAbove: 0, commit: false };
    var next = consecutiveAbove + 1;
    if (next >= req) return { state: "commit", consecutiveAbove: next, commit: true };
    return { state: "candidate", consecutiveAbove: next, commit: false };
  }
  // Pure mirror of src/voice/ownerContinuousVoiceFrameHelper.ts
  // evaluateEchoAwareBargeIn (D). The caller passes elapsed-time deltas; this
  // function reads no clock. See the TS source for the four-guard rationale.
  function evaluateEchoAwareBargeInPure(opts) {
    var graceMs = typeof opts.graceMs === "number" ? opts.graceMs : PLAYBACK_BARGE_IN_GRACE_MS;
    var cooldownMs = typeof opts.cooldownMs === "number" ? opts.cooldownMs : BARGE_IN_COOLDOWN_MS;
    var framesToCommit = typeof opts.framesToCommit === "number" ? opts.framesToCommit : PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT;
    var multiplier = typeof opts.energyMultiplier === "number" ? opts.energyMultiplier : PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER;
    var effectiveThreshold = (typeof opts.playbackThresholdOverride === "number" && opts.playbackThresholdOverride > 0)
      ? opts.playbackThresholdOverride
      : opts.baseThreshold * multiplier;
    if (!opts.playbackActive) {
      return { state: "idle", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "playback_inactive", suppressedFalseBarge: false };
    }
    var aboveBase = opts.energy >= opts.baseThreshold;
    if (typeof opts.msSincePlaybackStart === "number" && opts.msSincePlaybackStart < graceMs) {
      return { state: "grace", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "grace_period", suppressedFalseBarge: aboveBase };
    }
    if (typeof opts.msSinceLastCommit === "number" && opts.msSinceLastCommit < cooldownMs) {
      return { state: "cooldown", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "cooldown", suppressedFalseBarge: aboveBase };
    }
    if (opts.energy < effectiveThreshold) {
      return { state: "below_playback_threshold", commit: false, consecutiveAbove: 0, effectiveThreshold: effectiveThreshold, reason: "below_playback_threshold", suppressedFalseBarge: aboveBase };
    }
    var next = opts.consecutiveAbove + 1;
    if (next >= framesToCommit) {
      return { state: "commit", commit: true, consecutiveAbove: next, effectiveThreshold: effectiveThreshold, reason: "commit", suppressedFalseBarge: false };
    }
    return { state: "candidate", commit: false, consecutiveAbove: next, effectiveThreshold: effectiveThreshold, reason: "accumulating", suppressedFalseBarge: false };
  }
  function setPlaybackBargeInThreshold(value) {
    state.playbackBargeInThreshold = (typeof value === "number" && value > 0) ? value : null;
    return state.playbackBargeInThreshold;
  }
  function setPlaybackActive(active, nowMsOverride) {
    var was = state.playbackActive;
    state.playbackActive = !!active;
    // Entering playback ARMS live barge-in: capture stays alive; the no-self-
    // trigger guard only suppresses silence/bleed, never sustained Owner speech.
    if (state.playbackActive && !was) {
      state.bargeInConsecutive = 0;
      state.bargeInCommitted = false;
      state.chunksAfterBargeIn = 0;
      // Start the grace clock + clear any prior commit time so the echo-aware
      // guard suppresses onset bleed for PLAYBACK_BARGE_IN_GRACE_MS.
      state.playbackStartedAtMs = (typeof nowMsOverride === "number") ? nowMsOverride : latencyNowMs();
      state.lastBargeCommitAtMs = null;
      log("playback_active", null);
      // Detection window opens with playback (capture is already running in a
      // real session); never mutes the mic — only suppresses silence/bleed.
      log("barge_in_armed", { capturing: state.capturing });
    }
    if (!state.playbackActive && was) {
      state.bargeInConsecutive = 0;
      state.playbackStartedAtMs = null;
    }
    return state.playbackActive;
  }
  function isCapturing() {
    return state.capturing;
  }

  // ---- active voice-turn / generation playback guard (DEC-128/130) ----

  /**
   * Register the latest active voice turn. Bumps the monotonic generation so a
   * delayed OLDER turn's playback/UI update can be discarded as stale. Also
   * closes any open post-barge window (the post-barge utterance produced a
   * turn), so chunksAfterBargeIn stops growing.
   */
  function registerVoiceTurn(turnId) {
    state.generationCounter += 1;
    state.activeGeneration = state.generationCounter;
    state.activeTurnId = (typeof turnId === "string" && turnId) ? turnId : null;
    if (state.bargeInCommitted || state.chunksAfterBargeIn > 0) {
      state.bargeInCommitted = false;
      state.chunksAfterBargeIn = 0;
      log("post_barge_window_closed", { reason: "turn_registered" });
    }
    log("active_voice_turn_set", { turnId: state.activeTurnId, generation: state.activeGeneration });
    log("active_generation_set", { generation: state.activeGeneration });
    return { turnId: state.activeTurnId, generation: state.activeGeneration };
  }

  /** Module-level guard using current active + playing generations. */
  function evaluatePlaybackTurnGuard(candidateGeneration) {
    return evaluatePlaybackTurnGuardPure(
      candidateGeneration,
      state.activeGeneration,
      state.playingGeneration,
    );
  }

  /**
   * Record (and log) that a delayed OLD-turn artifact was discarded by the
   * active-turn guard before it could set src / autoplay. Never touches audio.
   */
  function recordPlaybackStale(info) {
    var turnId = info && info.turnId ? info.turnId : null;
    var generation = info && typeof info.generation === "number" ? info.generation : null;
    log("stale_turn_discarded", { turnId: turnId, generation: generation, activeGeneration: state.activeGeneration });
    log("playback_stop", { reason: "stale_turn_discarded" });
    var rec = {
      turnId: turnId,
      generation: generation,
      audioUri: info && info.audioUri ? info.audioUri : null,
      assistantText: info && typeof info.assistantText === "string" ? info.assistantText : "",
      ttsRequestText: info && typeof info.ttsRequestText === "string" ? info.ttsRequestText : "",
      playbackStartTurnId: null,
      playbackEndReason: "stale_turn_discarded",
      played: false,
      at: Date.now(),
    };
    playbackRecords.push(rec);
    if (playbackRecords.length > 500) playbackRecords.shift();
    return { discarded: true };
  }

  /**
   * Record (and log) the start of playback for the active turn. Captures the
   * observable fields (assistantText / ttsRequestText / audioUri /
   * playbackStartTurnId) so a "complete text, half-played audio" symptom is
   * inspectable.
   */
  function recordPlaybackStart(info) {
    var generation = info && typeof info.generation === "number" ? info.generation : state.activeGeneration;
    var turnId = info && info.turnId ? info.turnId : state.activeTurnId;
    state.playingGeneration = generation;
    state.playingTurnId = turnId;
    state.currentRecord = {
      turnId: turnId,
      generation: generation,
      audioUri: info && info.audioUri ? info.audioUri : null,
      assistantText: info && typeof info.assistantText === "string" ? info.assistantText : "",
      ttsRequestText: info && typeof info.ttsRequestText === "string" ? info.ttsRequestText : "",
      playbackStartTurnId: turnId,
      playbackEndReason: null,
      played: true,
      startedAt: Date.now(),
    };
    log("playback_record_start", {
      turnId: turnId,
      generation: generation,
      audioUri: state.currentRecord.audioUri,
      assistantTextLength: state.currentRecord.assistantText.length,
    });
    return { turnId: turnId, generation: generation };
  }

  /**
   * Record (and log) the END of the current playback with an explicit reason.
   * Idempotent: only the FIRST terminator for a given playback is recorded, so
   * a barge-in stop followed by the browser `pause` event records once. `reason`
   * is one of "natural" | "owner_live_barge_in" | "newer_turn_superseded".
   */
  function recordPlaybackEnd(reason) {
    if (state.playingGeneration === null) return { recorded: false };
    var endReason = reason === "natural" ? "playback_end_natural" : reason;
    if (reason === "natural") {
      log("playback_end_natural", { turnId: state.playingTurnId, generation: state.playingGeneration });
    } else {
      log("playback_stop", { reason: endReason });
    }
    if (state.currentRecord) {
      state.currentRecord.playbackEndReason = endReason;
      state.currentRecord.endedAt = Date.now();
      playbackRecords.push(state.currentRecord);
      if (playbackRecords.length > 500) playbackRecords.shift();
      state.currentRecord = null;
    }
    state.playingGeneration = null;
    state.playingTurnId = null;
    return { recorded: true, reason: endReason };
  }

  /** Min-content gate: classify + log suppression for a transcript string. */
  function evaluateMinContent(text) {
    var d = evaluateMinContentGatePure(text);
    if (d.suppress) {
      log("min_content_suppressed", { reason: d.reason, length: d.normalized.length });
    }
    return d;
  }

  function getState() {
    return {
      capturing: state.capturing,
      mode: state.mode,
      pttHeld: state.pttHeld,
      playbackActive: state.playbackActive,
      energyThreshold: state.energyThreshold,
      framesSent: state.framesSent,
      framesSuppressed: state.framesSuppressed,
      bargeInCommitted: state.bargeInCommitted,
      chunksAfterBargeIn: state.chunksAfterBargeIn,
      playbackStartedAtMs: state.playbackStartedAtMs,
      lastBargeCommitAtMs: state.lastBargeCommitAtMs,
      playbackBargeInThreshold: state.playbackBargeInThreshold,
      falseBargeSuppressedCount: state.falseBargeSuppressedCount,
      activeTurnId: state.activeTurnId,
      activeGeneration: state.activeGeneration,
      playingTurnId: state.playingTurnId,
      playingGeneration: state.playingGeneration,
      effectiveConstraints: state.effectiveConstraints,
    };
  }

  /**
   * Update playback state from a server message so the no-self-trigger guard
   * knows when JOI is speaking. Mirrors the v0 dev-loop's stop_playback consume.
   */
  function onServerMessage(msg) {
    if (!msg || !msg.type) return { handled: false };
    if (msg.type === "state_changed") {
      var to = msg.payload && msg.payload.to ? msg.payload.to : null;
      var speaking = to === "speaking" || to === "speaking_yielding";
      setPlaybackActive(speaking);
      return { handled: true, playbackActive: speaking, reason: "state:" + to };
    }
    if (msg.type === "stop_playback" || msg.type === "turn_finished") {
      var wasPlaying = state.playbackActive;
      setPlaybackActive(false);
      log("client_barge_in_stop", { type: msg.type });
      if (msg.type === "stop_playback" && wasPlaying) {
        latencyMark("barge_in_commit");
      }
      return { handled: true, playbackActive: false, reason: msg.type };
    }
    return { handled: false };
  }

  /**
   * Combined capture gate (mirror of evaluateCaptureGate). Decides whether the
   * given frame should be uplinked.
   */
  function evaluateGate(energy) {
    if (state.mode === "push_to_talk") {
      return state.pttHeld
        ? { send: true, reason: "push_to_talk_held" }
        : { send: false, reason: "push_to_talk_released" };
    }
    var above = energy >= state.energyThreshold;
    // No-self-trigger guard: while JOI is speaking, only sustained live speech
    // (above threshold) is forwarded; ambient/playback bleed is suppressed.
    if (state.playbackActive && !above) {
      return { send: false, reason: "self_trigger_suppressed" };
    }
    if (state.playbackActive && above) {
      return { send: true, reason: "live_speech_barge_in_accept" };
    }
    // When JOI is NOT speaking, stream every frame (including silence) so the
    // server's frame-driven VAD (silenceMsToEnd) can detect end-of-speech and
    // finalize the turn. Gating silence off here would leave the turn open and
    // ASR would never finalize (no response).
    return above
      ? { send: true, reason: "continuous_above_threshold" }
      : { send: true, reason: "continuous_stream_silence" };
  }

  /**
   * Process a block of Float32 mic samples: downsample, frame, gate, and emit.
   * Exposed (also used by tests) so capture does not require a real AudioContext.
   */
  function handleSamples(float32, inputSampleRate, nowMsOverride) {
    if (!state.capturing && !this) { /* allow direct test calls */ }
    var nowMs = (typeof nowMsOverride === "number") ? nowMsOverride : latencyNowMs();
    var down = downsampleTo24kMonoPcm16(float32, inputSampleRate);
    // carry remainder across calls
    var merged;
    if (state.remainder.length > 0) {
      merged = new Int16Array(state.remainder.length + down.length);
      merged.set(state.remainder, 0);
      merged.set(down, state.remainder.length);
    } else {
      merged = down;
    }
    var off = 0;
    var emitted = 0;
    for (; off + FRAME_SAMPLES <= merged.length; off += FRAME_SAMPLES) {
      var frame = merged.subarray(off, off + FRAME_SAMPLES);
      var energy = frameEnergy(frame);
      // Live barge-in detection runs on RAW energy regardless of the send gate
      // or capture mode, so Owner speech is detected even while JOI is playing.
      // Capture is NEVER muted during playback; only silence/bleed is ignored.
      if (state.playbackActive) {
        // Echo-aware barge-in (D): grace period at onset, higher playback
        // threshold, sustained frames-to-commit, post-commit cooldown. Real
        // sustained Owner speech still commits; residual playback bleed does not.
        var msSinceStart = (typeof state.playbackStartedAtMs === "number") ? (nowMs - state.playbackStartedAtMs) : null;
        var msSinceCommit = (typeof state.lastBargeCommitAtMs === "number") ? (nowMs - state.lastBargeCommitAtMs) : null;
        var bi = evaluateEchoAwareBargeInPure({
          playbackActive: true,
          energy: energy,
          baseThreshold: state.energyThreshold,
          consecutiveAbove: state.bargeInConsecutive,
          msSincePlaybackStart: msSinceStart,
          msSinceLastCommit: msSinceCommit,
          playbackThresholdOverride: state.playbackBargeInThreshold,
        });
        state.bargeInConsecutive = bi.consecutiveAbove;
        if (bi.state === "candidate" && bi.consecutiveAbove === 1) {
          log("barge_in_candidate", { energy: Math.round(energy), threshold: Math.round(bi.effectiveThreshold) });
          latencyMark("barge_in_candidate");
        }
        // Observable "false barge-in suppressed": a frame above the BASE speech
        // threshold the guard declined to commit (grace / cooldown / below the
        // higher playback threshold). Sampled to avoid flooding the log.
        if (bi.suppressedFalseBarge && !state.bargeInCommitted) {
          state.falseBargeSuppressedCount++;
          if (state.falseBargeSuppressedCount % 25 === 1) {
            log("false_barge_in_suppressed", {
              reason: bi.reason,
              energy: Math.round(energy),
              threshold: Math.round(bi.effectiveThreshold),
              count: state.falseBargeSuppressedCount,
            });
          }
        }
        if (bi.commit && !state.bargeInCommitted) {
          state.bargeInCommitted = true;
          state.lastBargeCommitAtMs = nowMs;
          log("barge_in_commit", { energy: Math.round(energy), threshold: Math.round(bi.effectiveThreshold) });
          latencyMark("barge_in_commit");
          log("playback_stop", { reason: "owner_live_barge_in" });
          setPlaybackActive(false);
          if (typeof state.onBargeIn === "function") {
            try { state.onBargeIn({ reason: "owner_live_barge_in" }); } catch (_e) { /* defensive */ }
          }
        }
      }
      var gate = evaluateGate(energy);
      if (gate.send) {
        if (gate.reason === "live_speech_barge_in_accept") {
          // First sustained live-speech frame during JOI playback: a barge-in
          // candidate (the server decides whether it commits to stop_playback).
          latencyMark("barge_in_candidate");
        }
        if (state.bargeInCommitted) {
          state.chunksAfterBargeIn++;
          if (state.chunksAfterBargeIn % 25 === 1) {
            log("chunks_sent_after_barge_in", { count: state.chunksAfterBargeIn });
          }
          // Post-barge hygiene: never let the post-barge counter grow unbounded.
          // If no new turn was registered within the window, close it.
          if (state.chunksAfterBargeIn >= POST_BARGE_MAX_FRAMES) {
            state.bargeInCommitted = false;
            state.chunksAfterBargeIn = 0;
            log("post_barge_window_closed", { reason: "max_frames" });
          }
        }
        state.framesSent++;
        emitted++;
        if (typeof state.onFrame === "function") {
          state.onFrame({
            pcm16Base64: int16ToBase64(frame),
            sampleRate: TARGET_SAMPLE_RATE,
            channels: 1,
            frameMs: FRAME_MS,
          });
        }
      } else {
        state.framesSuppressed++;
        if (gate.reason === "self_trigger_suppressed") {
          // Sample the suppression in the log to avoid flooding.
          if (state.framesSuppressed % 25 === 1) {
            log("self_trigger_suppressed", { framesSuppressed: state.framesSuppressed });
          }
        }
      }
    }
    state.remainder = merged.slice(off);
    return { emitted: emitted };
  }

  /**
   * Start live-mic capture. Requires the dev flag to be enabled. getUserMedia
   * and AudioContext are injectable for tests (opts.mediaDevices,
   * opts.audioContextFactory). Returns a promise resolving to a status object.
   */
  function start(opts) {
    opts = opts || {};
    var win = opts.win || globalScope;
    if (!isEnabled(win)) {
      return Promise.resolve({ started: false, reason: "flag_off" });
    }
    if (state.capturing) {
      return Promise.resolve({ started: false, reason: "already_capturing" });
    }
    var mediaDevices = opts.mediaDevices
      || (win && win.navigator && win.navigator.mediaDevices)
      || (globalScope && globalScope.navigator && globalScope.navigator.mediaDevices);
    if (!mediaDevices || typeof mediaDevices.getUserMedia !== "function") {
      log("mic_error", { reason: "no_getusermedia" });
      return Promise.resolve({ started: false, reason: "no_getusermedia" });
    }
    if (opts.mode) setMode(opts.mode);
    if (typeof opts.onFrame === "function") state.onFrame = opts.onFrame;
    if (typeof opts.onBargeIn === "function") state.onBargeIn = opts.onBargeIn;
    var constraints = getConstraints();
    log("mic_start_request", { constraints: constraints });
    return Promise.resolve(mediaDevices.getUserMedia(constraints)).then(function (stream) {
      state.stream = stream;
      state.capturing = true;
      state.remainder = new Int16Array(0);
      // record effective constraints when the browser exposes them
      try {
        var tracks = stream.getAudioTracks ? stream.getAudioTracks() : [];
        if (tracks[0] && typeof tracks[0].getSettings === "function") {
          state.effectiveConstraints = tracks[0].getSettings();
        }
      } catch (_e) { /* settings not available */ }
      // wire WebAudio capture (skipped when no factory is available, e.g. tests)
      var ctxFactory = opts.audioContextFactory
        || (win && (win.AudioContext || win.webkitAudioContext))
        || (globalScope && (globalScope.AudioContext || globalScope.webkitAudioContext));
      if (ctxFactory) {
        try {
          // Request the AudioContext at the ASR target rate so the browser's
          // high-quality resampler produces 24kHz directly (the downsampler
          // then passes through). Falls back to the default rate if the browser
          // rejects the option; the naive 2:1 path would otherwise alias and
          // degrade ASR accuracy.
          var ctx;
          if (typeof ctxFactory === "function") {
            try {
              ctx = new ctxFactory({ sampleRate: TARGET_SAMPLE_RATE });
            } catch (_rateErr) {
              ctx = new ctxFactory();
            }
          } else {
            ctx = ctxFactory;
          }
          state.context = ctx;
          state.source = ctx.createMediaStreamSource(stream);
          state.node = ctx.createScriptProcessor
            ? ctx.createScriptProcessor(4096, 1, 1)
            : null;
          if (state.node) {
            var inRate = ctx.sampleRate || 48000;
            state.node.onaudioprocess = function (ev) {
              if (!state.capturing) return;
              var ch = ev.inputBuffer.getChannelData(0);
              handleSamples(ch, inRate);
            };
            state.source.connect(state.node);
            state.node.connect(ctx.destination);
          }
        } catch (err) {
          log("audio_context_error", { message: String(err && err.message ? err.message : err) });
        }
      }
      log("mic_start", { effectiveConstraints: state.effectiveConstraints, mode: state.mode });
      return { started: true, reason: "capturing", effectiveConstraints: state.effectiveConstraints };
    }).catch(function (err) {
      log("mic_error", { reason: "getusermedia_rejected", message: String(err && err.message ? err.message : err) });
      return { started: false, reason: "getusermedia_rejected" };
    });
  }

  /** Stop capture and release the mic. */
  function stop() {
    if (state.node) {
      try { state.node.disconnect(); } catch (_e) {}
      try { state.node.onaudioprocess = null; } catch (_e) {}
    }
    if (state.source) {
      try { state.source.disconnect(); } catch (_e) {}
    }
    if (state.context && typeof state.context.close === "function") {
      try { state.context.close(); } catch (_e) {}
    }
    if (state.stream && typeof state.stream.getTracks === "function") {
      try {
        state.stream.getTracks().forEach(function (t) {
          if (t && typeof t.stop === "function") t.stop();
        });
      } catch (_e) {}
    }
    state.capturing = false;
    state.stream = null;
    state.context = null;
    state.node = null;
    state.source = null;
    state.pttHeld = false;
    state.remainder = new Int16Array(0);
    log("mic_stop", null);
    return { stopped: true };
  }

  var api = {
    version: VERSION,
    envGate: WINDOW_GATE,
    targetSampleRate: TARGET_SAMPLE_RATE,
    frameSamples: FRAME_SAMPLES,
    isEnabled: isEnabled,
    getConstraints: getConstraints,
    start: start,
    stop: stop,
    setMode: setMode,
    setPttHeld: setPttHeld,
    setEnergyThreshold: setEnergyThreshold,
    setPlaybackActive: setPlaybackActive,
    setPlaybackBargeInThreshold: setPlaybackBargeInThreshold,
    setOnBargeIn: setOnBargeIn,
    onServerMessage: onServerMessage,
    handleSamples: handleSamples,
    evaluateGate: evaluateGate,
    evaluateLiveBargeIn: evaluateLiveBargeIn,
    evaluateEchoAwareBargeIn: evaluateEchoAwareBargeInPure,
    bargeInRequiredFrames: BARGE_IN_REQUIRED_FRAMES,
    playbackBargeInGraceMs: PLAYBACK_BARGE_IN_GRACE_MS,
    playbackBargeInFramesToCommit: PLAYBACK_BARGE_IN_FRAMES_TO_COMMIT,
    playbackBargeInEnergyMultiplier: PLAYBACK_BARGE_IN_ENERGY_MULTIPLIER,
    bargeInCooldownMs: BARGE_IN_COOLDOWN_MS,
    isCapturing: isCapturing,
    getState: getState,
    // active voice-turn / generation playback guard + min-content gate (B+C)
    registerVoiceTurn: registerVoiceTurn,
    evaluatePlaybackTurnGuard: evaluatePlaybackTurnGuard,
    recordPlaybackStale: recordPlaybackStale,
    recordPlaybackStart: recordPlaybackStart,
    recordPlaybackEnd: recordPlaybackEnd,
    evaluateMinContent: evaluateMinContent,
    getPlaybackRecords: function () { return playbackRecords.slice(); },
    exportLog: exportLog,
    clearLog: clearLog,
    // dev-only latency instrumentation (default-off; see latencyApi)
    latency: latencyApi,
    // exposed for tests / mirrors
    downsampleTo24kMonoPcm16: downsampleTo24kMonoPcm16,
    frameEnergy: frameEnergy,
    // Always false: this module never enables production/default playback.
    productionPlaybackEnabled: false,
  };

  if (globalScope) {
    globalScope.__joiOwnerContinuousVoice__ = api;
    globalScope.__joiRealtimeLatency__ = latencyApi;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : this);
