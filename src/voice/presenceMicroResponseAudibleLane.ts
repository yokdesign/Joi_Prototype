import type { MicroResponseDecision } from "./microResponseProvider.js";
import {
  DEFAULT_PRESENCE_MICRO_RESPONSE_CADENCE_WINDOW_MS,
  PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION,
  classifyPresenceMicroResponseAssetClass,
  evaluatePresenceMicroResponseCadenceContextGate,
  type PresenceMicroResponseAssetClass,
  type PresenceMicroResponseCadenceContextMetadata,
} from "./presenceMicroResponseCadenceContextGating.js";

export const PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE = "JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0" as const;
export const PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_VERSION = "presence-micro-response-audible-lane-v0" as const;

export type PresenceMicroResponseDecisionStatus = "playback_requested" | "suppressed";
export type PresenceMicroResponseDecisionReason =
  | "approved_cached_asset_selected"
  | "feature_disabled"
  | "provider_no_candidate"
  | "cooldown_active"
  | "no_self_trigger_unready"
  | "risk_gate_suppressed"
  | "barge_in_or_interruption_active"
  | "cadence_repeat_asset_suppressed"
  | "cadence_repeat_acknowledgement_class_suppressed";
export type PresenceMicroResponseTruthStatus =
  | "not_requested"
  | "playback_requested_not_yet_observed"
  | "playback_attempted"
  | "playback_started"
  | "played_truthful"
  | "canceled_truthful";
export type PresenceMicroResponseGuardStatus = "passed" | "suppressed" | "not_evaluated";
export type PresenceMicroResponseMainResponsePolicy = "main_response_continues";

export interface PresenceMicroResponseRuntimeState {
  readonly lastRequestedAtMs: number | null;
  readonly lastAssetId: string | null;
  readonly lastAssetClass: PresenceMicroResponseAssetClass | string | null;
  readonly lastLinkedTurnId: string | null;
}

export interface PresenceMicroResponseBoundedDecision {
  readonly presenceMicroResponseVersion: typeof PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_VERSION;
  readonly presenceMicroResponseRequestedAt: number | null;
  readonly presenceMicroResponseDecision: PresenceMicroResponseDecisionStatus;
  readonly presenceMicroResponseDecisionReason: PresenceMicroResponseDecisionReason;
  readonly presenceMicroResponseAssetId: string | null;
  readonly presenceMicroResponseAssetHash: string | null;
  readonly presenceMicroResponseAssetDurationMs: number | null;
  readonly presenceMicroResponsePlaybackUri: string | null;
  readonly presenceMicroResponsePlaybackQueuedAt: number | null;
  readonly presenceMicroResponsePlaybackAttemptedAt: number | null;
  readonly presenceMicroResponsePlaybackStartedAt: number | null;
  readonly presenceMicroResponsePlaybackEndedAt: number | null;
  readonly presenceMicroResponseCanceledAt: number | null;
  readonly presenceMicroResponseCancelReason: string | null;
  readonly presenceMicroResponseTruthStatus: PresenceMicroResponseTruthStatus;
  readonly presenceMicroResponseNoSelfTriggerStatus: PresenceMicroResponseGuardStatus;
  readonly presenceMicroResponseCooldownStatus: PresenceMicroResponseGuardStatus;
  readonly presenceMicroResponseRiskGateStatus: PresenceMicroResponseGuardStatus;
  readonly presenceMicroResponseLinkedTurnId: string | null;
  readonly presenceMicroResponseMainResponsePolicy: PresenceMicroResponseMainResponsePolicy;
  readonly presenceMicroResponseCadenceDecision: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseCadenceDecision"];
  readonly presenceMicroResponseCadenceReason: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseCadenceReason"];
  readonly presenceMicroResponseCadenceWindowMs: number | null;
  readonly presenceMicroResponsePreviousAssetId: string | null;
  readonly presenceMicroResponsePreviousAssetClass: string | null;
  readonly presenceMicroResponseSuppressedRepeatAssetId: string | null;
  readonly presenceMicroResponseContextGatingDecision: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseContextGatingDecision"];
  readonly presenceMicroResponseContextGatingReason: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseContextGatingReason"];
  readonly presenceMicroResponseRejectedStrategyClass: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseRejectedStrategyClass"];
  readonly presenceMicroResponseAlternativeAssetClass: string | null;
  readonly presenceMicroResponseCadenceContextPolicyVersion: typeof PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION;
  readonly presenceMicroResponseCadenceLinkedTurnId: string | null;
}

export interface PresenceMicroResponseAudibleLaneInput {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly sessionId: string;
  readonly turnId: string;
  readonly nowMs: number;
  readonly providerDecision: MicroResponseDecision;
  readonly runtimeState: PresenceMicroResponseRuntimeState;
  readonly cooldownMs?: number;
  readonly noSelfTriggerReady?: boolean;
  readonly interruptionCandidate?: boolean;
  readonly riskGatePassed?: boolean;
}

