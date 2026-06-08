/**
 * Debug Console — Realtime Duplex Dev Loop v0 (dev-only playback controller).
 *
 * Authorized by DEC-127 (Docs/176), planned by Docs/177. This dev-only module
 * adds the two client-side pieces the v0 full-turn loop needs on top of the
 * already-working server pipeline:
 *
 *   1. dev-only autoplay of the existing #turnAudio widget after turn_finished
 *      (only when the dev flag is ON and the loop has been "armed" by a user
 *      gesture, so the browser does not block playback);
 *   2. a stop_playback handler that pauses + resets #turnAudio on barge-in
 *      (the server already emits the ServerMessage "stop_playback" from the
 *      frozen DuplexOrchestrator.handleInterrupt; this only consumes it).
 *
 * Governance invariants (DEC-127):
 * - default OFF: enabled only when ?duplexDevLoopV0=1|true is in the URL or
 *   window.JOI_REALTIME_DUPLEX_DEV_LOOP_V0 === "true". With the flag off, this
 *   module changes nothing (the widget stays manual, no autoplay).
 * - audio rides the existing HTTP /audio/tts-audio route, never the WebSocket
 *   (DEC-119). This module adds no endpoint and no WebSocket schema field.
 * - no production/default runtime playback; no runtime_ready/enabled/
 *   client_visible; no product readiness; no micro-response playback.
 * - no-self-trigger is a structural guarantee: this module never feeds played
 *   audio back into the WebSocket audio_chunk path; it only controls <audio>.
 */
(function initRealtimeDuplexDevLoop(globalScope) {
  "use strict";

  var VERSION = "realtime-duplex-dev-loop-v0-client-v1";
  var ENABLE_QUERY_KEYS = ["duplexDevLoopV0", "duplexdevloopv0"];
  var WINDOW_GATE = "JOI_REALTIME_DUPLEX_DEV_LOOP_V0";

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

  // In-session "armed" state: a user gesture (Arm button / Start) sets this so
  // the browser allows programmatic playback. Default false.
  var armed = false;
  function arm() {
    armed = true;
    return armed;
  }
  function disarm() {
    armed = false;
    return armed;
  }
  function isArmed() {
    return armed;
  }

  /**
   * Decide + perform dev-only autoplay for the Main Voice widget. Returns a
   * decision object (also used by tests). Plays only when enabled AND armed.
   */
  function maybeAutoplay(audio, win) {
    if (!isEnabled(win)) {
      return { played: false, reason: "flag_off" };
    }
    if (!armed) {
      return { played: false, reason: "not_armed" };
    }
    if (!audio || typeof audio.play !== "function") {
      return { played: false, reason: "no_audio_element" };
    }
    try {
      var result = audio.play();
      if (result && typeof result.catch === "function") {
        result.catch(function () {
          /* browser blocked autoplay; widget remains manual */
        });
      }
      return { played: true, reason: "autoplayed" };
    } catch (_err) {
      return { played: false, reason: "play_threw" };
    }
  }

  /** Pause + reset the Main Voice widget (barge-in stop). */
  function stopPlayback(audio) {
    if (!audio) return { stopped: false, reason: "no_audio_element" };
    try {
      if (typeof audio.pause === "function") audio.pause();
      try {
        audio.currentTime = 0;
      } catch (_err) {
        /* currentTime not settable before metadata; ignore */
      }
      return { stopped: true, reason: "stopped" };
    } catch (_err) {
      return { stopped: false, reason: "stop_threw" };
    }
  }

  /**
   * Handle a server message for the dev loop. Only "stop_playback" is acted
   * on (barge-in). Returns a decision object for testing/logging.
   */
  function onServerMessage(msg, ctx) {
    if (!msg || msg.type !== "stop_playback") {
      return { handled: false, reason: "not_stop_playback" };
    }
    var audio = ctx && ctx.audio ? ctx.audio : null;
    var result = stopPlayback(audio);
    return { handled: true, reason: result.reason, stopped: result.stopped };
  }

  var api = {
    version: VERSION,
    envGate: WINDOW_GATE,
    isEnabled: isEnabled,
    arm: arm,
    disarm: disarm,
    isArmed: isArmed,
    maybeAutoplay: maybeAutoplay,
    stopPlayback: stopPlayback,
    onServerMessage: onServerMessage,
    // Always false: this module never enables production/default playback.
    productionPlaybackEnabled: false,
  };

  if (globalScope) {
    globalScope.__joiRealtimeDuplexDevLoop__ = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : this);
