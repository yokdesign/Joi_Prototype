/**
 * Joi_Prototype Memory System — Type Definitions
 *
 * Aligned with 10_Memory_Architecture.md §4, §5, §17 and NEXT_PHASE_PLAN B1.
 *
 * Phase 1 scope: working / episodic / profile layers.
 * relationship / affective / handoff layers are type-defined but not implemented.
 */

export type MemoryLayer =
  | "working"
  | "episodic"
  | "profile"
  | "relationship"
  | "affective"
  | "handoff";

export type SensitivityLevel = "low" | "medium" | "high" | "critical";

export type DecayPolicy = "never" | "linear" | "exponential" | "session_bound";

export type MemorySource =
  | "user_speech"
  | "joi_inference"
  | "explicit_correction"
  | "session_handoff"
  | "emotion_authority";

export interface MemoryRecord {
  id: string;
  userId: string;
  layer: MemoryLayer;
  content: string;
  summary: string;
  rawExcerpt?: string;

  confidence: number;
  sensitivity: SensitivityLevel;

  createdAt: number;
  updatedAt: number;
  lastAccessedAt?: number;
  decayPolicy: DecayPolicy;

  source: MemorySource;
  tags: string[];

  metadata: {
    entities?: string[];
    sentiment?: string;
    sourceEventId?: string;
    sessionId?: string;
    turnId?: string;
    [key: string]: unknown;
  };
}

export interface MemoryWriteCandidate {
  content: string;
  summary: string;
  rawExcerpt?: string;
  layer: MemoryLayer;
  confidence: number;
  sensitivity: SensitivityLevel;
  source: MemorySource;
  tags: string[];
  metadata?: MemoryRecord["metadata"];
}

export interface MemoryQuery {
  userId: string;
  sessionId?: string;
  layers?: MemoryLayer[];
  tags?: string[];
  minConfidence?: number;
  maxSensitivity?: SensitivityLevel;
  limit?: number;
  recencyBias?: boolean;
  /**
   * GAP-10: optional runtime-internal context forwarded from the caller
   * (typically `DuplexOrchestrator`). Consumed by
   * `MemoryUseModeResolver` to decide per-record `memoryUseMode`. Absent
   * fields fall back to safe defaults inside the resolver (mode = "normal").
   * This field is NEVER serialized to Unity-facing contract / WebSocket /
   * `ServerMessage`; it lives entirely on the in-process call boundary.
   */
  runtimeContext?: MemoryUseModeSignalSnapshot & { turnId?: string };
}

export type RecallStyle = "implicit" | "explicit";

export interface MemoryRetrievalResult {
  records: MemoryRecord[];
  totalMatched: number;
  query: MemoryQuery;
  retrievedAt: number;
  /**
   * MM-09: Joi never "shows off" its memory. Retrieved records should be
   * woven into conversation naturally, not announced.
   * "implicit" = default for all retrievals.
   * "explicit" = only when user directly asks "do you remember…"
   */
  recall_style: RecallStyle;
}

export interface FirewallVerdict {
  allowed: boolean;
  reason: string;
  blockedPatterns?: string[];
}

export interface MemoryConsolidationRequest {
  sessionId: string;
  userId: string;
  workingRecords: MemoryRecord[];
  timestamp: number;
}

export interface HandoffSummary {
  sessionId: string;
  userId: string;
  mainTheme: string;
  userStateSummary: string;
  unfinishedTopics: string[];
  avoidRepeat: string[];
  sharedAnchors: string[];
  generatedAt: number;
}

export interface MemoryConfig {
  workingMemoryMaxItems: number;
  episodicMemoryMaxItems: number;
  profileMemoryMaxItems: number;
  writeRelevanceThreshold: number;
  writeConfidenceThreshold: number;
  defaultDecayPolicy: DecayPolicy;
  consolidationEnabled: boolean;
}

