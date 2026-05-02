/**
 * AvatarRuntimeController unit tests
 *
 * Covers:
 * - All 10 behavior states → expression/gesture/gaze mapping
 * - Safety override priority (safety mode overrides state defaults)
 * - Emotion override via avatarIntent
 * - LocalFeedback override (cover actions in thinking state)
 * - AvatarControlPacket gesture override
 * - speaking flag derivation from playback state
 */

import { describe, it, expect, beforeEach } from "vitest";
import { AvatarRuntimeController } from "../../src/avatar/runtime.js";
import { PHASE1_PRESETS } from "../../src/config/phase1.js";
import type {
  AvatarIntent,
  AvatarControlPacket,
  DuplexStateSnapshot,
  LocalFeedback,
  SafetyFallbackState,
  SpeechPlaybackState,
  DuplexStateName,
} from "../../src/types.js";

// ── Fixtures ─────────────────────────────────────────────

function makeDuplex(state: DuplexStateName, overrides: Partial<DuplexStateSnapshot> = {}): DuplexStateSnapshot {
  return {
    state,
    timestamp_ms: Date.now(),
    confidence: 0.9,
    allow_tts_output: true,
    allow_full_response: true,
    fallback_active: false,
    ...overrides,
  };
}

const PLAYBACK_IDLE: SpeechPlaybackState = { state: "idle", currentTurnId: undefined };
const PLAYBACK_PLAYING: SpeechPlaybackState = { state: "playing", currentTurnId: "t1" };
const PLAYBACK_STARTING: SpeechPlaybackState = { state: "starting", currentTurnId: "t1" };

const SAFETY_NORMAL: SafetyFallbackState = {
  schema_version: "1.0",
  timestamp_ms: Date.now(),
  confidence: 0.98,
  session_id: "s1",
  safety_mode: "normal",
  risk_flag: "none",
  duplex_permission: "full",
  fallback_level: "level_0",
  avatar_restriction_level: "none",
  reason: "normal",
};

function makeSafety(overrides: Partial<SafetyFallbackState> = {}): SafetyFallbackState {
  return { ...SAFETY_NORMAL, ...overrides };
}

function makeIntent(overrides: Partial<AvatarIntent> = {}): AvatarIntent {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.85,
    session_id: "s1",
    gaze_mode: "speaking_engage",
    expression_preset: "gentle_warmth",
    gesture_preset: "speaking_micro_motion",
    delivery_style: "warm",
    ...overrides,
  };
}

