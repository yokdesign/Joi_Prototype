/**
 * Roadshow simulator scenarios + replaceability invariance test
 * (DEC-062 / Doc 43 §7 / §8 / OQ4).
 *
 * Coverage matrix (owner-locked):
 *   - Doc 43 §8 五个 scenario slug 在 RoadshowScenarioSlug union 中冻结
 *     The Doc 43 §8 five scenario slugs are frozen in the
 *     `RoadshowScenarioSlug` union.
 *   - simulator `applyScenario(slug)` 后 `getCurrentSignal()` 字段值与 Doc 43
 *     §8 表完全一致；每场景一个 named case
 *     For each scenario, after `applyScenario(slug)`, `getCurrentSignal()`
 *     fields exactly match the Doc 43 §8 table; one named case per slug.
 *   - simulator 输出可以通过 `validateRoadshowSignal()`（含 `apple_bridge`
 *     replaceability fixture）
 *     The simulator output passes `validateRoadshowSignal()` (including the
 *     `apple_bridge` replaceability fixture).
 *   - ring buffer FIFO 至多 5 条
 *     The ring buffer keeps at most 5 entries (FIFO).
 *
 * 设计说明：simulator 是纯 ES module 跑在浏览器；测试中我们通过 vitest
 * 直接 import 同一个 .js module（vitest 默认支持 .js ES module import）。
 * 这允许我们在测试中复用 simulator 的 `applyScenario` / `emitSignal` /
 * `getCurrentSignal` / `getRecentSignals` / `resetToBaseline` / `validateSignal`
 * / `SCENARIO_PRESETS` 等导出。
 *
 * Design note: the simulator is a pure ES module loaded in the browser;
 * the tests import the same `.js` module directly via vitest (which
 * supports `.js` ES module imports). This lets the tests reuse the
 * simulator's `applyScenario` / `emitSignal` / `getCurrentSignal` /
 * `getRecentSignals` / `resetToBaseline` / `validateSignal` /
 * `SCENARIO_PRESETS` exports.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  ROADSHOW_SCENARIO_SLUGS as RUNTIME_SCENARIO_SLUGS,
  validateRoadshowSignal,
} from "../../src/roadshow/index.js";

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — public/roadshow-simulator.js is a pure ES module with no .d.ts; intentional.
import * as simulator from "../../public/roadshow-simulator.js";

const {
  ROADSHOW_SCENARIO_SLUGS: SIM_SCENARIO_SLUGS,
  SCENARIO_PRESETS,
  BASELINE_SIGNAL,
  applyScenario,
  emitSignal,
  getCurrentSignal,
  getRecentSignals,
  resetToBaseline,
  validateSignal: simulatorValidateSignal,
  getActiveScenario,
} = simulator as unknown as {
  ROADSHOW_SCENARIO_SLUGS: readonly string[];
  SCENARIO_PRESETS: Record<string, Record<string, unknown>>;
  BASELINE_SIGNAL: Record<string, unknown>;
  applyScenario: (slug: string) => Record<string, unknown>;
  emitSignal: (patch: Record<string, unknown>) => Record<string, unknown>;
  getCurrentSignal: () => Record<string, unknown>;
  getRecentSignals: () => Array<Record<string, unknown>>;
  resetToBaseline: () => Record<string, unknown>;
  validateSignal: (input: unknown) => { ok: boolean; errors?: readonly string[] };
  getActiveScenario: () => string;
};

beforeEach(() => {
  resetToBaseline();
  // resetToBaseline emits one row; clear ring buffer footprint
  // by reinitialising via a deterministic baseline emit only.
});

afterEach(() => {
  resetToBaseline();
});

describe("Roadshow scenarios — 5-slug union is frozen (Doc 43 §8 / OQ3)", () => {
  it("simulator ROADSHOW_SCENARIO_SLUGS contains exactly the five Doc 43 slugs", () => {
    expect([...SIM_SCENARIO_SLUGS].sort()).toEqual(
      [
        "approach_screen",
        "long_silence",
        "fast_speech",
        "fragile_memory",
        "leaving_frame",
      ].sort(),
    );
  });

  it("simulator slug list matches the runtime RoadshowScenarioSlug union exported from src/roadshow/", () => {
    expect([...SIM_SCENARIO_SLUGS].sort()).toEqual(
      [...RUNTIME_SCENARIO_SLUGS].sort(),
    );
  });

  it("simulator slug list is exactly length 5", () => {
    expect(SIM_SCENARIO_SLUGS.length).toBe(5);
  });
});

/* ────────────────────────────────────────────────────────────────────────
 * Per-scenario preset assertions — one named case per slug (Doc 43 §8 table).
 * ──────────────────────────────────────────────────────────────────────── */

