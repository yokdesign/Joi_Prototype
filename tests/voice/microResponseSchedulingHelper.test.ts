/**
 * Tests for the DEC-116 / Doc 143 micro-response scheduling helper (roadmap S4).
 * Proves the cross-time scheduling rules AND the inert / side-effect-free invariants.
 */
import { describe, it, expect } from "vitest";
import {
  MICRO_RESPONSE_SCHEDULING_HELPER_VERSION,
  createDefaultMicroResponseSchedulingConfig,
  createInitialMicroResponseSchedulingState,
  evaluateMicroResponseScheduling,
  recordInterruption,
  recordMainVoiceEnded,
  type MicroResponseSchedulingConfig,
  type MicroResponseSchedulingOpportunity,
  type MicroResponseSchedulingState,
} from "../../src/voice/microResponseSchedulingHelper.js";

function opp(o: Partial<MicroResponseSchedulingOpportunity> = {}): MicroResponseSchedulingOpportunity {
  const nowMs = o.nowMs ?? 0;
  return {
    assetId: "a1",
    category: "ack",
    similarityFamily: "fam1",
    turnIndex: 0,
    runtimeEnabled: false,
    clientVisible: false,
    priority: 1,
    ...o,
    nowMs,
    // Default to a fresh opportunity (createdAt == now) so staleness only triggers
    // when a test explicitly supplies an older createdAtMs.
    createdAtMs: o.createdAtMs ?? nowMs,
  };
}

const noCooldown = (over: Partial<MicroResponseSchedulingConfig> = {}): MicroResponseSchedulingConfig => ({
  maxQueueDepth: 1,
  minGapMs: 0,
  categoryCooldownMs: 0,
  similarityCooldownMs: 0,
  recentTurnWindow: 0,
  postMainVoiceSettleMs: 0,
  postInterruptionCooldownMs: 0,
  maxOpportunityAgeMs: 10_000_000,
  dropPolicy: "drop_newest",
  ...over,
});

describe("microResponseSchedulingHelper — inert invariants", () => {
  it("every decision carries runtime_enabled_remains_false and side_effect none", () => {
    const cfg = createDefaultMicroResponseSchedulingConfig();
    const scenarios: MicroResponseSchedulingState[] = [createInitialMicroResponseSchedulingState()];
    let st = createInitialMicroResponseSchedulingState();
    for (let i = 0; i < 5; i++) {
      const r = evaluateMicroResponseScheduling(st, opp({ nowMs: i * 100, turnIndex: i }), cfg);
      expect(r.decision.runtime_enabled_remains_false).toBe(true);
      expect(r.decision.side_effect).toBe("none");
      expect(r.decision.telemetry_labels).toContain(MICRO_RESPONSE_SCHEDULING_HELPER_VERSION);
      expect(r.decision.telemetry_labels).toContain("runtime_enabled_remains_false");
      st = r.nextState;
      scenarios.push(st);
    }
    expect(scenarios.length).toBe(6);
  });

  it("does not mutate the input state (pure)", () => {
    const st = createInitialMicroResponseSchedulingState();
    const before = JSON.stringify(st);
    evaluateMicroResponseScheduling(st, opp(), createDefaultMicroResponseSchedulingConfig());
    expect(JSON.stringify(st)).toBe(before);
  });
});

describe("microResponseSchedulingHelper — candidate validity", () => {
  it("suppresses when runtimeEnabled is not false", () => {
    const r = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ runtimeEnabled: true }));
    expect(r.decision.action).toBe("suppressed_invalid_candidate");
    expect(r.decision.reason).toBe("candidate_runtime_enabled_not_false");
    expect(r.decision.queued).toBe(false);
  });

  it("suppresses when clientVisible is not false", () => {
    const r = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ clientVisible: true }));
    expect(r.decision.reason).toBe("candidate_client_visible_not_false");
  });
});

describe("microResponseSchedulingHelper — staleness", () => {
  it("expires an opportunity older than maxOpportunityAgeMs", () => {
    const r = evaluateMicroResponseScheduling(
      createInitialMicroResponseSchedulingState(),
      opp({ nowMs: 2000, createdAtMs: 0 }),
      createDefaultMicroResponseSchedulingConfig(), // maxAge 1500
    );
    expect(r.decision.action).toBe("expired_stale_opportunity");
    expect(r.decision.reason).toBe("opportunity_older_than_max_age");
  });
});

describe("microResponseSchedulingHelper — safety windows", () => {
  it("suppresses within the post-interruption cooldown and flushes the queue", () => {
    let st = createInitialMicroResponseSchedulingState();
    // Seed a pending item, then interrupt -> queue must be flushed.
    st = evaluateMicroResponseScheduling(st, opp({ nowMs: 0 }), noCooldown()).nextState;
    expect(st.queue.length).toBe(1);
    st = recordInterruption(st, 1000);
    expect(st.queue.length).toBe(0);
    const r = evaluateMicroResponseScheduling(st, opp({ nowMs: 1500, turnIndex: 5 }), createDefaultMicroResponseSchedulingConfig());
    expect(r.decision.action).toBe("suppressed_post_interruption");
    expect(r.decision.reason).toBe("within_post_interruption_cooldown");
  });

  it("suppresses within the post-main-voice settle window", () => {
    const st = recordMainVoiceEnded(createInitialMicroResponseSchedulingState(), 1000);
    const r = evaluateMicroResponseScheduling(st, opp({ nowMs: 1200 }), createDefaultMicroResponseSchedulingConfig());
    expect(r.decision.action).toBe("suppressed_main_voice_settle");
  });
});

