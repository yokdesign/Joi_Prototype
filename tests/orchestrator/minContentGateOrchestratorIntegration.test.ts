/**
 * DEC-131 rule 8 / Doc 213 R1-B — orchestrator min-content gate end-to-end.
 * Drives the REAL audio path (orch.ingestAudio -> turnController -> speech_end ->
 * transcript_final -> gate). A stub ASR returns a controlled final so empty /
 * punctuation-only / filler finals can be exercised (MockASR can't emit them).
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { EventBus } from "../../src/utils/events.js";
import type { AudioFrame, CurrentTurnTranscript, ServerMessage } from "../../src/types.js";

let seq = 0;
const SPEECH_AMP = 4000;
const SILENCE_AMP = 0;

function frame(sessionId: string, amplitude: number): AudioFrame {
  return {
    sessionId,
    seq: seq++,
    timestamp: Date.now(),
    pcm16: new Int16Array(320).fill(amplitude),
    sampleRate: 16000,
    channels: 1,
    frameMs: 20,
  };
}

/** Stub ASR whose final transcript text is configurable per turn. */
class StubAsr {
  readonly providerVersion = "stub-asr";
  constructor(public finalText: string) {}
  pushFrame(sessionId: string, turnId: string): CurrentTurnTranscript {
    return mk(sessionId, turnId, false, "");
  }
  flushFinal(sessionId: string, turnId: string): CurrentTurnTranscript {
    return mk(sessionId, turnId, true, this.finalText);
  }
  reset(): void { /* no-op */ }
}

class PartialOnlyFinalAsr extends StubAsr {
  override flushFinal(sessionId: string, turnId: string): CurrentTurnTranscript {
    return mk(sessionId, turnId, false, this.finalText);
  }
}

class SlowInterruptibleTts {
  readonly providerVersion = "slow-interruptible-tts";
  readonly stopped = new Set<string>();
  async streamSpeak(sessionId: string, turnId: string, text: string, onChunk?: (chunk: string, isFinal: boolean, timestamp: number) => void): Promise<void> {
    const key = `${sessionId}:${turnId}`;
    onChunk?.(text, false, Date.now());
    await new Promise((r) => setTimeout(r, 500));
    if (!this.stopped.has(key)) onChunk?.("", true, Date.now());
  }
  stop(sessionId: string, turnId: string): void {
    this.stopped.add(`${sessionId}:${turnId}`);
  }
}

function mk(sessionId: string, turnId: string, isFinal: boolean, text: string): CurrentTurnTranscript {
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
    source_type: "voice",
  };
}

async function driveOneTurn(orch: DuplexOrchestrator, sid: string, settleMs = 300): Promise<void> {
  // ~10 speech frames (>120ms dev minSpeechMsToStart) then enough silence to
  // exceed the 900ms silenceMsToEnd, triggering speech_end -> transcript_final.
  for (let i = 0; i < 12; i++) orch.ingestAudio(frame(sid, SPEECH_AMP));
  for (let i = 0; i < 90; i++) orch.ingestAudio(frame(sid, SILENCE_AMP));
  // allow the async assistant turn (LLM + TTS pipeline) to finish for the
  // accepted path; the suppressed path finalizes synchronously.
  await new Promise((r) => setTimeout(r, settleMs));
}

function turnFinished(sent: ServerMessage[]): Extract<ServerMessage, { type: "turn_finished" }>[] {
  return sent.filter((m): m is Extract<ServerMessage, { type: "turn_finished" }> => m.type === "turn_finished");
}

