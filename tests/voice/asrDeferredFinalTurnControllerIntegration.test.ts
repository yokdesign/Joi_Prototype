/**
 * DEC-121 — WP-VOICE-ASR-DEFERRED-FINAL-TURNCONTROLLER-INTEGRATION-IMPLEMENT
 *
 * Proves that `TurnController` consumes the real async ASR final via the
 * non-interface `awaitFinal(sessionId, turnId, timeoutMs?)` bridge, using a
 * bounded, NON-BLOCKING wait realized across audio frames.
 *
 * Constraints under test:
 *  - MockASRProvider (sync, no bridge) behavior is unchanged.
 *  - Synchronous-final path is preserved even when a bridge exists.
 *  - Async provider no longer loses the final when it arrives before timeout.
 *  - Timeout falls back to best-effort and never hangs.
 *  - Late final after timeout does not contaminate the next turn.
 *  - Reset / aborted / turn-mismatch finals are discarded.
 *  - Turn isolation works across sessions (sessionId + turnId).
 *  - Gate-off (Mock) does not await.
 *
 * No network, no OPC, no audio files, no real SenseVoice. The async provider is
 * an injected fake. The frozen `StreamingASRProvider` interface is not touched.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { TurnController, type TurnControllerAction } from "../../src/orchestrator/turnController.js";
import { evaluateMinContentGate } from "../../src/orchestrator/minContentGate.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { DuplexStateMachine } from "../../src/duplex/stateMachine.js";
import { MockASRProvider } from "../../src/providers/mockAsrProvider.js";
import type { AudioFrame, CurrentTurnTranscript } from "../../src/types.js";

// ── Transcript helpers ──────────────────────────────────────────────────────

function mkTranscript(
  sessionId: string,
  turnId: string,
  isFinal: boolean,
  text: string
): CurrentTurnTranscript {
  return {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: text ? 0.9 : 0,
    session_id: sessionId,
    turn_id: turnId,
    text_partial: text,
    text_final: isFinal ? text : "",
    is_final: isFinal,
    language: "zh-CN",
    segment_start_ms: 0,
    segment_end_ms: Date.now(),
    source_type: "voice"
  };
}

// ── Fake async ASR provider (mirrors SenseVoice Direction-1 shape) ──────────
// flushFinal returns a NON-final best-effort immediately (never blocks); the
// true final is exposed through the non-interface awaitFinal bridge.

class FakeAsyncAsr {
  readonly providerVersion = "fake-async-asr";
  private readonly resolvers = new Map<string, (t: CurrentTurnTranscript) => void>();
  resetCalls: Array<{ sessionId: string; turnId?: string }> = [];

  pushFrame(sessionId: string, turnId: string, _frame: AudioFrame): CurrentTurnTranscript {
    return mkTranscript(sessionId, turnId, false, "");
  }

  flushFinal(sessionId: string, turnId: string, _timestamp: number): CurrentTurnTranscript {
    return mkTranscript(sessionId, turnId, false, "");
  }

  reset(sessionId: string, turnId?: string): void {
    this.resetCalls.push({ sessionId, turnId });
  }

  awaitFinal(sessionId: string, turnId: string, _timeoutMs?: number): Promise<CurrentTurnTranscript> {
    return new Promise<CurrentTurnTranscript>((resolve) => {
      this.resolvers.set(`${sessionId}:${turnId}`, resolve);
    });
  }

  /** Test hook: deliver the true final for a turn. */
  resolveFinal(sessionId: string, turnId: string, text: string): void {
    const r = this.resolvers.get(`${sessionId}:${turnId}`);
    if (r) r(mkTranscript(sessionId, turnId, true, text));
  }

  /** Test hook: deliver a custom final transcript for edge-case fields. */
  resolveTranscript(sessionId: string, turnId: string, transcript: CurrentTurnTranscript): void {
    const r = this.resolvers.get(`${sessionId}:${turnId}`);
    if (r) r(transcript);
  }

  hasPending(sessionId: string, turnId: string): boolean {
    return this.resolvers.has(`${sessionId}:${turnId}`);
  }
}