describe("microResponseSchedulingHelper — cooldowns", () => {
  it("suppresses within the global cooldown", () => {
    const st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ nowMs: 0 })).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ nowMs: 1000 })); // minGap 1500
    expect(r.decision.action).toBe("suppressed_global_cooldown");
  });

  it("suppresses within the per-category cooldown (after global passes)", () => {
    const st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ nowMs: 0 })).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ nowMs: 2000 })); // 2000>1500 global ok; <4000 category
    expect(r.decision.action).toBe("suppressed_category_cooldown");
  });

  it("suppresses within the similarity-family cooldown (after global+category pass)", () => {
    const st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ nowMs: 0 })).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ nowMs: 5000 })); // >1500,>4000; <6000 similarity
    expect(r.decision.action).toBe("suppressed_similarity_cooldown");
  });

  it("suppresses by recent-turn use (after all timed cooldowns pass)", () => {
    const st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ nowMs: 0, turnIndex: 0 })).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ nowMs: 7000, turnIndex: 1 })); // all cooldowns pass; turn 1 within window 3
    expect(r.decision.action).toBe("suppressed_recent_turn");
    expect(r.decision.reason).toBe("asset_or_category_used_within_recent_turns");
  });

  it("allows again once cooldowns and recent-turn window have all elapsed (passes all suppression gates)", () => {
    const st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ nowMs: 0, turnIndex: 0 })).nextState;
    // >6000 clears all cooldowns; turn 5 is outside the recent window of 3. The prior
    // a1 is still pending (nothing consumes the inert queue), so the same asset merges
    // — the point is it is no longer SUPPRESSED, i.e. it passes all gates.
    const r = evaluateMicroResponseScheduling(st, opp({ nowMs: 8000, turnIndex: 5 }));
    expect(r.decision.eligible_to_queue).toBe(true);
    expect(r.decision.action).not.toMatch(/^suppressed_|^expired_/);
  });
});

describe("microResponseSchedulingHelper — queue mechanics", () => {
  it("enqueues into an empty queue", () => {
    const r = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp(), noCooldown());
    expect(r.decision.action).toBe("enqueued");
    expect(r.decision.eligible_to_queue).toBe(true);
    expect(r.decision.queue_depth_after).toBe(1);
    expect(r.nextState.queue[0].assetId).toBe("a1");
  });

  it("merges a duplicate asset already pending", () => {
    const cfg = noCooldown({ maxQueueDepth: 2 });
    let st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ assetId: "a1", turnIndex: 0 }), cfg).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ assetId: "a1", turnIndex: 1 }), cfg);
    expect(r.decision.action).toBe("merged_duplicate");
    expect(r.decision.reason).toBe("pending_same_asset_merged");
    expect(r.nextState.queue.length).toBe(1);
  });

  it("merges a same-similarity-family item already pending", () => {
    const cfg = noCooldown({ maxQueueDepth: 2 });
    let st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ assetId: "a1", similarityFamily: "fam1", turnIndex: 0 }), cfg).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ assetId: "a2", similarityFamily: "fam1", category: "emo", turnIndex: 1 }), cfg);
    expect(r.decision.action).toBe("merged_duplicate");
    expect(r.decision.reason).toBe("pending_same_similarity_family_merged");
  });

  it("replaces a lower-priority pending item with a higher-priority one", () => {
    const cfg = noCooldown({ maxQueueDepth: 1 });
    let st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ assetId: "a1", priority: 1 }), cfg).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ assetId: "a2", category: "emo", similarityFamily: "fam2", priority: 5 }), cfg);
    expect(r.decision.action).toBe("replaced_pending");
    expect(r.decision.reason).toBe("higher_priority_replaced_pending");
    expect(r.nextState.queue.length).toBe(1);
    expect(r.nextState.queue[0].assetId).toBe("a2");
  });

  it("drops the newest on a full queue (drop_newest policy)", () => {
    const cfg = noCooldown({ maxQueueDepth: 1, dropPolicy: "drop_newest" });
    let st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ assetId: "a1", priority: 2 }), cfg).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ assetId: "a2", category: "emo", similarityFamily: "fam2", priority: 1 }), cfg);
    expect(r.decision.action).toBe("dropped_queue_full");
    expect(r.decision.queued).toBe(false);
    expect(r.decision.queue_depth_after).toBe(1);
    expect(r.nextState.queue[0].assetId).toBe("a1");
  });

  it("evicts the oldest on a full queue (drop_oldest policy)", () => {
    const cfg = noCooldown({ maxQueueDepth: 1, dropPolicy: "drop_oldest" });
    let st = evaluateMicroResponseScheduling(createInitialMicroResponseSchedulingState(), opp({ assetId: "a1", priority: 1 }), cfg).nextState;
    const r = evaluateMicroResponseScheduling(st, opp({ assetId: "a2", category: "emo", similarityFamily: "fam2", priority: 1 }), cfg);
    expect(r.decision.action).toBe("replaced_pending");
    expect(r.decision.reason).toBe("queue_full_drop_oldest_replaced");
    expect(r.nextState.queue[0].assetId).toBe("a2");
  });
});
