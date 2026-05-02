import { randomUUID } from "node:crypto";
import {
  PERSONA_BOUNDARY_BASELINE,
  PHASE1_PRESETS,
  resolvePhase1Mode,
  summarizeFrozenDecisions,
  type Phase1Mode
} from "../config/phase1.js";
import type {
  AvatarRuntimeSnapshot,
  DuplexStateSnapshot,
  EventEnvelope,
  SafetyFallbackState,
  SessionRecord,
  SpeechPlaybackState,
  TurnRecord,
  TurnStatus,
  UserTurnState
} from "../types.js";

export class SessionManager {
  private readonly sessions = new Map<string, SessionRecord>();

  ensure(sessionId: string, mode: Phase1Mode = "pilot"): SessionRecord {
    const existing = this.sessions.get(sessionId);
    if (existing) return existing;
    const resolvedMode = resolvePhase1Mode(mode);
    const preset = PHASE1_PRESETS[resolvedMode];
    const now = Date.now();
    const created: SessionRecord = {
      id: sessionId,
      seq: 0,
      mode: resolvedMode,
      traceCounter: 0,
      turns: [],
      events: [],
      duplexState: {
        schema_version: "1.0",
        timestamp_ms: now,
        confidence: 1,
        session_id: sessionId,
        state: "listening",
        reason: "session_started",
        allow_tts_output: false,
        allow_full_response: false,
        fallback_active: false
      },
      userTurnState: {
        schema_version: "1.0",
        timestamp_ms: now,
        confidence: 1,
        session_id: sessionId,
        state: "silent",
        speech_energy: 0,
        pause_duration_ms: 0,
        speaking_rate: 0,
        is_user_likely_continuing: false
      },
      speechPlaybackState: {
        schema_version: "1.0",
        timestamp_ms: now,
        confidence: 1,
        session_id: sessionId,
        state: "idle",
        elapsed_ms: 0,
        interruptible: true
      },
      safetyFallbackState: {
        schema_version: "1.0",
        timestamp_ms: now,
        confidence: 1,
        session_id: sessionId,
        safety_mode: "normal",
        risk_flag: "none",
        duplex_permission: "full",
        fallback_level: "level_0",
        avatar_restriction_level: "full",
        reason: "normal"
      },
      sessionSummary: {
        schema_version: "1.0",
        timestamp_ms: now,
        confidence: 0.65,
        session_id: sessionId,
        summary_text: PERSONA_BOUNDARY_BASELINE,
        active_topics: [],
        emotional_trend: "steady",
        relationship_stage: 1,
        boundary_mode: "balanced",
        pending_threads: []
      },
      avatarRuntimeSnapshot: {
        schema_version: "1.0",
        timestamp_ms: now,
        session_id: sessionId,
        mode: resolvedMode,
        gaze_mode: "neutral_hold",
        expression_preset: "soft_attention",
        gesture_preset: "listen_hold",
        fallback_level: "level_0",
        speaking: false,
        notes: [`preset=${preset.avatar.debugLabel}`]
      },
      freezeCoreDecisions: summarizeFrozenDecisions(resolvedMode)
    };
    this.sessions.set(sessionId, created);
    return created;
  }

  setMode(sessionId: string, mode: Phase1Mode): SessionRecord {
    const resolvedMode = resolvePhase1Mode(mode);
    const session = this.ensure(sessionId, resolvedMode);
    session.mode = resolvedMode;
    session.freezeCoreDecisions = summarizeFrozenDecisions(resolvedMode);
    session.avatarRuntimeSnapshot.mode = resolvedMode;
    session.avatarRuntimeSnapshot.notes = [`preset=${PHASE1_PRESETS[resolvedMode].avatar.debugLabel}`];
    return session;
  }

  getMode(sessionId: string): Phase1Mode {
    return this.ensure(sessionId).mode;
  }

  nextSeq(sessionId: string): number {
    const session = this.ensure(sessionId);
    session.seq += 1;
    return session.seq;
  }

  createTurn(sessionId: string): TurnRecord {
    const session = this.ensure(sessionId);
    const turnId = randomUUID();
    const now = Date.now();
    const turn: TurnRecord = {
      turnId,
      traceId: this.nextTraceId(sessionId, turnId),
      status: "active",
      userText: "",
      assistantText: "",
      startedAt: now,
      transcript: {
        schema_version: "1.0",
        timestamp_ms: now,
        confidence: 1,
        session_id: sessionId,
        turn_id: turnId,
        text_partial: "",
        text_final: "",
        is_final: false,
        language: "zh-CN",
        segment_start_ms: now,
        segment_end_ms: now,
        source_type: "voice"
      },
      metrics: {}
    };
    session.turns.push(turn);
    session.activeTurnId = turn.turnId;
    session.duplexState.turn_id = turn.turnId;
    session.userTurnState.turn_id = turn.turnId;
    session.speechPlaybackState.turn_id = turn.turnId;
    session.safetyFallbackState.turn_id = turn.turnId;
    return turn;
  }

  nextTraceId(sessionId: string, turnId?: string): string {
    const session = this.ensure(sessionId);
    session.traceCounter += 1;
    return turnId ? `${sessionId}:${turnId}:${session.traceCounter}` : `${sessionId}:session:${session.traceCounter}`;
  }