export const DEFAULT_MEMORY_CONFIG: MemoryConfig = {
  workingMemoryMaxItems: 50,
  episodicMemoryMaxItems: 500,
  profileMemoryMaxItems: 200,
  writeRelevanceThreshold: 0.3,
  writeConfidenceThreshold: 0.5,
  defaultDecayPolicy: "linear",
  consolidationEnabled: true,
};

export const SENSITIVITY_ORDER: Record<SensitivityLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

// ── Persistence Adapter ──────────────────────────────────────────────────

export interface MemorySnapshot {
  working: Array<{ key: string; records: MemoryRecord[] }>;
  episodic: Array<{ userId: string; records: MemoryRecord[] }>;
  profile: Array<{ userId: string; records: MemoryRecord[] }>;
}

export type PersistenceOp =
  | { op: "upsert"; layer: MemoryLayer; userId: string; sessionId?: string; record: MemoryRecord }
  | { op: "delete"; layer: MemoryLayer; userId: string; recordId: string }
  | { op: "clear_session"; userId: string; sessionId: string };

export interface MemoryPersistenceAdapter {
  loadAll(): Promise<MemorySnapshot>;
  persist(delta: PersistenceOp): Promise<void>;
  flush?(): Promise<void>;
}

// ── Vector Search ────────────────────────────────────────────────────────

export interface VectorSearchProvider {
  search(query: string, records: MemoryRecord[], topK: number): MemoryRecord[];
}

export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
  dimensions: number;
}

// ── GAP-09 MemoryFirewall surfacing-time scoring (Doc 35 v0.1) ───────────
//
// Type-only skeleton. No runtime logic, no feature flag parsing, no event
// emitter, no integration with MemoryFirewall or MemoryManager — those land
// in later phases (D.3 firewall method, D.4 manager wiring + flag).
//
// Design baseline (locked by owner 2026-05-17, recorded in DEC-053):
//   - API shape: Design B — MemoryFirewall exposes a one-shot
//     `surfacingCheck(record, ctx): SurfacingVerdict` method.
//   - Score combination: strict product,
//     combined = timingFitScore × emotionalSafetyScore.
//   - Threshold source: hard-coded constants inside memoryFirewall.ts for v1.
//     No runtime config, no mode-dependent threshold in v1.
//   - Missing-signal handling: fail-safe suppression (treat missing inputs
//     as unsafe). First-version safe default; not a long-term substitute
//     for calibration.
//   - Feature flag: JOI_SURFACING_GATE_ENABLED, default false. When the
//     gate is disabled the verdict should always be { allowed: true,
//     reason: "feature_disabled" } (enforced by the firewall method in D.3).
//
// Contract boundary:
//   - These types are INTERNAL to the memory subsystem. They MUST NOT leak
//     into src/types.ts or any Unity-facing contract. Field names are final
//     only for this implementation PR series; treat the verdict payload as
//     subject to change until GAP-09 ships and is documented in Doc 28.
//   - `MemorySurfacingVerdictEvent` is reserved as an INTERNAL event shape
//     for in-process diagnostics. No WebSocket / ServerMessage exposure is
//     authorized by DEC-053.

export type SurfacingReason =
  | "allowed"
  | "low_timing_fit"
  | "low_emotional_safety"
  | "low_combined_score"
  | "missing_signal_fail_safe"
  | "feature_disabled";

export interface SurfacingScores {
  timingFitScore: number;
  emotionalSafetyScore: number;
  combinedScore: number;
  scoreSchemaVersion: "gap09-v1";
}

export type MemoryUseMode = "normal" | "cautious" | "firewalled";

export interface SurfacingContext {
  sessionId: string;
  turnId?: string;
  nowMs: number;
  currentUserText?: string;
  currentAffectLabel?: string;
  currentAffectIntensity?: number;
  recentAffectWindow?: readonly string[];
  memoryUseMode?: MemoryUseMode;
  surfacingGateEnabled: boolean;
}

