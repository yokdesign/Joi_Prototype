/**
 * Snapshot Recovery — restore session state from a snapshot and support
 * WebSocket reconnection with event replay.
 *
 * 03_State_Machine §5: "State snapshots can be serialized and restored."
 * 07_Workspace_Topology §8: "Reconnection with minimal state loss."
 *
 * Also generates Session Handoff summaries for cross-session continuity
 * (10_Memory_Architecture §4.6, §10).
 */

import type {
  SessionRecord,
  DuplexStateSnapshot,
  SafetyFallbackState,
  EventEnvelope,
  TurnRecord,
  TurnStatus,
  SessionSummary,
} from "../types.js";
import type { EmotionStateSnapshot } from "../emotion/emotionTypes.js";
import type { HandoffSummary } from "../memory/memoryTypes.js";

export interface RecoverySnapshot {
  sessionId: string;
  capturedAt: number;
  duplexState: DuplexStateSnapshot;
  safetyFallbackState: SafetyFallbackState;
  emotionState?: EmotionStateSnapshot;
  sessionSummary: SessionSummary;
  recentTurns: TurnSummary[];
  lastSeqNo: number;
}

export interface TurnSummary {
  turnId: string;
  status: TurnStatus;
  userTextPreview: string;
  assistantTextPreview: string;
  startedAt: number;
  finishedAt?: number;
}

export interface ReconnectionRequest {
  sessionId: string;
  lastSeqNo: number;
}

export interface ReconnectionResult {
  success: boolean;
  snapshot: RecoverySnapshot | null;
  missedEvents: EventEnvelope[];
  reason: string;
}

export type RecoveryEventEmitter = (
  sessionId: string,
  eventName: "session_snapshot_captured" | "session_restored" | "session_handoff_generated",
  payload: Record<string, unknown>
) => void;

export class SnapshotRecovery {
  private readonly snapshots = new Map<string, RecoverySnapshot>();
  private readonly emitEvent: RecoveryEventEmitter;

  constructor(emitEvent: RecoveryEventEmitter) {
    this.emitEvent = emitEvent;
  }

  /**
   * Capture a recovery snapshot from the current session state.
   * Should be called periodically or before expected disconnection.
   */
  captureSnapshot(session: SessionRecord, emotionState?: EmotionStateSnapshot): RecoverySnapshot {
    const recentTurns = session.turns.slice(-10).map((t) => this.summarizeTurn(t));

    const snapshot: RecoverySnapshot = {
      sessionId: session.id,
      capturedAt: Date.now(),
      duplexState: structuredClone(session.duplexState),
      safetyFallbackState: structuredClone(session.safetyFallbackState),
      emotionState: emotionState ? structuredClone(emotionState) : undefined,
      sessionSummary: structuredClone(session.sessionSummary),
      recentTurns,
      lastSeqNo: session.seq,
    };

    this.snapshots.set(session.id, snapshot);

    this.emitEvent(session.id, "session_snapshot_captured", {
      lastSeqNo: session.seq,
      turnCount: recentTurns.length,
      timestamp_ms: snapshot.capturedAt,
    });

    return snapshot;
  }

  /**
   * Attempt to restore a session from the last captured snapshot.
   * Returns missed events since the client's last known sequence number.
   */
  restore(request: ReconnectionRequest, currentSession: SessionRecord | null): ReconnectionResult {
    const snapshot = this.snapshots.get(request.sessionId);

    if (!snapshot) {
      return {
        success: false,
        snapshot: null,
        missedEvents: [],
        reason: "no_snapshot_found",
      };
    }

    const missedEvents = currentSession
      ? currentSession.events.filter((e) => {
          const envelope = e as EventEnvelope & { seq?: number };
          return (envelope.seq ?? 0) > request.lastSeqNo;
        })
      : [];

    this.emitEvent(request.sessionId, "session_restored", {
      lastSeqNo: request.lastSeqNo,
      snapshotSeqNo: snapshot.lastSeqNo,
      missedEventCount: missedEvents.length,
      restoredAt: Date.now(),
      timestamp_ms: Date.now(),
    });

    return {
      success: true,
      snapshot,
      missedEvents,
      reason: "restored_from_snapshot",
    };
  }

  /**
   * Generate a structured handoff summary for cross-session continuity.
   * Should be called when a session ends.
   *
   * 10_Memory_Architecture §10: Minimum handoff includes main theme,
   * user state summary, unfinished topics, avoid repeats, shared anchors.
   */
  generateHandoffSummary(session: SessionRecord): HandoffSummary {
    const summary = session.sessionSummary;

    const handoff: HandoffSummary = {
      sessionId: session.id,
      userId: session.id,
      mainTheme: summary.active_topics.slice(0, 3).join(", ") || "general conversation",
      userStateSummary: this.inferUserStateFromSummary(summary),
      unfinishedTopics: summary.pending_threads,
      avoidRepeat: this.extractRepeatRisks(session.turns),
      sharedAnchors: this.extractSharedAnchors(session.turns),
      generatedAt: Date.now(),
    };

    this.emitEvent(session.id, "session_handoff_generated", {
      mainTheme: handoff.mainTheme,
      topicCount: summary.active_topics.length,
      timestamp_ms: handoff.generatedAt,
    });

    return handoff;
  }

  getLatestSnapshot(sessionId: string): RecoverySnapshot | undefined {
    return this.snapshots.get(sessionId);
  }

  removeSnapshot(sessionId: string): void {
    this.snapshots.delete(sessionId);
  }

  private summarizeTurn(turn: TurnRecord): TurnSummary {
    return {
      turnId: turn.turnId,
      status: turn.status,
      userTextPreview: turn.userText.slice(0, 100),
      assistantTextPreview: turn.assistantText.slice(0, 100),
      startedAt: turn.startedAt,
      finishedAt: turn.finishedAt,
    };
  }

  private inferUserStateFromSummary(summary: SessionSummary): string {
    if (summary.emotional_trend === "draining") {
      return "user showed signs of emotional fatigue";
    }
    if (summary.boundary_mode === "strict") {
      return "session entered safety-aware mode";
    }
    return "user state was neutral or steady";
  }

  private extractRepeatRisks(turns: TurnRecord[]): string[] {
    const risks: string[] = [];
    const recentAssistant = turns.slice(-5).map((t) => t.assistantText);

    const phrases = new Map<string, number>();
    for (const text of recentAssistant) {
      const segments = text.split(/[，。！？,.\n]/u).filter((s) => s.length > 4);
      for (const seg of segments) {
        const trimmed = seg.trim();
        phrases.set(trimmed, (phrases.get(trimmed) ?? 0) + 1);
      }
    }

    for (const [phrase, count] of phrases) {
      if (count >= 2) {
        risks.push(phrase);
      }
    }

    return risks.slice(0, 5);
  }

  private extractSharedAnchors(turns: TurnRecord[]): string[] {
    const anchors: string[] = [];

    for (const turn of turns.slice(-10)) {
      if (turn.userText.length > 20 && turn.assistantText.length > 20) {
        anchors.push(turn.userText.slice(0, 50));
      }
    }

    return anchors.slice(0, 3);
  }
}
