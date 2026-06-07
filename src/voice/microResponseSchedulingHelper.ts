/**
 * Micro-response scheduling helper (DEC-116 / Doc 143, roadmap S4).
 *
 * This is a PURE, side-effect-free governance helper that maps the DEC-116
 * scheduling rules (queue / cooldown / suppression / staleness) into deterministic
 * decisions. It is the cross-opportunity / cross-time layer ABOVE the single-shot
 * `microResponseMixerPolicy.ts` (DEC-083) and below any future runtime.
 *
 * Hard governance invariants (DEC-116 / DEC-105 / Doc 118):
 *  - It NEVER plays audio, mixes, applies ducking gain, emits client events, or
 *    touches any provider / TTS / OPC / WebSocket / DuplexOrchestrator.
 *  - Every decision carries `runtime_enabled_remains_false: true` and
 *    `side_effect: "none"`. A scheduling decision is NOT a playback permission.
 *  - All functions are pure: no Date.now(), no randomness, no I/O, no mutation of
 *    inputs. Time is supplied by the caller via opportunity timestamps so behavior
 *    is fully deterministic and testable.
 */

export const MICRO_RESPONSE_SCHEDULING_HELPER_VERSION = "micro-response-scheduling-helper-v1" as const;

export type MicroResponseSchedulingAction =
  | "enqueued"
  | "replaced_pending"
  | "merged_duplicate"
  | "dropped_queue_full"
  | "suppressed_invalid_candidate"
  | "expired_stale_opportunity"
  | "suppressed_post_interruption"
  | "suppressed_main_voice_settle"
  | "suppressed_global_cooldown"
  | "suppressed_category_cooldown"
  | "suppressed_similarity_cooldown"
  | "suppressed_recent_turn";

export type MicroResponseSchedulingReason =
  | "candidate_runtime_enabled_not_false"
  | "candidate_client_visible_not_false"
  | "opportunity_older_than_max_age"
  | "within_post_interruption_cooldown"
  | "within_post_main_voice_settle"
  | "within_global_cooldown"
  | "within_category_cooldown"
  | "within_similarity_family_cooldown"
  | "asset_or_category_used_within_recent_turns"
  | "queue_empty_enqueued"
  | "pending_same_asset_merged"
  | "pending_same_similarity_family_merged"
  | "higher_priority_replaced_pending"
  | "queue_full_drop_newest"
  | "queue_full_drop_oldest_replaced";

export interface MicroResponseSchedulingConfig {
  /** Bounded queue depth. Default 1 (at most one pending micro-response). */
  readonly maxQueueDepth: number;
  /** Global minimum interval between any two scheduled micro-responses (ms). */
  readonly minGapMs: number;
  /** Per-category cooldown (ms). */
  readonly categoryCooldownMs: number;
  /** Similarity-family cooldown (ms) — groups stylistically/semantically similar items. */
  readonly similarityCooldownMs: number;
  /** Suppress if the asset_id or category was scheduled within this many recent turns. */
  readonly recentTurnWindow: number;
  /** Settle window after Main Voice ends before a micro-response is considered (ms). */
  readonly postMainVoiceSettleMs: number;
  /** Cooldown after an interruption / barge-in before micro-responses resume (ms). */
  readonly postInterruptionCooldownMs: number;
  /** A micro-response opportunity older than this (now - createdAtMs) is stale (ms). */
  readonly maxOpportunityAgeMs: number;
  /** On a full queue: drop the incoming item, or evict the oldest pending one. */
  readonly dropPolicy: "drop_newest" | "drop_oldest";
}

export interface MicroResponseSchedulingOpportunity {
  readonly assetId: string;
  readonly category: string;
  /** Grouping key for similarity-family cooldown (e.g. category or a tone family). */
  readonly similarityFamily: string;
  /** Monotonic turn index of this opportunity. */
  readonly turnIndex: number;
  /** Evaluation timestamp (ms). Supplied by caller for determinism. */
  readonly nowMs: number;
  /** When the opportunity was created (ms); used for staleness expiry. */
  readonly createdAtMs: number;
  /** Must be false (inert invariant). */
  readonly runtimeEnabled: boolean;
  /** Must be false (inert invariant). */
  readonly clientVisible: boolean;
  /** Higher value = higher priority. */
  readonly priority: number;
}