export interface SurfacingVerdict {
  allowed: boolean;
  reason: SurfacingReason;
  scores: SurfacingScores;
  recordId?: string;
  sessionId: string;
  turnId?: string;
}

export interface MemorySurfacingVerdictEvent {
  type: "memory_surfacing_verdict";
  recordId?: string;
  sessionId: string;
  turnId?: string;
  verdict: SurfacingVerdict;
}

// ── GAP-10 MemoryUseMode dynamic wiring (Doc 36 v0.1) ────────────────────
//
// Type-only skeleton for the dedicated MemoryUseModeResolver (Design C).
// These types are INTERNAL to the memory subsystem. They MUST NOT leak
// into src/types.ts, src/providers/interfaces.ts, src/contracts/**, or any
// Unity-facing contract. memoryUseMode itself stays a runtime-internal
// control signal; no `ServerMessage` field, no envelope event, no
// WebSocket broadcast carries it. See DEC-055.
//
// Design baseline (locked by owner 2026-05-17, recorded in DEC-055):
//   - Architecture: dedicated MemoryUseModeResolver (Doc 36 §7 Design C).
//   - Mode tri-state: "normal" | "cautious" | "firewalled" (unchanged
//     from GAP-09 D.2; this memo does not extend the enum).
//   - "firewalled" trigger is strictly safety-bounded; fragile / sad /
//     numb text alone caps at "cautious".
//   - Missing-signal fallback to "normal" is deliberate (Doc 36 §9 /
//     Fact 5 interaction); `MemoryFirewall.missing_signal_fail_safe` at
//     the manager layer remains unreachable by design and is covered by
//     firewall unit tests in isolation.

/**
 * Snapshot of runtime-internal signals the resolver may consume. All
 * fields are optional; the resolver falls back to `normal` when the
 * snapshot lacks enough evidence. The shape intentionally avoids any
 * Unity-facing identifier so it never leaks into the protocol contract.
 */
export interface MemoryUseModeSignalSnapshot {
  /** Current turn's user-side text, if available at the call site. */
  currentUserText?: string;
  /** Coarse affect label (e.g. "sadness" / "anger" / "grief"). Optional. */
  currentAffectLabel?: string;
  /** Normalized affect intensity in [0, 1]. Optional. */
  currentAffectIntensity?: number;
  /** Recent affect labels across the session window. Optional. */
  recentAffectWindow?: readonly string[];
  /** Routing risk level from the orchestrator (e.g. "elevated"). Optional. */
  riskLevel?: string;
  /** De-escalation stage / risk mode from the orchestrator. Optional. */
  riskMode?: string;
  /** Routing turn type. Optional. */
  turnType?: string;
  /** Run profile from the orchestrator. Optional. */
  runProfile?: string;
  /** Explicit user consent / refusal signal for memory recall. Optional. */
  consent?: "allow" | "refuse";
}

/**
 * Per-call context handed to the resolver. `signals` is the runtime
 * snapshot above; `sessionId` / `nowMs` / `turnId` are fixed metadata.
 */
export interface MemoryUseModeResolverContext {
  sessionId: string;
  turnId?: string;
  nowMs: number;
  signals: MemoryUseModeSignalSnapshot;
}

/**
 * Resolver verdict. `reason` is a stable identifier suitable for tests
 * and telemetry; `inputsObserved` lists the signal keys that drove the
 * decision so audits (and a future GAP-11 emitter) can correlate.
 */
export interface MemoryUseModeDecision {
  mode: MemoryUseMode;
  reason: string;
  inputsObserved: readonly string[];
}

/**
 * Resolver signature. Implementations MUST be deterministic given the
 * same (record, ctx) input and MUST NOT mutate either argument.
 */
export type MemoryUseModeResolver = (
  record: MemoryRecord,
  ctx: MemoryUseModeResolverContext,
) => MemoryUseModeDecision;
