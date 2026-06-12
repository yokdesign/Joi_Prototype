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
import {
  appendOnsetPreRollFrame,
  clampOnsetPreRollMs,
  resolveOnsetPreRollMs,
} from "./onsetPreRollBuffer.js";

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

/**
 * DEC-121: the non-interface async bridge optionally exposed by a real ASR
 * provider (e.g. `SenseVoiceAsrProvider.awaitFinal`). The frozen
 * `StreamingASRProvider` interface is NOT changed; this provider capability is
 * detected by duck-typing so Mock/sync providers are entirely unaffected.
 */
type AsrDeferredFinalBridge = {
  awaitFinal(sessionId: string, turnId: string, timeoutMs?: number): Promise<CurrentTurnTranscript>;
};

/** Per-session deferred-final wait record (DEC-121, bounded, non-blocking). */
type PendingDeferredFinal = {
  turnId: string;
  pendingTranscript: CurrentTurnTranscript;
  deadlineAt: number;
  minFinalizeAt: number;
  resolved?: CurrentTurnTranscript;
  speechEndRms: number;
  pauseDurationMs: number;
  aborted: boolean;
};

const DEFAULT_ASR_DEFERRED_FINAL_TIMEOUT_MS = (() => {
  const raw = Number(process.env.JOI_ASR_DEFERRED_FINAL_TIMEOUT_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : 2000;
})();

const DEFAULT_ASR_FINAL_CONTINUATION_GRACE_MS = (() => {
  const raw = Number(process.env.JOI_ASR_FINAL_CONTINUATION_GRACE_MS);
  if (!Number.isFinite(raw)) return 2500;
  return Math.min(3000, Math.max(0, Math.round(raw)));
})();

function asrDeferredFinalBridge(asr: unknown): AsrDeferredFinalBridge | undefined {
  const candidate = asr as Partial<AsrDeferredFinalBridge> | null;
  return candidate && typeof candidate.awaitFinal === "function"
    ? (candidate as AsrDeferredFinalBridge)
    : undefined;
}

export class TurnController {
  private readonly vadBySession = new Map<string, RMSVAD>();
  /** DEC-121: per-session in-flight deferred ASR final (async provider only). */
  private readonly pendingFinalBySession = new Map<string, PendingDeferredFinal>();
  private readonly deferredFinalTimeoutMs: number;
  private readonly asrFinalContinuationGraceMs: number;
  /**
   * DEC-133 / Doc 211: per-session ring buffer of recent PRE-ONSET frames (no
   * active turn, not yet pushed to ASR). On the `speech_started` commit these
   * are flushed into the turn so the first character is not clipped by the
   * `minSpeechMsToStart` debounce. Bounded to `onsetPreRollMs` of audio.
   */
  private readonly onsetPreRollBySession = new Map<string, AudioFrame[]>();
  /** DEC-133: pre-roll window in ms (0 disables; default 400; clamp ≤500). */
  private readonly onsetPreRollMs: number;

  constructor(
    private readonly sessions: SessionManager,
    private readonly stateMachine: DuplexStateMachine,
    private readonly asr: StreamingASRProvider,
    options: { deferredFinalTimeoutMs?: number; onsetPreRollMs?: number; asrFinalContinuationGraceMs?: number } = {}
  ) {
    this.deferredFinalTimeoutMs =
      options.deferredFinalTimeoutMs ?? DEFAULT_ASR_DEFERRED_FINAL_TIMEOUT_MS;
    this.asrFinalContinuationGraceMs =
      options.asrFinalContinuationGraceMs ?? DEFAULT_ASR_FINAL_CONTINUATION_GRACE_MS;
    this.onsetPreRollMs = clampOnsetPreRollMs(
      options.onsetPreRollMs ?? resolveOnsetPreRollMs()
    );
  }

  ingestAudio(frame: AudioFrame): TurnControllerAction[] {
    const session = this.sessions.ensure(frame.sessionId);
    const preset = PHASE1_PRESETS[session.mode];
    const vad = this.getVad(frame.sessionId, preset.vad);
    const detection = vad.evaluate(frame);
    const actions: TurnControllerAction[] = [];
    const duplexState = this.stateMachine.getState(frame.sessionId);
    let activeTurn = this.sessions.getActiveTurn(frame.sessionId);
    const now = Date.now();

    // DEC-121: resolve a pending deferred ASR final for the active turn first.
    // This realizes a bounded, NON-BLOCKING wait spread across frames: when an
    // async provider returned a non-final best-effort at speech_end, the turn is
    // not finalized until the real final resolves (via `awaitFinal`) or the
    // bounded deadline passes. Sync/Mock providers never enter this path.
    const pendingFinal = this.pendingFinalBySession.get(frame.sessionId);
    if (pendingFinal) {
      if (!activeTurn || activeTurn.turnId !== pendingFinal.turnId) {
        // Turn invalidated / replaced (e.g. barge-in): discard the stale final so
        // a late resolution can never contaminate the current or next turn.
        pendingFinal.aborted = true;
        this.pendingFinalBySession.delete(frame.sessionId);
      } else if (detection.isSpeechStart || detection.state === "speech_active") {
        // User resumed speaking within the wait window: abandon the deferred
        // final and let the normal speech flow continue (a later speech_end
        // re-flushes); fall through to the regular branches below.
        pendingFinal.aborted = true;
        this.pendingFinalBySession.delete(frame.sessionId);
      } else if ((pendingFinal.resolved || now >= pendingFinal.deadlineAt) && now >= pendingFinal.minFinalizeAt) {
        // Real final arrived within the budget, or the bounded deadline elapsed,
        // and the post-ASR continuation grace has passed: finalize with the real
        // final, else the best-effort fallback.
        const finalTranscript = pendingFinal.resolved ?? pendingFinal.pendingTranscript;
        // Mark aborted so a still-in-flight awaitFinal resolution is ignored.
        pendingFinal.aborted = true;
        this.pendingFinalBySession.delete(frame.sessionId);
        this.emitTurnFinalActions(
          frame.sessionId,
          activeTurn,
          finalTranscript,
          pendingFinal.speechEndRms,
          pendingFinal.pauseDurationMs,
          now,
          session,
          actions
        );
        return actions;
      } else {
        // Still waiting (non-blocking): emit no turn-advancing actions this frame.
        return actions;
      }
    }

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
      // DEC-133 / Doc 211: on the speech-start commit, replay the buffered
      // pre-onset frames into ASR (in original order) BEFORE this live frame so
      // the first character is not clipped by the minSpeechMsToStart debounce.
      // Flush only on a real isSpeechStart (isolated noise that never commits is
      // never pushed), then clear so nothing is replayed into a later turn.
      if (detection.isSpeechStart && this.onsetPreRollMs > 0) {
        const preRoll = this.onsetPreRollBySession.get(frame.sessionId);
        if (preRoll && preRoll.length) {
          for (const preFrame of preRoll) {
            this.asr.pushFrame(frame.sessionId, activeTurn.turnId, preFrame);
          }
        }
        this.onsetPreRollBySession.delete(frame.sessionId);
      }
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
    } else if (this.onsetPreRollMs > 0 && !this.sessions.getActiveTurn(frame.sessionId)) {
      // DEC-133 / Doc 211: no active turn and this frame was NOT pushed to ASR
      // (pre-onset silence / sub-threshold onset). Retain it as candidate
      // pre-onset audio, bounded to onsetPreRollMs. These frames only ever
      // reach ASR if a genuine isSpeechStart later flushes them; isolated noise
      // simply ages out of the ring buffer.
      const buf = this.onsetPreRollBySession.get(frame.sessionId) ?? [];
      appendOnsetPreRollFrame(buf, frame, this.onsetPreRollMs);
      this.onsetPreRollBySession.set(frame.sessionId, buf);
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
      const bridge = asrDeferredFinalBridge(this.asr);
      if (transcript.is_final || !bridge) {
        // Synchronous final (Mock / sync recognizer / no async bridge): finalize
        // immediately — unchanged behavior.
        this.emitTurnFinalActions(
          frame.sessionId,
          activeTurn,
          transcript,
          detection.rms,
          detection.pauseDurationMs,
          now,
          session,
          actions
        );
      } else {
        // DEC-121: the async provider returned a non-final best-effort. Defer turn
        // finalization and bounded-wait for the real final via `awaitFinal`. The
        // wait is non-blocking; it is resolved on a subsequent frame.
        const budget = this.deferredFinalTimeoutMs;
        const turnId = activeTurn.turnId;
        const record: PendingDeferredFinal = {
          turnId,
          pendingTranscript: transcript,
          deadlineAt: now + budget + 250,
          minFinalizeAt: now + this.asrFinalContinuationGraceMs,
          resolved: undefined,
          speechEndRms: detection.rms,
          pauseDurationMs: detection.pauseDurationMs,
          aborted: false
        };
        this.pendingFinalBySession.set(frame.sessionId, record);
        bridge
          .awaitFinal(frame.sessionId, turnId, budget)
          .then((resolved) => {
            // Discard if reset/aborted or a turn-id mismatch (turn isolation).
            if (!record.aborted && resolved && resolved.turn_id === turnId) {
              record.resolved = resolved;
            }
          })
          .catch(() => {
            /* leave unresolved → deadline fallback to best-effort */
          });
      }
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

  /**
   * Emit the turn-final action set (user_turn_state turn_ended + speech_ended
   * event + transcript_final). Shared by the synchronous speech_end path and the
   * DEC-121 deferred-final resolution path so both produce identical actions.
   */
  private emitTurnFinalActions(
    sessionId: string,
    turn: { turnId: string; startedAt: number },
    transcript: CurrentTurnTranscript,
    speechEndRms: number,
    pauseDurationMs: number,
    now: number,
    session: ReturnType<SessionManager["ensure"]>,
    actions: TurnControllerAction[]
  ): void {
    transcript = preferMoreCompleteFinalTranscript(transcript);
    const userTurnState = this.sessions.updateUserTurnState(sessionId, {
      turn_id: turn.turnId,
      confidence: 0.9,
      state: "turn_ended",
      speech_energy: speechEndRms,
      pause_duration_ms: pauseDurationMs,
      speaking_rate: estimateSpeakingRate(turn.startedAt, transcript.text_final),
      is_user_likely_continuing: false
    });
    const userStateVector = buildUserStateVector({
      sessionId,
      turnId: turn.turnId,
      transcript,
      userTurnState
    });
    const emotionHypothesis = buildEmotionHypothesis({
      sessionId,
      turnId: turn.turnId,
      transcript,
      userStateVector
    });
    const sessionSummary = buildSessionSummary({
      sessionId,
      turnId: turn.turnId,
      transcript,
      emotionHypothesis,
      previousSummary: session.sessionSummary
    });
    this.sessions.updateTranscript(sessionId, turn.turnId, transcript);
    actions.push({ type: "user_turn_state", snapshot: userTurnState });
    actions.push({
      type: "event",
      eventName: "speech_ended",
      turnId: turn.turnId,
      timestamp: now,
      payload: { text_final: transcript.text_final }
    });
    actions.push({
      type: "transcript_final",
      turnId: turn.turnId,
      transcript,
      userStateVector,
      emotionHypothesis,
      sessionSummary
    });
    this.asr.reset(sessionId, turn.turnId);
  }

  private getVad(sessionId: string, config: (typeof PHASE1_PRESETS)["pilot"]["vad"]): RMSVAD {
    const existing = this.vadBySession.get(sessionId);
    if (existing) return existing;
    const vad = new RMSVAD(config);
    this.vadBySession.set(sessionId, vad);
    return vad;
  }
}

function preferMoreCompleteFinalTranscript(transcript: CurrentTurnTranscript): CurrentTurnTranscript {
  const finalText = transcript.text_final.trim();
  const partialText = transcript.text_partial.trim();
  if (!partialText) return transcript;
  if (!finalText || (partialText.length > finalText.length && partialText.startsWith(finalText))) {
    return {
      ...transcript,
      text_partial: partialText,
      text_final: partialText,
      is_final: true,
    };
  }
  return transcript;
}

function estimateSpeakingRate(startedAt: number, text: string): number {
  const seconds = Math.max(0.2, (Date.now() - startedAt) / 1000);
  return Number((text.length / seconds / 10).toFixed(2));
}
