/**
 * GAP-02-A / GAP-02-B — streamSpeak call-count tracing.
 *
 * Original goal (GAP-02-A, landed at c62f7c5): produce a falsifiable
 * answer to "how many times does `responsePipeline.streamSpeak` fire
 * per single user turn, and is each call fed a cumulative (vs delta)
 * prefix of the assistant text?" The trace confirmed GAP-02 REPRODUCED:
 * 2 calls per default MockLLM turn, second call's text being a
 * cumulative prefix of the first call's text.
 *
 * Post-fix goal (GAP-02-B, this commit / DEC-072): assert the fix
 * holds — exactly ONE `responsePipeline.streamSpeak` call per
 * assistant turn, fed the cumulative-final assembled text, with
 * downstream invariants (turn_finished timing, assistantText
 * equality, backchannel_only single-call control) preserved.
 *
 * Design constraints carried over from GAP-02-A:
 *   - test-only file, single file (no shared helper)
 *   - SpyingTtsProvider lives inside this file
 *   - The spy delegates to MockTTSProvider so the orchestrator's
 *     downstream onChunk fan-out (tts_chunk emission, playback
 *     state, appendAssistantText) behaves identically to a default
 *     run.
 *
 * Cases:
 *   1. multi-segment default reply           → expect spy.calls.length === 1
 *      (was 2 before DEC-072; cumulative-prefix re-submission
 *      eliminated by hoisting streamSpeak out of the LLM for-await
 *      loop and calling it once with the assembled-final text).
 *   2. backchannel_only single-segment reply → expect spy.calls.length === 1
 *      (control group; unchanged by DEC-072 — already a single call).
 *   3. spy throws on first call              → post-DEC-073 (GAP-02-C):
 *      orchestrator finalises the turn cleanly. The outer catch
 *      inside `runAssistantTurn` (added by DEC-073) swallows the
 *      rejection, emits `speaking_stopped {reason:"playback_error"}`,
 *      emits `turn_finished` envelope with
 *      `payload.status === "failed"`, transitions state back to
 *      `"listening"` with `reason: "error"`, and clears the active
 *      turn. Memory write and snapshot capture are intentionally
 *      skipped on the failure path. Captured unhandled rejections
 *      flips from `>= 1` (post-DEC-072 pin) to `=== 0` (post-DEC-073).
 *   4. mid-turn interrupt                    → SKIPPED. Stable
 *      interruption requires winning a race window between LLM
 *      chunks; DEC-072 narrows but does not close that window.
 *      Restoring this case belongs in GAP-02-C (or a dedicated
 *      interrupt-stability work package).
 *   5. turn_finished timing invariant        → still holds. With a
 *      single streamSpeak the invariant tightens (equality with
 *      mock TTS, strictly greater with real TTS); assistantText
 *      equality against the sole streamSpeak's text is unchanged.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { MockTTSProvider } from "../../src/providers/mockTtsProvider.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";

import type { StreamingTTSProvider } from "../../src/providers/interfaces.js";

// ── SpyingTtsProvider ───────────────────────────────────────────────────

interface SpyCall {
  callIndex: number;
  sessionId: string;
  turnId: string;
  text: string;
  startedAt: number;
  finishedAt: number;
  chunksEmitted: number;
}

class SpyingTtsProvider implements StreamingTTSProvider {
  public readonly providerVersion = "spy/1.0";
  public readonly calls: SpyCall[] = [];

  /** Optional throw-on-first-call hook for Case 3. */
  private throwOnce = false;

  private readonly delegate = new MockTTSProvider();

  enableThrowOnce(): void {
    this.throwOnce = true;
  }

  async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk?: (chunk: string, isFinal: boolean, timestamp: number) => void,
  ): Promise<void> {
    const callIndex = this.calls.length;
    const startedAt = Date.now();

    if (this.throwOnce) {
      // Single-shot — disarm so subsequent invocations (if any) succeed.
      this.throwOnce = false;
      this.calls.push({
        callIndex,
        sessionId,
        turnId,
        text,
        startedAt,
        finishedAt: Date.now(),
        chunksEmitted: 0,
      });
      throw new Error("spy: synthetic streamSpeak failure (Case 3)");
    }

    let chunksEmitted = 0;
    const wrappedOnChunk: (
      chunk: string,
      isFinal: boolean,
      ts: number,
    ) => void = (chunk, isFinal, ts) => {
      chunksEmitted += 1;
      if (onChunk) onChunk(chunk, isFinal, ts);
    };

    await this.delegate.streamSpeak(sessionId, turnId, text, wrappedOnChunk);

    this.calls.push({
      callIndex,
      sessionId,
      turnId,
      text,
      startedAt,
      finishedAt: Date.now(),
      chunksEmitted,
    });
  }

  stop(sessionId: string, turnId: string): void {
    this.delegate.stop(sessionId, turnId);
  }
}

