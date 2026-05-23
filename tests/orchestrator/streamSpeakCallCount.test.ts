/**
 * GAP-02-A — streamSpeak call-count tracing (test-only, observation-only).
 *
 * Goal: produce a falsifiable answer to "in the 1d43bbb baseline, how many
 * times does `responsePipeline.streamSpeak` fire per single user turn, and
 * is each call fed a cumulative (vs delta) prefix of the assistant text?"
 *
 * Design constraints from the GAP-02-A plan and owner decisions:
 *   - test-only, single file, no src/** change
 *   - no DEC, no frozen-path edit, no governance file touch
 *   - SpyingTtsProvider lives inside this file (no shared helper)
 *   - The spy delegates to MockTTSProvider so the orchestrator's downstream
 *     onChunk fan-out (tts_chunk emission, playback state, appendAssistantText)
 *     behaves identically to a default run.
 *
 * Static prediction (from reading
 * `src/orchestrator/duplexOrchestrator.ts:790-871` on 1d43bbb): the
 * `await responsePipeline.streamSpeak(...)` call sits inside the
 * `for await (const chunk of ...)` loop, so one streamSpeak per yielded
 * LLM chunk. MockLLMProvider yields one chunk per sentence-segment, and
 * each chunk's `responsePayload.text` is the cumulative prefix. The
 * default mock reply splits on `[。！？]` into 2 segments, so the
 * predicted call count for Case 1 is 2.
 *
 * Cases:
 *   1. multi-segment default reply           → expect spy.calls.length === 2
 *   2. backchannel_only single-segment reply → expect spy.calls.length === 1
 *   3. spy throws on first call              → record orchestrator behavior
 *      (no pre-set verdict, see test body for what we capture)
 *   4. mid-turn interrupt                    → SKIPPED per owner spec:
 *      "若无法稳定实现，标注为 skipped 或 INCONCLUSIVE，不要硬造不稳定测试"
 *      Stable interruption requires an ingestAudio barge-in race window
 *      between two LLM chunks which is timing-sensitive on the 1d43bbb
 *      mock pipeline. Recorded as SKIPPED rather than fabricated.
 *   5. turn_finished timing invariant        → expect turn_finished
 *      timestamp >= max(spy.calls[*].finishedAt) and
 *      payload.assistantText === last streamSpeak's text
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

describe("GAP-02-A · streamSpeak call-count tracing (1d43bbb baseline)", () => {
  let prevEnv: Record<string, string | undefined> = {};

  afterEach(() => {
    restoreEnv(prevEnv);
    prevEnv = {};
  });

  describe("Case 1 — multi-segment default reply", () => {
    it("invokes streamSpeak once per yielded LLM chunk (cumulative-text mode)", async () => {
      const fx = makeFixture();
      prevEnv = fx.prevEnv;
      fx.orchestrator.startSession("s1", "dev");
      // Use a short (<=4 char) userText so MockLLMProvider.buildReply
      // falls through to DEFAULT_REPLY
      // "我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。"
      // which splits on [。！？] into exactly 2 sentence segments. Long
      // inputs route through the userText-echo branch and yield 3
      // segments, which would still demonstrate GAP-02 but break the
      // exact-count assertion. The cumulative-prefix assertion below
      // is the bug-revealing one; the exact count just pins the
      // reproduction to the 1d43bbb baseline.
      fx.orchestrator.injectTextTurn("s1", "hi");
      await waitForTurn();

      // Surface the observed numbers so the checkpoint can quote them
      // verbatim regardless of REPRODUCED / NOT REPRODUCED branch.
      // eslint-disable-next-line no-console
      console.log(
        `[GAP-02-A Case 1] spy.calls.length=${fx.spy.calls.length}`,
      );
      for (const c of fx.spy.calls) {
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-A Case 1] call#${c.callIndex} text=${JSON.stringify(c.text)} chunksEmitted=${c.chunksEmitted}`,
        );
      }

      // Static prediction on 1d43bbb: streamSpeak fires once per LLM
      // chunk, and MockLLMProvider yields one chunk per sentence-segment
      // of the default reply (split on [。！？]). The default reply
      // "我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。"
      // produces exactly 2 segments. Asserting == 2 codifies the
      // REPRODUCED verdict; if a future commit makes the orchestrator
      // call streamSpeak only once, this test will fail loudly and
      // expose the regression for re-evaluation.
      expect(fx.spy.calls.length).toBe(2);

      // The cumulative-text mode is the second half of the GAP-02 cost
      // mechanism: the Nth invocation re-feeds the first N-1 segments to
      // the TTS provider. Asserting the prefix relation documents this.
      expect(fx.spy.calls[1].text.startsWith(fx.spy.calls[0].text)).toBe(
        true,
      );
      expect(fx.spy.calls[1].text.length).toBeGreaterThan(
        fx.spy.calls[0].text.length,
      );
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

  describe("Case 3 — spy throws on first streamSpeak (observation, no preset verdict)", () => {
    it("records orchestrator behavior when the TTS adapter rejects the first call", async () => {
      // The orchestrator's runAssistantTurn is invoked via
      // `void this.runAssistantTurn(...)` from injectTextTurn
      // (duplexOrchestrator.ts:433). The try/catch around streamWithLlm
      // only attempts a fallback when `activeRole !== "primary_dialogue"
      //  && !firstTokenSeen`; since streamSpeak fires *after* firstTokenSeen
      // is set to true (line 817 vs line 843), our spy-throw escapes the
      // catch and the orphan promise becomes an unhandled rejection.
      //
      // That is exactly the observation Case 3 wants to capture: the
      // 1d43bbb baseline does NOT recover from a mid-turn TTS adapter
      // failure on the primary dialogue path. To capture it cleanly
      // without poisoning vitest's process-level reporter, we attach a
      // local listener that records the rejection and assert against
      // the recorded value, then detach.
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
        // Give microtasks a chance to deliver the unhandled rejection
        // before we detach the listener.
        await new Promise((r) => setImmediate(r));

        const tf = findTurnFinished(fx.sent);
        const stateChanges = fx.sent.filter(
          (m) => m.type === "state_changed",
        ) as Array<Extract<ServerMessage, { type: "state_changed" }>>;
        const eventNames = fx.sent
          .filter((m) => m.type === "event")
          .map(
            (m) =>
              (m as Extract<ServerMessage, { type: "event" }>).payload
                .event_name,
          );

        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-A Case 3] spy.calls.length=${fx.spy.calls.length} (first call threw)`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-A Case 3] turn_finished present=${tf !== undefined} status=${tf?.payload.status ?? "n/a"}`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-A Case 3] state_changes=${stateChanges.map((s) => `${s.payload.from}->${s.payload.to}`).join(", ")}`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-A Case 3] event_names=${eventNames.join(", ")}`,
        );
        // eslint-disable-next-line no-console
        console.log(
          `[GAP-02-A Case 3] captured_unhandled_rejections=${capturedRejections.length} sample=${capturedRejections[0] instanceof Error ? capturedRejections[0].message : String(capturedRejections[0])}`,
        );

        // Observation-only assertions:
        //   - The spy must have been hit at least once (otherwise the
        //     throw path was never exercised).
        //   - The unhandled rejection observed at the process level
        //     confirms the orchestrator does NOT recover from a mid-turn
        //     primary-path TTS failure; the orphan promise from
        //     `void runAssistantTurn(...)` carries the spy's error all
        //     the way up. Capturing >=1 here is the documented evidence;
        //     not a verdict on whether that behavior is desirable.
        expect(fx.spy.calls.length).toBeGreaterThanOrEqual(1);
        expect(capturedRejections.length).toBeGreaterThanOrEqual(1);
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
