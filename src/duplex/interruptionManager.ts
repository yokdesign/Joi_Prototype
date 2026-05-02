/**
 * Two-Phase Interruption Manager
 *
 * 03_State_Machine §4.4, 05_Sync_Clock §7:
 *   Phase 1: Candidate — local VAD triggers, TTS volume reduction, Avatar yield prep
 *   Phase 2: Commit   — confirmed interruption, pipeline abort, state transition
 *
 * Candidate -> Commit window: 150-300ms (configurable).
 * If user stops speaking within the window, the candidate is cancelled.
 */

export type InterruptionPhase = "none" | "candidate" | "committed";

export interface InterruptionContext {
  interruptedTurnId: string;
  interruptedAt: number;
  assistantPartialText: string;
  userBargeInText: string;
  emotionStateAtInterrupt: string;
  turnIndex: number;
  resumeHint: string;
}

export interface InterruptionSnapshot {
  sessionId: string;
  turnId: string;
  phase: InterruptionPhase;
  candidateAt: number;
  committedAt?: number;
  cancelledAt?: number;
  ttsVolumeMultiplier: number;
  avatarYieldReady: boolean;
}

export interface InterruptionConfig {
  candidateWindowMinMs: number;
  candidateWindowMaxMs: number;
  ttsVolumeReduction: number;
}

const DEFAULT_CONFIG: InterruptionConfig = {
  candidateWindowMinMs: 150,
  candidateWindowMaxMs: 300,
  ttsVolumeReduction: 0.5,
};

export type InterruptionEventEmitter = (
  sessionId: string,
  eventName: "interrupt_candidate" | "interrupt_commit" | "interrupt_cancelled",
  payload: Record<string, unknown>
) => void;

export class InterruptionManager {
  private readonly states = new Map<string, InterruptionSnapshot>();
  private readonly contexts = new Map<string, InterruptionContext>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly config: InterruptionConfig;
  private readonly emitEvent: InterruptionEventEmitter;
  private readonly onCommit: (sessionId: string, turnId: string) => void;
  private readonly onCandidate?: (sessionId: string, turnId: string, snapshot: InterruptionSnapshot) => void;

  constructor(
    emitEvent: InterruptionEventEmitter,
    onCommit: (sessionId: string, turnId: string) => void,
    config: Partial<InterruptionConfig> = {},
    onCandidate?: (sessionId: string, turnId: string, snapshot: InterruptionSnapshot) => void,
    private readonly onCancel?: (sessionId: string, turnId: string) => void
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.emitEvent = emitEvent;
    this.onCommit = onCommit;
    this.onCandidate = onCandidate;
  }

  getPhase(sessionId: string): InterruptionPhase {
    return this.states.get(sessionId)?.phase ?? "none";
  }

  getSnapshot(sessionId: string): InterruptionSnapshot | undefined {
    return this.states.get(sessionId);
  }

  /**
   * Trigger a candidate interruption (Phase 1). Called when VAD detects
   * user speech while Joi is speaking.
   */
  triggerCandidate(sessionId: string, turnId: string): InterruptionSnapshot {
    this.clearTimer(sessionId);

    const now = Date.now();
    const snap: InterruptionSnapshot = {
      sessionId,
      turnId,
      phase: "candidate",
      candidateAt: now,
      ttsVolumeMultiplier: this.config.ttsVolumeReduction,
      avatarYieldReady: true,
    };

    this.states.set(sessionId, snap);

    this.emitEvent(sessionId, "interrupt_candidate", {
      turnId,
      ttsVolumeMultiplier: snap.ttsVolumeMultiplier,
      avatarYieldReady: true,
      timestamp_ms: now,
    });

    // S4: Notify orchestrator of candidate phase for TTS volume reduction + Avatar yield prep
    this.onCandidate?.(sessionId, turnId, snap);

    const commitDelay = this.config.candidateWindowMinMs +
      Math.random() * (this.config.candidateWindowMaxMs - this.config.candidateWindowMinMs);

    const timer = setTimeout(() => {
      this.autoCommit(sessionId, turnId);
    }, commitDelay);

    this.timers.set(sessionId, timer);

    return snap;
  }