// ── Fixtures ────────────────────────────────────────────────────────────

function makeFixture(
  envOverrides: Record<string, string | undefined> = {},
): {
  bus: EventBus;
  sessions: SessionManager;
  sent: ServerMessage[];
  spy: SpyingTtsProvider;
  orchestrator: DuplexOrchestrator;
  prevEnv: Record<string, string | undefined>;
} {
  // Snapshot then mutate env so afterEach can restore it deterministically.
  const keysToTouch = [
    "MOCK_LLM_DELAY_MS",
    "FALLBACK_DELAY_MS",
    "MOCK_OUTPUT_MODE",
    ...Object.keys(envOverrides),
  ];
  const prevEnv: Record<string, string | undefined> = {};
  for (const k of keysToTouch) prevEnv[k] = process.env[k];

  // Speed up the LLM cadence and prevent the fallback timer from firing
  // (mirrors `tests/orchestrator/duplexOrchestrator.test.ts` beforeEach).
  process.env.MOCK_LLM_DELAY_MS = "1";
  process.env.FALLBACK_DELAY_MS = "5000";
  for (const [k, v] of Object.entries(envOverrides)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }

  const bus = new EventBus();
  const sessions = new SessionManager();
  const sent: ServerMessage[] = [];
  const spy = new SpyingTtsProvider();
  const orchestrator = new DuplexOrchestrator(
    bus,
    sessions,
    (m) => sent.push(m),
    undefined,
    { tts: spy },
  );
  return { bus, sessions, sent, spy, orchestrator, prevEnv };
}

function restoreEnv(prevEnv: Record<string, string | undefined>): void {
  for (const [k, v] of Object.entries(prevEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

async function waitForTurn(timeoutMs = 900): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, timeoutMs));
}

function findTurnFinished(
  sent: ServerMessage[],
): Extract<ServerMessage, { type: "turn_finished" }> | undefined {
  return sent.find(
    (m): m is Extract<ServerMessage, { type: "turn_finished" }> =>
      m.type === "turn_finished",
  );
}

// ── Tests ───────────────────────────────────────────────────────────────