// A provider that exposes awaitFinal BUT returns a synchronous final, to prove
// the sync path is preserved even when a bridge is present.
class FakeSyncWithBridgeAsr extends FakeAsyncAsr {
  override flushFinal(sessionId: string, turnId: string): CurrentTurnTranscript {
    return mkTranscript(sessionId, turnId, true, "sync-final");
  }
}

// ── Frame harness ───────────────────────────────────────────────────────────

let seq = 0;
const SPEECH_AMP = 4000; // RMS well above dev startThreshold (550)
const SILENCE_AMP = 0;

function frame(sessionId: string, amplitude: number, frameMs = 20): AudioFrame {
  const pcm = new Int16Array(320).fill(amplitude);
  return {
    sessionId,
    seq: seq++,
    timestamp: Date.now(),
    pcm16: pcm,
    sampleRate: 16000,
    channels: 1,
    frameMs
  };
}

function feed(tc: TurnController, sessionId: string, amplitude: number, count = 1): TurnControllerAction[] {
  const out: TurnControllerAction[] = [];
  for (let i = 0; i < count; i++) out.push(...tc.ingestAudio(frame(sessionId, amplitude)));
  return out;
}

/**
 * Drive VAD: speech onset (>=120ms) then silence to trigger isSpeechEnd.
 * Silence is sized comfortably above the dev preset silenceMsToEnd (DEC-131 r9
 * raised it 500 -> 900ms) plus the adaptive end hysteresis; the extra trailing
 * silence is harmless (a turn in deferred-final wait returns no actions).
 */
function driveToSpeechEnd(tc: TurnController, sessionId: string): TurnControllerAction[] {
  const out: TurnControllerAction[] = [];
  out.push(...feed(tc, sessionId, SPEECH_AMP, 8)); // ~160ms speech -> speech_started
  out.push(...feed(tc, sessionId, SILENCE_AMP, 70)); // ~1400ms silence -> speech_ended
  return out;
}

function finals(actions: TurnControllerAction[]): Extract<TurnControllerAction, { type: "transcript_final" }>[] {
  return actions.filter((a): a is Extract<TurnControllerAction, { type: "transcript_final" }> => a.type === "transcript_final");
}

const tick = () => new Promise((r) => setImmediate(r));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PRODUCTION_DEFAULT_CONTINUATION_GRACE_MS = 2500;
const REALTIME_CANDIDATE_CONTINUATION_GRACE_MS = 1000;
const EXPERIMENTAL_CONTINUATION_GRACE_MS = 800;
const flushResolvedFinal = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

// ── Tests ───────────────────────────────────────────────────────────────────

