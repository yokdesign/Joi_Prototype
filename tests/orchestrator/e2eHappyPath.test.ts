/**
 * WP-B3 — HIMO Core Runtime end-to-end happy-path coverage.
 *
 * Goal:
 *   Pin the smallest end-to-end mock chain that exercises the
 *   HIMO Core Runtime's complete happy path:
 *
 *     start_session
 *       → injectTextTurn
 *       → DuplexOrchestrator
 *       → ResponsePipeline (indirect, via streamSpeak)
 *       → MockLLMProvider (default)
 *       → MockTTSProvider (default, no spy)
 *       → ServerMessage stream (tts_chunk + turn_finished)
 *       → final duplex state returns to "listening"
 *
 * Why this exists (post AUDIT-01 / Doc 45 §22):
 *   The audit flagged the absence of a single mock-driven end-to-end
 *   regression that asserts the assembled event order and final
 *   state. Individual subsystems are well-covered (duplexOrchestrator,
 *   streamSpeakCallCount, responsePipeline, mock providers), but no
 *   single test today proves that the assembled chain — under the
 *   GAP-02-B / GAP-02-C (DEC-072 / DEC-073) invariants — flows
 *   cleanly from session start to listening-state return.
 *
 * Test-only invariants asserted (no src/** modification):
 *   1. `turn_started` envelope emitted with non-empty turnId.
 *   2. state transitions contain the happy-path closure chain
 *      `listening -> thinking -> speaking -> listening` (in order).
 *      Post-turn idle transitions like `listening -> silent_presence`
 *      are accepted but not required; this test asserts the closure
 *      chain only.
 *   3. at least one `tts_chunk` envelope emitted, each carrying the
 *      same turnId as `turn_started`.
 *   4. `event` envelope `speaking_started` emitted (post-GAP-02-B
 *      streamSpeak invariant — the single streamSpeak fires before
 *      turn_finished).
 *   5. `turn_finished` envelope emitted with status === "completed"
 *      and assistantText equal to the MockLLM default reply (the
 *      cumulative-final text per DEC-072).
 *   6. the `speaking -> listening` transition that closes the turn
 *      carries a non-error reason (post-DEC-073: error path would
 *      set reason="error"; happy path must not).
 *   7. session active turn cleared after turn_finished (no stuck turn).
 *
 * Cross-references:
 *   - tests/orchestrator/streamSpeakCallCount.test.ts (GAP-02-B/C
 *     streamSpeak call-count + TTS-throw finalisation invariants)
 *   - tests/orchestrator/duplexOrchestrator.test.ts (lower-level
 *     state-machine invariants)
 *   - DECISION_LOG.md DEC-072 / DEC-073 (the fixes this test guards)
 *   - Docs/45_Project_Audit_2026-05-24_zh.md §22 (audit finding that
 *     prompted this test)
 *
 * Hard non-claims:
 *   - No real LLM / TTS / ASR call. MockLLMProvider + MockTTSProvider
 *     only. No API key required.
 *   - No camera / microphone access.
 *   - No artifact write outside vitest's in-memory state.
 *   - No long real-time sleep beyond the existing 900 ms test-window
 *     used by streamSpeakCallCount.test.ts.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { MockTTSProvider } from "../../src/providers/mockTtsProvider.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";

// MockLLMProvider's DEFAULT_REPLY when the userText is short enough
// (<=4 chars) to fall through to the default branch — kept in lockstep
// with the literal asserted in tests/orchestrator/streamSpeakCallCount
// .test.ts to surface drift between the two tests if the mock reply
// ever changes.
const MOCK_DEFAULT_REPLY =
  "我听到了。你可以继续说，我会先用短句回应，再跟着你的节奏继续。";

async function waitForTurn(timeoutMs = 900): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, timeoutMs));
}

describe("WP-B3 · HIMO Core Runtime end-to-end happy path (mock LLM + mock TTS)", () => {
  let prevEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    const keys = ["MOCK_LLM_DELAY_MS", "FALLBACK_DELAY_MS", "MOCK_OUTPUT_MODE"];
    prevEnv = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
  });

  afterEach(() => {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    prevEnv = {};
  });

  it("flows session_start → injectTextTurn → tts_chunk(s) → turn_finished(completed) → final state listening", async () => {
    const bus = new EventBus();
    const sessions = new SessionManager();
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(
      bus,
      sessions,
      (m) => sent.push(m),
      undefined,
      { tts: new MockTTSProvider() },
    );

    orchestrator.startSession("e2e-happy", "dev");
    orchestrator.injectTextTurn("e2e-happy", "hi");
    await waitForTurn();

    // Snapshot the emitted ServerMessage types for diagnostic logging.
    // eslint-disable-next-line no-console
    console.log(
      `[WP-B3] sent.types=${sent.map((m) => m.type).join(",")} (count=${sent.length})`,
    );

    // ── Invariant 1: turn_started present with non-empty turnId
    const turnStarted = sent.find(
      (m): m is Extract<ServerMessage, { type: "turn_started" }> =>
        m.type === "turn_started",
    );
    expect(turnStarted).toBeDefined();
    expect(turnStarted!.payload.turnId.length).toBeGreaterThan(0);

    // ── Invariant 2: state transitions contain the happy-path closure chain
    const stateChanges = sent.filter(
      (m): m is Extract<ServerMessage, { type: "state_changed" }> =>
        m.type === "state_changed",
    );
    const transitions = stateChanges.map(
      (s) => `${s.payload.from}->${s.payload.to}`,
    );
    // eslint-disable-next-line no-console
    console.log(`[WP-B3] transitions=${transitions.join(", ")}`);
    // Locate the three happy-path closure edges in order. The runtime
    // may emit additional post-turn idle transitions (e.g.
    // `listening->silent_presence`); they are tolerated but not
    // required.
    const idxListeningToThinking = transitions.indexOf("listening->thinking");
    const idxThinkingToSpeaking = transitions.indexOf(
      "thinking->speaking",
      idxListeningToThinking + 1,
    );
    const idxSpeakingToListening = transitions.indexOf(
      "speaking->listening",
      idxThinkingToSpeaking + 1,
    );
    expect(idxListeningToThinking).toBeGreaterThanOrEqual(0);
    expect(idxThinkingToSpeaking).toBeGreaterThan(idxListeningToThinking);
    expect(idxSpeakingToListening).toBeGreaterThan(idxThinkingToSpeaking);

    // ── Invariant 3: at least one tts_chunk emitted
    const ttsChunks = sent.filter(
      (m): m is Extract<ServerMessage, { type: "tts_chunk" }> =>
        m.type === "tts_chunk",
    );
    expect(ttsChunks.length).toBeGreaterThanOrEqual(1);
    // Each tts_chunk must carry the same turnId as turn_started.
    for (const c of ttsChunks) {
      expect(c.payload.turnId).toBe(turnStarted!.payload.turnId);
    }

    // ── Invariant 4: speaking_started event envelope present
    const events = sent.filter(
      (m): m is Extract<ServerMessage, { type: "event" }> =>
        m.type === "event",
    );
    const speakingStarted = events.find(
      (e) => e.payload.event_name === "speaking_started",
    );
    expect(speakingStarted).toBeDefined();

    // ── Invariant 5: turn_finished with completed status + default reply
    const turnFinished = sent.find(
      (m): m is Extract<ServerMessage, { type: "turn_finished" }> =>
        m.type === "turn_finished",
    );
    expect(turnFinished).toBeDefined();
    expect(turnFinished!.payload.status).toBe("completed");
    expect(turnFinished!.payload.assistantText).toBe(MOCK_DEFAULT_REPLY);
    expect(turnFinished!.payload.turnId).toBe(turnStarted!.payload.turnId);

    // ── Invariant 6: the closing speaking->listening transition has a non-error reason
    const closingTransition = stateChanges[idxSpeakingToListening];
    expect(closingTransition.payload.from).toBe("speaking");
    expect(closingTransition.payload.to).toBe("listening");
    expect(closingTransition.payload.reason).not.toBe("error");

    // ── Invariant 7: active turn cleared after turn_finished
    expect(
      sessions.isActiveTurn("e2e-happy", turnStarted!.payload.turnId),
    ).toBe(false);
  });
});
