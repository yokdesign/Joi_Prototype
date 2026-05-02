import { PHASE1_PRESETS } from "../config/phase1.js";
import { RMSVAD } from "../audio/vad.js";
import { DuplexStateMachine } from "../duplex/stateMachine.js";
import type { StreamingASRProvider } from "../providers/interfaces.js";
import { SessionManager } from "../session/sessionManager.js";
import {
  CurrentTurnTranscript,
  LocalFeedback,
  UserStateVector,
  EmotionHypothesis,
  SessionSummary,
  AudioFrame,
  UserTurnState
} from "../types.js";
import { buildEmotionHypothesis, buildLocalFeedback, buildSessionSummary, buildUserStateVector } from "./localStateExtractor.js";

export type TurnControllerAction =
  | { type: "barge_in"; interruptedTurnId: string; timestamp: number }
  | { type: "turn_started"; turnId: string; traceId: string; timestamp: number }
  | { type: "user_turn_state"; snapshot: UserTurnState }
  | { type: "transcript_partial"; turnId: string; transcript: CurrentTurnTranscript }
  | {
      type: "transcript_final";
      turnId: string;
      transcript: CurrentTurnTranscript;
      userStateVector: UserStateVector;
      emotionHypothesis: EmotionHypothesis;
      sessionSummary: SessionSummary;
    }
  | { type: "event"; eventName: "speech_started" | "speech_ended" | "short_pause" | "long_pause"; turnId?: string; timestamp: number; payload: Record<string, unknown> }
  | { type: "local_feedback"; turnId?: string; feedback: LocalFeedback }
  | { type: "short_pause"; turnId: string; timestamp: number }
  | { type: "long_pause"; turnId: string; timestamp: number };

export class TurnController {
  private readonly vadBySession = new Map<string, RMSVAD>();

  constructor(
    private readonly sessions: SessionManager,
    private readonly stateMachine: DuplexStateMachine,
    private readonly asr: StreamingASRProvider
  ) {}

