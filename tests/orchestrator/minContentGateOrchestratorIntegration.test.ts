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

  it("kill-switch JOI_MIN_CONTENT_GATE=off lets a lone 。 run the normal path", async () => {
    process.env.JOI_MIN_CONTENT_GATE = "off";
    const orch = makeOrch("。");
    orch.startSession("k", "dev");
    await driveOneTurn(orch, "k");
    expect(suppressedMarkerPresent(orch, "k")).toBe(false);
  });
});