export interface PresenceMicroResponsePlaybackFinalization {
  readonly attemptedAt?: number | null;
  readonly startedAt?: number | null;
  readonly endedAt?: number | null;
  readonly canceledAt?: number | null;
  readonly cancelReason?: string | null;
}

export interface PresenceMicroResponseEventPayload {
  readonly kind: "presence_micro_response_playback_request";
  readonly version: typeof PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_VERSION;
  readonly linkedTurnId: string;
  readonly assetId: string;
  readonly assetHash: string;
  readonly assetDurationMs: number;
  readonly playbackUri: string;
  readonly requestedAt: number;
  readonly queuedAt: number;
  readonly mainResponsePolicy: PresenceMicroResponseMainResponsePolicy;
  readonly noSelfTriggerStatus: "passed";
  readonly cooldownStatus: "passed";
  readonly riskGateStatus: "passed";
}

export interface PresenceMicroResponseAudibleLaneResult {
  readonly decision: PresenceMicroResponseBoundedDecision;
  readonly nextState: PresenceMicroResponseRuntimeState;
  readonly eventPayload: PresenceMicroResponseEventPayload | null;
}

export function createInitialPresenceMicroResponseRuntimeState(): PresenceMicroResponseRuntimeState {
  return { lastRequestedAtMs: null, lastAssetId: null, lastAssetClass: null, lastLinkedTurnId: null };
}

export function isPresenceMicroResponseAudibleLaneEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  const value = env[PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE];
  return value === "true" || value === "1";
}

function emptyDecision(
  nowMs: number,
  turnId: string,
  reason: PresenceMicroResponseDecisionReason,
  overrides: Partial<PresenceMicroResponseBoundedDecision> = {},
): PresenceMicroResponseBoundedDecision {
  return {
    presenceMicroResponseVersion: PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_VERSION,
    presenceMicroResponseRequestedAt: nowMs,
    presenceMicroResponseDecision: "suppressed",
    presenceMicroResponseDecisionReason: reason,
    presenceMicroResponseAssetId: null,
    presenceMicroResponseAssetHash: null,
    presenceMicroResponseAssetDurationMs: null,
    presenceMicroResponsePlaybackUri: null,
    presenceMicroResponsePlaybackQueuedAt: null,
    presenceMicroResponsePlaybackAttemptedAt: null,
    presenceMicroResponsePlaybackStartedAt: null,
    presenceMicroResponsePlaybackEndedAt: null,
    presenceMicroResponseCanceledAt: null,
    presenceMicroResponseCancelReason: null,
    presenceMicroResponseTruthStatus: "not_requested",
    presenceMicroResponseNoSelfTriggerStatus: "not_evaluated",
    presenceMicroResponseCooldownStatus: "not_evaluated",
    presenceMicroResponseRiskGateStatus: "not_evaluated",
    presenceMicroResponseLinkedTurnId: turnId,
    presenceMicroResponseMainResponsePolicy: "main_response_continues",
    presenceMicroResponseCadenceDecision: "not_applicable",
    presenceMicroResponseCadenceReason: "not_applicable",
    presenceMicroResponseCadenceWindowMs: null,
    presenceMicroResponsePreviousAssetId: null,
    presenceMicroResponsePreviousAssetClass: null,
    presenceMicroResponseSuppressedRepeatAssetId: null,
    presenceMicroResponseContextGatingDecision: "not_applicable",
    presenceMicroResponseContextGatingReason: "no_recent_rejected_strategy_class",
    presenceMicroResponseRejectedStrategyClass: null,
    presenceMicroResponseAlternativeAssetClass: null,
    presenceMicroResponseCadenceContextPolicyVersion: PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION,
    presenceMicroResponseCadenceLinkedTurnId: turnId,
    ...overrides,
  };
}

function safePlaybackUri(registryId: string): string {
  return `/audio/tts-audio/presence-micro-response/${encodeURIComponent(registryId)}.wav`;
}

function isLowRisk(value: unknown): boolean {
  return value === "low" || value === "medium_low";
}

function finiteNonNegative(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}


