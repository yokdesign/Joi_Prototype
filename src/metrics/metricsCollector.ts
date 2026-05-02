import type { RunRecorder } from "../logging/runRecorder.js";
import { SessionManager } from "../session/sessionManager.js";
import { ServerMessage } from "../types.js";

export class MetricsCollector {
  constructor(
    private readonly sessions: SessionManager,
    private readonly send: (msg: ServerMessage) => void,
    private readonly recorder?: RunRecorder
  ) {}

  markUserSpeechStart(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).userSpeechStartAt = timestamp;
  }

  markUserSpeechEnd(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).userSpeechEndAt = timestamp;
  }

  markThinkingStart(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).thinkingStartAt = timestamp;
  }

  markFirstToken(sessionId: string, turnId: string, timestamp: number): void {
    const metrics = this.sessions.metrics(sessionId, turnId);
    if (!metrics.firstTokenAt) metrics.firstTokenAt = timestamp;
  }

  markTtsFirstChunk(sessionId: string, turnId: string, timestamp: number): void {
    const metrics = this.sessions.metrics(sessionId, turnId);
    if (!metrics.ttsFirstChunkAt) metrics.ttsFirstChunkAt = timestamp;
  }

  markInterruptDetected(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).interruptDetectedAt = timestamp;
  }

  markInterruptHandled(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).interruptHandledAt = timestamp;
  }

  markFallbackCondition(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).fallbackConditionAt = timestamp;
  }

  markFallbackEntered(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).fallbackEnteredAt = timestamp;
  }

  markShortPauseDetected(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).shortPauseDetectedAt = timestamp;
  }

  markBackchannelTriggered(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).backchannelTriggeredAt = timestamp;
  }

  markLongPauseDetected(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).longPauseDetectedAt = timestamp;
  }

  markPauseFillTriggered(sessionId: string, turnId: string, timestamp: number): void {
    this.sessions.metrics(sessionId, turnId).pauseFillTriggeredAt = timestamp;
  }

  emit(sessionId: string, turnId: string): void {
    const m = this.sessions.metrics(sessionId, turnId);
    const payload = {
      turnId,
      eotDelayMs:
        m.userSpeechEndAt && m.thinkingStartAt ? m.thinkingStartAt - m.userSpeechEndAt : undefined,
      firstTokenDelayMs:
        m.thinkingStartAt && m.firstTokenAt ? m.firstTokenAt - m.thinkingStartAt : undefined,
      ttsFirstChunkDelayMs:
        m.thinkingStartAt && m.ttsFirstChunkAt ? m.ttsFirstChunkAt - m.thinkingStartAt : undefined,
      interruptDelayMs:
        m.interruptDetectedAt && m.interruptHandledAt
          ? m.interruptHandledAt - m.interruptDetectedAt
          : undefined,
      fallbackDelayMs:
        m.fallbackConditionAt && m.fallbackEnteredAt ? m.fallbackEnteredAt - m.fallbackConditionAt : undefined,
      backchannelDelayMs:
        m.shortPauseDetectedAt && m.backchannelTriggeredAt ? m.backchannelTriggeredAt - m.shortPauseDetectedAt : undefined,
      pauseFillDelayMs:
        m.longPauseDetectedAt && m.pauseFillTriggeredAt ? m.pauseFillTriggeredAt - m.longPauseDetectedAt : undefined
    };
    this.recorder?.recordMetrics(sessionId, payload);
    this.send({
      type: "metrics",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp: Date.now(),
      payload
    });
  }
}