describe("DEC-131 r8 orchestrator min-content gate", () => {
  let bus: EventBus;
  let sessions: SessionManager;
  let sent: ServerMessage[];

  beforeEach(() => {
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
    delete process.env.JOI_MIN_CONTENT_GATE;
    seq = 0;
    bus = new EventBus();
    sessions = new SessionManager();
    sent = [];
  });
  afterEach(() => { delete process.env.JOI_MIN_CONTENT_GATE; });

  function makeOrch(finalText: string): DuplexOrchestrator {
    return new DuplexOrchestrator(bus, sessions, (m) => sent.push(m), undefined, {
      asr: new StubAsr(finalText) as never,
    });
  }

  function suppressedMarkerPresent(orch: DuplexOrchestrator, sid: string): boolean {
    const snap = orch.getSnapshot(sid);
    if (snap.type !== "debug_snapshot") return false;
    return snap.payload.session.events.some(
      (e) => e.event_name === "turn_finished" && (e.payload as Record<string, unknown>)?.min_content_suppressed === true,
    );
  }

  it("suppresses a punctuation-only final (lone 。): no spoken reply", async () => {
    const orch = makeOrch("。");
    orch.startSession("p", "dev");
    await driveOneTurn(orch, "p");
    const finishes = turnFinished(sent);
    expect(finishes.length).toBeGreaterThan(0);
    expect(finishes[finishes.length - 1].payload.assistantText).toBe("");
    expect(suppressedMarkerPresent(orch, "p")).toBe(true);
  });

  it("suppresses an empty final", async () => {
    const orch = makeOrch("");
    orch.startSession("e", "dev");
    await driveOneTurn(orch, "e");
    expect(suppressedMarkerPresent(orch, "e")).toBe(true);
  });

  it("suppresses a single filler final (嗯)", async () => {
    const orch = makeOrch("嗯");
    orch.startSession("f", "dev");
    await driveOneTurn(orch, "f");
    expect(suppressedMarkerPresent(orch, "f")).toBe(true);
  });

  it("ACCEPTS a real utterance: full assistant turn runs (assistantText non-empty)", async () => {
    const orch = makeOrch("今天我们继续测试实时全双工");
    orch.startSession("a", "dev");
    await driveOneTurn(orch, "a", 1200);
    const finishes = turnFinished(sent);
    expect(finishes.length).toBeGreaterThan(0);
    expect(finishes[finishes.length - 1].payload.assistantText.length).toBeGreaterThan(0);
    expect(suppressedMarkerPresent(orch, "a")).toBe(false);
  });

  it("ACCEPTS a meaningful single word (好) — not suppressed", async () => {
    const orch = makeOrch("好");
    orch.startSession("w", "dev");
    await driveOneTurn(orch, "w");
    expect(suppressedMarkerPresent(orch, "w")).toBe(false);
  });

  it("normalizes a partial-only final before turn_finished so exports do not see an empty final", async () => {
    const orch = new DuplexOrchestrator(bus, sessions, (m) => sent.push(m), undefined, {
      asr: new PartialOnlyFinalAsr("现在我说一个稍长一点的句子。") as never,
    });
    orch.startSession("partial", "dev");
    await driveOneTurn(orch, "partial", 1200);
    const finishes = turnFinished(sent);
    expect(finishes.length).toBeGreaterThan(0);
    const last = finishes[finishes.length - 1];
    expect(last.payload.transcript.text_final).toBe("现在我说一个稍长一点的句子。");
    expect(last.payload.transcript.is_final).toBe(true);
  });

  it("does not let an LLM chunk transcript overwrite the ASR final transcript", async () => {
    const emptyTranscriptLlm = {
      providerVersion: "empty-transcript-llm",
      async *streamReply(input: any) {
        yield {
          strategyPlan: {
            schema_version: "1.0",
            timestamp_ms: Date.now(),
            confidence: 0.8,
            session_id: input.sessionId,
            turn_id: input.turnId,
            primary_goal: "test",
            secondary_goal: "test",
            tone: "soft",
            intrusiveness: 0.1,
            response_pattern: "short",
            memory_call: "none",
          },
          responsePayload: {
            schema_version: "1.0",
            timestamp_ms: Date.now(),
            confidence: 0.8,
            session_id: input.sessionId,
            turn_id: input.turnId,
            response_id: `${input.turnId}-resp`,
            text: "我听到了。",
            sentence_segments: ["我听到了。"],
            delivery_style: "soft",
            interruptible: true,
            is_backchannel_candidate: false,
          },
          avatarIntent: {
            schema_version: "1.0",
            timestamp_ms: Date.now(),
            confidence: 0.8,
            session_id: input.sessionId,
            turn_id: input.turnId,
            gaze_mode: "speaking_engage",
            expression_preset: "gentle_warmth",
            gesture_preset: "speaking_micro_motion",
            intensity: 0.2,
            safe_mode_cap: "full",
            notes: "",
          },
          transcript: mk(input.sessionId, input.turnId, false, ""),
        };
      },
      abort() { /* no-op */ },
    };
    const orch = new DuplexOrchestrator(bus, sessions, (m) => sent.push(m), undefined, {
      asr: new StubAsr("ASR final should survive") as never,
      llm: emptyTranscriptLlm as never,
    });
    orch.startSession("llm-empty", "dev");
    await driveOneTurn(orch, "llm-empty", 1200);
    const finishes = turnFinished(sent);
    expect(finishes.length).toBeGreaterThan(0);
    const last = finishes[finishes.length - 1];
    expect(last.payload.transcript.text_final).toBe("ASR final should survive");
  });

  it("preempts an existing speaking turn as interrupted when a new voice turn starts", async () => {
    const slowTts = new SlowInterruptibleTts();
    const orch = new DuplexOrchestrator(bus, sessions, (m) => sent.push(m), undefined, {
      tts: slowTts as never,
    });
    orch.startSession("preempt", "dev");
    orch.injectTextTurn("preempt", "请慢慢讲一个故事");
    await new Promise((r) => setTimeout(r, 180));
    const oldTurnId = sessions.snapshot("preempt").turns[0]?.turnId;
    expect(oldTurnId).toBeTruthy();

    for (let i = 0; i < 8; i++) orch.ingestAudio(frame("preempt", SPEECH_AMP));

    const oldTurn = sessions.getTurn("preempt", oldTurnId!);
    const eventNames = sent
      .filter((m): m is Extract<ServerMessage, { type: "event" }> => m.type === "event")
      .map((m) => m.payload.event_name);
    expect(oldTurn?.status).toBe("interrupted");
    expect(oldTurn?.finishedAt).toBeTypeOf("number");
    expect(eventNames).toContain("interrupt_candidate");
    expect(eventNames).toContain("interrupt_commit");
    expect(turnFinished(sent).some((m) => m.payload.turnId === oldTurnId && m.payload.status === "interrupted")).toBe(true);
  });

  it("kill-switch JOI_MIN_CONTENT_GATE=off lets a lone 。 run the normal path", async () => {
    process.env.JOI_MIN_CONTENT_GATE = "off";
    const orch = makeOrch("。");
    orch.startSession("k", "dev");
    await driveOneTurn(orch, "k");
    expect(suppressedMarkerPresent(orch, "k")).toBe(false);
  });
});