export function createDefaultPresenceMicroResponseProviderDecision(requestId: string | null = null): MicroResponseDecision {
  const candidate = {
    asset_id: "08c_r2_presence_zh_soft_003.wav",
    registry_id: "micro_presence_zh_soft_002",
    category: "presence",
    text_label: "我听着。",
    local_audio_path: "/data/joi-voice-lab/assets/micro-response/08c-r2-smoke/08c_r2_presence_zh_soft_003.wav",
    audio_sha256: "2781aafe3cc44c561b10a44ed01a73c62208eed18eb9956de9017ba19579357a",
    duration_ms: 900,
    self_echo_risk: "low",
    vad_risk: "low",
    recommended_gain: "-9dB",
    ducking_need: "none",
    runtime_enabled: false,
    client_visible: false,
    caution: false,
    deferred: false,
    selection_reason: "selected_metadata_candidate",
  } as const;
  return {
    selected: true,
    reason: "selected",
    selection_reason: "selected_metadata_candidate",
    suppression_reason: [],
    request_id: requestId,
    candidate,
    candidates: [candidate],
    suppressed: [],
    asset_id: candidate.asset_id,
    registry_id: candidate.registry_id,
    category: candidate.category,
    text_label: candidate.text_label,
    local_audio_path: candidate.local_audio_path,
    audio_sha256: candidate.audio_sha256,
    duration_ms: candidate.duration_ms,
    self_echo_risk: candidate.self_echo_risk,
    vad_risk: candidate.vad_risk,
    recommended_gain: candidate.recommended_gain,
    ducking_need: candidate.ducking_need,
    runtime_enabled: false,
    client_visible: false,
    caution: false,
    deferred: false,
    validation: { ok: true, registry_valid: true, provider_ready: true, errors: [], warnings: [] },
    runtime_side_effect: "none",
  };
}

export function evaluatePresenceMicroResponseAudibleLane(
  input: PresenceMicroResponseAudibleLaneInput,
): PresenceMicroResponseAudibleLaneResult {
  const nowMs = finiteNonNegative(input.nowMs) ?? Date.now();
  const cooldownMs = finiteNonNegative(input.cooldownMs) ?? 1500;
  const baseState = input.runtimeState;
  if (!isPresenceMicroResponseAudibleLaneEnabled(input.env)) {
    return {
      decision: emptyDecision(nowMs, input.turnId, "feature_disabled", { presenceMicroResponseRequestedAt: null }),
      nextState: baseState,
      eventPayload: null,
    };
  }

  const candidate = input.providerDecision.candidate;
  if (!input.providerDecision.selected || !candidate) {
    return {
      decision: emptyDecision(nowMs, input.turnId, "provider_no_candidate"),
      nextState: baseState,
      eventPayload: null,
    };
  }

  if (input.interruptionCandidate === true) {
    return {
      decision: emptyDecision(nowMs, input.turnId, "barge_in_or_interruption_active", {
        presenceMicroResponseAssetId: candidate.registry_id,
        presenceMicroResponseCancelReason: "interruption_candidate",
      }),
      nextState: baseState,
      eventPayload: null,
    };
  }

  if (input.noSelfTriggerReady === false) {
    return {
      decision: emptyDecision(nowMs, input.turnId, "no_self_trigger_unready", {
        presenceMicroResponseAssetId: candidate.registry_id,
        presenceMicroResponseNoSelfTriggerStatus: "suppressed",
      }),
      nextState: baseState,
      eventPayload: null,
    };
  }

  if (input.riskGatePassed === false || !isLowRisk(candidate.self_echo_risk) || !isLowRisk(candidate.vad_risk)) {
    return {
      decision: emptyDecision(nowMs, input.turnId, "risk_gate_suppressed", {
        presenceMicroResponseAssetId: candidate.registry_id,
        presenceMicroResponseNoSelfTriggerStatus: "passed",
        presenceMicroResponseRiskGateStatus: "suppressed",
      }),
      nextState: baseState,
      eventPayload: null,
    };
  }

  const lastRequestedAt = finiteNonNegative(baseState.lastRequestedAtMs);
  if (lastRequestedAt !== null && nowMs - lastRequestedAt < cooldownMs) {
    return {
      decision: emptyDecision(nowMs, input.turnId, "cooldown_active", {
        presenceMicroResponseAssetId: candidate.registry_id,
        presenceMicroResponseNoSelfTriggerStatus: "passed",
        presenceMicroResponseCooldownStatus: "suppressed",
        presenceMicroResponseRiskGateStatus: "passed",
      }),
      nextState: baseState,
      eventPayload: null,
    };
  }

  const assetId = candidate.registry_id;
  const assetClass = classifyPresenceMicroResponseAssetClass({
    assetId: candidate.asset_id,
    registryId: candidate.registry_id,
    category: candidate.category,
    textLabel: candidate.text_label,
  });
  const cadenceGate = evaluatePresenceMicroResponseCadenceContextGate({
    assetId,
    assetClass,
    nowMs,
    linkedTurnId: input.turnId,
    previous: lastRequestedAt === null
      ? null
      : {
        assetId: baseState.lastAssetId,
        assetClass: baseState.lastAssetClass,
        requestedAtMs: baseState.lastRequestedAtMs,
        linkedTurnId: baseState.lastLinkedTurnId,
      },
    cooldownMs,
    cadenceWindowMs: DEFAULT_PRESENCE_MICRO_RESPONSE_CADENCE_WINDOW_MS,
  });
  if (!cadenceGate.allowed) {
    const decisionReason: PresenceMicroResponseDecisionReason =
      cadenceGate.metadata.presenceMicroResponseCadenceReason === "repeat_acknowledgement_class_within_cadence_window"
        ? "cadence_repeat_acknowledgement_class_suppressed"
        : "cadence_repeat_asset_suppressed";
    return {
      decision: emptyDecision(nowMs, input.turnId, decisionReason, {
        presenceMicroResponseAssetId: assetId,
        presenceMicroResponseNoSelfTriggerStatus: "passed",
        presenceMicroResponseCooldownStatus: "passed",
        presenceMicroResponseRiskGateStatus: "passed",
        ...cadenceGate.metadata,
      }),
      nextState: baseState,
      eventPayload: null,
    };
  }
  const assetHash = candidate.audio_sha256;
  const durationMs = candidate.duration_ms;
  const playbackUri = safePlaybackUri(assetId);
  const decision: PresenceMicroResponseBoundedDecision = {
    presenceMicroResponseVersion: PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_VERSION,
    presenceMicroResponseRequestedAt: nowMs,
    presenceMicroResponseDecision: "playback_requested",
    presenceMicroResponseDecisionReason: "approved_cached_asset_selected",
    presenceMicroResponseAssetId: assetId,
    presenceMicroResponseAssetHash: assetHash,
    presenceMicroResponseAssetDurationMs: durationMs,
    presenceMicroResponsePlaybackUri: playbackUri,
    presenceMicroResponsePlaybackQueuedAt: nowMs,
    presenceMicroResponsePlaybackAttemptedAt: null,
    presenceMicroResponsePlaybackStartedAt: null,
    presenceMicroResponsePlaybackEndedAt: null,
    presenceMicroResponseCanceledAt: null,
    presenceMicroResponseCancelReason: null,
    presenceMicroResponseTruthStatus: "playback_requested_not_yet_observed",
    presenceMicroResponseNoSelfTriggerStatus: "passed",
    presenceMicroResponseCooldownStatus: "passed",
    presenceMicroResponseRiskGateStatus: "passed",
    presenceMicroResponseLinkedTurnId: input.turnId,
    presenceMicroResponseMainResponsePolicy: "main_response_continues",
    ...cadenceGate.metadata,
  };

  return {
    decision,
    nextState: { lastRequestedAtMs: nowMs, lastAssetId: assetId, lastAssetClass: assetClass, lastLinkedTurnId: input.turnId },
    eventPayload: {
      kind: "presence_micro_response_playback_request",
      version: PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_VERSION,
      linkedTurnId: input.turnId,
      assetId,
      assetHash,
      assetDurationMs: durationMs,
      playbackUri,
      requestedAt: nowMs,
      queuedAt: nowMs,
      mainResponsePolicy: "main_response_continues",
      noSelfTriggerStatus: "passed",
      cooldownStatus: "passed",
      riskGateStatus: "passed",
    },
  };
}

