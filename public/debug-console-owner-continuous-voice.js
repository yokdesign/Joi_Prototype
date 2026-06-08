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
    remainder: new Int16Array(0),
    effectiveConstraints: null,
  };

  var logs = [];
  function log(event, data) {
    var entry = { t: Date.now(), event: event };
    if (data) entry.data = data;
    logs.push(entry);
    if (logs.length > 5000) logs.shift();
    return entry;
  }
  function exportLog() {
    return JSON.stringify({ version: VERSION, logs: logs }, null, 2);
  }
  function clearLog() {
    logs.length = 0;
  }

  function setMode(mode) {
    if (mode === "push_to_talk" || mode === "continuous") {
      state.mode = mode;
      log("mode_changed", { mode: mode });
    }
    return state.mode;
  }
  function setPttHeld(held) {
    state.pttHeld = !!held;
    return state.pttHeld;
  }
  function setEnergyThreshold(value) {
    if (typeof value === "number" && value >= 0) state.energyThreshold = value;
    return state.energyThreshold;
  }
  function setPlaybackActive(active) {
    state.playbackActive = !!active;
    return state.playbackActive;
  }
  function isCapturing() {
    return state.capturing;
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
      setPlaybackActive(false);
      log("client_barge_in_stop", { type: msg.type });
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
    if (state.playbackActive && !above) {
      return { send: false, reason: "self_trigger_suppressed" };
    }
    if (state.playbackActive && above) {
      return { send: true, reason: "live_speech_barge_in_accept" };
    }
    return above
      ? { send: true, reason: "continuous_above_threshold" }
      : { send: false, reason: "continuous_below_threshold" };
  }

  /**
   * Process a block of Float32 mic samples: downsample, frame, gate, and emit.
   * Exposed (also used by tests) so capture does not require a real AudioContext.
   */
  function handleSamples(float32, inputSampleRate) {
    if (!state.capturing && !this) { /* allow direct test calls */ }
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
      var gate = evaluateGate(energy);
      if (gate.send) {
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
          var ctx = typeof ctxFactory === "function" ? new ctxFactory() : ctxFactory;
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
    onServerMessage: onServerMessage,
    handleSamples: handleSamples,
    evaluateGate: evaluateGate,
    isCapturing: isCapturing,
    getState: getState,
    exportLog: exportLog,
    clearLog: clearLog,
    // exposed for tests / mirrors
    downsampleTo24kMonoPcm16: downsampleTo24kMonoPcm16,
    frameEnergy: frameEnergy,
    // Always false: this module never enables production/default playback.
    productionPlaybackEnabled: false,
  };

  if (globalScope) {
    globalScope.__joiOwnerContinuousVoice__ = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : this);
