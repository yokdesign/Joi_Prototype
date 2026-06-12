/**
 * WP-VOICE-R1-D-R1A-R1B-ADJUST-02 — R1-B formal browser follow-up.
 *
 * The formal 25-turn Chinese validation still fragmented long utterances at
 * natural comma-like pauses (for example producing separate turns such as
 * "然后继续说。"), so this test pins the END-side behavior directly at
 * TurnController level: an 1.1s mid-sentence pause should remain inside the
 * active turn instead of triggering `speech_end`.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { TurnController, type TurnControllerAction } from "../../src/orchestrator/turnController.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { DuplexStateMachine } from "../../src/duplex/stateMachine.js";
import type { AudioFrame, CurrentTurnTranscript } from "../../src/types.js";

let seq = 0;
const SPEECH_AMP = 4000;
const SILENCE_AMP = 0;

function frame(sessionId: string, amplitude: number, frameMs = 20): AudioFrame {
  return {
    sessionId,
    seq: seq++,
    timestamp: Date.now(),
    pcm16: new Int16Array(320).fill(amplitude),
    sampleRate: 16000,
    channels: 1,
    frameMs,
  };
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

class RecordingAsr {
  readonly providerVersion = "recording-asr";
  readonly pushedTurnIds: string[] = [];

  pushFrame(sessionId: string, turnId: string): CurrentTurnTranscript {
    this.pushedTurnIds.push(turnId);
    return mk(sessionId, turnId, false, "现在我说一个长句");
  }

  flushFinal(sessionId: string, turnId: string): CurrentTurnTranscript {
    return mk(sessionId, turnId, true, "现在我说一个长句，然后继续说后半句。");
  }

  reset(): void { /* no-op */ }
}

function feed(tc: TurnController, sessionId: string, amplitude: number, count: number): TurnControllerAction[] {
  const out: TurnControllerAction[] = [];
  for (let i = 0; i < count; i++) out.push(...tc.ingestAudio(frame(sessionId, amplitude)));
  return out;
}

function finals(actions: TurnControllerAction[]): Extract<TurnControllerAction, { type: "transcript_final" }>[] {
  return actions.filter((a): a is Extract<TurnControllerAction, { type: "transcript_final" }> => a.type === "transcript_final");
}

describe("Chinese endpointing formal R1-D follow-up", () => {
  let sessions: SessionManager;
  let stateMachine: DuplexStateMachine;

  beforeEach(() => {
    seq = 0;
    sessions = new SessionManager();
    stateMachine = new DuplexStateMachine(sessions);
  });

  it("does not split a Chinese utterance at an 1.1s comma-like pause", () => {
    const asr = new RecordingAsr();
    sessions.setMode("s", "dev");
    const tc = new TurnController(sessions, stateMachine, asr as never, { onsetPreRollMs: 400 });

    feed(tc, "s", SPEECH_AMP, 8); // > dev minSpeechMsToStart, creates turn 1
    const firstTurnId = sessions.getActiveTurn("s")?.turnId;
    expect(firstTurnId).toBeTruthy();

    const pauseActions = feed(tc, "s", SILENCE_AMP, 55); // 1100ms mid-sentence pause
    expect(finals(pauseActions)).toHaveLength(0);
    expect(sessions.getActiveTurn("s")?.turnId).toBe(firstTurnId);

    feed(tc, "s", SPEECH_AMP, 8); // continuing the same utterance
    expect(sessions.getActiveTurn("s")?.turnId).toBe(firstTurnId);
    expect(new Set(asr.pushedTurnIds).size).toBe(1);
  });
});
