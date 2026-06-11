/**
 * DEC-133 / Doc 211 — WP-VOICE-REALTIME-DUPLEX-CONTINUOUS-ONSET-PRESERVATION-
 * P1-IMPLEMENT. Proves the turnController onset pre-roll: the pre-onset frames
 * the `minSpeechMsToStart` debounce used to drop are now flushed into the turn
 * (in order, before the live frame) on the `speech_started` commit, so the
 * first character is no longer clipped.
 *
 * No network / OPC / audio files. A fake ASR records every pushFrame so the
 * order and count are asserted directly. The frozen `StreamingASRProvider`
 * interface and `src/audio/vad.ts` are untouched.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { TurnController } from "../../src/orchestrator/turnController.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { DuplexStateMachine } from "../../src/duplex/stateMachine.js";
import type { AudioFrame, CurrentTurnTranscript } from "../../src/types.js";

let seq = 0;
const SPEECH_AMP = 4000; // RMS well above dev startThreshold (550)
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

/** Records the amplitude (first sample) of every frame pushed to ASR, in order. */
class RecordingAsr {
  readonly providerVersion = "recording-asr";
  readonly pushed: number[] = [];
  pushFrame(sessionId: string, turnId: string, f: AudioFrame): CurrentTurnTranscript {
    this.pushed.push(f.pcm16[0] ?? 0);
    return mk(sessionId, turnId, false, "");
  }
  flushFinal(sessionId: string, turnId: string): CurrentTurnTranscript {
    return mk(sessionId, turnId, true, "final");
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

describe("DEC-133 turnController onset pre-roll", () => {
  let sessions: SessionManager;
  let stateMachine: DuplexStateMachine;

  beforeEach(() => {
    seq = 0;
    sessions = new SessionManager();
    stateMachine = new DuplexStateMachine(sessions);
  });

  function make(asr: unknown, onsetPreRollMs: number): TurnController {
    sessions.setMode("mock", "dev");
    return new TurnController(sessions, stateMachine, asr as never, { onsetPreRollMs });
  }

  /** Feed N frames of an amplitude; return nothing (actions ignored). */
  function feed(tc: TurnController, sid: string, amp: number, n: number): void {
    for (let i = 0; i < n; i++) tc.ingestAudio(frame(sid, amp));
  }

  it("flushes buffered pre-onset frames into the turn before the live frame on speech start", () => {
    const asr = new RecordingAsr();
    const tc = make(asr, 400); // 400ms = up to 20 pre-onset frames @20ms
    // 5 sub-threshold/quiet pre-onset frames (state silent → buffered, not pushed)
    feed(tc, "s", 200, 5);
    expect(asr.pushed.length).toBe(0); // nothing pushed yet (no commit)
    // Now loud speech: dev minSpeechMsToStart=120ms ≈ 6 frames @20ms to commit.
    feed(tc, "s", SPEECH_AMP, 8);
    // The pre-onset quiet frames (amp 200) were flushed BEFORE the first loud
    // live frames once isSpeechStart committed.
    expect(asr.pushed.length).toBeGreaterThan(8);
    // The earliest pushed frames are the buffered pre-onset (amp 200), proving
    // order: pre-onset audio precedes the live speech in the ASR stream.
    expect(asr.pushed[0]).toBe(200);
    expect(asr.pushed).toContain(SPEECH_AMP);
    // first occurrence of pre-onset amp is before first occurrence of speech amp
    expect(asr.pushed.indexOf(200)).toBeLessThan(asr.pushed.indexOf(SPEECH_AMP));
  });

  it("isolated noise that never commits to speech is NEVER pushed to ASR", () => {
    const asr = new RecordingAsr();
    const tc = make(asr, 400);
    // a couple of quiet/short blips, far below minSpeechMsToStart, then silence
    feed(tc, "s", 300, 2);
    feed(tc, "s", SILENCE_AMP, 5);
    expect(asr.pushed.length).toBe(0);
  });

  it("clears the buffer after flush: a later turn does not replay the prior pre-onset", () => {
    const asr = new RecordingAsr();
    const tc = make(asr, 400);
    feed(tc, "s", 200, 4);          // pre-onset for turn 1
    feed(tc, "s", SPEECH_AMP, 8);   // commit turn 1 (flushes amp-200 frames)
    feed(tc, "s", SILENCE_AMP, 30); // end turn 1 (silenceMsToEnd 550ms dev)
    const countAfterTurn1 = asr.pushed.filter((a) => a === 200).length;
    asr.pushed.length = 0;
    feed(tc, "s", 150, 3);          // fresh pre-onset for turn 2 (amp 150)
    feed(tc, "s", SPEECH_AMP, 8);   // commit turn 2
    // turn 2 must NOT replay the amp-200 frames from turn 1
    expect(asr.pushed).not.toContain(200);
    expect(countAfterTurn1).toBeGreaterThan(0);
  });

  it("JOI_ONSET_PREROLL_MS=0 (disabled) is byte-equivalent to legacy: no pre-onset frames pushed", () => {
    const asr = new RecordingAsr();
    const tc = make(asr, 0); // disabled
    feed(tc, "s", 200, 5);          // pre-onset quiet frames
    feed(tc, "s", SPEECH_AMP, 8);   // commit
    // Legacy: only the live speech frames reach ASR; no amp-200 pre-onset.
    expect(asr.pushed).not.toContain(200);
    expect(asr.pushed).toContain(SPEECH_AMP);
  });

  it("respects the pre-roll upper bound (window caps the retained pre-onset audio)", () => {
    const asr = new RecordingAsr();
    const tc = make(asr, 300); // 300ms ≈ 15 frames @20ms
    // 40 quiet ambient frames fed; WITHOUT the cap all 40 would be flushed.
    // The ring buffer keeps only the most-recent ~300ms (shared with the few
    // pre-commit onset frames), so far fewer than 40 amp-200 frames survive.
    feed(tc, "s", 200, 40);
    feed(tc, "s", SPEECH_AMP, 8); // commit
    const preOnsetPushed = asr.pushed.filter((a) => a === 200).length;
    expect(preOnsetPushed).toBeGreaterThanOrEqual(1); // some ambient retained
    expect(preOnsetPushed).toBeLessThanOrEqual(16); // capped, not all 40
  });

  it("PTT-style hold (speech immediately, no pre-onset silence) still finalizes a turn normally", () => {
    const asr = new RecordingAsr();
    const tc = make(asr, 400);
    // PTT: frames arrive already loud (user holds + speaks), then release silence.
    // Silence sized above the dev preset silenceMsToEnd (DEC-131 r9: 500 -> 900ms)
    // plus the adaptive end hysteresis.
    feed(tc, "s", SPEECH_AMP, 8);
    let finalized = false;
    for (let i = 0; i < 70; i++) {
      const acts = tc.ingestAudio(frame("s", SILENCE_AMP));
      if (acts.some((a) => a.type === "transcript_final")) finalized = true;
    }
    expect(finalized).toBe(true);
    expect(asr.pushed).toContain(SPEECH_AMP);
  });
});