export interface MicroResponsePendingItem {
  readonly assetId: string;
  readonly category: string;
  readonly similarityFamily: string;
  readonly turnIndex: number;
  readonly enqueuedAtMs: number;
  readonly createdAtMs: number;
  readonly priority: number;
}

export interface MicroResponseRecentEntry {
  readonly assetId: string;
  readonly category: string;
  readonly turnIndex: number;
}

export interface MicroResponseSchedulingState {
  readonly lastScheduledAtMs: number | null;
  readonly categoryLastScheduledAtMs: Readonly<Record<string, number>>;
  readonly similarityLastScheduledAtMs: Readonly<Record<string, number>>;
  readonly recentEntries: readonly MicroResponseRecentEntry[];
  readonly mainVoiceEndedAtMs: number | null;
  readonly lastInterruptionAtMs: number | null;
  readonly queue: readonly MicroResponsePendingItem[];
}

export interface MicroResponseSchedulingDecision {
  readonly action: MicroResponseSchedulingAction;
  readonly reason: MicroResponseSchedulingReason;
  readonly selected_asset_id: string;
  readonly eligible_to_queue: boolean;
  readonly queued: boolean;
  readonly queue_depth_after: number;
  readonly telemetry_labels: readonly string[];
  readonly runtime_enabled_remains_false: true;
  readonly side_effect: "none";
}

export interface MicroResponseSchedulingResult {
  readonly decision: MicroResponseSchedulingDecision;
  readonly nextState: MicroResponseSchedulingState;
}

export function createDefaultMicroResponseSchedulingConfig(): MicroResponseSchedulingConfig {
  return {
    maxQueueDepth: 1,
    minGapMs: 1500,
    categoryCooldownMs: 4000,
    similarityCooldownMs: 6000,
    recentTurnWindow: 3,
    postMainVoiceSettleMs: 400,
    postInterruptionCooldownMs: 1200,
    maxOpportunityAgeMs: 1500,
    dropPolicy: "drop_newest",
  };
}

export function createInitialMicroResponseSchedulingState(): MicroResponseSchedulingState {
  return {
    lastScheduledAtMs: null,
    categoryLastScheduledAtMs: {},
    similarityLastScheduledAtMs: {},
    recentEntries: [],
    mainVoiceEndedAtMs: null,
    lastInterruptionAtMs: null,
    queue: [],
  };
}

/** Pure: record that Main Voice finished speaking at `atMs` (starts the settle window). */
export function recordMainVoiceEnded(
  state: MicroResponseSchedulingState,
  atMs: number,
): MicroResponseSchedulingState {
  return { ...state, mainVoiceEndedAtMs: atMs };
}

/**
 * Pure: record an interruption / barge-in at `atMs`. This also FLUSHES the pending
 * queue (DEC-116 interruption-flush rule) — a pending micro-response is invalidated
 * the moment the user takes the floor.
 */
export function recordInterruption(
  state: MicroResponseSchedulingState,
  atMs: number,
): MicroResponseSchedulingState {
  return { ...state, lastInterruptionAtMs: atMs, queue: [] };
}

function labels(
  action: MicroResponseSchedulingAction,
  reason: MicroResponseSchedulingReason,
): readonly string[] {
  return [
    MICRO_RESPONSE_SCHEDULING_HELPER_VERSION,
    "internal_policy_only",
    "runtime_enabled_remains_false",
    "side_effect_none",
    `action:${action}`,
    `reason:${reason}`,
  ];
}

function suppress(
  state: MicroResponseSchedulingState,
  opportunity: MicroResponseSchedulingOpportunity,
  action: MicroResponseSchedulingAction,
  reason: MicroResponseSchedulingReason,
): MicroResponseSchedulingResult {
  return {
    decision: {
      action,
      reason,
      selected_asset_id: opportunity.assetId,
      eligible_to_queue: false,
      queued: false,
      queue_depth_after: state.queue.length,
      telemetry_labels: labels(action, reason),
      runtime_enabled_remains_false: true,
      side_effect: "none",
    },
    nextState: state,
  };
}

