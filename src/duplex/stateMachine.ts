import type { DuplexReason, DuplexStateName, DuplexStateSnapshot } from "../types.js";
import { allowedTransitions } from "./transitions.js";
import { SessionManager } from "../session/sessionManager.js";

export class DuplexStateMachine {
  constructor(private readonly sessions: SessionManager) {}

  getState(sessionId: string): DuplexStateName {
    return this.sessions.ensure(sessionId).duplexState.state;
  }

  transition(
    sessionId: string,
    next: DuplexStateName,
    reason: DuplexReason,
    patch: Partial<DuplexStateSnapshot> = {}
  ): { changed: boolean; from: DuplexStateName; to: DuplexStateName; snapshot: DuplexStateSnapshot } {
    const prev = this.getState(sessionId);
    if (prev !== next && !allowedTransitions[prev].includes(next)) {
      throw new Error(`invalid_transition:${prev}->${next}:reason=${reason}`);
    }

    const snapshot = this.sessions.updateDuplexState(sessionId, {
      ...patch,
      state: next,
      reason,
      allow_tts_output: next === "speaking" || next === "backchannel",
      allow_full_response: next === "speaking" || next === "recovering",
      fallback_active: next === "fallback",
      timestamp_ms: patch.timestamp_ms ?? Date.now()
    });

    return {
      changed: prev !== next,
      from: prev,
      to: next,
      snapshot
    };
  }
}
