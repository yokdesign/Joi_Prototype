import { describe, it, expect, beforeEach, vi } from "vitest";
import { SyncClock } from "../../src/timing/syncClock.js";

describe("SyncClock", () => {
  let emitter: ReturnType<typeof vi.fn>;
  let clock: SyncClock;
  const sid = "clock-test";
  const tid = "turn-001";

  beforeEach(() => {
    emitter = vi.fn();
    clock = new SyncClock(emitter, {
      asrMs: 500,
      llmMs: 1000,
      ttsMs: 500,
      totalMs: 2000,
    });
  });

  it("records anchors in sequence", () => {
    clock.startTurn(sid, tid);
    const a1 = clock.markAnchor(sid, tid, "speech_onset");
    const a2 = clock.markAnchor(sid, tid, "speech_end");

    expect(a1.name).toBe("speech_onset");
    expect(a2.name).toBe("speech_end");
    expect(a2.clockMs).toBeGreaterThanOrEqual(a1.clockMs);
  });

  it("finalizeTurn produces budget result", () => {
    clock.startTurn(sid, tid);
    clock.markAnchor(sid, tid, "speech_end");
    clock.markAnchor(sid, tid, "asr_final");
    clock.markAnchor(sid, tid, "llm_first_delta");
    clock.markAnchor(sid, tid, "tts_first_chunk");

    const result = clock.finalizeTurn(sid, tid);
    expect(result.sessionId).toBe(sid);
    expect(result.turnId).toBe(tid);
    expect(result.asrActualMs).toBeTypeOf("number");
    expect(result.llmActualMs).toBeTypeOf("number");
    expect(result.ttsActualMs).toBeTypeOf("number");
    expect(result.totalActualMs).toBeTypeOf("number");
    expect(result.anchors.length).toBe(4);
  });

  it("finalizeTurn handles missing anchors gracefully", () => {
    clock.startTurn(sid, tid);
    clock.markAnchor(sid, tid, "speech_onset");

    const result = clock.finalizeTurn(sid, tid);
    expect(result.asrActualMs).toBeNull();
    expect(result.llmActualMs).toBeNull();
    expect(result.asrExceeded).toBe(false);
  });

  it("auto-creates turn if startTurn not called", () => {
    const anchor = clock.markAnchor(sid, "auto-turn", "speech_onset");
    expect(anchor.name).toBe("speech_onset");
  });

  it("removeTurn cleans up state", () => {
    clock.startTurn(sid, tid);
    clock.markAnchor(sid, tid, "speech_onset");
    clock.removeTurn(sid, tid);

    // After removal, marking should auto-recreate
    const anchor = clock.markAnchor(sid, tid, "speech_end");
    expect(anchor.name).toBe("speech_end");
  });

  it("now() returns monotonic time", () => {
    const t1 = clock.now();
    const t2 = clock.now();
    expect(t2).toBeGreaterThanOrEqual(t1);
  });

  it("wallNow() returns wall clock time", () => {
    const wall = clock.wallNow();
    expect(Math.abs(wall - Date.now())).toBeLessThan(100);
  });

  // ── N2: anchorsPresent ─────────────────────────────────

  it("finalizeTurn includes anchorsPresent list", () => {
    clock.startTurn(sid, tid);
    clock.markAnchor(sid, tid, "speech_end");
    clock.markAnchor(sid, tid, "asr_final");

    const result = clock.finalizeTurn(sid, tid);
    expect(result.anchorsPresent).toContain("speech_end");
    expect(result.anchorsPresent).toContain("asr_final");
    expect(result.anchorsPresent).not.toContain("llm_first_delta");
    expect(result.anchorsPresent).not.toContain("tts_first_chunk");
  });

  it("anchorsPresent distinguishes missing from zero-duration", () => {
    clock.startTurn(sid, tid);
    // Mark speech_end and asr_final at nearly the same time (0ms ASR)
    clock.markAnchor(sid, tid, "speech_end");
    clock.markAnchor(sid, tid, "asr_final");

    const result = clock.finalizeTurn(sid, tid);
    // ASR is present (even if 0ms)
    expect(result.anchorsPresent).toContain("speech_end");
    expect(result.anchorsPresent).toContain("asr_final");
    expect(result.asrActualMs).toBeTypeOf("number");
    // LLM is NOT present
    expect(result.anchorsPresent).not.toContain("llm_first_delta");
    expect(result.llmActualMs).toBeNull();
  });
});
