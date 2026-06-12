/**
 * DEC-131 rule 9 / Doc 213 R1-B — END-side Chinese endpointing tuning.
 */
import { describe, it, expect } from "vitest";
import {
  PHASE1_PRESETS,
  resolveSilenceMsToEnd,
  CHINESE_ENDPOINTING_SILENCE_MS_DEFAULT,
  CHINESE_ENDPOINTING_SILENCE_MS_MIN,
  CHINESE_ENDPOINTING_SILENCE_MS_MAX,
} from "../../src/config/phase1.js";

describe("Chinese endpointing tuning (DEC-131 r9)", () => {
  it("dev + pilot presets default silenceMsToEnd to 1200ms after formal R1-D fragmentation", () => {
    // With no JOI_SILENCE_MS_TO_END at module load time, presets use the default.
    expect(CHINESE_ENDPOINTING_SILENCE_MS_DEFAULT).toBe(1200);
    expect(PHASE1_PRESETS.dev.vad.silenceMsToEnd).toBe(resolveSilenceMsToEnd());
    expect(PHASE1_PRESETS.pilot.vad.silenceMsToEnd).toBe(resolveSilenceMsToEnd());
  });

  it("preserves shortPauseMax < silenceMsToEnd < longPauseMin for the tuned dev/pilot presets", () => {
    // demo is intentionally left untouched (and already had its own pre-existing
    // pause-band layout); only dev/pilot are in the DEC-131 r9 tuning scope.
    for (const mode of ["dev", "pilot"] as const) {
      const v = PHASE1_PRESETS[mode].vad;
      expect(v.shortPauseMaxMs, mode).toBeLessThan(v.silenceMsToEnd);
      expect(v.silenceMsToEnd, mode).toBeLessThan(v.longPauseMinMs);
    }
  });

  it("leaves the demo preset endpointing unchanged (out of dev/pilot scope)", () => {
    expect(PHASE1_PRESETS.demo.vad.silenceMsToEnd).toBe(450);
  });

  it("does NOT change onset-side fields (minSpeechMsToStart preserved)", () => {
    expect(PHASE1_PRESETS.dev.vad.minSpeechMsToStart).toBe(120);
    expect(PHASE1_PRESETS.pilot.vad.minSpeechMsToStart).toBe(140);
  });

  it("resolveSilenceMsToEnd clamps a bounded live sweep to [700, 1200]", () => {
    expect(resolveSilenceMsToEnd(1200, { JOI_SILENCE_MS_TO_END: "1000" } as never)).toBe(1000);
    expect(resolveSilenceMsToEnd(1200, { JOI_SILENCE_MS_TO_END: "100" } as never)).toBe(CHINESE_ENDPOINTING_SILENCE_MS_MIN);
    expect(resolveSilenceMsToEnd(1200, { JOI_SILENCE_MS_TO_END: "9999" } as never)).toBe(CHINESE_ENDPOINTING_SILENCE_MS_MAX);
    expect(resolveSilenceMsToEnd(1200, { JOI_SILENCE_MS_TO_END: "750.6" } as never)).toBe(751);
  });

  it("resolveSilenceMsToEnd falls back to base on missing / invalid env", () => {
    expect(resolveSilenceMsToEnd(1200, {} as never)).toBe(1200);
    expect(resolveSilenceMsToEnd(1200, { JOI_SILENCE_MS_TO_END: "" } as never)).toBe(1200);
    expect(resolveSilenceMsToEnd(1200, { JOI_SILENCE_MS_TO_END: "abc" } as never)).toBe(1200);
  });

  it("min/max band matches the DEC-131 r9 [700, 1200] authorization", () => {
    expect(CHINESE_ENDPOINTING_SILENCE_MS_MIN).toBe(700);
    expect(CHINESE_ENDPOINTING_SILENCE_MS_MAX).toBe(1200);
  });
});