describe("GAP-02-A / GAP-02-B / GAP-02-C · streamSpeak call-count tracing and TTS-throw finalisation (post-DEC-073)", () => {
  let prevEnv: Record<string, string | undefined> = {};

  afterEach(() => {
    restoreEnv(prevEnv);
    prevEnv = {};
  });

  describe("Case 1 — multi-segment default reply (post-DEC-072)", () => {
    it("invokes streamSpeak exactly once per turn with the cumulative-final assembled text", async () => {
      const fx = makeFixture();
      prevEnv = fx.prevEnv;
      fx.orchestrator.startSession("s1", "dev");
      // Use a short (<=4 char) userText so MockLLMProvider.buildReply
      // falls through to DEFAULT_REPLY
      // "我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。"
      // which splits on [。！？] into exactly 2 sentence segments.
      // Pre-DEC-072 this would produce 2 streamSpeak calls (one per
      // LLM chunk, second carrying the cumulative prefix). Post-DEC-072
      // the LLM still yields the same 2 chunks — the orchestrator
      // collects them and issues a single streamSpeak after the loop
      // with the final assembled text.
      fx.orchestrator.injectTextTurn("s1", "hi");
      await waitForTurn();

      // Surface the observed numbers so the checkpoint can quote them.
      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-B Case 1] spy.calls.length=${fx.spy.calls.length}`,
      );
      for (const c of fx.spy.calls) {
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-B Case 1] call#${c.callIndex} text=${JSON.stringify(c.text)} chunksEmitted=${c.chunksEmitted}`,
        );
      }

      const EXPECTED_DEFAULT_REPLY =
        "我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。";

      // Post-DEC-072 invariant: exactly one streamSpeak per assistant
      // turn. Asserting == 1 (down from == 2) codifies the fix; if a
      // future commit re-introduces the per-chunk submission loop, this
      // test fails loudly and exposes the regression.
      expect(fx.spy.calls.length).toBe(1);

      // The sole call carries the cumulative-final assembled text —
      // semantically equivalent to the last LLM chunk's responsePayload.text
      // (MockLLMProvider's reply contract: every chunk's text is a
      // cumulative prefix; the last chunk's text is the full reply).
      expect(fx.spy.calls[0].text).toBe(EXPECTED_DEFAULT_REPLY);
      // The single call must process at least one TTS chunk (otherwise
      // the playback fan-out is broken). MockTTSProvider splits on a
      // chunk-size boundary so the exact number is implementation-
      // detail; assert the lower bound.
      expect(fx.spy.calls[0].chunksEmitted).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Case 2 — backchannel_only single-segment reply (control)", () => {
    it("invokes streamSpeak exactly once when MockLLM yields a single segment", async () => {
      const fx = makeFixture({ MOCK_OUTPUT_MODE: "backchannel_only" });
      prevEnv = fx.prevEnv;
      fx.orchestrator.startSession("s2", "dev");
      fx.orchestrator.injectTextTurn("s2", "hello");
      await waitForTurn();

      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-A Case 2] spy.calls.length=${fx.spy.calls.length}`,
      );
      for (const c of fx.spy.calls) {
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-A Case 2] call#${c.callIndex} text=${JSON.stringify(c.text)}`,
        );
      }

      // Control group: with the canned single-segment reply
      // ("嗯，我在。"), the for-await loop runs exactly once, so
      // streamSpeak must fire exactly once. This isolates the bug to
      // multi-chunk replies and rules out an additional duplicate-emit
      // source somewhere outside the loop.
      expect(fx.spy.calls.length).toBe(1);
      expect(fx.spy.calls[0].text.length).toBeGreaterThan(0);
    });
  });

  describe("Case 3 — spy throws on first streamSpeak (post-DEC-073 cleanup)", () => {
    it("orchestrator finalises the failed turn cleanly: turn_finished{failed}, speaking_stopped{playback_error}, state→listening, active turn cleared, no unhandled rejection", async () => {
      // DEC-073 (GAP-02-C) added an outer try/catch around the
      // existing streamWithLlm try/catch in `runAssistantTurn`. When
      // the spy throws on its first streamSpeak call, that outer catch
      // emits the failure-finalisation sequence (finishTurn(failed) /
      // updateSpeechPlaybackState({state:"error", stop_reason:
      // "playback_error"}) / speaking_stopped event / turn_finished
      // event + envelope with status:"failed" / transitionState to
      // listening with reason:"error" / syncClock cleanup) and then
      // `return;`, so `runAssistantTurn` resolves normally and no
      // unhandled rejection escapes to the process.
      //
      // We still attach a process-level listener to catch any stray
      // rejection (defensive; the new assertion is `=== 0`).
      const capturedRejections: unknown[] = [];
      const captureRejection = (reason: unknown) => {
        capturedRejections.push(reason);
      };
      process.on("unhandledRejection", captureRejection);
      try {
        const fx = makeFixture();
        prevEnv = fx.prevEnv;
        fx.spy.enableThrowOnce();
        fx.orchestrator.startSession("s3", "dev");
        fx.orchestrator.injectTextTurn("s3", "hello");
        await waitForTurn();
        // Drain microtasks so any pending rejection delivery completes
        // before we detach the listener and assert.
        await new Promise((r) => setImmediate(r));

        const tf = findTurnFinished(fx.sent);
        const stateChanges = fx.sent.filter(
          (m) => m.type === "state_changed",
        ) as Array<Extract<ServerMessage, { type: "state_changed" }>>;
        const eventEnvelopes = fx.sent.filter(
          (m): m is Extract<ServerMessage, { type: "event" }> =>
            m.type === "event",
        );
        const eventNames = eventEnvelopes.map(
          (m) => m.payload.event_name,
        );
        const speakingStopped = eventEnvelopes.find(
          (m) => m.payload.event_name === "speaking_stopped",
        );
        const lastStateChange = stateChanges[stateChanges.length - 1];

        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-C Case 3] spy.calls.length=${fx.spy.calls.length} (first call threw)`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-C Case 3] turn_finished present=${tf !== undefined} status=${tf?.payload.status ?? "n/a"} assistantText=${JSON.stringify(tf?.payload.assistantText ?? "")}`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-C Case 3] speaking_stopped present=${speakingStopped !== undefined} reason=${(speakingStopped?.payload.payload as { reason?: string } | undefined)?.reason ?? "n/a"}`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-C Case 3] state_changes=${stateChanges.map((s) => `${s.payload.from}->${s.payload.to}(${s.payload.reason})`).join(", ")}`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-C Case 3] event_names=${eventNames.join(", ")}`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-C Case 3] captured_unhandled_rejections=${capturedRejections.length}`,
        );

        // Core post-DEC-073 invariants:
        //   - Spy still recorded its single call (the throw path was
        //     exercised);
        //   - No unhandled rejection escaped to the process (the
        //     outer catch in runAssistantTurn absorbed it);
        //   - turn_finished envelope was sent with explicit
        //     "failed" status — the Debug Console / Presence Console /
        //     Unity never see a stalled turn;
        //   - speaking_stopped event was emitted with the
        //     playback_error reason so the avatar / Presence Console
        //     can collapse the speaking visual;
        //   - last state_changed brought the duplex state back to
        //     "listening" with reason "error" so the next user
        //     utterance starts a fresh turn;
        //   - the active turn was cleared on the SessionManager side
        //     so subsequent turn-controller actions short-circuit.
        expect(fx.spy.calls.length).toBe(1);
        expect(capturedRejections.length).toBe(0);

        expect(tf).toBeDefined();
        expect(tf!.payload.status).toBe("failed");
        // First-call throw means no onChunk fired, so the
        // orchestrator-accumulated assistantText is the empty string
        // (appendAssistantText was never called for this turn).
        expect(tf!.payload.assistantText).toBe("");

        expect(speakingStopped).toBeDefined();
        const speakingStoppedReason = (speakingStopped!.payload
          .payload as { reason?: string }).reason;
        expect(speakingStoppedReason).toBe("playback_error");

        expect(lastStateChange).toBeDefined();
        expect(lastStateChange.payload.to).toBe("listening");
        expect(lastStateChange.payload.reason).toBe("error");

        const failedTurnId = fx.spy.calls[0].turnId;
        expect(fx.sessions.isActiveTurn("s3", failedTurnId)).toBe(false);
      } finally {
        process.off("unhandledRejection", captureRejection);
      }
    });
  });

  // NOTE: Case 4 (mid-turn interrupt) is SKIPPED on the 1d43bbb baseline
  // per owner spec ("若无法稳定实现，标注为 skipped 或 INCONCLUSIVE，不要
  // 硬造不稳定测试"). Stable mid-turn interrupt requires winning a race
  // window between two MockLLM yields (~90 ms apart with the test-mode
  // override) and ingesting a barge-in AudioFrame, which is timing-
  // sensitive enough that flake-rate would exceed the value of the
  // signal. Recorded here as a sentinel so the gap stays visible in
  // future audits; if and when GAP-02-B redesigns the streamSpeak
  // lifecycle, an interrupt assertion should be added then.
  describe.skip("Case 4 — mid-turn interrupt (SKIPPED, see comment)", () => {
    it("post-interrupt streamSpeak count does not grow", () => {
      expect(true).toBe(false); // unreachable; describe.skip suppresses
    });
  });

  describe("Case 5 — turn_finished timing invariant", () => {
    it("turn_finished.timestamp >= last spy.finishedAt and assistantText matches last streamSpeak text", async () => {
      const fx = makeFixture();
      prevEnv = fx.prevEnv;
      fx.orchestrator.startSession("s5", "dev");
      // Match Case 1's short-userText routing so the segment count is
      // predictable; the timing invariant is independent of the count
      // but the assistantText equality depends on the last streamSpeak
      // having been the cumulative-final text, which holds for both
      // 2-segment and 3-segment replies. Pin to the same 2-segment
      // path for symmetry.
      fx.orchestrator.injectTextTurn("s5", "hi");
      await waitForTurn();

      const tf = findTurnFinished(fx.sent);
      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-A Case 5] sent.types=${fx.sent.map((m) => m.type).join(",")}`,
      );
      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-A Case 5] spy.calls.length=${fx.spy.calls.length}`,
      );
      expect(fx.spy.calls.length).toBeGreaterThanOrEqual(1);
      expect(tf).toBeDefined();

      const lastCall = fx.spy.calls[fx.spy.calls.length - 1];
      const lastFinishedAt = Math.max(...fx.spy.calls.map((c) => c.finishedAt));

      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-A Case 5] turn_finished.timestamp=${tf!.timestamp} lastSpyFinishedAt=${lastFinishedAt} drift_ms=${tf!.timestamp - lastFinishedAt}`,
      );
      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-A Case 5] turn_finished.assistantText=${JSON.stringify(tf!.payload.assistantText)}`,
      );
      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-A Case 5] lastStreamSpeakText=${JSON.stringify(lastCall.text)}`,
      );

      // Timing invariant: turn_finished is sent after the for-await loop
      // exits, which means it is sent strictly after the last
      // `await streamSpeak` resolved. The literal `>=` is what the
      // GAP-02 cost story rests on: every extra streamSpeak before the
      // last one pushes turn_finished later than the perceived audio
      // duration.
      expect(tf!.timestamp).toBeGreaterThanOrEqual(lastFinishedAt);

      // The orchestrator calls `appendAssistantText(... finalPayload.text)`
      // inside the onChunk callback (duplexOrchestrator.ts:856). Because
      // finalPayload.text is cumulative and the Nth streamSpeak call
      // receives the full accumulated string, the last
      // `appendAssistantText` write — which is what turn_finished
      // reports — equals the last streamSpeak's text argument.
      expect(tf!.payload.assistantText).toBe(lastCall.text);
    });
  });
});