  /**
   * Confirm the interruption (Phase 2). Can be called explicitly by
   * continued speech detection or remote confirmation, or automatically
   * after the candidate window expires.
   */
  commit(sessionId: string, turnId: string): InterruptionSnapshot | null {
    const snap = this.states.get(sessionId);
    if (!snap || snap.phase !== "candidate" || snap.turnId !== turnId) return null;

    this.clearTimer(sessionId);

    const now = Date.now();
    snap.phase = "committed";
    snap.committedAt = now;

    this.emitEvent(sessionId, "interrupt_commit", {
      turnId,
      candidateDurationMs: now - snap.candidateAt,
      timestamp_ms: now,
    });

    this.onCommit(sessionId, turnId);

    return snap;
  }

  /**
   * Cancel the candidate if user stops speaking within the window.
   * Restores normal TTS volume and Avatar state.
   */
  cancel(sessionId: string): InterruptionSnapshot | null {
    const snap = this.states.get(sessionId);
    if (!snap || snap.phase !== "candidate") return null;

    this.clearTimer(sessionId);

    const now = Date.now();
    snap.cancelledAt = now;
    snap.ttsVolumeMultiplier = 1.0;
    snap.avatarYieldReady = false;

    this.emitEvent(sessionId, "interrupt_cancelled", {
      turnId: snap.turnId,
      candidateDurationMs: now - snap.candidateAt,
      timestamp_ms: now,
    });

    const turnId = snap.turnId;
    this.states.delete(sessionId);

    // M1: Notify orchestrator to transition speaking_yielding -> speaking
    this.onCancel?.(sessionId, turnId);

    return snap;
  }

  /**
   * Capture context at the moment of interruption for later resume.
   * Called by orchestrator when commit fires.
   */
  captureContext(
    sessionId: string,
    assistantPartialText: string,
    userBargeInText: string,
    emotionState: string,
    turnIndex: number
  ): InterruptionContext | null {
    const snap = this.states.get(sessionId);
    if (!snap) return null;

    const ctx: InterruptionContext = {
      interruptedTurnId: snap.turnId,
      interruptedAt: snap.committedAt ?? Date.now(),
      assistantPartialText,
      userBargeInText,
      emotionStateAtInterrupt: emotionState,
      turnIndex,
      resumeHint: assistantPartialText.length > 0
        ? `[Joi was saying: "${assistantPartialText.slice(-80)}..." when interrupted]`
        : "[Joi was preparing to speak when interrupted]",
    };

    this.contexts.set(sessionId, ctx);

    this.emitEvent(sessionId, "interrupt_commit", {
      turnId: snap.turnId,
      context_captured: true,
      partial_len: assistantPartialText.length,
      timestamp_ms: Date.now(),
    });

    return ctx;
  }

  /**
   * Retrieve the last interruption context for context-aware resumption.
   */
  getLastContext(sessionId: string): InterruptionContext | null {
    return this.contexts.get(sessionId) ?? null;
  }

  /**
   * Build a system prompt fragment that helps LLM resume gracefully after interruption.
   */
  buildResumePrompt(sessionId: string): string | null {
    const ctx = this.contexts.get(sessionId);
    if (!ctx) return null;

    const lines = [
      `[Context Recovery] The user interrupted Joi at turn #${ctx.turnIndex}.`,
      ctx.resumeHint,
      `User said: "${ctx.userBargeInText.slice(0, 120)}"`,
      `Emotional state at interruption: ${ctx.emotionStateAtInterrupt}`,
      "Please acknowledge the interruption naturally and address the user's new topic while being ready to return to the previous topic if asked.",
    ];

    return lines.join("\n");
  }

  /**
   * Reset state for a session (e.g., after turn ends or session closes).
   */
  reset(sessionId: string): void {
    this.clearTimer(sessionId);
    this.states.delete(sessionId);
    this.contexts.delete(sessionId);
  }

  dispose(): void {
    for (const [sessionId] of this.timers) {
      this.clearTimer(sessionId);
    }
    this.states.clear();
    this.contexts.clear();
    this.timers.clear();
  }

  private autoCommit(sessionId: string, turnId: string): void {
    const snap = this.states.get(sessionId);
    if (!snap || snap.phase !== "candidate" || snap.turnId !== turnId) return;
    this.commit(sessionId, turnId);
  }

  private clearTimer(sessionId: string): void {
    const timer = this.timers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(sessionId);
    }
  }
}
