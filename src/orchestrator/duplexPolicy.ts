import { PHASE1_PRESETS } from "../config/phase1.js";
import type { SessionRecord } from "../types.js";
import { resolveSafetyBehavior } from "./safetyGuard.js";

export type AuxiliaryKind = "backchannel" | "pause_fill";

export type DuplexPolicyDecision = {
  allow: boolean;
  reason: string;
};

type TurnAuxState = {
  backchannelCount: number;
  pauseFillCount: number;
  lastBackchannelAt?: number;
  lastPauseFillAt?: number;
  lastAuxKind?: AuxiliaryKind;
};

export class DuplexPolicy {
  private readonly turnState = new Map<string, TurnAuxState>();

  evaluate(params: {
    kind: AuxiliaryKind;
    session: SessionRecord;
    turnId: string;
    timestamp: number;
  }): DuplexPolicyDecision {
    const { kind, session, turnId, timestamp } = params;
    const preset = PHASE1_PRESETS[session.mode];
    const state = this.getTurnState(session.id, turnId);
    const behavior = resolveSafetyBehavior(session.safetyFallbackState);

    if (session.activeTurnId !== turnId) return deny("inactive_turn");
    if (session.speechPlaybackState.state === "playing" || session.speechPlaybackState.state === "starting") {
      return deny("playback_active");
    }
    if (session.duplexState.state === "speaking" || session.duplexState.state === "backchannel") {
      return deny("duplex_busy");
    }
    if (kind === "backchannel" && (process.env.DISABLE_BACKCHANNEL === "1" || !preset.duplex.backchannelEnabled)) {
      return deny("preset_disabled");
    }
    if (kind === "pause_fill" && (process.env.DISABLE_PAUSE_FILL === "1" || !preset.duplex.pauseFillEnabled)) {
      return deny("preset_disabled");
    }
    if (kind === "backchannel" && !behavior.allowBackchannel) return deny("safety_policy");
    if (kind === "pause_fill" && !behavior.allowPauseFill) return deny("safety_policy");
    if (kind === "pause_fill" && preset.duplex.suppressPauseFillWhenContinuing && session.userTurnState.is_user_likely_continuing) {
      return deny("user_likely_continuing");
    }
    if (kind === "backchannel" && state.backchannelCount >= preset.duplex.maxBackchannelsPerTurn) {
      return deny("turn_cap_reached");
    }
    if (kind === "pause_fill" && state.pauseFillCount >= preset.duplex.maxPauseFillsPerTurn) {
      return deny("turn_cap_reached");
    }
    if (
      kind === "backchannel" &&
      state.lastBackchannelAt &&
      timestamp - state.lastBackchannelAt < preset.duplex.backchannelCooldownMs
    ) {
      return deny("cooldown_active");
    }
    if (
      kind === "pause_fill" &&
      state.lastPauseFillAt &&
      timestamp - state.lastPauseFillAt < preset.duplex.pauseFillCooldownMs
    ) {
      return deny("cooldown_active");
    }
    if (preset.duplex.enforceAuxiliaryMutualExclusion && state.lastAuxKind && state.lastAuxKind !== kind) {
      return deny("auxiliary_mutex");
    }
    return { allow: true, reason: "allowed" };
  }

  noteTriggered(sessionId: string, turnId: string, kind: AuxiliaryKind, timestamp: number): void {
    const state = this.getTurnState(sessionId, turnId);
    if (kind === "backchannel") {
      state.backchannelCount += 1;
      state.lastBackchannelAt = timestamp;
    } else {
      state.pauseFillCount += 1;
      state.lastPauseFillAt = timestamp;
    }
    state.lastAuxKind = kind;
    this.turnState.set(makeKey(sessionId, turnId), state);
  }

  clearTurn(sessionId: string, turnId: string): void {
    this.turnState.delete(makeKey(sessionId, turnId));
  }

  private getTurnState(sessionId: string, turnId: string): TurnAuxState {
    return this.turnState.get(makeKey(sessionId, turnId)) ?? {
      backchannelCount: 0,
      pauseFillCount: 0
    };
  }
}

function makeKey(sessionId: string, turnId: string): string {
  return `${sessionId}:${turnId}`;
}

function deny(reason: string): DuplexPolicyDecision {
  return { allow: false, reason };
}
