/**
 * Roadshow Multimodal Signal v1 contract test (DEC-062 / Doc 43 §3-§4).
 *
 * Coverage matrix (owner-locked):
 *   - 基线合法 signal 通过校验 / valid baseline signal accepted
 *   - 8 个分类字段封闭枚举（每个字段都至少有一个 invalid case）
 *     8 categorical fields are closed enums (each field has ≥ 1 invalid case)
 *   - `source` 仅允许 `demo_simulator` / `apple_bridge`，其它字符串拒收
 *     `source` only allows `demo_simulator` / `apple_bridge`; other strings rejected
 *   - `confidence` 拒收 NaN / Infinity / -Infinity / 负数 / >1 / 非数字
 *     `confidence` rejects NaN / Infinity / -Infinity / negative / >1 / non-number
 *   - `timestampMs` 拒收负数 / NaN / Infinity / 非数字
 *     `timestampMs` rejects negative / NaN / Infinity / non-number
 *   - `sessionId` / `turnId` 出现时空字符串拒收
 *     `sessionId` / `turnId` empty strings rejected when present
 *   - zod `.strict()` unknown field 拒收
 *     zod `.strict()` unknown-field rejection
 *   - 每个 `FORBIDDEN_RAW_KEYS` 都有 named test case（owner 锁定，非 loop 式）
 *     Every entry in `FORBIDDEN_RAW_KEYS` has a named test case (owner-locked;
 *     NOT a loop-over-array silent test)
 */

import { describe, it, expect } from "vitest";

import {
  FORBIDDEN_RAW_KEYS,
  ROADSHOW_GAZE_VALUES,
  ROADSHOW_INTERACTION_STATE_VALUES,
  ROADSHOW_POSTURE_VALUES,
  ROADSHOW_PROXIMITY_VALUES,
  ROADSHOW_SILENCE_VALUES,
  ROADSHOW_SOURCE_VALUES,
  ROADSHOW_SPEECH_PACE_VALUES,
  ROADSHOW_VOICE_ENERGY_VALUES,
  validateRoadshowSignal,
} from "../../src/roadshow/index.js";

const BASELINE = Object.freeze({
  source: "demo_simulator" as const,
  timestampMs: 1_700_000_000_000,
  proximity: "normal" as const,
  gaze: "toward_screen" as const,
  posture: "neutral" as const,
  speechPace: "normal" as const,
  voiceEnergy: "normal" as const,
  silence: "none" as const,
  interactionState: "calm" as const,
  confidence: 1.0,
});

function withOverride<K extends string>(key: K, value: unknown): unknown {
  return { ...BASELINE, [key]: value };
}

describe("RoadshowSignal v1 — baseline acceptance", () => {
  it("accepts the baseline synthetic signal", () => {
    const r = validateRoadshowSignal(BASELINE);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.signal.source).toBe("demo_simulator");
      expect(r.signal.confidence).toBe(1.0);
    }
  });

  it("accepts every source enum value (demo_simulator + apple_bridge)", () => {
    for (const src of ROADSHOW_SOURCE_VALUES) {
      const r = validateRoadshowSignal({ ...BASELINE, source: src });
      expect(r.ok, `source=${src} should be accepted`).toBe(true);
    }
  });

  it("accepts optional sessionId / turnId as non-empty opaque strings", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      sessionId: "sess-abc",
      turnId: "turn-1",
    });
    expect(r.ok).toBe(true);
  });

  it("accepts the all-confidence-presets within [0, 1]", () => {
    for (const c of [0, 0.25, 0.5, 0.6, 0.7, 0.85, 0.9, 1.0]) {
      const r = validateRoadshowSignal({ ...BASELINE, confidence: c });
      expect(r.ok, `confidence=${c} should be accepted`).toBe(true);
    }
  });
});