  appendEvent(sessionId: string, envelope: EventEnvelope): void {
    const session = this.ensure(sessionId);
    session.events.push(envelope);
    if (session.events.length > 200) {
      session.events.splice(0, session.events.length - 200);
    }
  }

  latestEvents(sessionId: string, count = 20): EventEnvelope[] {
    const session = this.ensure(sessionId);
    return session.events.slice(-count);
  }

  getActiveTurn(sessionId: string): TurnRecord | undefined {
    const session = this.ensure(sessionId);
    return session.activeTurnId
      ? session.turns.find((turn) => turn.turnId === session.activeTurnId)
      : undefined;
  }

  getTurn(sessionId: string, turnId: string): TurnRecord | undefined {
    return this.ensure(sessionId).turns.find((turn) => turn.turnId === turnId);
  }

  isActiveTurn(sessionId: string, turnId: string): boolean {
    return this.ensure(sessionId).activeTurnId === turnId;
  }

  updateUserText(sessionId: string, turnId: string, content: string): void {
    const turn = this.getTurn(sessionId, turnId);
    if (turn) {
      turn.userText = content;
      turn.transcript.text_partial = content;
      turn.transcript.timestamp_ms = Date.now();
    }
  }

  updateTranscript(sessionId: string, turnId: string, updater: TurnRecord["transcript"]): void {
    const turn = this.getTurn(sessionId, turnId);
    if (turn) turn.transcript = updater;
  }

  appendAssistantText(sessionId: string, turnId: string, content: string): void {
    const turn = this.getTurn(sessionId, turnId);
    if (turn) turn.assistantText = content;
  }

  updateTurnArtifacts(
    sessionId: string,
    turnId: string,
    patch: Partial<Omit<TurnRecord, "turnId" | "traceId" | "status" | "startedAt" | "metrics">>
  ): void {
    const turn = this.getTurn(sessionId, turnId);
    if (!turn) return;
    Object.assign(turn, patch);
  }

  metrics(sessionId: string, turnId: string) {
    const turn = this.getTurn(sessionId, turnId);
    if (!turn) throw new Error(`turn_not_found:${sessionId}:${turnId}`);
    return turn.metrics;
  }

  finishTurn(sessionId: string, turnId: string, status: TurnStatus, finishedAt = Date.now()): TurnRecord | undefined {
    const turn = this.getTurn(sessionId, turnId);
    if (!turn) return undefined;
    turn.status = status;
    turn.finishedAt = finishedAt;
    turn.metrics.turnFinishedAt = finishedAt;
    const session = this.ensure(sessionId);
    if (session.activeTurnId === turnId && status !== "active") {
      session.activeTurnId = undefined;
    }
    return turn;
  }

  invalidateActiveTurn(sessionId: string): string | undefined {
    const session = this.ensure(sessionId);
    const turnId = session.activeTurnId;
    session.activeTurnId = undefined;
    return turnId;
  }

  updateDuplexState(sessionId: string, patch: Partial<DuplexStateSnapshot>): DuplexStateSnapshot {
    const session = this.ensure(sessionId);
    session.duplexState = {
      ...session.duplexState,
      ...patch,
      session_id: sessionId,
      timestamp_ms: patch.timestamp_ms ?? Date.now(),
      schema_version: "1.0"
    };
    return session.duplexState;
  }

  updateUserTurnState(sessionId: string, patch: Partial<UserTurnState>): UserTurnState {
    const session = this.ensure(sessionId);
    session.userTurnState = {
      ...session.userTurnState,
      ...patch,
      session_id: sessionId,
      timestamp_ms: patch.timestamp_ms ?? Date.now(),
      schema_version: "1.0"
    };
    return session.userTurnState;
  }

  updateSpeechPlaybackState(sessionId: string, patch: Partial<SpeechPlaybackState>): SpeechPlaybackState {
    const session = this.ensure(sessionId);
    session.speechPlaybackState = {
      ...session.speechPlaybackState,
      ...patch,
      session_id: sessionId,
      timestamp_ms: patch.timestamp_ms ?? Date.now(),
      schema_version: "1.0"
    };
    return session.speechPlaybackState;
  }

  updateSafetyFallbackState(sessionId: string, patch: Partial<SafetyFallbackState>): SafetyFallbackState {
    const session = this.ensure(sessionId);
    session.safetyFallbackState = {
      ...session.safetyFallbackState,
      ...patch,
      session_id: sessionId,
      timestamp_ms: patch.timestamp_ms ?? Date.now(),
      schema_version: "1.0"
    };
    return session.safetyFallbackState;
  }

  updateSessionSummary(sessionId: string, patch: Partial<SessionRecord["sessionSummary"]>): SessionRecord["sessionSummary"] {
    const session = this.ensure(sessionId);
    session.sessionSummary = {
      ...session.sessionSummary,
      ...patch,
      session_id: sessionId,
      timestamp_ms: patch.timestamp_ms ?? Date.now(),
      schema_version: "1.0"
    };
    return session.sessionSummary;
  }

  updateAvatarRuntime(sessionId: string, snapshot: AvatarRuntimeSnapshot): AvatarRuntimeSnapshot {
    const session = this.ensure(sessionId);
    session.avatarRuntimeSnapshot = snapshot;
    return snapshot;
  }

  snapshot(sessionId: string): SessionRecord {
    return structuredClone(this.ensure(sessionId));
  }

  listSessions(): SessionRecord[] {
    return Array.from(this.sessions.values()).map((session) => structuredClone(session));
  }
}