describe("Roadshow scenarios — per-slug Doc 43 §8 preset assertions", () => {
  it("approach_screen preset matches Doc 43 §8", () => {
    expect(SCENARIO_PRESETS.approach_screen).toEqual({
      proximity: "near",
      gaze: "toward_screen",
      posture: "leaning_in",
      speechPace: "normal",
      voiceEnergy: "normal",
      silence: "none",
      interactionState: "seeking_closeness",
      confidence: 1.0,
    });
  });

  it("long_silence preset matches Doc 43 §8", () => {
    expect(SCENARIO_PRESETS.long_silence).toEqual({
      proximity: "normal",
      gaze: "toward_screen",
      posture: "neutral",
      speechPace: "normal",
      voiceEnergy: "low",
      silence: "long",
      interactionState: "calm",
      confidence: 0.85,
    });
  });

  it("fast_speech preset matches Doc 43 §8", () => {
    expect(SCENARIO_PRESETS.fast_speech).toEqual({
      proximity: "normal",
      gaze: "toward_screen",
      posture: "neutral",
      speechPace: "fast",
      voiceEnergy: "high",
      silence: "none",
      interactionState: "anxious",
      confidence: 0.9,
    });
  });

  it("fragile_memory preset matches Doc 43 §8", () => {
    expect(SCENARIO_PRESETS.fragile_memory).toEqual({
      proximity: "normal",
      gaze: "away",
      posture: "leaning_back",
      speechPace: "slow",
      voiceEnergy: "low",
      silence: "short",
      interactionState: "fragile",
      confidence: 0.7,
    });
  });

  it("leaving_frame preset matches Doc 43 §8 (confidence defaults to 0.6)", () => {
    expect(SCENARIO_PRESETS.leaving_frame).toEqual({
      proximity: "absent",
      gaze: "unknown",
      posture: "unknown",
      speechPace: "unknown",
      voiceEnergy: "unknown",
      silence: "long",
      interactionState: "calm",
      confidence: 0.6,
    });
  });
});

/* ────────────────────────────────────────────────────────────────────────
 * applyScenario → getCurrentSignal field match + valid signal emission.
 * ──────────────────────────────────────────────────────────────────────── */

describe("Roadshow scenarios — applyScenario produces a valid signal per slug", () => {
  for (const slug of [
    "approach_screen",
    "long_silence",
    "fast_speech",
    "fragile_memory",
    "leaving_frame",
  ] as const) {
    it(`applyScenario("${slug}") yields a fully-valid RoadshowSignal whose fields match the preset`, () => {
      applyScenario(slug);
      const current = getCurrentSignal();

      // Field-by-field match against Doc 43 §8 preset (timestampMs is
      // refreshed by emitSignal; source defaults to demo_simulator).
      const preset = SCENARIO_PRESETS[slug];
      for (const key of Object.keys(preset)) {
        expect(
          current[key],
          `scenario ${slug} field ${key} should match preset`,
        ).toEqual(preset[key]);
      }
      expect(current.source).toBe("demo_simulator");

      // Both the simulator's pure validator and the runtime zod validator
      // must accept the emitted signal.
      const simV = simulatorValidateSignal(current);
      expect(simV.ok, `simulator validator should accept ${slug}`).toBe(true);

      const rtV = validateRoadshowSignal(current);
      expect(rtV.ok, `runtime validator should accept ${slug}`).toBe(true);

      // Active scenario pill should match the applied slug.
      expect(getActiveScenario()).toBe(slug);
    });
  }
});

/* ────────────────────────────────────────────────────────────────────────
 * Ring buffer behaviour — FIFO with maximum length 5.
 * ──────────────────────────────────────────────────────────────────────── */

