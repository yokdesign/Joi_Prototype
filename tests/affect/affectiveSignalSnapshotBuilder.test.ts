/**
 * Layer 1 v1 builder + derived-only adapter — behavioral regression。
 *
 * Layer 1 v1 builder + derived-only adapter — behavioral regression.
 *
 * 覆盖：
 * Coverage:
 *   - synthetic / dev_mock / runtime_heuristic 三种 v1 sourceMode 均能构造。
 *     The three v1 sourceModes (synthetic / dev_mock / runtime_heuristic)
 *     all build successfully.
 *   - 禁词 raw-content keys（currentUserText / rawText / transcript /
 *     audioBuffer / videoFrame / faceEmbedding / gazeVector 等）必须被立即
 *     拒绝。
 *     The forbidden raw-content keys (currentUserText / rawText /
 *     transcript / audioBuffer / videoFrame / faceEmbedding / gazeVector,
 *     etc.) must be rejected immediately.
 *   - dynamic 输入若试图把 `dataClass` 设为 D3 / D4 / D5 / D6 必须拒绝。
 *     Dynamic input attempting to set `dataClass` to D3 / D4 / D5 / D6 must
 *     be rejected.
 *   - dynamic 输入若试图把 `sourceMode` 设为 v1 集合外的值（如
 *     "future_real_user"）必须拒绝。
 *     Dynamic input attempting to set `sourceMode` outside the v1 set (e.g.
 *     "future_real_user") must be rejected.
 *   - dynamic 输入若试图把任何 capability 标志位设为 `true` 必须拒绝。
 *     Dynamic input attempting to set any capability flag to `true` must be
 *     rejected.
 *   - confidence 必须在 [0, 1]；未提供时 synthetic / dev_mock 默认 1。
 *     Confidence must lie in [0, 1]; defaults to 1 for synthetic / dev_mock.
 *   - 数组字段会去重，且不接受非字符串元素。
 *     Array fields are de-duplicated and reject non-string entries.
 *   - 不向 snapshot 写入任何 raw text；JSON.stringify 不出现禁词 token。
 *     Snapshot stores no raw text; JSON.stringify exposes no forbidden
 *     token.
 *   - derived-only adapter 产出仅含派生字段、不调用 resolver、不依赖
 *     `src/memory/**`。
 *     The derived-only adapter emits only derived fields, does not call the
 *     resolver, and does not depend on `src/memory/**`.
 */

import { describe, it, expect } from "vitest";

import {
  AFFECTIVE_SIGNAL_SCHEMA_VERSION,
  type AffectiveSignalSnapshot,
} from "../../src/affect/affectiveSignalSnapshot.js";
import {
  FORBIDDEN_RAW_CONTENT_KEYS,
  V1_CAPABILITIES_DEFAULT,
  buildAffectiveSignalSnapshot,
  toMemoryUseModeAffectiveInputs,
} from "../../src/affect/affectiveSignalSnapshotBuilder.js";

const BASE = {
  sourceMode: "synthetic" as const,
  dataClass: "D0" as const,
  governanceMode: "synthetic_only" as const,
  currentTextFragility: "none" as const,
  producedAtMs: 1_700_000_000_000,
};