describe("RoadshowSignal v1 — closed-enum rejection", () => {
  it("rejects unknown source value", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      source: "real_sensor",
    });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown proximity value", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      proximity: "very_near",
    });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown gaze value", () => {
    const r = validateRoadshowSignal({ ...BASELINE, gaze: "left" });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown posture value", () => {
    const r = validateRoadshowSignal({ ...BASELINE, posture: "slumped" });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown speechPace value", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      speechPace: "very_fast",
    });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown voiceEnergy value", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      voiceEnergy: "screaming",
    });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown silence value", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      silence: "extreme",
    });
    expect(r.ok).toBe(false);
  });

  it("rejects unknown interactionState value", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      interactionState: "ecstatic",
    });
    expect(r.ok).toBe(false);
  });

  it("each closed-enum value array is non-empty and shape-stable", () => {
    expect(ROADSHOW_SOURCE_VALUES.length).toBe(2);
    expect(ROADSHOW_PROXIMITY_VALUES.length).toBe(5);
    expect(ROADSHOW_GAZE_VALUES.length).toBe(3);
    expect(ROADSHOW_POSTURE_VALUES.length).toBe(4);
    expect(ROADSHOW_SPEECH_PACE_VALUES.length).toBe(5);
    expect(ROADSHOW_VOICE_ENERGY_VALUES.length).toBe(4);
    expect(ROADSHOW_SILENCE_VALUES.length).toBe(3);
    expect(ROADSHOW_INTERACTION_STATE_VALUES.length).toBe(7);
  });
});

describe("RoadshowSignal v1 — confidence rejection", () => {
  it("rejects NaN confidence", () => {
    expect(validateRoadshowSignal(withOverride("confidence", NaN)).ok).toBe(
      false,
    );
  });

  it("rejects Infinity confidence", () => {
    expect(
      validateRoadshowSignal(withOverride("confidence", Infinity)).ok,
    ).toBe(false);
  });

  it("rejects -Infinity confidence", () => {
    expect(
      validateRoadshowSignal(withOverride("confidence", -Infinity)).ok,
    ).toBe(false);
  });

  it("rejects negative confidence", () => {
    expect(validateRoadshowSignal(withOverride("confidence", -0.01)).ok).toBe(
      false,
    );
  });

  it("rejects confidence > 1", () => {
    expect(validateRoadshowSignal(withOverride("confidence", 1.01)).ok).toBe(
      false,
    );
  });

  it("rejects non-number confidence (string)", () => {
    expect(validateRoadshowSignal(withOverride("confidence", "1")).ok).toBe(
      false,
    );
  });

  it("rejects missing confidence", () => {
    const { confidence: _drop, ...rest } = BASELINE as Record<string, unknown>;
    expect(validateRoadshowSignal(rest).ok).toBe(false);
  });
});

describe("RoadshowSignal v1 — timestampMs rejection", () => {
  it("rejects NaN timestampMs", () => {
    expect(validateRoadshowSignal(withOverride("timestampMs", NaN)).ok).toBe(
      false,
    );
  });

  it("rejects Infinity timestampMs", () => {
    expect(
      validateRoadshowSignal(withOverride("timestampMs", Infinity)).ok,
    ).toBe(false);
  });

  it("rejects negative timestampMs", () => {
    expect(
      validateRoadshowSignal(withOverride("timestampMs", -1)).ok,
    ).toBe(false);
  });

  it("rejects non-number timestampMs (string)", () => {
    expect(
      validateRoadshowSignal(withOverride("timestampMs", "0")).ok,
    ).toBe(false);
  });

  it("accepts zero timestampMs", () => {
    expect(validateRoadshowSignal(withOverride("timestampMs", 0)).ok).toBe(
      true,
    );
  });
});

describe("RoadshowSignal v1 — opaque id rejection", () => {
  it("rejects empty sessionId when present", () => {
    expect(
      validateRoadshowSignal({ ...BASELINE, sessionId: "" }).ok,
    ).toBe(false);
  });

  it("rejects empty turnId when present", () => {
    expect(
      validateRoadshowSignal({ ...BASELINE, turnId: "" }).ok,
    ).toBe(false);
  });
});

describe("RoadshowSignal v1 — strict unknown-field rejection", () => {
  it("rejects extra arbitrary field via zod .strict()", () => {
    const r = validateRoadshowSignal({
      ...BASELINE,
      extraField: "smuggled",
    });
    expect(r.ok).toBe(false);
  });

  it("rejects null input", () => {
    expect(validateRoadshowSignal(null).ok).toBe(false);
  });

  it("rejects non-object input (string)", () => {
    expect(validateRoadshowSignal("not-an-object").ok).toBe(false);
  });

  it("rejects array input", () => {
    expect(validateRoadshowSignal([]).ok).toBe(false);
  });
});

/* ────────────────────────────────────────────────────────────────────────
 * FORBIDDEN_RAW_KEYS — every key has a named test case (Doc 43 §4 owner-locked).
 * No loop-over-array silent test allowed.
 * ──────────────────────────────────────────────────────────────────────── */