describe("DEC-121 TurnController deferred ASR final integration", () => {
  let sessions: SessionManager;
  let stateMachine: DuplexStateMachine;

  beforeEach(() => {
    seq = 0;
    sessions = new SessionManager();
    stateMachine = new DuplexStateMachine(sessions);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function makeController(asr: unknown, deferredFinalTimeoutMs = 40, asrFinalContinuationGraceMs = 0): TurnController {
    return new TurnController(sessions, stateMachine, asr as never, { deferredFinalTimeoutMs, asrFinalContinuationGraceMs });
  }

  function pendingFinalCount(tc: TurnController): number {
    return (tc as unknown as { pendingFinalBySession: Map<string, unknown> }).pendingFinalBySession.size;
  }

  it("MockASRProvider path is unchanged: synchronous final on the speech_end frame", () => {
    sessions.setMode("mock", "dev");
    const tc = makeController(new MockASRProvider());
    const actions = driveToSpeechEnd(tc, "mock");
    const f = finals(actions);
    expect(f).toHaveLength(1);
    expect(f[0].transcript.is_final).toBe(true);
    // No deferral state should be created for a sync provider.
    expect((tc as unknown as { pendingFinalBySession: Map<string, unknown> }).pendingFinalBySession.size).toBe(0);
  });

  it("sync final is preserved even when an awaitFinal bridge exists", () => {
    sessions.setMode("syncbridge", "dev");
    const tc = makeController(new FakeSyncWithBridgeAsr());
    const actions = driveToSpeechEnd(tc, "syncbridge");
    const f = finals(actions);
    expect(f).toHaveLength(1);
    expect(f[0].transcript.text_final).toBe("sync-final");
    expect((tc as unknown as { pendingFinalBySession: Map<string, unknown> }).pendingFinalBySession.size).toBe(0);
  });

  it("async provider: final arriving before timeout is consumed by the current turn", async () => {
    sessions.setMode("s1", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 200);

    const speechEndActions = driveToSpeechEnd(tc, "s1");
    // Deferred: no final emitted yet.
    expect(finals(speechEndActions)).toHaveLength(0);
    const turnId = sessions.getActiveTurn("s1")!.turnId;
    expect(asr.hasPending("s1", turnId)).toBe(true);

    // Real final arrives within budget.
    asr.resolveFinal("s1", turnId, "你好 Joi");
    await tick();

    // Next silence frame finalizes with the real final text.
    const after = feed(tc, "s1", SILENCE_AMP, 1);
    const f = finals(after);
    expect(f).toHaveLength(1);
    expect(f[0].transcript.text_final).toBe("你好 Joi");
    expect(f[0].turnId).toBe(turnId);
    expect(asr.resetCalls).toContainEqual({ sessionId: "s1", turnId });
  });

  it("prefers a longer partial when the async final is a prefix of the partial", async () => {
    sessions.setMode("s1", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000, 0);

    driveToSpeechEnd(tc, "s1");
    const turnId = sessions.getActiveTurn("s1")!.turnId;
    asr.resolveTranscript("s1", turnId, {
      ...mkTranscript("s1", turnId, true, "好的，这一轮就到"),
      text_partial: "好的，这一轮就到这里。",
    });
    await tick();

    const after = feed(tc, "s1", SILENCE_AMP, 1);
    const f = finals(after);
    expect(f).toHaveLength(1);
    expect(f[0].transcript.text_final).toBe("好的，这一轮就到这里。");
    expect(f[0].transcript.text_partial).toBe("好的，这一轮就到这里。");
  });

  it("timeout: bounded fallback to best-effort, no hang", async () => {
    sessions.setMode("s1", "dev");
    const asr = new FakeAsyncAsr(); // never resolves -> deadline path
    const tc = makeController(asr, 30);

    const speechEndActions = driveToSpeechEnd(tc, "s1");
    expect(finals(speechEndActions)).toHaveLength(0); // deferred, not finalized yet

    // Wait past the bounded deadline (timeout + margin).
    await sleep(320);
    const after = feed(tc, "s1", SILENCE_AMP, 1);
    const f = finals(after);
    expect(f).toHaveLength(1);
    expect(f[0].transcript.text_final).toBe(""); // best-effort fallback
  });

  it("late final after timeout does not contaminate the next turn", async () => {
    sessions.setMode("s1", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 30);

    driveToSpeechEnd(tc, "s1");
    const turn1 = sessions.getActiveTurn("s1")!.turnId;

    // Deadline fallback (best-effort empty).
    await sleep(320);
    const finalize1 = feed(tc, "s1", SILENCE_AMP, 1);
    expect(finals(finalize1)).toHaveLength(1);
    expect(finals(finalize1)[0].transcript.text_final).toBe("");

    // A LATE real final for turn1 arrives after finalization -> must be ignored.
    asr.resolveFinal("s1", turn1, "ghost late text");
    await tick();

    // Orchestrator completes/clears the finished turn (simulated here), then a
    // brand-new turn starts and is finalized with its own real final.
    sessions.invalidateActiveTurn("s1");
    const turn2Actions = driveToSpeechEnd(tc, "s1");
    expect(finals(turn2Actions)).toHaveLength(0);
    const turn2 = sessions.getActiveTurn("s1")!.turnId;
    expect(turn2).not.toBe(turn1);
    asr.resolveFinal("s1", turn2, "fresh turn text");
    await tick();
    const finalize2 = feed(tc, "s1", SILENCE_AMP, 1);
    const f = finals(finalize2);
    expect(f).toHaveLength(1);
    expect(f[0].turnId).toBe(turn2);
    expect(f[0].transcript.text_final).toBe("fresh turn text");
    expect(f[0].transcript.text_final).not.toContain("ghost");
  });

  it("turn isolation across sessions: each session consumes its own final", async () => {
    sessions.setMode("a", "dev");
    sessions.setMode("b", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 200);

    driveToSpeechEnd(tc, "a");
    driveToSpeechEnd(tc, "b");
    const turnA = sessions.getActiveTurn("a")!.turnId;
    const turnB = sessions.getActiveTurn("b")!.turnId;

    asr.resolveFinal("a", turnA, "alpha");
    asr.resolveFinal("b", turnB, "bravo");
    await tick();

    const fa = finals(feed(tc, "a", SILENCE_AMP, 1));
    const fb = finals(feed(tc, "b", SILENCE_AMP, 1));
    expect(fa).toHaveLength(1);
    expect(fb).toHaveLength(1);
    expect(fa[0].transcript.text_final).toBe("alpha");
    expect(fb[0].transcript.text_final).toBe("bravo");
  });

  it("user resuming after a fast async final but before continuation grace keeps the turn open", async () => {
    sessions.setMode("s1", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000, 1000);

    driveToSpeechEnd(tc, "s1");
    const turnId = sessions.getActiveTurn("s1")!.turnId;
    asr.resolveFinal("s1", turnId, "premature first segment");
    await tick();

    const resumeActions = feed(tc, "s1", SPEECH_AMP, 8);
    expect(finals(resumeActions)).toHaveLength(0);
    expect(sessions.getActiveTurn("s1")!.turnId).toBe(turnId);
    expect((tc as unknown as { pendingFinalBySession: Map<string, unknown> }).pendingFinalBySession.size).toBe(0);
  });

  it("production default waits 2500ms before emitting a resolved ASR final", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    sessions.setMode("default-grace", "dev");
    const asr = new FakeAsyncAsr();
    const tc = new TurnController(sessions, stateMachine, asr as never, { deferredFinalTimeoutMs: 5000 });

    driveToSpeechEnd(tc, "default-grace");
    const turnId = sessions.getActiveTurn("default-grace")!.turnId;
    asr.resolveFinal("default-grace", turnId, "default grace final");
    await flushResolvedFinal();

    vi.advanceTimersByTime(PRODUCTION_DEFAULT_CONTINUATION_GRACE_MS - 1);
    expect(finals(feed(tc, "default-grace", SILENCE_AMP, 1))).toHaveLength(0);
    expect(pendingFinalCount(tc)).toBe(1);

    vi.advanceTimersByTime(1);
    const emitted = finals(feed(tc, "default-grace", SILENCE_AMP, 1));
    expect(emitted).toHaveLength(1);
    expect(emitted[0].turnId).toBe(turnId);
    expect(emitted[0].transcript.text_final).toBe("default grace final");
    expect(pendingFinalCount(tc)).toBe(0);
  });

  it("1000ms candidate finalizes cleanly once and leaves no duplicate transcript_final", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(2_000_000);
    sessions.setMode("candidate-grace", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000, REALTIME_CANDIDATE_CONTINUATION_GRACE_MS);

    driveToSpeechEnd(tc, "candidate-grace");
    const turnId = sessions.getActiveTurn("candidate-grace")!.turnId;
    asr.resolveFinal("candidate-grace", turnId, "candidate grace final");
    await flushResolvedFinal();

    vi.advanceTimersByTime(REALTIME_CANDIDATE_CONTINUATION_GRACE_MS - 1);
    expect(finals(feed(tc, "candidate-grace", SILENCE_AMP, 1))).toHaveLength(0);

    vi.advanceTimersByTime(1);
    const emitted = finals(feed(tc, "candidate-grace", SILENCE_AMP, 1));
    expect(emitted).toHaveLength(1);
    expect(emitted[0].turnId).toBe(turnId);
    expect(emitted[0].transcript.text_final).toBe("candidate grace final");
    expect(asr.resetCalls).toContainEqual({ sessionId: "candidate-grace", turnId });
    expect(finals(feed(tc, "candidate-grace", SILENCE_AMP, 5))).toHaveLength(0);
  });

  it("800ms experimental grace protects only the shorter continuation window", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(3_000_000);
    sessions.setMode("experimental-resume", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000, EXPERIMENTAL_CONTINUATION_GRACE_MS);

    driveToSpeechEnd(tc, "experimental-resume");
    const turnId = sessions.getActiveTurn("experimental-resume")!.turnId;
    asr.resolveFinal("experimental-resume", turnId, "experimental grace final");
    await flushResolvedFinal();

    vi.advanceTimersByTime(EXPERIMENTAL_CONTINUATION_GRACE_MS - 1);
    const resumeActions = feed(tc, "experimental-resume", SPEECH_AMP, 8);
    expect(finals(resumeActions)).toHaveLength(0);
    expect(sessions.getActiveTurn("experimental-resume")!.turnId).toBe(turnId);
    expect(pendingFinalCount(tc)).toBe(0);
  });

  it("800ms experimental grace finalizes before the current 1000ms candidate window", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(4_000_000);
    sessions.setMode("experimental-finalize", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000, EXPERIMENTAL_CONTINUATION_GRACE_MS);

    driveToSpeechEnd(tc, "experimental-finalize");
    const turnId = sessions.getActiveTurn("experimental-finalize")!.turnId;
    asr.resolveFinal("experimental-finalize", turnId, "experimental boundary final");
    await flushResolvedFinal();

    vi.advanceTimersByTime(EXPERIMENTAL_CONTINUATION_GRACE_MS);
    const emitted = finals(feed(tc, "experimental-finalize", SILENCE_AMP, 1));
    expect(emitted).toHaveLength(1);
    expect(emitted[0].turnId).toBe(turnId);
    expect(emitted[0].transcript.text_final).toBe("experimental boundary final");
    expect(REALTIME_CANDIDATE_CONTINUATION_GRACE_MS).toBeGreaterThan(EXPERIMENTAL_CONTINUATION_GRACE_MS);
  });

  it("800ms experimental min-content final stays suppressible and non-duplicated", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(5_000_000);
    sessions.setMode("experimental-min-content", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000, EXPERIMENTAL_CONTINUATION_GRACE_MS);

    driveToSpeechEnd(tc, "experimental-min-content");
    const turnId = sessions.getActiveTurn("experimental-min-content")!.turnId;
    asr.resolveFinal("experimental-min-content", turnId, "嗯");
    await flushResolvedFinal();

    vi.advanceTimersByTime(EXPERIMENTAL_CONTINUATION_GRACE_MS);
    const emitted = finals(feed(tc, "experimental-min-content", SILENCE_AMP, 1));
    expect(emitted).toHaveLength(1);
    expect(emitted[0].turnId).toBe(turnId);
    expect(evaluateMinContentGate(emitted[0].transcript.text_final)).toMatchObject({
      suppress: true,
      reason: "filler_only",
    });
    expect(finals(feed(tc, "experimental-min-content", SILENCE_AMP, 5))).toHaveLength(0);
  });

  it("user resuming speech within the wait window abandons the deferred final", async () => {
    sessions.setMode("s1", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000);

    driveToSpeechEnd(tc, "s1");
    const turnId = sessions.getActiveTurn("s1")!.turnId;
    expect((tc as unknown as { pendingFinalBySession: Map<string, unknown> }).pendingFinalBySession.size).toBe(1);

    // User resumes speaking before the final resolves -> deferral abandoned,
    // normal flow continues on the same active turn.
    feed(tc, "s1", SPEECH_AMP, 8);
    expect((tc as unknown as { pendingFinalBySession: Map<string, unknown> }).pendingFinalBySession.size).toBe(0);
    expect(sessions.getActiveTurn("s1")!.turnId).toBe(turnId);

    // A late resolution for the abandoned record is harmless.
    asr.resolveFinal("s1", turnId, "stale");
    await tick();
  });

  it("ingestAudio remains synchronous (returns an array, never a Promise) while waiting", () => {
    sessions.setMode("s1", "dev");
    const asr = new FakeAsyncAsr();
    const tc = makeController(asr, 5000);
    driveToSpeechEnd(tc, "s1");
    const result = tc.ingestAudio(frame("s1", SILENCE_AMP));
    expect(Array.isArray(result)).toBe(true);
    expect(result).toHaveLength(0); // waiting: no turn-advancing actions
  });
});