export function finalizePresenceMicroResponsePlayback(
  decision: PresenceMicroResponseBoundedDecision,
  finalization: PresenceMicroResponsePlaybackFinalization,
): PresenceMicroResponseBoundedDecision {
  const attemptedAt = finiteNonNegative(finalization.attemptedAt) ?? decision.presenceMicroResponsePlaybackAttemptedAt;
  const startedAt = finiteNonNegative(finalization.startedAt) ?? decision.presenceMicroResponsePlaybackStartedAt;
  const endedAt = finiteNonNegative(finalization.endedAt) ?? decision.presenceMicroResponsePlaybackEndedAt;
  const canceledAt = finiteNonNegative(finalization.canceledAt) ?? decision.presenceMicroResponseCanceledAt;
  const cancelReason = typeof finalization.cancelReason === "string" && finalization.cancelReason
    ? finalization.cancelReason
    : decision.presenceMicroResponseCancelReason;
  const truthStatus: PresenceMicroResponseTruthStatus = endedAt !== null
    ? "played_truthful"
    : canceledAt !== null
      ? "canceled_truthful"
      : startedAt !== null
        ? "playback_started"
        : attemptedAt !== null
          ? "playback_attempted"
          : decision.presenceMicroResponseTruthStatus;

  return {
    ...decision,
    presenceMicroResponsePlaybackAttemptedAt: attemptedAt,
    presenceMicroResponsePlaybackStartedAt: startedAt,
    presenceMicroResponsePlaybackEndedAt: endedAt,
    presenceMicroResponseCanceledAt: canceledAt,
    presenceMicroResponseCancelReason: cancelReason,
    presenceMicroResponseTruthStatus: truthStatus,
  };
}