describe("Layer 1 v1 builder — positive paths", () => {
  it("builds from synthetic input with defaults", () => {
    const snap = buildAffectiveSignalSnapshot({ ...BASE });
    expect(snap.affectiveSignalSchemaVersion).toBe(
      AFFECTIVE_SIGNAL_SCHEMA_VERSION,
    );
    expect(snap.sourceMode).toBe("synthetic");
    expect(snap.dataClass).toBe("D0");
    expect(snap.governanceMode).toBe("synthetic_only");
    expect(snap.capabilities).toStrictEqual(V1_CAPABILITIES_DEFAULT);
    expect(snap.fragileTextAnchorsHit).toEqual([]);
    expect(snap.inputsObserved).toEqual([]);
    expect(snap.confidence).toBe(1);
    expect(snap.producedAtMs).toBe(1_700_000_000_000);
    expect(snap.turnId).toBeUndefined();
    expect(snap.sessionId).toBeUndefined();
  });

  it("builds from dev_mock input with default confidence 1", () => {
    const snap = buildAffectiveSignalSnapshot({
      ...BASE,
      sourceMode: "dev_mock",
      governanceMode: "dev_only",
      currentTextFragility: "soft",
    });
    expect(snap.sourceMode).toBe("dev_mock");
    expect(snap.governanceMode).toBe("dev_only");
    expect(snap.currentTextFragility).toBe("soft");
    expect(snap.confidence).toBe(1);
  });

  it("builds from runtime_heuristic input with default confidence 0.5", () => {
    const snap = buildAffectiveSignalSnapshot({
      ...BASE,
      sourceMode: "runtime_heuristic",
      governanceMode: "dev_only",
    });
    expect(snap.sourceMode).toBe("runtime_heuristic");
    expect(snap.confidence).toBe(0.5);
  });

  it("propagates optional fields when supplied", () => {
    const snap = buildAffectiveSignalSnapshot({
      ...BASE,
      currentTextFragility: "fragile",
      fragileTextAnchorsHit: ["anchor:soft_blame", "anchor:self_critique"],
      silenceDurationBucket: "long",
      interruptionRecent: true,
      userPacingHint: "slower",
      safetyStateHint: "active",
      confidence: 0.8,
      inputsObserved: ["fixture.scenario_3_3"],
      turnId: "t-42",
      sessionId: "s-42",
    });
    expect(snap.fragileTextAnchorsHit).toEqual([
      "anchor:soft_blame",
      "anchor:self_critique",
    ]);
    expect(snap.silenceDurationBucket).toBe("long");
    expect(snap.interruptionRecent).toBe(true);
    expect(snap.userPacingHint).toBe("slower");
    expect(snap.safetyStateHint).toBe("active");
    expect(snap.confidence).toBe(0.8);
    expect(snap.inputsObserved).toEqual(["fixture.scenario_3_3"]);
    expect(snap.turnId).toBe("t-42");
    expect(snap.sessionId).toBe("s-42");
  });

  it("de-duplicates fragileTextAnchorsHit and inputsObserved", () => {
    const snap = buildAffectiveSignalSnapshot({
      ...BASE,
      currentTextFragility: "fragile",
      fragileTextAnchorsHit: ["a", "a", "b", "a"],
      inputsObserved: ["fixture.x", "fixture.x", "fixture.y"],
    });
    expect(snap.fragileTextAnchorsHit).toEqual(["a", "b"]);
    expect(snap.inputsObserved).toEqual(["fixture.x", "fixture.y"]);
  });
});

describe("Layer 1 v1 builder — governance rejections", () => {
  it.each(FORBIDDEN_RAW_CONTENT_KEYS)(
    "rejects forbidden raw-content key %s",
    (forbiddenKey) => {
      expect(() =>
        buildAffectiveSignalSnapshot({
          ...BASE,
          [forbiddenKey]: "anything at all",
        } as Readonly<Record<string, unknown>>),
      ).toThrowError(/forbidden raw-content key/);
    },
  );

  it("rejects sourceMode outside v1 set (e.g. future_real_user)", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        sourceMode: "future_real_user",
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/sourceMode/);
  });

  it.each(["D3", "D4", "D5", "D6"])(
    "rejects dataClass=%s passed dynamically",
    (badDataClass) => {
      expect(() =>
        buildAffectiveSignalSnapshot({
          ...BASE,
          dataClass: badDataClass,
        } as Readonly<Record<string, unknown>>),
      ).toThrowError(/dataClass/);
    },
  );

  it("rejects governanceMode outside v1 set (e.g. product)", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        governanceMode: "product",
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/governanceMode/);
  });

  it("rejects currentTextFragility outside the three-tier set", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        currentTextFragility: "panic",
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/currentTextFragility/);
  });

  it("rejects caller-provided capability flag = true", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        capabilities: { realUserText: true },
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/capabilities\.realUserText/);
  });

  it.each([
    "realUserText",
    "realProsody",
    "realVisual",
    "realProximity",
    "trainingData",
  ])("rejects caller-provided %s=true", (flag) => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        capabilities: { [flag]: true },
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(new RegExp(`capabilities\\.${flag}`));
  });

  it("rejects unknown capability flag key", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        capabilities: { realQuantum: false },
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/realQuantum/);
  });

  it("rejects confidence outside [0, 1]", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        confidence: -0.1,
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/confidence/);
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        confidence: 1.01,
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/confidence/);
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        confidence: Number.NaN,
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/confidence/);
  });

  it("rejects non-string entries in fragileTextAnchorsHit", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        fragileTextAnchorsHit: ["ok", 42],
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/fragileTextAnchorsHit/);
  });

  it("rejects empty-string entries in inputsObserved", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        inputsObserved: ["ok", ""],
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/inputsObserved/);
  });

  it("rejects negative producedAtMs", () => {
    expect(() =>
      buildAffectiveSignalSnapshot({
        ...BASE,
        producedAtMs: -1,
      } as Readonly<Record<string, unknown>>),
    ).toThrowError(/producedAtMs/);
  });

  it("rejects non-object input (null / number / string / array)", () => {
    for (const bad of [null, 5, "x", []]) {
      expect(() =>
        buildAffectiveSignalSnapshot(
          bad as unknown as Readonly<Record<string, unknown>>,
        ),
      ).toThrowError();
    }
  });
});

