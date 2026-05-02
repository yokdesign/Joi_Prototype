/**
 * animationMapper + lipSync unit tests
 *
 * Covers:
 * - buildAvatarControlPacket normal mode
 * - Safety-restricted mode emotion dampening + gesture restriction
 * - Viseme generation from text
 * - lipSync character-to-viseme mapping
 */

import { describe, it, expect } from "vitest";
import { buildAvatarControlPacket } from "../../src/avatar/animationMapper.js";
import { mapTextToVisemes } from "../../src/avatar/lipSync.js";
import type { AvatarIntent, SafetyFallbackState } from "../../src/types.js";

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

function makeIntent(overrides: Partial<AvatarIntent> = {}): AvatarIntent {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.85,
    session_id: "s1",
    gaze_mode: "speaking_engage",
    expression_preset: "gentle_warmth",
    gesture_preset: "speaking_micro_motion",
    intensity: 0.5,
    safe_mode_cap: "full",
    notes: "",
    ...overrides,
  };
}

describe("buildAvatarControlPacket", () => {
  it("produces valid packet with all required fields", () => {
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent(),
      text: "hello",
      safety: SAFETY_NORMAL,
    });
    expect(pkt.schema_version).toBe("1.0");
    expect(pkt.session_id).toBe("s1");
    expect(pkt.turn_id).toBe("t1");
    expect(pkt.emotion).toBeDefined();
    expect(pkt.face).toBeDefined();
    expect(pkt.gaze).toBeDefined();
    expect(pkt.gesture).toBeDefined();
    expect(pkt.speech).toBeDefined();
    expect(pkt.speech.viseme_stream.length).toBeGreaterThan(0);
  });

  it("normal mode with gentle_warmth preserves positive valence", () => {
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent({ expression_preset: "gentle_warmth" }),
      text: "hello",
      safety: SAFETY_NORMAL,
    });
    expect(pkt.emotion.valence).toBe(0.35);
    expect(pkt.face.smile).toBe(0.24);
  });

  it("normal mode with non-gentle_warmth uses lower valence", () => {
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent({ expression_preset: "soft_attention" }),
      text: "hello",
      safety: SAFETY_NORMAL,
    });
    expect(pkt.emotion.valence).toBe(0.12);
    expect(pkt.face.smile).toBe(0.08);
  });

  it("restricted mode dampens emotion valence to negative", () => {
    const safety: SafetyFallbackState = {
      ...SAFETY_NORMAL,
      safety_mode: "restricted",
      risk_flag: "self_harm",
    };
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent(),
      text: "hello",
      safety,
    });
    expect(pkt.emotion.valence).toBe(-0.05);
    expect(pkt.emotion.arousal).toBe(0.08);
    expect(pkt.face.smile).toBe(0.02);
    expect(pkt.gaze.intensity).toBe(0.3);
  });

  it("restricted mode with minimal cap zeroes gesture", () => {
    const safety: SafetyFallbackState = {
      ...SAFETY_NORMAL,
      safety_mode: "restricted",
      risk_flag: "suicide",
      duplex_permission: "reduced",
    };
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent({ gesture_preset: "speaking_micro_motion" }),
      text: "hello",
      safety,
    });
    // Gesture should be restricted
    expect(pkt.gesture.weight).toBeLessThan(0.15);
  });

  it("quiet_concern expression raises brow_down", () => {
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent({ expression_preset: "quiet_concern" }),
      text: "hello",
      safety: SAFETY_NORMAL,
    });
    expect(pkt.face.brow_down).toBe(0.22);
  });

  it("generates viseme_stream from text", () => {
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent(),
      text: "hello world",
      safety: SAFETY_NORMAL,
    });
    expect(pkt.speech.viseme_stream.length).toBeGreaterThan(0);
  });

  it("empty text produces empty viseme_stream", () => {
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent(),
      text: "",
      safety: SAFETY_NORMAL,
    });
    expect(pkt.speech.viseme_stream).toHaveLength(0);
  });

  it("speech energy scales with text length in normal mode", () => {
    const short = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent(),
      text: "hi",
      safety: SAFETY_NORMAL,
    });
    const long = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent(),
      text: "this is a much longer sentence with many words",
      safety: SAFETY_NORMAL,
    });
    expect(long.speech.energy).toBeGreaterThan(short.speech.energy);
  });

  it("restricted mode caps speech energy", () => {
    const safety: SafetyFallbackState = {
      ...SAFETY_NORMAL,
      safety_mode: "restricted",
      risk_flag: "self_harm",
    };
    const pkt = buildAvatarControlPacket({
      sessionId: "s1",
      turnId: "t1",
      avatarIntent: makeIntent(),
      text: "this is a long sentence that would normally have high energy",
      safety,
    });
    expect(pkt.speech.energy).toBeLessThanOrEqual(0.2);
  });
});

describe("mapTextToVisemes (lipSync)", () => {
  it("maps vowels to AA", () => {
    const v = mapTextToVisemes("aeiou");
    expect(v.every((x) => x === "AA")).toBe(true);
    expect(v).toHaveLength(5);
  });

  it("maps b/p/m to BMP", () => {
    const v = mapTextToVisemes("bpm");
    expect(v.every((x) => x === "BMP")).toBe(true);
  });

  it("maps f/v to FV", () => {
    const v = mapTextToVisemes("fv");
    expect(v.every((x) => x === "FV")).toBe(true);
  });

  it("maps d/t/l/n/r to DT", () => {
    const v = mapTextToVisemes("dtlnr");
    expect(v.every((x) => x === "DT")).toBe(true);
  });

  it("maps k/g/x/h/j/q to K", () => {
    const v = mapTextToVisemes("kgxhjq");
    expect(v.every((x) => x === "K")).toBe(true);
  });

  it("maps s/z/y/c to S", () => {
    const v = mapTextToVisemes("szyc");
    expect(v.every((x) => x === "S")).toBe(true);
  });

  it("maps punctuation to REST", () => {
    const v = mapTextToVisemes(",.!?");
    expect(v.every((x) => x === "REST")).toBe(true);
  });

  it("maps Chinese punctuation to REST", () => {
    const v = mapTextToVisemes("，。！？");
    expect(v.every((x) => x === "REST")).toBe(true);
  });

  it("maps unknown chars (CJK) to MID", () => {
    const v = mapTextToVisemes("我");
    expect(v).toEqual(["MID"]);
  });

  it("empty string returns empty array", () => {
    expect(mapTextToVisemes("")).toEqual([]);
  });

  it("mixed text produces correct sequence", () => {
    const v = mapTextToVisemes("hi!");
    // h -> K (kgxhjq group), i -> AA (vowel), ! -> REST
    expect(v).toEqual(["K", "AA", "REST"]);
  });
});