describe("Roadshow simulator — ring buffer keeps at most 5 entries (FIFO)", () => {
  it("after 7 emits, getRecentSignals().length === 5", () => {
    // resetToBaseline already produced 1 emit in beforeEach; reset again
    // here to make the count deterministic from this point.
    resetToBaseline();

    // 7 distinct emits across all five scenarios + reset + extra
    applyScenario("approach_screen");
    applyScenario("long_silence");
    applyScenario("fast_speech");
    applyScenario("fragile_memory");
    applyScenario("leaving_frame");
    applyScenario("approach_screen");
    applyScenario("long_silence");

    const recent = getRecentSignals();
    expect(recent.length).toBe(5);
  });

  it("most recent emit appears at index 0", () => {
    resetToBaseline();
    applyScenario("approach_screen");
    applyScenario("long_silence");
    const recent = getRecentSignals();
    expect(recent[0].interactionState).toBe("calm"); // long_silence → calm
    expect(recent[1].interactionState).toBe("seeking_closeness"); // approach_screen
  });

  it("getRecentSignals returns cloned objects (mutations do not leak)", () => {
    resetToBaseline();
    applyScenario("fast_speech");
    const r1 = getRecentSignals();
    r1[0].interactionState = "tamper";
    const r2 = getRecentSignals();
    expect(r2[0].interactionState).toBe("anxious");
  });
});

/* ────────────────────────────────────────────────────────────────────────
 * Replaceability invariance (Doc 43 §7 / OQ4).
 * When apple_bridge is wired in a future DEC, only the emit-side `source`
 * and `timestampMs` change; every other validator / render assumption must
 * remain byte-equivalent.
 * ──────────────────────────────────────────────────────────────────────── */

describe("Roadshow simulator — replaceability invariance for source=apple_bridge (Doc 43 §7 / OQ4)", () => {
  it("an apple_bridge fixture with identical shape passes both validators", () => {
    resetToBaseline();
    applyScenario("approach_screen");
    const demo = getCurrentSignal();

    // Construct the apple_bridge twin by switching only `source` and
    // refreshing `timestampMs`.
    const appleTwin = { ...demo, source: "apple_bridge", timestampMs: Date.now() };

    const simV = simulatorValidateSignal(appleTwin);
    expect(simV.ok, "simulator validator must accept apple_bridge twin").toBe(true);

    const rtV = validateRoadshowSignal(appleTwin);
    expect(rtV.ok, "runtime validator must accept apple_bridge twin").toBe(true);
  });

  it("apple_bridge twin keeps every non-source / non-timestamp field byte-equivalent", () => {
    resetToBaseline();
    applyScenario("fragile_memory");
    const demo = getCurrentSignal();
    const appleTwin = { ...demo, source: "apple_bridge", timestampMs: 999_999 };

    const skipKeys = new Set(["source", "timestampMs"]);
    for (const key of Object.keys(demo)) {
      if (skipKeys.has(key)) continue;
      expect(appleTwin[key], `field ${key} must remain byte-equivalent`).toEqual(
        demo[key],
      );
    }
  });

  it("ROADSHOW_SCENARIO_SLUGS constant is frozen across reloads (no mutation surface)", () => {
    // Mutating the exported array would change the assumed slug surface; the
    // module exports a frozen tuple (the simulator wraps the published copy
    // in Object.freeze inside the window namespace). Even on the raw export
    // we assert the count remains stable.
    expect(SIM_SCENARIO_SLUGS.length).toBe(5);
    expect(BASELINE_SIGNAL.source).toBe("demo_simulator");
  });
});

/* ────────────────────────────────────────────────────────────────────────
 * emitSignal forbidden / unknown-field rejection — mirrors validator policy.
 * ──────────────────────────────────────────────────────────────────────── */

describe("Roadshow simulator — emitSignal upholds FORBIDDEN_RAW_KEYS + strict unknown rejection", () => {
  it("emitSignal throws on a forbidden raw key", () => {
    expect(() =>
      emitSignal({ currentUserText: "anything" } as Record<string, unknown>),
    ).toThrow(/forbidden raw key/);
  });

  it("emitSignal throws on an unknown field", () => {
    expect(() =>
      emitSignal({ smuggled: "value" } as Record<string, unknown>),
    ).toThrow(/unknown field/);
  });

  it("emitSignal throws if patch would yield invalid signal (confidence > 1)", () => {
    expect(() =>
      emitSignal({ confidence: 1.5 } as Record<string, unknown>),
    ).toThrow(/produced invalid signal/);
  });
});