function prunedRecentEntries(
  entries: readonly MicroResponseRecentEntry[],
  currentTurnIndex: number,
  window: number,
): readonly MicroResponseRecentEntry[] {
  return entries.filter((entry) => currentTurnIndex - entry.turnIndex < window);
}

function commitScheduled(
  state: MicroResponseSchedulingState,
  opportunity: MicroResponseSchedulingOpportunity,
  nextQueue: readonly MicroResponsePendingItem[],
  action: MicroResponseSchedulingAction,
  reason: MicroResponseSchedulingReason,
  reanchorCooldowns: boolean,
): MicroResponseSchedulingResult {
  const recent = prunedRecentEntries(
    [
      ...state.recentEntries,
      { assetId: opportunity.assetId, category: opportunity.category, turnIndex: opportunity.turnIndex },
    ],
    opportunity.turnIndex,
    // Keep a generous retention; recent-turn suppression reads with its own window.
    Math.max(1, 64),
  );

  const nextState: MicroResponseSchedulingState = {
    ...state,
    queue: nextQueue,
    recentEntries: recent,
    lastScheduledAtMs: reanchorCooldowns ? opportunity.nowMs : state.lastScheduledAtMs,
    categoryLastScheduledAtMs: reanchorCooldowns
      ? { ...state.categoryLastScheduledAtMs, [opportunity.category]: opportunity.nowMs }
      : state.categoryLastScheduledAtMs,
    similarityLastScheduledAtMs: reanchorCooldowns
      ? { ...state.similarityLastScheduledAtMs, [opportunity.similarityFamily]: opportunity.nowMs }
      : state.similarityLastScheduledAtMs,
  };

  return {
    decision: {
      action,
      reason,
      selected_asset_id: opportunity.assetId,
      eligible_to_queue: true,
      queued: action !== "dropped_queue_full",
      queue_depth_after: nextQueue.length,
      telemetry_labels: labels(action, reason),
      runtime_enabled_remains_false: true,
      side_effect: "none",
    },
    nextState,
  };
}

/**
 * Evaluate one micro-response scheduling opportunity against the prior state.
 *
 * Suppression precedence (DEC-116): candidate validity > staleness >
 * post-interruption > post-main-voice settle > global cooldown > category cooldown >
 * similarity-family cooldown > recent-turn suppression > queue capacity.
 *
 * Returns a deterministic decision plus the next (immutable) state. Inert: the
 * caller may attach this to telemetry/dry-run only — it changes nothing at runtime.
 */