function rejectsForbiddenKey(key: string) {
  const r = validateRoadshowSignal({
    ...BASELINE,
    [key]: "any-value-here",
  });
  expect(r.ok, `expected ${key} to be rejected pre-schema`).toBe(false);
  if (!r.ok) {
    const joined = r.errors.join(" | ");
    expect(
      joined.includes("forbidden raw key rejected pre-schema"),
      `expected pre-schema rejection error for ${key}, got: ${joined}`,
    ).toBe(true);
    expect(
      joined.includes(key),
      `expected error to name the key ${key}, got: ${joined}`,
    ).toBe(true);
  }
}

describe("RoadshowSignal v1 — FORBIDDEN_RAW_KEYS pre-schema rejection (named cases)", () => {
  // DEC-059 inherited subset
  it("rejects currentUserText", () => rejectsForbiddenKey("currentUserText"));
  it("rejects rawUserText", () => rejectsForbiddenKey("rawUserText"));
  it("rejects userText", () => rejectsForbiddenKey("userText"));
  it("rejects rawText", () => rejectsForbiddenKey("rawText"));
  it("rejects transcript", () => rejectsForbiddenKey("transcript"));
  it("rejects rawTranscript", () => rejectsForbiddenKey("rawTranscript"));
  it("rejects userMessage", () => rejectsForbiddenKey("userMessage"));
  it("rejects messageText", () => rejectsForbiddenKey("messageText"));
  it("rejects rawAudio", () => rejectsForbiddenKey("rawAudio"));
  it("rejects audioBuffer", () => rejectsForbiddenKey("audioBuffer"));
  it("rejects rawVideo", () => rejectsForbiddenKey("rawVideo"));
  it("rejects videoFrame", () => rejectsForbiddenKey("videoFrame"));
  it("rejects imageFrame", () => rejectsForbiddenKey("imageFrame"));
  it("rejects faceEmbedding", () => rejectsForbiddenKey("faceEmbedding"));
  it("rejects gazeVector", () => rejectsForbiddenKey("gazeVector"));

  // Roadshow-specific extension subset
  it("rejects roadshowImageBuffer", () =>
    rejectsForbiddenKey("roadshowImageBuffer"));
  it("rejects roadshowAudioBuffer", () =>
    rejectsForbiddenKey("roadshowAudioBuffer"));
  it("rejects roadshowVideoBuffer", () =>
    rejectsForbiddenKey("roadshowVideoBuffer"));
  it("rejects depthMap", () => rejectsForbiddenKey("depthMap"));
  it("rejects facialKeypoints", () => rejectsForbiddenKey("facialKeypoints"));
  it("rejects boundingBoxes", () => rejectsForbiddenKey("boundingBoxes"));
  it("rejects poseKeypoints", () => rejectsForbiddenKey("poseKeypoints"));
  it("rejects cameraFrame", () => rejectsForbiddenKey("cameraFrame"));
  it("rejects microphoneSample", () => rejectsForbiddenKey("microphoneSample"));
  it("rejects lidarPoints", () => rejectsForbiddenKey("lidarPoints"));
  it("rejects eyeTrackingVector", () =>
    rejectsForbiddenKey("eyeTrackingVector"));
  it("rejects heartRate", () => rejectsForbiddenKey("heartRate"));
  it("rejects respirationRate", () => rejectsForbiddenKey("respirationRate"));
  it("rejects galvanicSkinResponse", () =>
    rejectsForbiddenKey("galvanicSkinResponse"));

  it("FORBIDDEN_RAW_KEYS audit — named-case coverage matches the constant", () => {
    // Lock the canonical set; new entries here MUST also add a new named
    // test case above. If this assertion fails, the developer has added a
    // forbidden key without an accompanying named case (silent regression).
    expect([...FORBIDDEN_RAW_KEYS].sort()).toEqual(
      [
        "audioBuffer",
        "boundingBoxes",
        "cameraFrame",
        "currentUserText",
        "depthMap",
        "eyeTrackingVector",
        "faceEmbedding",
        "facialKeypoints",
        "galvanicSkinResponse",
        "gazeVector",
        "heartRate",
        "imageFrame",
        "lidarPoints",
        "messageText",
        "microphoneSample",
        "poseKeypoints",
        "rawAudio",
        "rawText",
        "rawTranscript",
        "rawUserText",
        "rawVideo",
        "respirationRate",
        "roadshowAudioBuffer",
        "roadshowImageBuffer",
        "roadshowVideoBuffer",
        "transcript",
        "userMessage",
        "userText",
        "videoFrame",
      ].sort(),
    );
    expect(FORBIDDEN_RAW_KEYS.length).toBe(29);
  });
});