describe("AvatarRuntimeController", () => {
  let ctrl: AvatarRuntimeController;

  beforeEach(() => {
    ctrl = new AvatarRuntimeController("dev", PHASE1_PRESETS.dev, "s1");
  });

  // ── 10 Behavior States ─────────────────────────────────

  describe("behavior state mapping", () => {
    it("listening → listening_focus + soft_attention + listen_hold", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("listening"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("listening_focus");
      expect(snap.expression_preset).toBe("soft_attention");
      expect(snap.gesture_preset).toBe("listen_hold");
      expect(snap.notes).toContain("listening_presence");
    });

    it("thinking → listening_focus + soft_attention + listen_hold", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("thinking"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("listening_focus");
      expect(snap.expression_preset).toBe("soft_attention");
      expect(snap.gesture_preset).toBe("listen_hold");
      expect(snap.notes).toContain("thinking_processing");
    });

    it("speaking → speaking_engage + gentle_warmth + speaking_micro_motion", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("speaking"), playback: PLAYBACK_PLAYING, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("speaking_engage");
      expect(snap.expression_preset).toBe("gentle_warmth");
      expect(snap.gesture_preset).toBe("speaking_micro_motion");
      expect(snap.speaking).toBe(true);
      expect(snap.notes).toContain("speaking_response");
    });

    it("speaking_yielding → yield_soft_retreat + tentative_pause + gentle_reset", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("speaking_yielding"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("yield_soft_retreat");
      expect(snap.expression_preset).toBe("tentative_pause");
      expect(snap.gesture_preset).toBe("gentle_reset");
      expect(snap.notes).toContain("speaking_yielding");
    });

    it("backchannel → listening_focus + gentle_warmth", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("backchannel"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("listening_focus");
      expect(snap.expression_preset).toBe("gentle_warmth");
      expect(snap.notes).toContain("backchannel_brief");
    });

    it("yield → yield_soft_retreat + yield_listening_reset + gentle_reset", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("yield"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("yield_soft_retreat");
      expect(snap.expression_preset).toBe("yield_listening_reset");
      expect(snap.gesture_preset).toBe("gentle_reset");
      expect(snap.notes).toContain("yield_listening_reset");
    });

    it("fallback → fallback_safe_gaze + yield_listening_reset + none", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("fallback"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("fallback_safe_gaze");
      expect(snap.expression_preset).toBe("yield_listening_reset");
      expect(snap.gesture_preset).toBe("none");
      expect(snap.notes).toContain("fallback_safe_mode");
    });

    it("interrupted → yield_soft_retreat + tentative_pause + gentle_reset", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("interrupted"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("yield_soft_retreat");
      expect(snap.expression_preset).toBe("tentative_pause");
      expect(snap.gesture_preset).toBe("gentle_reset");
      expect(snap.notes).toContain("interrupted_yield");
    });

    it("recovering → listening_focus + gentle_warmth + soft_nod", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("recovering"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("listening_focus");
      expect(snap.expression_preset).toBe("gentle_warmth");
      expect(snap.gesture_preset).toBe("soft_nod");
      expect(snap.notes).toContain("recovering_continuity");
    });

    it("silent_presence → falls into else branch (listening_presence)", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("silent_presence"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.gaze_mode).toBe("neutral_hold");
      expect(snap.expression_preset).toBe("soft_attention");
      expect(snap.gesture_preset).toBe("listen_hold");
      expect(snap.notes).toContain("listening_presence");
    });
  });

  // ── Safety Override Priority ───────────────────────────

  describe("safety override", () => {
    it("non-normal safety overrides gaze to fallback_safe_gaze", () => {
      const safety = makeSafety({ safety_mode: "restricted", risk_flag: "self_harm" });
      const snap = ctrl.apply({ duplex: makeDuplex("speaking"), playback: PLAYBACK_PLAYING, safety });
      expect(snap.gaze_mode).toBe("fallback_safe_gaze");
      expect(snap.notes).toContain("safety=self_harm");
    });

    it("minimal avatar cap → yield_listening_reset expression + none gesture", () => {
      const safety = makeSafety({
        safety_mode: "restricted",
        risk_flag: "suicide",
        duplex_permission: "reduced",
      });
      const snap = ctrl.apply({ duplex: makeDuplex("listening"), playback: PLAYBACK_IDLE, safety });
      expect(snap.expression_preset).toBe("yield_listening_reset");
      expect(snap.notes.some((n) => n.startsWith("avatar_cap="))).toBe(true);
    });

    it("safety disabled permission suppresses speaking flag", () => {
      const safety = makeSafety({
        safety_mode: "restricted",
        risk_flag: "self_harm",
        duplex_permission: "disabled",
      });
      const snap = ctrl.apply({ duplex: makeDuplex("speaking"), playback: PLAYBACK_PLAYING, safety });
      expect(snap.speaking).toBe(false);
    });
  });

  // ── Emotion Override via AvatarIntent ──────────────────

  describe("emotion override", () => {
    it("avatarIntent overrides speaking expression", () => {
      const intent = makeIntent({ expression_preset: "quiet_concern" });
      const snap = ctrl.apply({
        duplex: makeDuplex("speaking"),
        playback: PLAYBACK_PLAYING,
        safety: SAFETY_NORMAL,
        avatarIntent: intent,
      });
      expect(snap.expression_preset).toBe("quiet_concern");
    });

    it("avatarIntent overrides speaking gesture", () => {
      const intent = makeIntent({ gesture_preset: "soft_nod" });
      const snap = ctrl.apply({
        duplex: makeDuplex("speaking"),
        playback: PLAYBACK_PLAYING,
        safety: SAFETY_NORMAL,
        avatarIntent: intent,
      });
      expect(snap.gesture_preset).toBe("soft_nod");
    });

    it("avatarIntent overrides backchannel expression", () => {
      const intent = makeIntent({ expression_preset: "quiet_concern" });
      const snap = ctrl.apply({
        duplex: makeDuplex("backchannel"),
        playback: PLAYBACK_IDLE,
        safety: SAFETY_NORMAL,
        avatarIntent: intent,
      });
      expect(snap.expression_preset).toBe("quiet_concern");
    });
  });

  // ── LocalFeedback Override (Cover Actions) ─────────────

  describe("localFeedback override", () => {
    it("thinking state: localFeedback gesture overrides default", () => {
      const feedback: LocalFeedback = {
        schema_version: "1.0",
        timestamp_ms: Date.now(),
        confidence: 0.85,
        session_id: "s1",
        trigger: "cover_action",
        avatar_response: "soft_nod",
        gaze_shift: "soft_follow",
        intensity: 0.6,
        expiry_ms: 800,
      };
      const snap = ctrl.apply({
        duplex: makeDuplex("thinking"),
        playback: PLAYBACK_IDLE,
        safety: SAFETY_NORMAL,
        localFeedback: feedback,
      });
      expect(snap.gesture_preset).toBe("soft_nod");
      expect(snap.gaze_mode).toBe("soft_follow");
    });

    it("listening state: localFeedback expression overrides default", () => {
      const feedback: LocalFeedback = {
        schema_version: "1.0",
        timestamp_ms: Date.now(),
        confidence: 0.85,
        session_id: "s1",
        trigger: "speech_started",
        avatar_response: "gentle_warmth",
        gaze_shift: "listening_focus",
        intensity: 0.7,
        expiry_ms: 600,
      };
      const snap = ctrl.apply({
        duplex: makeDuplex("listening"),
        playback: PLAYBACK_IDLE,
        safety: SAFETY_NORMAL,
        localFeedback: feedback,
      });
      expect(snap.expression_preset).toBe("gentle_warmth");
    });

    it("backchannel state: localFeedback soft_nod sets gesture", () => {
      const feedback: LocalFeedback = {
        schema_version: "1.0",
        timestamp_ms: Date.now(),
        confidence: 0.85,
        session_id: "s1",
        trigger: "backchannel",
        avatar_response: "soft_nod",
        gaze_shift: "listening_focus",
        intensity: 0.5,
        expiry_ms: 400,
      };
      const snap = ctrl.apply({
        duplex: makeDuplex("backchannel"),
        playback: PLAYBACK_IDLE,
        safety: SAFETY_NORMAL,
        localFeedback: feedback,
      });
      expect(snap.gesture_preset).toBe("soft_nod");
    });
  });

  // ── AvatarControlPacket Gesture Override ────────────────

  describe("avatarControlPacket override", () => {
    it("control packet gesture overrides state default", () => {
      const packet: AvatarControlPacket = {
        schema_version: "1.0",
        timestamp_ms: Date.now(),
        confidence: 0.82,
        session_id: "s1",
        turn_id: "t1",
        emotion: { valence: 0.3, arousal: 0.2, dominance: 0.1 },
        gesture: { preset: "slight_tilt", intensity: 0.5 },
        visemes: [],
        safety_restricted: false,
      };
      const snap = ctrl.apply({
        duplex: makeDuplex("speaking"),
        playback: PLAYBACK_PLAYING,
        safety: SAFETY_NORMAL,
        avatarControlPacket: packet,
      });
      expect(snap.gesture_preset).toBe("slight_tilt");
    });
  });

  // ── Speaking Flag ──────────────────────────────────────

  describe("speaking flag", () => {
    it("playing playback → speaking = true", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("speaking"), playback: PLAYBACK_PLAYING, safety: SAFETY_NORMAL });
      expect(snap.speaking).toBe(true);
    });

    it("starting playback → speaking = true", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("speaking"), playback: PLAYBACK_STARTING, safety: SAFETY_NORMAL });
      expect(snap.speaking).toBe(true);
    });

    it("idle playback → speaking = false", () => {
      const snap = ctrl.apply({ duplex: makeDuplex("speaking"), playback: PLAYBACK_IDLE, safety: SAFETY_NORMAL });
      expect(snap.speaking).toBe(false);
    });
  });

  // ── Snapshot Persistence ───────────────────────────────

  describe("snapshot persistence", () => {
    it("getSnapshot returns last applied snapshot", () => {
      ctrl.apply({ duplex: makeDuplex("speaking"), playback: PLAYBACK_PLAYING, safety: SAFETY_NORMAL });
      const snap = ctrl.getSnapshot();
      expect(snap.gaze_mode).toBe("speaking_engage");
      expect(snap.expression_preset).toBe("gentle_warmth");
    });

    it("initial snapshot has default values", () => {
      const snap = ctrl.getSnapshot();
      expect(snap.gaze_mode).toBe("neutral_hold");
      expect(snap.expression_preset).toBe("soft_attention");
      expect(snap.gesture_preset).toBe("listen_hold");
      expect(snap.speaking).toBe(false);
    });
  });
});