  ingestAudio(frame: AudioFrame): TurnControllerAction[] {
    const session = this.sessions.ensure(frame.sessionId);
    const preset = PHASE1_PRESETS[session.mode];
    const vad = this.getVad(frame.sessionId, preset.vad);
    const detection = vad.evaluate(frame);
    const actions: TurnControllerAction[] = [];
    const duplexState = this.stateMachine.getState(frame.sessionId);
    let activeTurn = this.sessions.getActiveTurn(frame.sessionId);
    const now = Date.now();

    if (detection.isSpeechStart) {
      if (activeTurn && (duplexState === "speaking" || duplexState === "backchannel")) {
        actions.push({
          type: "barge_in",
          interruptedTurnId: activeTurn.turnId,
          timestamp: now
        });
        this.sessions.invalidateActiveTurn(frame.sessionId);
        activeTurn = undefined;
      }

      if (!activeTurn) {
        activeTurn = this.sessions.createTurn(frame.sessionId);
        actions.push({
          type: "turn_started",
          turnId: activeTurn.turnId,
          traceId: activeTurn.traceId,
          timestamp: now
        });
      }

      const userTurnState = this.sessions.updateUserTurnState(frame.sessionId, {
        turn_id: activeTurn.turnId,
        confidence: 0.92,
        state: "speech_active",
        speech_energy: detection.rms,
        pause_duration_ms: 0,
        speaking_rate: estimateSpeakingRate(activeTurn.startedAt, activeTurn.transcript.text_partial),
        is_user_likely_continuing: true
      });
      actions.push({ type: "user_turn_state", snapshot: userTurnState });
      actions.push({
        type: "event",
        eventName: "speech_started",
        turnId: activeTurn.turnId,
        timestamp: now,
        payload: { speech_energy: detection.rms }
      });
      actions.push({
        type: "local_feedback",
        turnId: activeTurn.turnId,
        feedback: buildLocalFeedback({
          sessionId: frame.sessionId,
          turnId: activeTurn.turnId,
          trigger: "speech_started",
          intensity: 0.28
        })
      });
    }

    activeTurn = this.sessions.getActiveTurn(frame.sessionId);
    if (activeTurn && (detection.state === "speech_active" || detection.isSpeechStart)) {
      const transcript = this.asr.pushFrame(frame.sessionId, activeTurn.turnId, frame);
      this.sessions.updateTranscript(frame.sessionId, activeTurn.turnId, transcript);
      actions.push({ type: "transcript_partial", turnId: activeTurn.turnId, transcript });
      const userTurnState = this.sessions.updateUserTurnState(frame.sessionId, {
        turn_id: activeTurn.turnId,
        confidence: 0.88,
        state: "speech_active",
        speech_energy: detection.rms,
        pause_duration_ms: 0,
        speaking_rate: estimateSpeakingRate(activeTurn.startedAt, transcript.text_partial),
        is_user_likely_continuing: true
      });
      actions.push({ type: "user_turn_state", snapshot: userTurnState });
    }

    activeTurn = this.sessions.getActiveTurn(frame.sessionId);
    if (activeTurn && detection.isShortPause) {
      const snapshot = this.sessions.updateUserTurnState(frame.sessionId, {
        turn_id: activeTurn.turnId,
        confidence: 0.82,
        state: "short_pause",
        speech_energy: detection.rms,
        pause_duration_ms: detection.pauseDurationMs,
        speaking_rate: estimateSpeakingRate(activeTurn.startedAt, activeTurn.transcript.text_partial),
        is_user_likely_continuing: true
      });
      actions.push({ type: "user_turn_state", snapshot });
      actions.push({
        type: "event",
        eventName: "short_pause",
        turnId: activeTurn.turnId,
        timestamp: now,
        payload: { pause_duration_ms: detection.pauseDurationMs }
      });
      actions.push({
        type: "local_feedback",
        turnId: activeTurn.turnId,
        feedback: buildLocalFeedback({
          sessionId: frame.sessionId,
          turnId: activeTurn.turnId,
          trigger: "short_pause",
          intensity: 0.22
        })
      });
      actions.push({ type: "short_pause", turnId: activeTurn.turnId, timestamp: now });
    }

    activeTurn = this.sessions.getActiveTurn(frame.sessionId);
    if (activeTurn && detection.isLongPause) {
      const snapshot = this.sessions.updateUserTurnState(frame.sessionId, {
        turn_id: activeTurn.turnId,
        confidence: 0.8,
        state: "long_pause",
        speech_energy: detection.rms,
        pause_duration_ms: detection.pauseDurationMs,
        speaking_rate: estimateSpeakingRate(activeTurn.startedAt, activeTurn.transcript.text_partial),
        is_user_likely_continuing: false
      });
      actions.push({ type: "user_turn_state", snapshot });
      actions.push({
        type: "event",
        eventName: "long_pause",
        turnId: activeTurn.turnId,
        timestamp: now,
        payload: { pause_duration_ms: detection.pauseDurationMs }
      });
      actions.push({
        type: "local_feedback",
        turnId: activeTurn.turnId,
        feedback: buildLocalFeedback({
          sessionId: frame.sessionId,
          turnId: activeTurn.turnId,
          trigger: "long_pause",
          intensity: 0.18
        })
      });
      actions.push({ type: "long_pause", turnId: activeTurn.turnId, timestamp: now });
    }

    activeTurn = this.sessions.getActiveTurn(frame.sessionId);
    if (activeTurn && detection.isSpeechEnd) {
      const transcript = this.asr.flushFinal(frame.sessionId, activeTurn.turnId, now);
      const userTurnState = this.sessions.updateUserTurnState(frame.sessionId, {
        turn_id: activeTurn.turnId,
        confidence: 0.9,
        state: "turn_ended",
        speech_energy: detection.rms,
        pause_duration_ms: detection.pauseDurationMs,
        speaking_rate: estimateSpeakingRate(activeTurn.startedAt, transcript.text_final),
        is_user_likely_continuing: false
      });
      const userStateVector = buildUserStateVector({
        sessionId: frame.sessionId,
        turnId: activeTurn.turnId,
        transcript,
        userTurnState
      });
      const emotionHypothesis = buildEmotionHypothesis({
        sessionId: frame.sessionId,
        turnId: activeTurn.turnId,
        transcript,
        userStateVector
      });
      const sessionSummary = buildSessionSummary({
        sessionId: frame.sessionId,
        turnId: activeTurn.turnId,
        transcript,
        emotionHypothesis,
        previousSummary: session.sessionSummary
      });
      this.sessions.updateTranscript(frame.sessionId, activeTurn.turnId, transcript);
      actions.push({ type: "user_turn_state", snapshot: userTurnState });
      actions.push({
        type: "event",
        eventName: "speech_ended",
        turnId: activeTurn.turnId,
        timestamp: now,
        payload: { text_final: transcript.text_final }
      });
      actions.push({
        type: "transcript_final",
        turnId: activeTurn.turnId,
        transcript,
        userStateVector,
        emotionHypothesis,
        sessionSummary
      });
    }

    if (!this.sessions.getActiveTurn(frame.sessionId) && !detection.isSpeechStart && !detection.isSpeechEnd) {
      const snapshot = this.sessions.updateUserTurnState(frame.sessionId, {
        turn_id: undefined,
        confidence: 0.99,
        state: "silent",
        speech_energy: detection.rms,
        pause_duration_ms: detection.pauseDurationMs,
        speaking_rate: 0,
        is_user_likely_continuing: false
      });
      actions.push({ type: "user_turn_state", snapshot });
    }

    return actions;
  }

  private getVad(sessionId: string, config: (typeof PHASE1_PRESETS)["pilot"]["vad"]): RMSVAD {
    const existing = this.vadBySession.get(sessionId);
    if (existing) return existing;
    const vad = new RMSVAD(config);
    this.vadBySession.set(sessionId, vad);
    return vad;
  }
}

function estimateSpeakingRate(startedAt: number, text: string): number {
  const seconds = Math.max(0.2, (Date.now() - startedAt) / 1000);
  return Number((text.length / seconds / 10).toFixed(2));
}