export function evaluateMicroResponseScheduling(
  state: MicroResponseSchedulingState,
  opportunity: MicroResponseSchedulingOpportunity,
  config: MicroResponseSchedulingConfig = createDefaultMicroResponseSchedulingConfig(),
): MicroResponseSchedulingResult {
  // 1. Candidate validity (inert invariant guards).
  if (opportunity.runtimeEnabled !== false) {
    return suppress(state, opportunity, "suppressed_invalid_candidate", "candidate_runtime_enabled_not_false");
  }
  if (opportunity.clientVisible !== false) {
    return suppress(state, opportunity, "suppressed_invalid_candidate", "candidate_client_visible_not_false");
  }

  // 2. Stale opportunity expiry.
  if (opportunity.nowMs - opportunity.createdAtMs > config.maxOpportunityAgeMs) {
    return suppress(state, opportunity, "expired_stale_opportunity", "opportunity_older_than_max_age");
  }

  // 3. Post-interruption cooldown (safety).
  if (
    state.lastInterruptionAtMs !== null &&
    opportunity.nowMs - state.lastInterruptionAtMs < config.postInterruptionCooldownMs
  ) {
    return suppress(state, opportunity, "suppressed_post_interruption", "within_post_interruption_cooldown");
  }

  // 4. Post-main-voice settle window (safety).
  if (
    state.mainVoiceEndedAtMs !== null &&
    opportunity.nowMs - state.mainVoiceEndedAtMs < config.postMainVoiceSettleMs
  ) {
    return suppress(state, opportunity, "suppressed_main_voice_settle", "within_post_main_voice_settle");
  }

  // 5. Global cooldown.
  if (state.lastScheduledAtMs !== null && opportunity.nowMs - state.lastScheduledAtMs < config.minGapMs) {
    return suppress(state, opportunity, "suppressed_global_cooldown", "within_global_cooldown");
  }

  // 6. Per-category cooldown.
  const categoryLast = state.categoryLastScheduledAtMs[opportunity.category];
  if (categoryLast !== undefined && opportunity.nowMs - categoryLast < config.categoryCooldownMs) {
    return suppress(state, opportunity, "suppressed_category_cooldown", "within_category_cooldown");
  }

  // 7. Similarity-family cooldown.
  const similarityLast = state.similarityLastScheduledAtMs[opportunity.similarityFamily];
  if (similarityLast !== undefined && opportunity.nowMs - similarityLast < config.similarityCooldownMs) {
    return suppress(state, opportunity, "suppressed_similarity_cooldown", "within_similarity_family_cooldown");
  }

  // 8. Recent-turn suppression (asset_id or category used within the window).
  const recentWindow = prunedRecentEntries(state.recentEntries, opportunity.turnIndex, config.recentTurnWindow);
  const usedRecently = recentWindow.some(
    (entry) => entry.assetId === opportunity.assetId || entry.category === opportunity.category,
  );
  if (usedRecently) {
    return suppress(state, opportunity, "suppressed_recent_turn", "asset_or_category_used_within_recent_turns");
  }

  // 9. Queue capacity / replacement / merge / drop.
  const newItem: MicroResponsePendingItem = {
    assetId: opportunity.assetId,
    category: opportunity.category,
    similarityFamily: opportunity.similarityFamily,
    turnIndex: opportunity.turnIndex,
    enqueuedAtMs: opportunity.nowMs,
    createdAtMs: opportunity.createdAtMs,
    priority: opportunity.priority,
  };

  if (state.queue.length === 0) {
    return commitScheduled(state, opportunity, [newItem], "enqueued", "queue_empty_enqueued", true);
  }

  // Coalesce duplicates already pending (same asset, or same similarity family).
  const duplicate = state.queue.find(
    (item) => item.assetId === opportunity.assetId || item.similarityFamily === opportunity.similarityFamily,
  );
  if (duplicate) {
    const reason: MicroResponseSchedulingReason =
      duplicate.assetId === opportunity.assetId ? "pending_same_asset_merged" : "pending_same_similarity_family_merged";
    // Keep the existing pending item (already first-in); do not re-anchor cooldowns.
    return commitScheduled(state, opportunity, state.queue, "merged_duplicate", reason, false);
  }

  // Higher priority replaces the lowest-priority pending item.
  const lowestPriority = state.queue.reduce((min, item) => (item.priority < min.priority ? item : min), state.queue[0]);
  if (opportunity.priority > lowestPriority.priority) {
    const nextQueue = [...state.queue.filter((item) => item !== lowestPriority), newItem];
    return commitScheduled(state, opportunity, nextQueue, "replaced_pending", "higher_priority_replaced_pending", true);
  }

  // Queue full (no room and not higher priority): apply drop policy.
  if (state.queue.length >= config.maxQueueDepth) {
    if (config.dropPolicy === "drop_oldest") {
      const oldest = state.queue.reduce(
        (old, item) => (item.enqueuedAtMs < old.enqueuedAtMs ? item : old),
        state.queue[0],
      );
      const nextQueue = [...state.queue.filter((item) => item !== oldest), newItem];
      return commitScheduled(state, opportunity, nextQueue, "replaced_pending", "queue_full_drop_oldest_replaced", true);
    }
    return suppress(state, opportunity, "dropped_queue_full", "queue_full_drop_newest");
  }

  // Room remains under maxQueueDepth (> 1 configs).
  return commitScheduled(state, opportunity, [...state.queue, newItem], "enqueued", "queue_empty_enqueued", true);
}
