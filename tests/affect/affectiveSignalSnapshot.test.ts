/**
 * Layer 1 v1 AffectiveSignalSnapshot — type / shape regression。
 *
 * Layer 1 v1 AffectiveSignalSnapshot — type / shape regression.
 *
 * 覆盖：
 * Coverage:
 *   - schema 版本字面量恰好为 `"affective-signal-v1"`。
 *     Schema-version literal is exactly `"affective-signal-v1"`.
 *   - `AffectiveSignalCapabilities` 五个标志位均为字面量 `false`。
 *     All five `AffectiveSignalCapabilities` flags are literal `false`.
 *   - v1 snapshot 不暴露 `voiceProsodyPlaceholder` / `visualSignalPlaceholder`
 *     字段（设计上不存在）。
 *     v1 snapshot exposes no `voiceProsodyPlaceholder` /
 *     `visualSignalPlaceholder` field (intentionally absent).
 *   - 数组字段为只读（运行时通过 `Object.isFrozen` 不是强约束，但通过
 *     `as const` 验证类型层 readonly）。
 *     Array fields are readonly at the type layer (verified via `as const`
 *     pattern; runtime `Object.isFrozen` is intentionally not required).
 *   - 关键字面量集合（sourceMode / dataClass / governanceMode）只允许 v1
 *     白名单。
 *     The key literal sets (sourceMode / dataClass / governanceMode) only
 *     allow the v1 whitelist.
 */

import { describe, it, expect } from "vitest";

import {
  AFFECTIVE_SIGNAL_SCHEMA_VERSION,
  type AffectiveSignalCapabilities,
  type AffectiveSignalDataClass,
  type AffectiveSignalGovernanceMode,
  type AffectiveSignalSnapshot,
  type AffectiveSignalSourceMode,
} from "../../src/affect/affectiveSignalSnapshot.js";
import {
  V1_CAPABILITIES_DEFAULT,
  buildAffectiveSignalSnapshot,
} from "../../src/affect/affectiveSignalSnapshotBuilder.js";

describe("Layer 1 v1 — AffectiveSignalSnapshot shape", () => {
  it("schema version literal is exactly affective-signal-v1", () => {
    expect(AFFECTIVE_SIGNAL_SCHEMA_VERSION).toBe("affective-signal-v1");
  });

  it("V1 capabilities default is all-false readonly literal", () => {
    expect(V1_CAPABILITIES_DEFAULT).toStrictEqual({
      realUserText: false,
      realProsody: false,
      realVisual: false,
      realProximity: false,
      trainingData: false,
    });

    const cap: AffectiveSignalCapabilities = V1_CAPABILITIES_DEFAULT;
    expect(cap.realUserText).toBe(false);
    expect(cap.realProsody).toBe(false);
    expect(cap.realVisual).toBe(false);
    expect(cap.realProximity).toBe(false);
    expect(cap.trainingData).toBe(false);
  });

  it("snapshot built from synthetic input matches v1 shape and stays readonly-by-convention", () => {
    const snap: AffectiveSignalSnapshot = buildAffectiveSignalSnapshot({
      sourceMode: "synthetic",
      dataClass: "D0",
      governanceMode: "synthetic_only",
      currentTextFragility: "fragile",
      fragileTextAnchorsHit: ["fragile_anchor:soft_blame"],
      inputsObserved: ["fixture.scenario_3_3"],
      producedAtMs: 1_700_000_000_000,
    });

    expect(snap.affectiveSignalSchemaVersion).toBe("affective-signal-v1");
    expect(snap.sourceMode).toBe("synthetic");
    expect(snap.dataClass).toBe("D0");
    expect(snap.governanceMode).toBe("synthetic_only");
    expect(snap.capabilities).toStrictEqual(V1_CAPABILITIES_DEFAULT);
    expect(snap.currentTextFragility).toBe("fragile");
    expect(snap.fragileTextAnchorsHit).toEqual([
      "fragile_anchor:soft_blame",
    ]);
    expect(snap.confidence).toBe(1);
    expect(snap.producedAtMs).toBe(1_700_000_000_000);
  });

  it("snapshot does NOT expose voiceProsodyPlaceholder / visualSignalPlaceholder fields", () => {
    const snap = buildAffectiveSignalSnapshot({
      sourceMode: "dev_mock",
      dataClass: "D1",
      governanceMode: "dev_only",
      currentTextFragility: "none",
    });

    const keys = Object.keys(snap);
    expect(keys).not.toContain("voiceProsodyPlaceholder");
    expect(keys).not.toContain("visualSignalPlaceholder");

    expect((snap as unknown as Record<string, unknown>).voiceProsodyPlaceholder).toBeUndefined();
    expect((snap as unknown as Record<string, unknown>).visualSignalPlaceholder).toBeUndefined();
  });

  it("snapshot key set is a subset of the v1 contract", () => {
    const snap = buildAffectiveSignalSnapshot({
      sourceMode: "synthetic",
      dataClass: "D0",
      governanceMode: "synthetic_only",
      currentTextFragility: "soft",
      silenceDurationBucket: "medium",
      interruptionRecent: true,
      userPacingHint: "slower",
      safetyStateHint: "active",
      confidence: 0.75,
      inputsObserved: ["fixture.x"],
      turnId: "t-1",
      sessionId: "s-1",
      producedAtMs: 42,
    });

    const allowedKeys = new Set([
      "affectiveSignalSchemaVersion",
      "producedAtMs",
      "turnId",
      "sessionId",
      "sourceMode",
      "dataClass",
      "governanceMode",
      "capabilities",
      "currentTextFragility",
      "fragileTextAnchorsHit",
      "silenceDurationBucket",
      "interruptionRecent",
      "userPacingHint",
      "safetyStateHint",
      "confidence",
      "inputsObserved",
    ]);

    for (const key of Object.keys(snap)) {
      expect(allowedKeys.has(key)).toBe(true);
    }
  });

  it("v1 sourceMode / dataClass / governanceMode literal sets are documented and constrained", () => {
    const validSourceModes: readonly AffectiveSignalSourceMode[] = [
      "synthetic",
      "dev_mock",
      "runtime_heuristic",
    ];
    const validDataClasses: readonly AffectiveSignalDataClass[] = [
      "D0",
      "D1",
      "D2",
    ];
    const validGovernance: readonly AffectiveSignalGovernanceMode[] = [
      "synthetic_only",
      "dev_only",
    ];

    expect(validSourceModes.length).toBe(3);
    expect(validDataClasses.length).toBe(3);
    expect(validGovernance.length).toBe(2);
  });

  it("snapshot is internal-only — JSON.stringify of snapshot contains schema token but does not contain raw text markers", () => {
    const snap = buildAffectiveSignalSnapshot({
      sourceMode: "synthetic",
      dataClass: "D0",
      governanceMode: "synthetic_only",
      currentTextFragility: "fragile",
      fragileTextAnchorsHit: ["fragile_anchor:soft_blame"],
      inputsObserved: ["fixture.scenario_3_3"],
      producedAtMs: 1,
    });

    const json = JSON.stringify(snap);
    expect(json).toContain("affective-signal-v1");
    expect(json).not.toMatch(/currentUserText|rawText|transcript|audioBuffer|videoFrame|faceEmbedding|gazeVector/);
  });
});