describe("Layer 1 v1 builder — serialization safety", () => {
  it("JSON.stringify(snapshot) never contains a forbidden raw-content key string", () => {
    const snap = buildAffectiveSignalSnapshot({
      ...BASE,
      currentTextFragility: "fragile",
      fragileTextAnchorsHit: ["anchor:soft_blame"],
      inputsObserved: ["fixture.scenario_3_3"],
    });
    const json = JSON.stringify(snap);
    for (const key of FORBIDDEN_RAW_CONTENT_KEYS) {
      expect(json).not.toContain(key);
    }
  });

  it("snapshot contains schema version token (internal correlation)", () => {
    const snap = buildAffectiveSignalSnapshot({ ...BASE });
    const json = JSON.stringify(snap);
    expect(json).toContain("affective-signal-v1");
  });
});

describe("Layer 1 v1 derived-only adapter — toMemoryUseModeAffectiveInputs", () => {
  function makeSnapshot(
    overrides: Partial<AffectiveSignalSnapshot> = {},
  ): AffectiveSignalSnapshot {
    const base = buildAffectiveSignalSnapshot({
      ...BASE,
      currentTextFragility: "fragile",
      fragileTextAnchorsHit: ["anchor:soft_blame"],
      inputsObserved: ["fixture.scenario_3_3"],
    });
    return { ...base, ...overrides };
  }

  it("produces derived-only object with the documented field set", () => {
    const snap = makeSnapshot();
    const view = toMemoryUseModeAffectiveInputs(snap);

    const allowedKeys = new Set([
      "safetyStateHint",
      "riskLevelHint",
      "riskModeHint",
      "currentTextFragility",
      "fragileTextAnchorsHit",
      "inputsObserved",
    ]);

    for (const key of Object.keys(view)) {
      expect(allowedKeys.has(key)).toBe(true);
    }

    expect(view.currentTextFragility).toBe("fragile");
    expect(view.fragileTextAnchorsHit).toEqual(["anchor:soft_blame"]);
  });

  it("does NOT inject raw text or capabilities into the derived view", () => {
    const snap = makeSnapshot();
    const view = toMemoryUseModeAffectiveInputs(snap);

    const json = JSON.stringify(view);
    expect(json).not.toContain("affective-signal-v1");
    expect(json).not.toContain("capabilities");
    for (const key of FORBIDDEN_RAW_CONTENT_KEYS) {
      expect(json).not.toContain(key);
    }
  });

  it("maps safetyStateHint=active to riskLevelHint=elevated_safety and riskModeHint=safety", () => {
    const snap = makeSnapshot({ safetyStateHint: "active" });
    const view = toMemoryUseModeAffectiveInputs(snap);
    expect(view.safetyStateHint).toBe("active");
    expect(view.riskLevelHint).toBe("elevated_safety");
    expect(view.riskModeHint).toBe("safety");
    expect(view.inputsObserved).toContain("affect.safetyStateHint");
  });

  it("does NOT set riskLevelHint / riskModeHint when safetyStateHint is none or absent", () => {
    const snapNone = makeSnapshot({ safetyStateHint: "none" });
    const viewNone = toMemoryUseModeAffectiveInputs(snapNone);
    expect(viewNone.riskLevelHint).toBeUndefined();
    expect(viewNone.riskModeHint).toBeUndefined();

    const snapAbsent = makeSnapshot({ safetyStateHint: undefined });
    const viewAbsent = toMemoryUseModeAffectiveInputs(snapAbsent);
    expect(viewAbsent.riskLevelHint).toBeUndefined();
    expect(viewAbsent.riskModeHint).toBeUndefined();
    expect(viewAbsent.safetyStateHint).toBeUndefined();
  });

  it("appends affect.* audit keys to inputsObserved without duplication", () => {
    const snap = makeSnapshot({
      inputsObserved: ["fixture.x", "affect.currentTextFragility"],
    });
    const view = toMemoryUseModeAffectiveInputs(snap);
    const counts = view.inputsObserved.filter(
      (k) => k === "affect.currentTextFragility",
    ).length;
    expect(counts).toBe(1);
  });

  it("is a pure function — calling twice on the same snapshot is deterministic", () => {
    const snap = makeSnapshot();
    const a = toMemoryUseModeAffectiveInputs(snap);
    const b = toMemoryUseModeAffectiveInputs(snap);
    expect(a).toStrictEqual(b);
  });
});
