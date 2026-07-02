import { buildAvatarControlPacket } from "../avatar/animationMapper.js";
import { AvatarRuntimeController } from "../avatar/runtime.js";
import { PHASE1_PRESETS, resolvePhase1Mode, type Phase1Mode } from "../config/phase1.js";
import { DuplexStateMachine } from "../duplex/stateMachine.js";
import { InterruptionManager, type InterruptionSnapshot } from "../duplex/interruptionManager.js";
import { EmotionStateMachine } from "../emotion/emotionStateMachine.js";
import { EmotionAuthority } from "../emotion/emotionAuthority.js";
import { createDebugSnapshotPayload, type DebugSnapshotDiagnostics } from "../debug/debugSnapshot.js";
import { SNAPSHOT_PUSH_FULL_ENV, windowSessionForPush } from "./snapshotWindow.js";
import {
  evaluateMinContentGate,
  isMinContentGateEnabled,
  type MinContentGateResult,
} from "./minContentGate.js";
import { EmotionGovernor } from "../emotion/emotionGovernor.js";
import { RunRecorder } from "../logging/runRecorder.js";
import { MemoryManager } from "../memory/memoryManager.js";
import type { MemoryPersistenceAdapter } from "../memory/memoryTypes.js";
import {
  buildAffectiveSignalSnapshot,
  toMemoryUseModeAffectiveInputs,
  V1_CAPABILITIES_DEFAULT,
  type AffectiveSignalSnapshot,
} from "../affect/index.js";
import { MetricsCollector } from "../metrics/metricsCollector.js";
import { MockASRProvider } from "../providers/mockAsrProvider.js";
import { MockLLMProvider } from "../providers/mockLlmProvider.js";
import { MockTTSProvider } from "../providers/mockTtsProvider.js";
import type { ProviderSet, StreamingLLMProvider, StreamingTTSProvider, MemoryContextForLLM } from "../providers/interfaces.js";
import { StateAwareRouter } from "../routing/stateAwareRouter.js";
import { RoutingEventEmitter } from "../routing/routingEventEmitter.js";
import type { RoutingContext, RoutedModelRole, TurnType, RunProfile, RoutingDecision } from "../routing/routingTypes.js";
import { inferTurnType } from "../routing/inferTurnType.js";
import { GradientDeescalation } from "../safety/gradientDeescalation.js";
import { ManipulationDetector } from "../safety/manipulationDetector.js";
import { SessionManager } from "../session/sessionManager.js";
import { SnapshotRecovery } from "../session/snapshotRecovery.js";
import { SyncClock } from "../timing/syncClock.js";
import { validateContracts } from "../contracts/contractValidator.js";
import { NetworkProbe } from "../timing/networkProbe.js";
import type {
  AudioFrame,
  CurrentTurnTranscript,
  DuplexReason,
  DuplexStateName,
  EnvelopeEventName,
  EventEnvelope,
  ResponsePayload,
  RiskFlag,
  ServerMessage,
  SafetyFallbackState,
  SpeechPlaybackState,
  TurnRecord
} from "../types.js";
import { EventBus } from "../utils/events.js";
import { ResponsePipeline } from "./responsePipeline.js";
import { DuplexPolicy } from "./duplexPolicy.js";
import {
  deriveSafetyFallbackState,
  deriveRiskLevel,
  resolveOutputModeForSafety,
  resolveSafetyBehavior,
  applyDeescalationOverride,
  shouldSuppressBackchannel,
  shouldSuppressPauseFill
} from "./safetyGuard.js";
import { SilentPresenceController } from "./silentPresenceController.js";
import { TurnController } from "./turnController.js";
import {
  buildEmotionHypothesis,
  buildLocalFeedback,
  buildSessionSummary,
  buildUserStateVector
} from "./localStateExtractor.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
} from "../voice/microResponseRuntimeDryRunOpportunity.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE,
  createMicroResponseRuntimeDryRunResultSink,
  type MicroResponseRuntimeDryRunResultSink,
} from "../voice/microResponseRuntimeDryRunResultSink.js";
import {
  MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE,
} from "../voice/microResponseRuntimeDryRunSchedulerBridge.js";
import {
  MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE,
  runMicroResponseRuntimeLiveHookCoordinator,
} from "../voice/microResponseRuntimeLiveHookCoordinator.js";
import {
  createMicroResponseDebugSnapshotSinkSummaryDiagnostics,
} from "../voice/microResponseDebugSnapshotSinkSummarySource.js";
import {
  createMicroResponseManualReviewDescriptorDiagnostics,
  isMicroResponseManualReviewDescriptorSourceEnabled,
  MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY,
  resolveMicroResponseManualReviewDescriptorSourceGates,
  validateMicroResponseManualReviewDescriptorPayload,
} from "../voice/microResponseManualReviewDescriptorSource.js";
import {
  createDefaultPresenceMicroResponseProviderDecision,
  createInitialPresenceMicroResponseRuntimeState,
  evaluatePresenceMicroResponseAudibleLane,
  isPresenceMicroResponseAudibleLaneEnabled,
  type PresenceMicroResponseRuntimeState,
} from "../voice/presenceMicroResponseAudibleLane.js";
import {
  deduplicatePresenceMainResponseOpening,
  type PresenceMainSemanticDedupMetadata,
} from "../voice/presenceMainSemanticDedup.js";
import {
  sanitizeSpeakableTextInternalPhrases,
  type SpeakableTextSanitizerMetadata,
} from "../voice/speakableTextInternalPhraseSanitizer.js";
import {
  SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
  applySpeakableOutputContract,
  type SpeakableOutputContractMetadata,
} from "../voice/speakableOutputContract.js";
import {
  FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
  detectFirstSpeakableChunkCandidate,
  isFirstSpeakableChunkEarlyTtsEnabled,
  planContinuationFirstSegment,
  reconcileFinalTtsAfterEarlyPlaybackTruth,
  type EarlyTtsFinalDuplicateType,
  type EarlyTtsPlaybackTruthStatus,
  type FinalTtsContinuationMode,
  type FinalTtsReconciliationDecision,
  type FinalTtsReconciliationReason,
  type FirstSpeakableChunkDecision,
} from "../voice/firstSpeakableChunk.js";
import {
  LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
  detectLongFormNarrativeHandoffMode,
  evaluateLongFormNarrativeHandoffDebugReviewSmoke,
  evaluateLongFormNarrativeHandoffRuntimeGate,
  evaluateLongFormNarrativeHandoffShapingGate,
  isLongFormNarrativeHandoffDebugReviewEnabled,
  isLongFormNarrativeHandoffRuntimeEvalEnabled,
  isLongFormNarrativeHandoffRewriteSmokeEnabled,
  isLongFormNarrativeHandoffShapingEnabled,
  type LongFormNarrativeDebugReviewOwnerDecision,
  type LongFormNarrativeHandoffDebugReviewSmokeResult,
  type LongFormNarrativeHandoffRuntimeResult,
  type LongFormNarrativeHandoffRuntimeStatus,
  type LongFormNarrativeHandoffShapingResult,
  type LongFormNarrativeHandoffWarning,
  type LongFormNarrativeMode,
} from "../voice/longFormNarrativeHandoff.js";
import {
  PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION,
  applyPresenceContextRejectedStrategyGate,
  detectPresenceContextRejectedStrategyClass,
  type PresenceMicroResponseCadenceContextMetadata,
} from "../voice/presenceMicroResponseCadenceContextGating.js";

/**
 * DEC-061 / Doc 42 §5 / OQ-B: orchestrator-local duplicate of the
 * `riskMode` strings the safety stack publishes when a session is in
 * an active safety / de-escalation / boundary posture. Used ONLY by
 * `buildLayer1HelperSnapshot` to decide whether the Layer 1
 * `safetyStateHint` should be `"active"`. Kept as a file-local
 * literal Set so this DEC introduces no new module dependency
 * between `src/orchestrator/**` and `src/memory/**` (the memory
 * resolver owns the symmetric set in `src/memory/memoryUseModeResolver.ts`
 * and that file is NOT modified by DEC-061; equality of the two sets
 * is a manual governance invariant, not a runtime import).
 */
const LAYER1_SAFETY_MODES: ReadonlySet<string> = new Set([
  "safety",
  "deescalation",
  "boundary",
]);

/**
 * DEC-061 feature-flag env var name. Per-call parsed by
 * `isLayer1ProductionWiringEnabled()`; only the literal string `"true"`
 * enables the Layer 1 → MemoryManager production wiring path. Any
 * other value (unset / `"false"` / `"FALSE"` / `"True"` / `"1"` / `""` /
 * any other string) disables it. Keeping the name as a module-scope
 * constant lets tests reference the same string without re-typing.
 */
const LAYER1_PRODUCTION_WIRING_FLAG_ENV = "JOI_LAYER1_PRODUCTION_WIRING_ENABLED";

/**
 * DEC-131 rule 10 / Doc 200 defect 4 — debug_snapshot flood governance (P0).
 *
 * `handleTurnActions` used to push a FULL session debug_snapshot
 * unconditionally from the high-frequency actions: `user_turn_state` (one per
 * audio frame in continuous mode), `transcript_partial`, `local_feedback`,
 * and `duplex_state_changed`. The Doc 199 downlink report measured the result
 * live: ~33 snapshots/s during active speech = 93% (7021/7545) of all
 * downlink messages, with the full-session payload growing linearly with
 * session age (3–6 MB/s on aged sessions) — burying `turn_finished` minutes
 * deep in the WS/TCP queue (the `debug-tq2d17` outage).
 *
 * Governance: those high-frequency call sites now go through a per-session
 * throttle (at most one push per SNAPSHOT_FLOOD_MIN_PUSH_INTERVAL_MS).
 * Explicit client requests (`getSnapshot`) and the turn-level lifecycle
 * pushes (session_started / mode_changed / turn finish / interrupt /
 * backchannel / pause-fill completion) remain UNTHROTTLED. This changes
 * emission timing only — the snapshot payload schema and the WS schema are
 * byte-identical. `JOI_SNAPSHOT_PUSH_LEGACY=1` restores the legacy
 * per-action push as a dev-only comparison switch.
 */
const SNAPSHOT_FLOOD_MIN_PUSH_INTERVAL_MS = 2500;
const SNAPSHOT_FLOOD_LEGACY_ENV = "JOI_SNAPSHOT_PUSH_LEGACY";

type MicroResponseRuntimeLiveHookInput = Parameters<typeof runMicroResponseRuntimeLiveHookCoordinator>[0];
type MicroResponseRuntimeLiveHookSourceEvent = NonNullable<MicroResponseRuntimeLiveHookInput["source_event"]>;
type MicroResponseRuntimeMainVoiceState = NonNullable<MicroResponseRuntimeLiveHookInput["main_voice_state"]>;
type MicroResponseRuntimeSafetyMode = NonNullable<MicroResponseRuntimeLiveHookInput["safety_mode"]>;
type AsrFailureMinContentReason = MinContentGateResult["reason"] | "asr_abort_empty" | "asr_timeout_empty" | "asr_failed_empty";
type TranscriptAsrTiming = {
  readonly asrAttempted?: boolean;
  readonly asrRequestStartedAt?: number | null;
  readonly asrRequestEndedAt?: number | null;
  readonly asrRequestCompleted?: boolean;
  readonly asrRequestTimingStatus?: string;
  readonly asrErrorClass?: unknown;
  readonly asrAbortDetected?: boolean;
  readonly asrTimeoutDetected?: boolean;
  readonly asrEmptyAfterFailure?: boolean;
  readonly speechEndedAt?: number | null;
  readonly partialCountAtFinal?: number | null;
};

function normalizeTranscriptForTurnFinal(transcript: CurrentTurnTranscript): CurrentTurnTranscript {
  if (transcript.text_final || !transcript.text_partial) return transcript;
  return {
    ...transcript,
    text_final: transcript.text_partial,
    is_final: true,
  };
}

function isPreemptableAssistantTurnState(state: DuplexStateName): boolean {
  return state === "speaking" || state === "speaking_yielding";
}

function isTurnAlreadyClosed(turn: TurnRecord | undefined): boolean {
  return !turn || turn.status === "completed" || turn.status === "interrupted" || turn.status === "failed";
}

function isChunkTranscriptWorthReplacingTurnTranscript(
  current: CurrentTurnTranscript,
  candidate: CurrentTurnTranscript,
): boolean {
  if (current.text_final || current.text_partial) return false;
  return Boolean(candidate.text_final || candidate.text_partial);
}

function normalizeAsrErrorClass(value: unknown): "abort" | "timeout" | "failed" | null {
  return value === "abort" || value === "timeout" || value === "failed" ? value : null;
}

function asrTimingFromTranscript(transcript: CurrentTurnTranscript): TranscriptAsrTiming | undefined {
  const timing = (transcript as CurrentTurnTranscript & { readonly asrTiming?: TranscriptAsrTiming }).asrTiming;
  return timing && typeof timing === "object" ? timing : undefined;
}

function minContentReasonWithAsrFailure(
  transcript: CurrentTurnTranscript,
  fallbackReason: MinContentGateResult["reason"],
): AsrFailureMinContentReason {
  if (fallbackReason !== "empty") return fallbackReason;
  const timing = asrTimingFromTranscript(transcript);
  const errorClass = normalizeAsrErrorClass(timing?.asrErrorClass);
  if (!errorClass) return fallbackReason;
  const text = (transcript.text_final || transcript.text_partial || "").trim();
  const emptyAfterFailure = timing?.asrEmptyAfterFailure === true || text.length === 0;
  if (!emptyAfterFailure) return fallbackReason;
  if (errorClass === "timeout") return "asr_timeout_empty";
  if (errorClass === "abort") return "asr_abort_empty";
  return "asr_failed_empty";
}

function boundedAsrFailureSuppressionPayload(transcript: CurrentTurnTranscript): Record<string, unknown> {
  const timing = asrTimingFromTranscript(transcript);
  if (!timing) return {};
  const errorClass = normalizeAsrErrorClass(timing.asrErrorClass);
  return {
    asr_attempted: timing.asrAttempted === true,
    asr_request_started: typeof timing.asrRequestStartedAt === "number",
    asr_request_completed: timing.asrRequestCompleted === true || typeof timing.asrRequestEndedAt === "number",
    asr_error_class: errorClass,
    asr_abort_detected: timing.asrAbortDetected === true,
    asr_timeout_detected: timing.asrTimeoutDetected === true,
    asr_empty_after_failure: timing.asrEmptyAfterFailure === true,
    asr_request_timing_status: typeof timing.asrRequestTimingStatus === "string" ? timing.asrRequestTimingStatus : null,
    speech_ended_at: typeof timing.speechEndedAt === "number" ? timing.speechEndedAt : null,
    partial_count_at_final: typeof timing.partialCountAtFinal === "number" ? timing.partialCountAtFinal : null,
  };
}


type ServerResponseTimingStatus =
  | "observed"
  | "not_observed_non_streaming"
  | "not_observed_provider_black_box"
  | "artifact_observed_first_chunk_not_observed"
  | "not_available";

type ServerResponseTimingCompleteness =
  | "complete"
  | "partial_llm"
  | "partial_tts"
  | "client_only"
  | "incomplete";

type LlmUsageStatus = "observed" | "not_observed_provider_black_box" | "not_available";

type MemoryEvidenceStatus = "observed" | "blocked" | "failed" | "not_available";
type MemoryProviderInjectionStatus = "injected" | "enabled_no_usable_memory" | "not_injected_current_provider" | "not_available";
type MemoryPromptInjectionStatus = "disabled" | "injected" | "enabled_no_usable_memory" | "not_available";

type MemoryPromptSourceCounts = {
  recentTurns: number;
  episodicRecalls: number;
  profileFacts: number;
  handoffSummary: number;
};

const EMPTY_MEMORY_PROMPT_SOURCE_COUNTS: MemoryPromptSourceCounts = {
  recentTurns: 0,
  episodicRecalls: 0,
  profileFacts: 0,
  handoffSummary: 0,
};

type LlmOutputTruncationReason =
  | "finish_reason_length"
  | "max_tokens_reached"
  | "stop_sequence"
  | "timeout"
  | "local_truncation"
  | "unknown"
  | "not_truncated";

type PostAsrHandoffAttributionStatus = "complete" | "partial" | "not_available";

type PostAsrHandoffAttributionReason =
  | "all_markers_present"
  | "missing_transcript_final_action_received"
  | "missing_asr_final_accepted"
  | "missing_assistant_turn_dispatch"
  | "missing_run_assistant_turn_started"
  | "missing_llm_request_started"
  | "markers_unavailable_for_turn_type";

type PostAsrHandoffTimingInput = {
  transcriptFinalActionReceivedAt?: number | null;
  asrFinalAcceptedAt?: number | null;
  assistantTurnDispatchQueuedAt?: number | null;
  assistantTurnDispatchStartedAt?: number | null;
  runAssistantTurnStartedAt?: number | null;
};

type FirstSpeakableChunkTimingDecision = FirstSpeakableChunkDecision | "disabled" | "early_tts_requested";
type EarlyTtsReconciliationStatus = FinalTtsReconciliationDecision;
type EvidencePreviewRedactionClass = Exclude<SpeakableOutputContractMetadata["speakableOutputContractRejectedClass"], null> | null;

type SpeakableTextLengthClass = "none" | "short" | "medium" | "long";

type ServerResponseTiming = {
  version: "server-response-timing-v1";
  asrFinalReceivedAt: number | null;
  transcriptFinalActionReceivedAt: number | null;
  asrFinalAcceptedAt: number | null;
  assistantTurnDispatchQueuedAt: number | null;
  assistantTurnDispatchStartedAt: number | null;
  runAssistantTurnStartedAt: number | null;
  postAsrHandoffDurationMs: number | null;
  asrFinalToRunAssistantTurnMs: number | null;
  runAssistantTurnToLlmRequestMs: number | null;
  postAsrHandoffAttributionStatus: PostAsrHandoffAttributionStatus;
  postAsrHandoffAttributionReason: PostAsrHandoffAttributionReason;
  llmRequestStartedAt: number | null;
  llmFirstTokenAt: number | null;
  llmRequestEndedAt: number | null;
  llmRequestDurationMs: number | null;
  llmStartToFirstTokenMs: number | null;
  llmFirstTokenToCompleteMs: number | null;
  llmTimingStatus: ServerResponseTimingStatus;
  llmProvider: string | null;
  llmModel: string | null;
  llmRoute: string | null;
  llmMaxOutputTokens: number | null;
  llmTimeoutMs: number | null;
  llmFinishReason: string | null;
  llmStopReason: string | null;
  llmStopSequence: string | null;
  llmUsageInputTokens: number | null;
  llmUsageOutputTokens: number | null;
  llmUsageTotalTokens: number | null;
  llmUsageStatus: LlmUsageStatus;
  llmOutputCharLength: number;
  llmOutputPreview: string;
  llmOutputEndingPreview: string;
  llmOutputPreviewRedactionClass: EvidencePreviewRedactionClass;
  llmOutputLooksTruncated: boolean;
  llmOutputTruncationReason: LlmOutputTruncationReason;
  assistantTextReadyAt: number | null;
  assistantTextLength: number;
  assistantTextPreview: string;
  assistantTextCharLength: number;
  asrFinalToLlmRequestStartMs: number | null;
  asrFinalToAssistantTextReadyMs: number | null;
  ttsRequestTextCharLength: number;
  ttsRequestTextPreview: string;
  assistantTextEqualsTtsRequestText: boolean;
  llmToTtsTextChanged: boolean;
  llmToTtsTextChangeReason: "none" | "sanitized" | "trimmed" | "unknown";
  presenceMainSemanticDedupDecision: PresenceMainSemanticDedupMetadata["presenceMainSemanticDedupDecision"];
  presenceMainSemanticDedupReason: PresenceMainSemanticDedupMetadata["presenceMainSemanticDedupReason"];
  presenceMainSemanticDedupAppliedAt: number | null;
  presenceMainSemanticDedupSuppressedOpening: string | null;
  presenceMainSemanticDedupReplacementClass: PresenceMainSemanticDedupMetadata["presenceMainSemanticDedupReplacementClass"];
  presenceMainSemanticDedupLinkedPresenceAssetId: string | null;
  presenceMainSemanticDedupLinkedTurnId: string | null;
  speakableTextSanitizerDecision: SpeakableTextSanitizerMetadata["speakableTextSanitizerDecision"];
  speakableTextSanitizerReason: SpeakableTextSanitizerMetadata["speakableTextSanitizerReason"];
  speakableTextSanitizerAppliedAt: number | null;
  speakableTextSanitizerMatchedClass: SpeakableTextSanitizerMetadata["speakableTextSanitizerMatchedClass"];
  speakableTextSanitizerReplacementClass: SpeakableTextSanitizerMetadata["speakableTextSanitizerReplacementClass"];
  speakableTextSanitizerLinkedTurnId: string | null;
  speakableTextSanitizerPolicyVersion: string;
  presenceMicroResponseCadenceDecision: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseCadenceDecision"];
  presenceMicroResponseCadenceReason: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseCadenceReason"];
  presenceMicroResponseCadenceWindowMs: number | null;
  presenceMicroResponsePreviousAssetId: string | null;
  presenceMicroResponsePreviousAssetClass: string | null;
  presenceMicroResponseSuppressedRepeatAssetId: string | null;
  presenceMicroResponseContextGatingDecision: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseContextGatingDecision"];
  presenceMicroResponseContextGatingReason: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseContextGatingReason"];
  presenceMicroResponseRejectedStrategyClass: PresenceMicroResponseCadenceContextMetadata["presenceMicroResponseRejectedStrategyClass"];
  presenceMicroResponseAlternativeAssetClass: string | null;
  presenceMicroResponseCadenceContextPolicyVersion: typeof PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION;
  presenceMicroResponseCadenceLinkedTurnId: string | null;
  speakableOutputContractDecision: SpeakableOutputContractMetadata["speakableOutputContractDecision"];
  speakableOutputContractReason: SpeakableOutputContractMetadata["speakableOutputContractReason"];
  speakableOutputContractAppliedAt: number | null;
  speakableOutputContractRejectedClass: SpeakableOutputContractMetadata["speakableOutputContractRejectedClass"];
  speakableOutputContractTransformClass: SpeakableOutputContractMetadata["speakableOutputContractTransformClass"];
  speakableOutputContractDeliveryIntentClass: SpeakableOutputContractMetadata["speakableOutputContractDeliveryIntentClass"];
  speakableOutputContractPolicyVersion: typeof SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION;
  speakableOutputContractLinkedTurnId: string | null;
  speakableOutputContractLinkedPresenceAssetId: string | null;
  speakableOutputContractEarlyChunkStatus: SpeakableOutputContractMetadata["speakableOutputContractEarlyChunkStatus"];
  parentheticalAsideDecision: SpeakableOutputContractMetadata["parentheticalAsideDecision"];
  parentheticalAsideClass: SpeakableOutputContractMetadata["parentheticalAsideClass"];
  innerStateClass: SpeakableOutputContractMetadata["innerStateClass"];
  deliveryIntentClass: SpeakableOutputContractMetadata["deliveryIntentClass"];
  pauseRhythmClass: SpeakableOutputContractMetadata["pauseRhythmClass"];
  presentationIntentClass: SpeakableOutputContractMetadata["presentationIntentClass"];
  speakableRenderingClass: SpeakableOutputContractMetadata["speakableRenderingClass"];
  longFormNarrativeHandoffEvalEnabled: boolean;
  longFormNarrativeHandoffPolicyStatus: LongFormNarrativeHandoffRuntimeStatus;
  longFormNarrativeHandoffMode: LongFormNarrativeMode | null;
  longFormNarrativeHandoffPolicyVersion: typeof LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION;
  storyConversationalHandoffPresent: boolean | null;
  longFormRelationalReentryPresent: boolean | null;
  endingReturnsToUser: boolean | null;
  genericAssistantEndingDetected: boolean | null;
  articleLikeStructureDetected: boolean | null;
  taskCompletionEndingDetected: boolean | null;
  ownerUxFeelsLikeReadingRisk: boolean | null;
  ownerUxFeelsConversationalSignal: boolean | null;
  maxContinuousMonologueSentenceCount: number | null;
  speakableSentenceLengthP95: number | null;
  longFormNarrativeHandoffWarnings: LongFormNarrativeHandoffWarning[];
  longFormNarrativeHandoffShapingEnabled: boolean;
  longFormNarrativeHandoffShapingCandidatePresent: boolean;
  longFormNarrativeHandoffShapingMode: LongFormNarrativeMode | null;
  longFormNarrativeHandoffShapingReason: LongFormNarrativeHandoffShapingResult["reason"];
  longFormNarrativeHandoffOriginalTextHash: string | null;
  longFormNarrativeHandoffProposedEndingKind: LongFormNarrativeHandoffShapingResult["proposedEndingKind"];
  longFormNarrativeHandoffProposedAction: LongFormNarrativeHandoffShapingResult["proposedAction"];
  longFormNarrativeHandoffCandidateTone: LongFormNarrativeHandoffShapingResult["candidateTone"];
  longFormNarrativeHandoffCandidateRisk: LongFormNarrativeHandoffShapingResult["candidateRisk"];
  longFormNarrativeHandoffWouldRewrite: boolean;
  longFormNarrativeHandoffRewriteApplied: false;
  longFormNarrativeDebugReviewEnabled: boolean;
  longFormNarrativeDebugReviewCandidatePresent: boolean;
  longFormNarrativeDebugReviewPreviewOnly: true;
  longFormNarrativeDebugReviewSource: LongFormNarrativeHandoffDebugReviewSmokeResult["longFormNarrativeDebugReviewSource"];
  longFormNarrativeDebugReviewOriginalHash: string | null;
  longFormNarrativeDebugReviewCandidateHash: string | null;
  longFormNarrativeDebugReviewCandidateTextPreview: string | null;
  longFormNarrativeDebugReviewReason: string | null;
  longFormNarrativeDebugReviewAntiRepetitionRisk: LongFormNarrativeHandoffDebugReviewSmokeResult["longFormNarrativeDebugReviewAntiRepetitionRisk"];
  longFormNarrativeDebugReviewGuardBlocked: boolean;
  longFormNarrativeDebugReviewBlockedReason: string | null;
  longFormNarrativeDebugReviewOwnerDecision: LongFormNarrativeDebugReviewOwnerDecision | null;
  longFormNarrativeDebugReviewWouldApply: false;
  longFormNarrativeDebugReviewApplied: false;
  longFormNarrativeDebugReviewRewriteApplied: false;
  longFormNarrativeDebugReviewRewriteApplyEnabled: false;
  longFormNarrativeDebugReviewSpeakableRewriteEnabled: false;
  longFormNarrativeDebugReviewTtsRewriteEnabled: false;
  firstSpeakableChunkDecision: FirstSpeakableChunkTimingDecision;
  firstSpeakableChunkReason: string;
  firstSpeakableChunkPolicyVersion: typeof FIRST_SPEAKABLE_CHUNK_POLICY_VERSION;
  firstSpeakableChunkDetectedAt: number | null;
  firstSpeakableChunkVerifiedAt: number | null;
  firstSpeakableChunkRejectedClass: string | null;
  firstSpeakableChunkTransformClass: string | null;
  firstSpeakableChunkTextCharLength: number | null;
  earlyTtsRequestStartedAt: number | null;
  earlyTtsFirstChunkStartedAt: number | null;
  earlyTtsFirstChunkCompletedAt: number | null;
  earlyTtsRequestEndedAt: number | null;
  earlyTtsRequestDurationMs: number | null;
  earlyTtsSegmentId: string | null;
  earlyTtsTextClass: string | null;
  earlyTtsSuppressedReason: string | null;
  earlyTtsBeforeFinalPayload: boolean | null;
  earlyTtsServerCompleted: boolean;
  earlyTtsChunkEmitted: boolean;
  earlyTtsPlaybackTruthStatus: EarlyTtsPlaybackTruthStatus;
  earlyTtsPlaybackReadyAt: number | null;
  earlyTtsPlaybackStartedAt: number | null;
  earlyTtsPlaybackEndedAt: number | null;
  earlyTtsReconciliationStatus: EarlyTtsReconciliationStatus;
  finalTtsReconciliationDecision: FinalTtsReconciliationDecision;
  finalTtsReconciliationReason: FinalTtsReconciliationReason;
  finalTtsPrefixRemovalAllowed: boolean;
  earlyTtsPlaybackTruthReceived: boolean;
  earlyTtsPlaybackTruthMatched: boolean;
  earlyTtsPlaybackTruthWaitMs: number | null;
  earlyTtsPlaybackTruthWaitResult: "not_applicable" | "not_waited" | "matched" | "timeout";
  earlyTtsPlaybackTruthServerReceived: boolean;
  earlyTtsPlaybackTruthServerMatched: boolean;
  earlyTtsPlaybackTruthKey: string | null;
  finalTtsContinuationHandoffDecision: FinalTtsReconciliationDecision;
  finalTtsContinuationHandoffReason: FinalTtsReconciliationReason;
  earlyTtsPlayedTextCharLength: number | null;
  earlyTtsPlayedTextLengthClass: SpeakableTextLengthClass;
  finalTtsPreReconciliationTextCharLength: number | null;
  finalTtsPostReconciliationTextCharLength: number | null;
  finalTtsRequestTextLengthClass: SpeakableTextLengthClass;
  finalTtsDuplicateType: EarlyTtsFinalDuplicateType;
  finalTtsContinuationMode: FinalTtsContinuationMode;
  finalTtsContinuationTextGenerated: boolean;
  finalTtsSkippedBecauseEarlyCoveredFullFinal: boolean;
  earlyTtsPlaybackEndToFinalTtsRequestStartMs: number | null;
  finalTtsPrefixRemovalApplied: boolean;
  finalTtsPrefixRemovalReason: string | null;
  finalTtsPrefixDuplicateRisk: boolean;
  continuationFirstSegmentRequested: boolean;
  continuationFirstSegmentId: string | null;
  continuationFirstSegmentTextLengthClass: SpeakableTextLengthClass;
  continuationFirstSegmentBeforeMainTts: boolean | null;
  continuationRemainderTextLengthClass: SpeakableTextLengthClass;
  continuationGapReductionDecision: string;
  continuationGapReductionReason: string | null;
  earlyToContinuationSegmentGapMs: number | null;
  continuationSegmentArtifactReadyMs: number | null;
  continuationSegmentPlaybackStarted: boolean;
  continuationMainRemainderSkippedOrNoop: boolean;
  continuationFirstSegmentRequestStartedAt: number | null;
  continuationFirstSegmentFirstChunkStartedAt: number | null;
  continuationFirstSegmentRequestEndedAt: number | null;
  memoryWriteAttempted: boolean;
  memoryWriteSucceeded: boolean;
  memoryWriteStatus: MemoryEvidenceStatus;
  memoryWriteTypes: string[];
  memoryWriteCount: number;
  memoryWriteErrorType: string | null;
  memoryRetrieveAttempted: boolean;
  memoryRetrieveStartedAt: number | null;
  memoryRetrieveCompletedAt: number | null;
  memoryRetrieveDurationMs: number | null;
  memoryRetrieveStatus: MemoryEvidenceStatus;
  memoryRetrieveErrorType: string | null;
  memoryRetrievedRecentTurnCount: number;
  memoryRetrievedEpisodicCount: number;
  memoryRetrievedProfileFactCount: number;
  memoryHandoffSummaryPresent: boolean;
  memoryContextBuilt: boolean;
  memoryContextCharLength: number;
  memoryContextRecentTurnsCount: number;
  memoryContextEpisodicRecallsCount: number;
  memoryContextProfileFactsCount: number;
  memoryContextHandoffSummaryPresent: boolean;
  memoryTopPreview: string;
  providerReceivedMemoryContext: boolean;
  providerMemoryContextCharLength: number;
  providerMemoryContextUsedInPrompt: boolean;
  providerMemoryInjectionStatus: MemoryProviderInjectionStatus;
  providerMemoryInjectionReason: string;
  memoryPromptInjectionEnabled: boolean;
  memoryContextProvided: boolean;
  memoryPromptInjectionStatus: MemoryPromptInjectionStatus;
  memoryPromptInjectionReason: string;
  memoryPromptSectionCount: number;
  memoryPromptCharLength: number;
  memoryPromptFingerprint: string | null;
  memoryPromptSourceCounts: MemoryPromptSourceCounts;
  memoryPromptTruncated: boolean;
  memoryPromptMaxChars: number;
  ttsProvider: string | null;
  ttsVoice: string | null;
  ttsFormat: string | null;
  ttsInputCharLength: number | null;
  ttsInputPreview: string;
  ttsSpeechNormalizationEnabled: boolean;
  ttsSpeechNormalizationChanged: boolean;
  ttsSpeechNormalizationRulesApplied: string[];
  ttsOriginalRequestTextCharLength: number | null;
  ttsSpeechTextCharLength: number | null;
  ttsSpeechTextPreview: string;
  ttsSpeechTextChangedReason: string | null;
  ttsMarkdownLikeInputDetected: boolean;
  ttsChunkingStartedAt: number | null;
  ttsChunkingCompletedAt: number | null;
  ttsChunkCharLengths: number[];
  ttsChunkingStrategy: string | null;
  ttsFirstChunkTextPreview: string;
  ttsLongestChunkCharLength: number | null;
  ttsRequestStartedAt: number | null;
  ttsFirstChunkStartedAt: number | null;
  ttsFirstChunkCompletedAt: number | null;
  ttsRequestEndedAt: number | null;
  ttsRequestDurationMs: number | null;
  llmCompleteToTtsRequestStartMs: number | null;
  ttsRequestToFirstChunkMs: number | null;
  ttsRequestToFirstChunkStartMs: number | null;
  ttsRequestToFirstChunkCompleteMs: number | null;
  ttsFirstChunkDurationMs: number | null;
  ttsFirstChunkToCompleteMs: number | null;
  ttsChunkCount: number | null;
  ttsChunkDurationsMs: { count: number; p50: number | null; max: number | null } | null;
  ttsChunkDurationP50Ms: number | null;
  ttsChunkDurationP95Ms: number | null;
  ttsChunkDurationMaxMs: number | null;
  ttsSlowestChunkIndex: number | null;
  ttsSlowestChunkDurationMs: number | null;
  ttsSlowestChunkCharLength: number | null;
  ttsMergeStartedAt: number | null;
  ttsMergeCompletedAt: number | null;
  ttsMergeDurationMs: number | null;
  ttsArtifactWriteStartedAt: number | null;
  ttsArtifactWriteCompletedAt: number | null;
  ttsArtifactWriteDurationMs: number | null;
  ttsCompletedAt: number | null;
  audioArtifactReadyAt: number | null;
  ttsCompleteToArtifactReadyMs: number | null;
  ttsFirstChunkCompleteToArtifactReadyMs: number | null;
  ttsRequestToArtifactReadyMs: number | null;
  asrFinalToArtifactReadyMs: number | null;
  ttsTimingStatus: ServerResponseTimingStatus;
  dominantTtsLatencyBucket:
    | "tts_queue"
    | "first_chunk_synthesis"
    | "later_chunk_synthesis"
    | "wav_merge"
    | "artifact_write"
    | "artifact_after_completion_architecture"
    | "unknown";
  ttsLatencyWarning: string | null;
  ttsFirstAudioAvailableDuringSynthesis: boolean | null;
  providerMode: string | null;
  ttsProviderMode: string | null;
  cosyVoice3StreamingVerticalSliceEnabled: boolean;
  cosyVoice3StreamingUrlConfigured: boolean;
  ttsFirstByteAt: number | null;
  ttsFirstChunkAt: number | null;
  ttsFirstPlayableAt: number | null;
  streamResponseCompletedAt: number | null;
  ttsRequestToFirstByteMs: number | null;
  ttsRequestToFirstPlayableMs: number | null;
  firstPlayableBeforeFullResponse: boolean | null;
  chunkFormatClass: string | null;
  chunkSizeClasses: string[];
  playbackUnderrunCount: number | null;
  segmentQueueGapMs: number | null;
  artifactRouteUsed: boolean | null;
  cosyVoice3StreamingFallbackUsed: boolean;
  cosyVoice3StreamingFallbackReason: string | null;
  cosyVoice3StreamingErrorClass: string | null;
  dominantPostAsrLatencyBucket:
    | "llm_wait"
    | "llm_generation"
    | "tts_wait"
    | "tts_first_chunk"
    | "tts_synthesis"
    | "tts_merge"
    | "artifact_ready"
    | "playback_start"
    | "unknown";
  dominantPostAsrLatencyMs: number | null;
  postAsrLatencyWarning: string | null;
  postAsrTimingCompleteness: ServerResponseTimingCompleteness;
};

type ResponseTimedTranscript = CurrentTurnTranscript & {
  readonly responseTiming?: ServerResponseTiming;
  readonly asrTiming?: {
    readonly asrFinalReceivedAt?: unknown;
    readonly transcriptFinalMergedAt?: unknown;
  };
};

type LlmProviderCompletionDiagnostics = {
  readonly provider?: unknown;
  readonly model?: unknown;
  readonly route?: unknown;
  readonly maxOutputTokens?: unknown;
  readonly timeoutMs?: unknown;
  readonly finishReason?: unknown;
  readonly stopReason?: unknown;
  readonly stopSequence?: unknown;
  readonly usage?: {
    readonly inputTokens?: unknown;
    readonly outputTokens?: unknown;
    readonly totalTokens?: unknown;
  } | null;
  readonly providerReceivedMemoryContext?: unknown;
  readonly providerMemoryContextCharLength?: unknown;
  readonly providerMemoryContextUsedInPrompt?: unknown;
  readonly providerMemoryInjectionStatus?: unknown;
  readonly providerMemoryInjectionReason?: unknown;
  readonly memoryPromptInjectionEnabled?: unknown;
  readonly memoryContextProvided?: unknown;
  readonly memoryPromptInjectionStatus?: unknown;
  readonly memoryPromptInjectionReason?: unknown;
  readonly memoryPromptSectionCount?: unknown;
  readonly memoryPromptCharLength?: unknown;
  readonly memoryPromptFingerprint?: unknown;
  readonly memoryPromptSourceCounts?: unknown;
  readonly memoryPromptTruncated?: unknown;
  readonly memoryPromptMaxChars?: unknown;
  readonly memoryContextRecentTurnsCount?: unknown;
  readonly memoryContextEpisodicRecallsCount?: unknown;
  readonly memoryContextProfileFactsCount?: unknown;
  readonly memoryContextHandoffSummaryPresent?: unknown;
};

type LlmDiagnosticsReadableProvider = StreamingLLMProvider & {
  getLastCompletionDiagnostics?: (sessionId: string, turnId: string) => unknown;
};

type TtsSynthesisDiagnostics = {
  readonly [key: string]: unknown;
};

type TtsDiagnosticsReadableProvider = StreamingTTSProvider & {
  getLastSynthesisDiagnostics?: (sessionId: string, turnId: string) => unknown;
};

type TtsStreamingSegmentDiagnosticProvider = StreamingTTSProvider & {
  getStreamingSegmentArtifact?: (sessionId: string, turnId: string, segmentIndex: number) => unknown;
};

type StreamingSegmentPayload = {
  readonly sessionId: string;
  readonly turnId: string;
  readonly parentTurnId: string;
  readonly segmentId: string;
  readonly lane: "early_tts" | "continuation_tts" | "main_tts";
  readonly segmentIndex: number;
  readonly chunkIndex: number;
  readonly audioUri: string;
  readonly providerMode?: string;
  readonly chunkFormatClass?: string;
  readonly audioFormat?: string;
  readonly byteLength?: number;
  readonly chunkSizeClass?: string;
  readonly chunkReceivedAt?: number;
  readonly chunkPlayableAt?: number;
};

function boundedSegmentString(value: unknown, maxChars = 120): string | null {
  if (typeof value !== "string") return null;
  const compact = value.replace(/[\r\n\t]+/g, " ").trim();
  if (!compact) return null;
  return compact.length > maxChars ? compact.slice(0, maxChars) : compact;
}

function safeStreamingSegmentAudioUri(value: unknown): string | null {
  const uri = boundedSegmentString(value, 240);
  if (!uri) return null;
  if (!uri.startsWith("/audio/tts-audio/")) return null;
  if (uri.includes("..") || uri.includes("\\") || /%2f|%5c/i.test(uri)) return null;
  if (!uri.toLowerCase().endsWith(".wav")) return null;
  return uri;
}

function readTtsStreamingSegmentArtifact(
  provider: StreamingTTSProvider,
  sessionId: string,
  turnId: string,
  segmentIndex: number,
): Record<string, unknown> | null {
  const maybeReadable = provider as TtsStreamingSegmentDiagnosticProvider;
  if (typeof maybeReadable.getStreamingSegmentArtifact !== "function") return null;
  const artifact = maybeReadable.getStreamingSegmentArtifact(sessionId, turnId, segmentIndex);
  return artifact && typeof artifact === "object" && !Array.isArray(artifact) ? artifact as Record<string, unknown> : null;
}

function streamingSegmentLane(kind: "early" | "continuation" | "final"): "early_tts" | "continuation_tts" | "main_tts" {
  if (kind === "early") return "early_tts";
  if (kind === "continuation") return "continuation_tts";
  return "main_tts";
}

function streamingSegmentId(turnId: string, kind: "early" | "continuation" | "final", chunkIndex: number): string {
  if (kind === "early" || kind === "continuation") return turnId;
  return `${turnId}:cosyvoice3:chunk:${chunkIndex}`;
}

function buildStreamingSegmentPayload(
  sessionId: string,
  parentTurnId: string,
  ttsTurnId: string,
  kind: "early" | "continuation" | "final",
  segmentIndex: number,
  artifact: Record<string, unknown> | null,
): StreamingSegmentPayload | null {
  if (!artifact) return null;
  const audioUri = safeStreamingSegmentAudioUri(artifact.audioUri);
  if (!audioUri) return null;
  const artifactChunkIndex = finiteNumber(artifact.chunkIndex);
  const chunkIndex = artifactChunkIndex === null ? segmentIndex : Math.max(0, Math.floor(artifactChunkIndex));
  const providerMode = boundedSegmentString(artifact.providerMode, 80);
  const chunkFormatClass = boundedSegmentString(artifact.chunkFormatClass, 80);
  const audioFormat = boundedSegmentString(artifact.audioFormat, 80);
  const chunkSizeClass = boundedSegmentString(artifact.chunkSizeClass, 40);
  const byteLength = finiteNumber(artifact.byteLength);
  const chunkReceivedAt = finiteNumber(artifact.chunkReceivedAt);
  const chunkPlayableAt = finiteNumber(artifact.chunkPlayableAt ?? artifact.artifactReadyAt);
  return {
    sessionId,
    turnId: ttsTurnId,
    parentTurnId,
    segmentId: streamingSegmentId(ttsTurnId, kind, chunkIndex),
    lane: streamingSegmentLane(kind),
    segmentIndex,
    chunkIndex,
    audioUri,
    ...(providerMode ? { providerMode } : {}),
    ...(chunkFormatClass ? { chunkFormatClass } : {}),
    ...(audioFormat ? { audioFormat } : {}),
    ...(byteLength !== null ? { byteLength } : {}),
    ...(chunkSizeClass ? { chunkSizeClass } : {}),
    ...(chunkReceivedAt !== null ? { chunkReceivedAt } : {}),
    ...(chunkPlayableAt !== null ? { chunkPlayableAt } : {}),
  };
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function finiteDurationMs(start: unknown, end: unknown): number | null {
  const s = finiteNumber(start);
  const e = finiteNumber(end);
  if (s === null || e === null) return null;
  const value = e - s;
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function classifySpeakableTextLength(value: string | null | undefined): SpeakableTextLengthClass {
  const length = typeof value === "string" ? value.trim().length : 0;
  if (length <= 0) return "none";
  if (length <= 24) return "short";
  if (length <= 80) return "medium";
  return "long";
}

function previewResponseText(text: string, maxChars = 120): string {
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

function previewEndingText(text: string, maxChars = 120): string {
  return text.length > maxChars ? text.slice(-maxChars) : text;
}

function memoryContextCharLength(memoryContext: MemoryContextForLLM | undefined): number {
  if (!memoryContext) return 0;
  let total = 0;
  for (const value of memoryContext.recentTurns ?? []) total += value.length;
  for (const value of memoryContext.episodicRecalls ?? []) total += value.length;
  for (const value of memoryContext.profileFacts ?? []) total += value.length;
  total += memoryContext.handoffSummary?.length ?? 0;
  return total;
}

function memoryContextTopPreview(memoryContext: MemoryContextForLLM | undefined, maxChars = 80): string {
  if (!memoryContext) return "";
  const candidates = [
    ...(memoryContext.recentTurns ?? []),
    ...(memoryContext.episodicRecalls ?? []),
    ...(memoryContext.profileFacts ?? []),
    memoryContext.handoffSummary ?? "",
  ];
  const first = candidates.find((value) => typeof value === "string" && value.length > 0) ?? "";
  return first.length > maxChars ? first.slice(0, maxChars) : first;
}

function memoryEvidenceErrorType(error: unknown): string {
  if (error instanceof Error && error.name) return error.name;
  return typeof error;
}

function applyMemoryContextEvidence(
  timing: ServerResponseTiming,
  memoryContext: MemoryContextForLLM,
  startedAt: number,
  completedAt: number,
): void {
  timing.memoryRetrieveAttempted = true;
  timing.memoryRetrieveStartedAt = startedAt;
  timing.memoryRetrieveCompletedAt = completedAt;
  timing.memoryRetrieveDurationMs = finiteDurationMs(startedAt, completedAt);
  timing.memoryRetrieveStatus = "observed";
  timing.memoryRetrievedRecentTurnCount = memoryContext.recentTurns.length;
  timing.memoryRetrievedEpisodicCount = memoryContext.episodicRecalls.length;
  timing.memoryRetrievedProfileFactCount = memoryContext.profileFacts.length;
  timing.memoryHandoffSummaryPresent = Boolean(memoryContext.handoffSummary);
  timing.memoryContextBuilt = true;
  timing.memoryContextCharLength = memoryContextCharLength(memoryContext);
  timing.memoryContextRecentTurnsCount = memoryContext.recentTurns.length;
  timing.memoryContextEpisodicRecallsCount = memoryContext.episodicRecalls.length;
  timing.memoryContextProfileFactsCount = memoryContext.profileFacts.length;
  timing.memoryContextHandoffSummaryPresent = Boolean(memoryContext.handoffSummary);
  timing.memoryTopPreview = memoryContextTopPreview(memoryContext);
}

function applyProviderMemoryFallback(timing: ServerResponseTiming, provider: StreamingLLMProvider): void {
  if (!timing.memoryContextBuilt) return;
  timing.providerReceivedMemoryContext = true;
  timing.providerMemoryContextCharLength = timing.memoryContextCharLength;
  timing.providerMemoryContextUsedInPrompt = false;
  timing.providerMemoryInjectionStatus = "not_injected_current_provider";
  timing.providerMemoryInjectionReason = provider.providerVersion === "mock-llm-v1"
    ? "mock_llm_provider_ignores_memory_context"
    : "provider_diagnostics_not_available";
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function boundedDiagnosticString(value: unknown, maxChars = 80): string | null {
  const text = stringOrNull(value);
  if (!text) return null;
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

function memoryPromptStatusOrNull(value: unknown): MemoryPromptInjectionStatus | null {
  const status = stringOrNull(value);
  if (status === "disabled" || status === "injected" || status === "enabled_no_usable_memory" || status === "not_available") {
    return status;
  }
  return null;
}

function boundedNonNegativeNumber(value: unknown): number | null {
  const n = finiteNumber(value);
  return n !== null && n >= 0 ? n : null;
}

function memoryPromptFingerprintOrNull(value: unknown): string | null {
  const fingerprint = stringOrNull(value);
  return fingerprint && /^[a-f0-9]{64}$/i.test(fingerprint) ? fingerprint.toLowerCase() : null;
}

function memoryPromptSourceCountsOrNull(value: unknown): MemoryPromptSourceCounts | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const sourceCounts = value as Record<string, unknown>;
  return {
    recentTurns: boundedNonNegativeNumber(sourceCounts.recentTurns) ?? 0,
    episodicRecalls: boundedNonNegativeNumber(sourceCounts.episodicRecalls) ?? 0,
    profileFacts: boundedNonNegativeNumber(sourceCounts.profileFacts) ?? 0,
    handoffSummary: boundedNonNegativeNumber(sourceCounts.handoffSummary) ?? 0,
  };
}

function finiteEnvNumber(key: string): number | null {
  const raw = process.env[key];
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function resolveLlmModelForRole(role: RoutedModelRole): string | null {
  const primary = process.env.LLM_MODEL ?? "gpt-4o";
  if (role === "escalation_dialogue") return process.env.ESCALATION_MODEL ?? primary;
  if (role === "memory_utility" || role === "evaluation") return process.env.UTILITY_MODEL ?? "gpt-4o-mini";
  return primary;
}

function readLlmProviderCompletionDiagnostics(
  provider: StreamingLLMProvider,
  sessionId: string,
  turnId: string,
): LlmProviderCompletionDiagnostics | null {
  const maybeReadable = provider as LlmDiagnosticsReadableProvider;
  if (typeof maybeReadable.getLastCompletionDiagnostics !== "function") return null;
  const diagnostics = maybeReadable.getLastCompletionDiagnostics(sessionId, turnId);
  return diagnostics && typeof diagnostics === "object" ? diagnostics as LlmProviderCompletionDiagnostics : null;
}

function finiteNumberArray(value: unknown, maxItems = 16): number[] {
  if (!Array.isArray(value)) return [];
  const out: number[] = [];
  for (const item of value) {
    const n = finiteNumber(item);
    if (n === null) continue;
    out.push(n);
    if (out.length >= maxItems) break;
  }
  return out;
}

function stringArray(value: unknown, maxItems = 16): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.length === 0) continue;
    out.push(previewResponseText(item, 80));
    if (out.length >= maxItems) break;
  }
  return out;
}

function readTtsSynthesisDiagnostics(
  provider: StreamingTTSProvider,
  sessionId: string,
  turnId: string,
): TtsSynthesisDiagnostics | null {
  const maybeReadable = provider as TtsDiagnosticsReadableProvider;
  if (typeof maybeReadable.getLastSynthesisDiagnostics !== "function") return null;
  const diagnostics = maybeReadable.getLastSynthesisDiagnostics(sessionId, turnId);
  return diagnostics && typeof diagnostics === "object" ? diagnostics as TtsSynthesisDiagnostics : null;
}

function applyTtsSynthesisDiagnostics(
  timing: ServerResponseTiming,
  diagnostics: TtsSynthesisDiagnostics | null,
): void {
  if (!diagnostics) return;
  timing.ttsProvider = stringOrNull(diagnostics.ttsProvider) ?? timing.ttsProvider;
  timing.ttsVoice = stringOrNull(diagnostics.ttsVoice) ?? timing.ttsVoice;
  timing.ttsFormat = stringOrNull(diagnostics.ttsFormat) ?? timing.ttsFormat;
  timing.ttsInputCharLength = finiteNumber(diagnostics.ttsInputCharLength) ?? timing.ttsInputCharLength;
  timing.ttsInputPreview = previewResponseText(stringOrNull(diagnostics.ttsInputPreview) ?? timing.ttsInputPreview);
  if (typeof diagnostics.ttsSpeechNormalizationEnabled === "boolean") {
    timing.ttsSpeechNormalizationEnabled = diagnostics.ttsSpeechNormalizationEnabled;
  }
  if (typeof diagnostics.ttsSpeechNormalizationChanged === "boolean") {
    timing.ttsSpeechNormalizationChanged = diagnostics.ttsSpeechNormalizationChanged;
  }
  const normalizationRules = stringArray(diagnostics.ttsSpeechNormalizationRulesApplied);
  if (normalizationRules.length) timing.ttsSpeechNormalizationRulesApplied = normalizationRules;
  timing.ttsOriginalRequestTextCharLength = finiteNumber(diagnostics.ttsOriginalRequestTextCharLength) ?? timing.ttsOriginalRequestTextCharLength;
  timing.ttsSpeechTextCharLength = finiteNumber(diagnostics.ttsSpeechTextCharLength) ?? timing.ttsSpeechTextCharLength;
  timing.ttsSpeechTextPreview = previewResponseText(stringOrNull(diagnostics.ttsSpeechTextPreview) ?? timing.ttsSpeechTextPreview);
  timing.ttsSpeechTextChangedReason = stringOrNull(diagnostics.ttsSpeechTextChangedReason) ?? timing.ttsSpeechTextChangedReason;
  if (typeof diagnostics.ttsMarkdownLikeInputDetected === "boolean") {
    timing.ttsMarkdownLikeInputDetected = diagnostics.ttsMarkdownLikeInputDetected;
  }
  timing.ttsChunkingStartedAt = finiteNumber(diagnostics.ttsChunkingStartedAt) ?? timing.ttsChunkingStartedAt;
  timing.ttsChunkingCompletedAt = finiteNumber(diagnostics.ttsChunkingCompletedAt) ?? timing.ttsChunkingCompletedAt;
  const chunkCharLengths = finiteNumberArray(diagnostics.ttsChunkCharLengths);
  if (chunkCharLengths.length) timing.ttsChunkCharLengths = chunkCharLengths;
  timing.ttsChunkingStrategy = stringOrNull(diagnostics.ttsChunkingStrategy) ?? timing.ttsChunkingStrategy;
  timing.ttsFirstChunkTextPreview = previewResponseText(stringOrNull(diagnostics.ttsFirstChunkTextPreview) ?? timing.ttsFirstChunkTextPreview);
  timing.ttsLongestChunkCharLength = finiteNumber(diagnostics.ttsLongestChunkCharLength) ?? timing.ttsLongestChunkCharLength;
  timing.ttsRequestStartedAt = finiteNumber(diagnostics.ttsRequestStartedAt) ?? timing.ttsRequestStartedAt;
  timing.ttsFirstChunkStartedAt = finiteNumber(diagnostics.ttsFirstChunkStartedAt) ?? timing.ttsFirstChunkStartedAt;
  timing.ttsFirstChunkCompletedAt = finiteNumber(diagnostics.ttsFirstChunkCompletedAt) ?? timing.ttsFirstChunkCompletedAt;
  timing.ttsRequestEndedAt = finiteNumber(diagnostics.ttsRequestEndedAt) ?? timing.ttsRequestEndedAt;
  timing.ttsRequestDurationMs = finiteNumber(diagnostics.ttsRequestDurationMs) ?? timing.ttsRequestDurationMs;
  timing.ttsRequestToFirstChunkStartMs = finiteNumber(diagnostics.ttsRequestToFirstChunkStartMs) ?? timing.ttsRequestToFirstChunkStartMs;
  timing.ttsRequestToFirstChunkCompleteMs = finiteNumber(diagnostics.ttsRequestToFirstChunkCompleteMs) ?? timing.ttsRequestToFirstChunkCompleteMs;
  timing.ttsFirstChunkDurationMs = finiteNumber(diagnostics.ttsFirstChunkDurationMs) ?? timing.ttsFirstChunkDurationMs;
  timing.ttsChunkCount = finiteNumber(diagnostics.ttsChunkCount) ?? timing.ttsChunkCount;
  const chunkDurations = finiteNumberArray(diagnostics.ttsChunkDurationsMs);
  if (chunkDurations.length) timing.ttsChunkDurationsMs = summarizeDurations(chunkDurations);
  timing.ttsChunkDurationP50Ms = finiteNumber(diagnostics.ttsChunkDurationP50Ms) ?? timing.ttsChunkDurationP50Ms;
  timing.ttsChunkDurationP95Ms = finiteNumber(diagnostics.ttsChunkDurationP95Ms) ?? timing.ttsChunkDurationP95Ms;
  timing.ttsChunkDurationMaxMs = finiteNumber(diagnostics.ttsChunkDurationMaxMs) ?? timing.ttsChunkDurationMaxMs;
  timing.ttsSlowestChunkIndex = finiteNumber(diagnostics.ttsSlowestChunkIndex) ?? timing.ttsSlowestChunkIndex;
  timing.ttsSlowestChunkDurationMs = finiteNumber(diagnostics.ttsSlowestChunkDurationMs) ?? timing.ttsSlowestChunkDurationMs;
  timing.ttsSlowestChunkCharLength = finiteNumber(diagnostics.ttsSlowestChunkCharLength) ?? timing.ttsSlowestChunkCharLength;
  timing.ttsMergeStartedAt = finiteNumber(diagnostics.ttsMergeStartedAt) ?? timing.ttsMergeStartedAt;
  timing.ttsMergeCompletedAt = finiteNumber(diagnostics.ttsMergeCompletedAt) ?? timing.ttsMergeCompletedAt;
  timing.ttsMergeDurationMs = finiteNumber(diagnostics.ttsMergeDurationMs) ?? timing.ttsMergeDurationMs;
  timing.ttsArtifactWriteStartedAt = finiteNumber(diagnostics.ttsArtifactWriteStartedAt) ?? timing.ttsArtifactWriteStartedAt;
  timing.ttsArtifactWriteCompletedAt = finiteNumber(diagnostics.ttsArtifactWriteCompletedAt) ?? timing.ttsArtifactWriteCompletedAt;
  timing.ttsArtifactWriteDurationMs = finiteNumber(diagnostics.ttsArtifactWriteDurationMs) ?? timing.ttsArtifactWriteDurationMs;
  timing.audioArtifactReadyAt = finiteNumber(diagnostics.audioArtifactReadyAt) ?? timing.audioArtifactReadyAt;
  timing.ttsCompletedAt = finiteNumber(diagnostics.ttsCompletedAt) ?? timing.ttsCompletedAt;
  timing.ttsCompleteToArtifactReadyMs = finiteNumber(diagnostics.ttsCompleteToArtifactReadyMs) ?? timing.ttsCompleteToArtifactReadyMs;
  timing.ttsFirstChunkCompleteToArtifactReadyMs = finiteNumber(diagnostics.ttsFirstChunkCompleteToArtifactReadyMs) ?? timing.ttsFirstChunkCompleteToArtifactReadyMs;
  timing.ttsRequestToArtifactReadyMs = finiteNumber(diagnostics.ttsRequestToArtifactReadyMs) ?? timing.ttsRequestToArtifactReadyMs;
  timing.dominantTtsLatencyBucket = stringOrNull(diagnostics.dominantTtsLatencyBucket) as ServerResponseTiming["dominantTtsLatencyBucket"]
    ?? timing.dominantTtsLatencyBucket;
  timing.ttsLatencyWarning = stringOrNull(diagnostics.ttsLatencyWarning) ?? timing.ttsLatencyWarning;
  if (typeof diagnostics.ttsFirstAudioAvailableDuringSynthesis === "boolean") {
    timing.ttsFirstAudioAvailableDuringSynthesis = diagnostics.ttsFirstAudioAvailableDuringSynthesis;
  }
  timing.providerMode = stringOrNull(diagnostics.providerMode) ?? timing.providerMode;
  timing.ttsProviderMode = stringOrNull(diagnostics.ttsProviderMode) ?? timing.ttsProviderMode;
  if (typeof diagnostics.cosyVoice3StreamingVerticalSliceEnabled === "boolean") {
    timing.cosyVoice3StreamingVerticalSliceEnabled = diagnostics.cosyVoice3StreamingVerticalSliceEnabled;
  }
  if (typeof diagnostics.cosyVoice3StreamingUrlConfigured === "boolean") {
    timing.cosyVoice3StreamingUrlConfigured = diagnostics.cosyVoice3StreamingUrlConfigured;
  }
  timing.ttsFirstByteAt = finiteNumber(diagnostics.ttsFirstByteAt) ?? timing.ttsFirstByteAt;
  timing.ttsFirstChunkAt = finiteNumber(diagnostics.ttsFirstChunkAt) ?? timing.ttsFirstChunkAt;
  timing.ttsFirstPlayableAt = finiteNumber(diagnostics.ttsFirstPlayableAt) ?? timing.ttsFirstPlayableAt;
  timing.streamResponseCompletedAt = finiteNumber(diagnostics.streamResponseCompletedAt) ?? timing.streamResponseCompletedAt;
  timing.ttsRequestToFirstByteMs = finiteNumber(diagnostics.ttsRequestToFirstByteMs) ?? timing.ttsRequestToFirstByteMs;
  timing.ttsRequestToFirstPlayableMs = finiteNumber(diagnostics.ttsRequestToFirstPlayableMs) ?? timing.ttsRequestToFirstPlayableMs;
  if (typeof diagnostics.firstPlayableBeforeFullResponse === "boolean") {
    timing.firstPlayableBeforeFullResponse = diagnostics.firstPlayableBeforeFullResponse;
  }
  timing.chunkFormatClass = stringOrNull(diagnostics.chunkFormatClass) ?? timing.chunkFormatClass;
  const chunkSizeClasses = stringArray(diagnostics.chunkSizeClasses);
  if (chunkSizeClasses.length) timing.chunkSizeClasses = chunkSizeClasses.slice(0, 16);
  timing.playbackUnderrunCount = finiteNumber(diagnostics.playbackUnderrunCount) ?? timing.playbackUnderrunCount;
  timing.segmentQueueGapMs = finiteNumber(diagnostics.segmentQueueGapMs) ?? timing.segmentQueueGapMs;
  if (typeof diagnostics.artifactRouteUsed === "boolean") timing.artifactRouteUsed = diagnostics.artifactRouteUsed;
  if (typeof diagnostics.cosyVoice3StreamingFallbackUsed === "boolean") {
    timing.cosyVoice3StreamingFallbackUsed = diagnostics.cosyVoice3StreamingFallbackUsed;
  }
  timing.cosyVoice3StreamingFallbackReason = stringOrNull(diagnostics.cosyVoice3StreamingFallbackReason) ?? timing.cosyVoice3StreamingFallbackReason;
  timing.cosyVoice3StreamingErrorClass = stringOrNull(diagnostics.cosyVoice3StreamingErrorClass) ?? timing.cosyVoice3StreamingErrorClass;
}

function applyLlmProviderIdentity(
  timing: ServerResponseTiming,
  provider: StreamingLLMProvider,
  role: RoutedModelRole,
): void {
  timing.llmProvider = provider.providerVersion ?? null;
  timing.llmRoute = role;
  timing.llmModel = resolveLlmModelForRole(role);
  timing.llmMaxOutputTokens = finiteEnvNumber("LLM_MAX_TOKENS") ?? 512;
  timing.llmTimeoutMs = finiteEnvNumber("LLM_TIMEOUT_MS");
}

function applyLlmCompletionDiagnostics(
  timing: ServerResponseTiming,
  diagnostics: LlmProviderCompletionDiagnostics | null,
): void {
  if (!diagnostics) {
    timing.llmUsageStatus = "not_available";
    return;
  }
  timing.llmProvider = stringOrNull(diagnostics.provider) ?? timing.llmProvider;
  timing.llmModel = stringOrNull(diagnostics.model) ?? timing.llmModel;
  timing.llmRoute = stringOrNull(diagnostics.route) ?? timing.llmRoute;
  timing.llmMaxOutputTokens = finiteNumber(diagnostics.maxOutputTokens) ?? timing.llmMaxOutputTokens;
  timing.llmTimeoutMs = finiteNumber(diagnostics.timeoutMs) ?? timing.llmTimeoutMs;
  timing.llmFinishReason = stringOrNull(diagnostics.finishReason);
  timing.llmStopReason = stringOrNull(diagnostics.stopReason);
  timing.llmStopSequence = stringOrNull(diagnostics.stopSequence);
  const usage = diagnostics.usage;
  if (usage && typeof usage === "object") {
    timing.llmUsageInputTokens = finiteNumber(usage.inputTokens);
    timing.llmUsageOutputTokens = finiteNumber(usage.outputTokens);
    timing.llmUsageTotalTokens = finiteNumber(usage.totalTokens);
  }
  timing.llmUsageStatus = timing.llmUsageInputTokens !== null || timing.llmUsageOutputTokens !== null || timing.llmUsageTotalTokens !== null
    ? "observed"
    : "not_observed_provider_black_box";

  if (typeof diagnostics.providerReceivedMemoryContext === "boolean") {
    timing.providerReceivedMemoryContext = diagnostics.providerReceivedMemoryContext;
  }
  timing.providerMemoryContextCharLength = finiteNumber(diagnostics.providerMemoryContextCharLength) ?? timing.providerMemoryContextCharLength;
  if (typeof diagnostics.providerMemoryContextUsedInPrompt === "boolean") {
    timing.providerMemoryContextUsedInPrompt = diagnostics.providerMemoryContextUsedInPrompt;
  }
  timing.providerMemoryInjectionStatus = stringOrNull(diagnostics.providerMemoryInjectionStatus) as MemoryProviderInjectionStatus
    ?? timing.providerMemoryInjectionStatus;
  timing.providerMemoryInjectionReason = stringOrNull(diagnostics.providerMemoryInjectionReason) ?? timing.providerMemoryInjectionReason;
  if (typeof diagnostics.memoryPromptInjectionEnabled === "boolean") {
    timing.memoryPromptInjectionEnabled = diagnostics.memoryPromptInjectionEnabled;
  }
  if (typeof diagnostics.memoryContextProvided === "boolean") {
    timing.memoryContextProvided = diagnostics.memoryContextProvided;
  }
  timing.memoryPromptInjectionStatus = memoryPromptStatusOrNull(diagnostics.memoryPromptInjectionStatus)
    ?? timing.memoryPromptInjectionStatus;
  timing.memoryPromptInjectionReason = boundedDiagnosticString(diagnostics.memoryPromptInjectionReason)
    ?? timing.memoryPromptInjectionReason;
  timing.memoryPromptSectionCount = boundedNonNegativeNumber(diagnostics.memoryPromptSectionCount) ?? timing.memoryPromptSectionCount;
  timing.memoryPromptCharLength = boundedNonNegativeNumber(diagnostics.memoryPromptCharLength) ?? timing.memoryPromptCharLength;
  timing.memoryPromptFingerprint = memoryPromptFingerprintOrNull(diagnostics.memoryPromptFingerprint);
  const memoryPromptSourceCounts = memoryPromptSourceCountsOrNull(diagnostics.memoryPromptSourceCounts);
  if (memoryPromptSourceCounts) {
    timing.memoryPromptSourceCounts = memoryPromptSourceCounts;
  }
  if (typeof diagnostics.memoryPromptTruncated === "boolean") {
    timing.memoryPromptTruncated = diagnostics.memoryPromptTruncated;
  }
  timing.memoryPromptMaxChars = boundedNonNegativeNumber(diagnostics.memoryPromptMaxChars) ?? timing.memoryPromptMaxChars;
  timing.memoryContextRecentTurnsCount = finiteNumber(diagnostics.memoryContextRecentTurnsCount) ?? timing.memoryContextRecentTurnsCount;
  timing.memoryContextEpisodicRecallsCount = finiteNumber(diagnostics.memoryContextEpisodicRecallsCount) ?? timing.memoryContextEpisodicRecallsCount;
  timing.memoryContextProfileFactsCount = finiteNumber(diagnostics.memoryContextProfileFactsCount) ?? timing.memoryContextProfileFactsCount;
  if (typeof diagnostics.memoryContextHandoffSummaryPresent === "boolean") {
    timing.memoryContextHandoffSummaryPresent = diagnostics.memoryContextHandoffSummaryPresent;
  }
}

function looksLikeUnfinishedLlmOutput(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (/[：:，,、；;（(\-]$/u.test(trimmed)) return true;
  if (/(如下|包括|分别是|主要是|几个环节|播放缓冲)$/u.test(trimmed)) return true;
  if (/(^|\n)\s*(?:[-*•]|\d+[.、])\s*[^。！？.!?]*$/u.test(trimmed)) return true;
  return false;
}

function classifyEvidencePreviewRedaction(text: string): EvidencePreviewRedactionClass {
  const normalized = text.trim();
  if (!normalized) return null;
  if (/rawPrompt|rawMemory|providerMessages|providerRequestBody|tool_call|function_call|assistant_delta|messages\s*[:=]|provider\s+(?:request|body)|base64|PCM|wav blob|<\|[^>]+\|>/iu.test(normalized)) {
    return "raw_tool_or_provider_artifact";
  }
  if (/系统指令|开发者指令|提示词|prompt|system\s+message|developer\s+message|根据(?:系统|开发者).{0,12}(?:要求|指令)|要求我先安抚用户|先安抚用户/iu.test(normalized)) {
    return "prompt_like_language";
  }
  if (/^你(?:刚刚|刚才)说的是\s*[：:]?/u.test(normalized)) return "main_tts_echo_scaffold";
  if (/^你说的是(?!不)\s*[：:]?/u.test(normalized)) return "transcript_confirmation_without_need";
  if (/^(?:我听到的是|识别(?:结果)?是|转写(?:结果)?是)\s*[：:]?/u.test(normalized)) return "debug_echo_response";
  if (/^我在[，,。\s]*你可以继续说[。！？?!]*$/u.test(normalized)) return "scaffold_acknowledgement_loop";
  if (/我先接住|先接住|接住你现在的这一下|先把你这句话接住|先承接你/u.test(normalized)) {
    return "internal_strategy_language";
  }
  if (/从你的表达来看|我先做一个判断|这背后可能是/u.test(normalized)) return "analysis_scaffold";
  if (/作为(?:一个)?\s*(?:AI|人工智能|语言模型)/iu.test(normalized)) return "ai_or_system_meta_language";
  if (/我先回应你的情绪|我先确认一下你的状态|我会用一种.{0,24}方式(?:来)?(?:回应你|陪你|回答你)?/u.test(normalized)) {
    return "meta_response_strategy";
  }
  return null;
}

function applyLlmOutputDiagnostics(timing: ServerResponseTiming, text: string): void {
  timing.llmOutputCharLength = text.length;
  const redactionClass = classifyEvidencePreviewRedaction(text);
  timing.llmOutputPreviewRedactionClass = redactionClass;
  timing.llmOutputPreview = redactionClass ? "" : previewResponseText(text);
  timing.llmOutputEndingPreview = redactionClass ? "" : previewEndingText(text);
  const finishReason = timing.llmFinishReason?.toLowerCase() ?? "";
  const stopReason = timing.llmStopReason?.toLowerCase() ?? "";
  const usageNearMax = timing.llmUsageOutputTokens !== null && timing.llmMaxOutputTokens !== null
    ? timing.llmUsageOutputTokens >= Math.max(1, Math.floor(timing.llmMaxOutputTokens * 0.95))
    : false;
  if (finishReason === "length" || finishReason === "max_tokens" || stopReason === "max_tokens") {
    timing.llmOutputLooksTruncated = true;
    timing.llmOutputTruncationReason = "finish_reason_length";
  } else if (usageNearMax && looksLikeUnfinishedLlmOutput(text)) {
    timing.llmOutputLooksTruncated = true;
    timing.llmOutputTruncationReason = "max_tokens_reached";
  } else if (timing.llmStopSequence && looksLikeUnfinishedLlmOutput(text)) {
    timing.llmOutputLooksTruncated = true;
    timing.llmOutputTruncationReason = "stop_sequence";
  } else if (looksLikeUnfinishedLlmOutput(text)) {
    timing.llmOutputLooksTruncated = true;
    timing.llmOutputTruncationReason = "local_truncation";
  } else {
    timing.llmOutputLooksTruncated = false;
    timing.llmOutputTruncationReason = "not_truncated";
  }
}

function applyTtsHandoffDiagnostics(
  timing: ServerResponseTiming,
  assistantText: string,
  ttsRequestText: string,
  actualPlaybackText = ttsRequestText,
): void {
  timing.assistantTextCharLength = assistantText.length;
  timing.assistantTextLength = actualPlaybackText.length;
  timing.assistantTextPreview = previewResponseText(actualPlaybackText);
  timing.ttsRequestTextCharLength = ttsRequestText.length;
  timing.ttsRequestTextPreview = previewResponseText(ttsRequestText);
  timing.assistantTextEqualsTtsRequestText = assistantText === ttsRequestText;
  timing.llmToTtsTextChanged = assistantText !== ttsRequestText;
  timing.llmToTtsTextChangeReason = timing.llmToTtsTextChanged ? "unknown" : "none";
}

function presenceWasPlayedFromTiming(timing: PresenceMicroResponseTimingContext): boolean {
  return timing.presenceMicroResponseDecision === "playback_requested" ||
    timing.presenceMicroResponseTruthStatus === "playback_requested_not_yet_observed" ||
    timing.presenceMicroResponseTruthStatus === "playback_attempted" ||
    timing.presenceMicroResponseTruthStatus === "playback_started" ||
    timing.presenceMicroResponseTruthStatus === "played_truthful";
}

type EarlyTtsVerificationResult = {
  readonly accepted: boolean;
  readonly text: string | null;
  readonly reason: string;
  readonly rejectedClass: string | null;
  readonly transformClass: string | null;
  readonly textClass: string | null;
};

type TtsSegmentStreamResult = {
  readonly chunkCount: number;
  readonly interChunkDurationsMs: readonly number[];
};

type EarlyTtsPlaybackTruthPayload = {
  readonly parentTurnId: string;
  readonly segmentId: string;
  readonly lane: "early_tts";
  readonly playbackState: "playback_ready" | "playback_started" | "playback_ended";
  readonly eventAt: number;
};

type EarlyTtsPlaybackTruthRecord = {
  readonly status: "playback_ready" | "playback_started" | "playback_ended";
  readonly readyAt: number | null;
  readonly startedAt: number | null;
  readonly endedAt: number | null;
  readonly receivedAt: number;
  readonly key: string;
};

const EARLY_TTS_PLAYBACK_TRUTH_KEY_SEPARATOR = "::early-tts-truth::";
const EARLY_TTS_PLAYBACK_TRUTH_WAIT_TIMEOUT_MS = 2200;

function earlyTtsPlaybackTruthKey(sessionId: string, parentTurnId: string, segmentId: string): string {
  return [sessionId, parentTurnId, segmentId].join(EARLY_TTS_PLAYBACK_TRUTH_KEY_SEPARATOR);
}

function normalizeEarlyTtsPlaybackTruthSegmentId(parentTurnId: string, segmentId: string): string {
  const parent = parentTurnId.trim();
  const raw = segmentId.trim();
  if (!raw || !parent) return raw;
  if (raw.includes(":early:")) return raw;
  const shorthand = /^early:(\d+)$/u.exec(raw);
  if (shorthand) return `${parent}:early:${shorthand[1]}`;
  const segFile = /(?:^|[-_])seg[-_](\d{3})(?:\.|$)/u.exec(raw);
  if (segFile) return `${parent}:early:${Number(segFile[1])}`;
  const segOnly = /^seg[-_](\d{3})$/u.exec(raw);
  if (segOnly) return `${parent}:early:${Number(segOnly[1])}`;
  return raw;
}

function verifyFirstSpeakableChunkForEarlyTts(input: {
  readonly candidateText: string;
  readonly linkedTurnId: string;
  readonly transcriptText: string;
  readonly presenceTiming: PresenceMicroResponseTimingContext;
  readonly nowMs: number;
}): EarlyTtsVerificationResult {
  const deduped = deduplicatePresenceMainResponseOpening({
    mainResponseText: input.candidateText,
    presenceMicroResponseDecision: input.presenceTiming.presenceMicroResponseDecision,
    presenceMicroResponseTruthStatus: input.presenceTiming.presenceMicroResponseTruthStatus,
    presenceMicroResponseAssetId: input.presenceTiming.presenceMicroResponseAssetId,
    presenceMicroResponseLinkedTurnId: input.presenceTiming.presenceMicroResponseLinkedTurnId,
    nowMs: input.nowMs,
  });
  const sanitized = sanitizeSpeakableTextInternalPhrases({
    text: deduped.text,
    linkedTurnId: input.linkedTurnId,
    nowMs: input.nowMs,
  });
  const contextGated = applyPresenceContextRejectedStrategyGate({
    text: sanitized.text,
    rejectedStrategyClass: detectPresenceContextRejectedStrategyClass(input.transcriptText),
    linkedTurnId: input.linkedTurnId,
    nowMs: input.nowMs,
  });
  const contract = applySpeakableOutputContract({
    text: contextGated.text,
    linkedTurnId: input.linkedTurnId,
    linkedPresenceAssetId: input.presenceTiming.presenceMicroResponseAssetId,
    presenceWasPlayed: presenceWasPlayedFromTiming(input.presenceTiming),
    nowMs: input.nowMs,
  });

  if (!contract.safeToSpeak || contract.decision === "rejected_to_fallback") {
    return {
      accepted: false,
      text: null,
      reason: contract.reason,
      rejectedClass: contract.rejectedClass,
      transformClass: contract.transformClass,
      textClass: contract.deliveryIntentClass,
    };
  }

  return {
    accepted: true,
    text: contract.speakableText,
    reason: contract.reason,
    rejectedClass: contract.rejectedClass,
    transformClass: contract.transformClass,
    textClass: contract.deliveryIntentClass,
  };
}

function applyPresenceMainSemanticDedupMetadata(
  timing: ServerResponseTiming,
  metadata: PresenceMainSemanticDedupMetadata,
): void {
  timing.presenceMainSemanticDedupDecision = metadata.presenceMainSemanticDedupDecision;
  timing.presenceMainSemanticDedupReason = metadata.presenceMainSemanticDedupReason;
  timing.presenceMainSemanticDedupAppliedAt = metadata.presenceMainSemanticDedupAppliedAt;
  timing.presenceMainSemanticDedupSuppressedOpening = metadata.presenceMainSemanticDedupSuppressedOpening;
  timing.presenceMainSemanticDedupReplacementClass = metadata.presenceMainSemanticDedupReplacementClass;
  timing.presenceMainSemanticDedupLinkedPresenceAssetId = metadata.presenceMainSemanticDedupLinkedPresenceAssetId;
  timing.presenceMainSemanticDedupLinkedTurnId = metadata.presenceMainSemanticDedupLinkedTurnId;
}

function applySpeakableTextSanitizerMetadata(
  timing: ServerResponseTiming,
  metadata: SpeakableTextSanitizerMetadata,
): void {
  timing.speakableTextSanitizerDecision = metadata.speakableTextSanitizerDecision;
  timing.speakableTextSanitizerReason = metadata.speakableTextSanitizerReason;
  timing.speakableTextSanitizerAppliedAt = metadata.speakableTextSanitizerAppliedAt;
  timing.speakableTextSanitizerMatchedClass = metadata.speakableTextSanitizerMatchedClass;
  timing.speakableTextSanitizerReplacementClass = metadata.speakableTextSanitizerReplacementClass;
  timing.speakableTextSanitizerLinkedTurnId = metadata.speakableTextSanitizerLinkedTurnId;
  timing.speakableTextSanitizerPolicyVersion = metadata.speakableTextSanitizerPolicyVersion;
}

function applyPresenceContextGatingMetadata(
  timing: ServerResponseTiming,
  metadata: PresenceMicroResponseCadenceContextMetadata,
): void {
  timing.presenceMicroResponseContextGatingDecision = metadata.presenceMicroResponseContextGatingDecision;
  timing.presenceMicroResponseContextGatingReason = metadata.presenceMicroResponseContextGatingReason;
  timing.presenceMicroResponseRejectedStrategyClass = metadata.presenceMicroResponseRejectedStrategyClass;
  timing.presenceMicroResponseCadenceContextPolicyVersion = metadata.presenceMicroResponseCadenceContextPolicyVersion;
  timing.presenceMicroResponseCadenceLinkedTurnId = metadata.presenceMicroResponseCadenceLinkedTurnId;
}

function applySpeakableOutputContractMetadata(
  timing: ServerResponseTiming,
  metadata: SpeakableOutputContractMetadata,
): void {
  timing.speakableOutputContractDecision = metadata.speakableOutputContractDecision;
  timing.speakableOutputContractReason = metadata.speakableOutputContractReason;
  timing.speakableOutputContractAppliedAt = metadata.speakableOutputContractAppliedAt;
  timing.speakableOutputContractRejectedClass = metadata.speakableOutputContractRejectedClass;
  timing.speakableOutputContractTransformClass = metadata.speakableOutputContractTransformClass;
  timing.speakableOutputContractDeliveryIntentClass = metadata.speakableOutputContractDeliveryIntentClass;
  timing.speakableOutputContractPolicyVersion = metadata.speakableOutputContractPolicyVersion;
  timing.speakableOutputContractLinkedTurnId = metadata.speakableOutputContractLinkedTurnId;
  timing.speakableOutputContractLinkedPresenceAssetId = metadata.speakableOutputContractLinkedPresenceAssetId;
  timing.speakableOutputContractEarlyChunkStatus = metadata.speakableOutputContractEarlyChunkStatus;
  timing.parentheticalAsideDecision = metadata.parentheticalAsideDecision;
  timing.parentheticalAsideClass = metadata.parentheticalAsideClass;
  timing.innerStateClass = metadata.innerStateClass;
  timing.deliveryIntentClass = metadata.deliveryIntentClass;
  timing.pauseRhythmClass = metadata.pauseRhythmClass;
  timing.presentationIntentClass = metadata.presentationIntentClass;
  timing.speakableRenderingClass = metadata.speakableRenderingClass;
}
function applyLongFormNarrativeHandoffRuntimeMetadata(
  timing: ServerResponseTiming,
  result: LongFormNarrativeHandoffRuntimeResult,
): void {
  const evaluation = result.evaluation;
  timing.longFormNarrativeHandoffEvalEnabled = result.enabled;
  timing.longFormNarrativeHandoffPolicyStatus = result.status;
  timing.longFormNarrativeHandoffMode = result.enabled ? result.mode : null;
  timing.longFormNarrativeHandoffPolicyVersion = result.policyVersion;
  timing.storyConversationalHandoffPresent = evaluation?.storyConversationalHandoffPresent ?? null;
  timing.longFormRelationalReentryPresent = evaluation?.longFormRelationalReentryPresent ?? null;
  timing.endingReturnsToUser = evaluation?.endingReturnsToUser ?? null;
  timing.genericAssistantEndingDetected = evaluation?.genericAssistantEndingDetected ?? null;
  timing.articleLikeStructureDetected = evaluation?.articleLikeStructureDetected ?? null;
  timing.taskCompletionEndingDetected = evaluation?.taskCompletionEndingDetected ?? null;
  timing.ownerUxFeelsLikeReadingRisk = evaluation?.ownerUxFeelsLikeReadingRisk ?? null;
  timing.ownerUxFeelsConversationalSignal = evaluation?.ownerUxFeelsConversationalSignal ?? null;
  timing.maxContinuousMonologueSentenceCount = evaluation?.maxContinuousMonologueSentenceCount ?? null;
  timing.speakableSentenceLengthP95 = evaluation?.speakableSentenceLengthP95 ?? null;
  timing.longFormNarrativeHandoffWarnings = [...result.warnings];
}

function applyLongFormNarrativeHandoffShapingMetadata(
  timing: ServerResponseTiming,
  result: LongFormNarrativeHandoffShapingResult,
): void {
  timing.longFormNarrativeHandoffShapingEnabled = result.enabled;
  timing.longFormNarrativeHandoffShapingCandidatePresent = result.candidatePresent;
  timing.longFormNarrativeHandoffShapingMode = result.mode;
  timing.longFormNarrativeHandoffShapingReason = result.reason;
  timing.longFormNarrativeHandoffOriginalTextHash = result.originalTextHash;
  timing.longFormNarrativeHandoffProposedEndingKind = result.proposedEndingKind;
  timing.longFormNarrativeHandoffProposedAction = result.proposedAction;
  timing.longFormNarrativeHandoffCandidateTone = result.candidateTone;
  timing.longFormNarrativeHandoffCandidateRisk = result.candidateRisk;
  timing.longFormNarrativeHandoffWouldRewrite = result.wouldRewrite;
  timing.longFormNarrativeHandoffRewriteApplied = result.rewriteApplied;
}

function applyLongFormNarrativeHandoffDebugReviewMetadata(
  timing: ServerResponseTiming,
  result: LongFormNarrativeHandoffDebugReviewSmokeResult,
): void {
  timing.longFormNarrativeDebugReviewEnabled = result.longFormNarrativeDebugReviewEnabled;
  timing.longFormNarrativeDebugReviewCandidatePresent = result.longFormNarrativeDebugReviewCandidatePresent;
  timing.longFormNarrativeDebugReviewPreviewOnly = result.longFormNarrativeDebugReviewPreviewOnly;
  timing.longFormNarrativeDebugReviewSource = result.longFormNarrativeDebugReviewSource;
  timing.longFormNarrativeDebugReviewOriginalHash = result.longFormNarrativeDebugReviewOriginalHash;
  timing.longFormNarrativeDebugReviewCandidateHash = result.longFormNarrativeDebugReviewCandidateHash;
  timing.longFormNarrativeDebugReviewCandidateTextPreview = result.longFormNarrativeDebugReviewCandidateTextPreview;
  timing.longFormNarrativeDebugReviewReason = result.longFormNarrativeDebugReviewReason;
  timing.longFormNarrativeDebugReviewAntiRepetitionRisk = result.longFormNarrativeDebugReviewAntiRepetitionRisk;
  timing.longFormNarrativeDebugReviewGuardBlocked = result.longFormNarrativeDebugReviewGuardBlocked;
  timing.longFormNarrativeDebugReviewBlockedReason = result.longFormNarrativeDebugReviewBlockedReason;
  timing.longFormNarrativeDebugReviewOwnerDecision = result.longFormNarrativeDebugReviewOwnerDecision;
  timing.longFormNarrativeDebugReviewWouldApply = result.longFormNarrativeDebugReviewWouldApply;
  timing.longFormNarrativeDebugReviewApplied = result.longFormNarrativeDebugReviewApplied;
  timing.longFormNarrativeDebugReviewRewriteApplied = result.longFormNarrativeDebugReviewRewriteApplied;
  timing.longFormNarrativeDebugReviewRewriteApplyEnabled = result.longFormNarrativeDebugReviewRewriteApplyEnabled;
  timing.longFormNarrativeDebugReviewSpeakableRewriteEnabled = result.longFormNarrativeDebugReviewSpeakableRewriteEnabled;
  timing.longFormNarrativeDebugReviewTtsRewriteEnabled = result.longFormNarrativeDebugReviewTtsRewriteEnabled;
}

type PresenceMicroResponseTimingContext = {
  readonly presenceMicroResponseDecision?: string | null;
  readonly presenceMicroResponseTruthStatus?: string | null;
  readonly presenceMicroResponseAssetId?: string | null;
  readonly presenceMicroResponseLinkedTurnId?: string | null;
};

function responseTimingAsrFinalAt(transcript: CurrentTurnTranscript): number | null {
  const timed = transcript as ResponseTimedTranscript;
  return finiteNumber(timed.asrTiming?.asrFinalReceivedAt)
    ?? finiteNumber(timed.asrTiming?.transcriptFinalMergedAt)
    ?? finiteNumber(transcript.timestamp_ms);
}

function createEmptyServerResponseTiming(
  transcript: CurrentTurnTranscript,
  handoffTiming?: PostAsrHandoffTimingInput,
): ServerResponseTiming {
  const asrFinalReceivedAt = responseTimingAsrFinalAt(transcript);
  const asrFinalAcceptedAt = finiteNumber(handoffTiming?.asrFinalAcceptedAt) ?? (handoffTiming ? null : asrFinalReceivedAt);
  return {
    version: "server-response-timing-v1",
    asrFinalReceivedAt,
    transcriptFinalActionReceivedAt: finiteNumber(handoffTiming?.transcriptFinalActionReceivedAt),
    asrFinalAcceptedAt,
    assistantTurnDispatchQueuedAt: finiteNumber(handoffTiming?.assistantTurnDispatchQueuedAt),
    assistantTurnDispatchStartedAt: finiteNumber(handoffTiming?.assistantTurnDispatchStartedAt),
    runAssistantTurnStartedAt: finiteNumber(handoffTiming?.runAssistantTurnStartedAt),
    postAsrHandoffDurationMs: null,
    asrFinalToRunAssistantTurnMs: null,
    runAssistantTurnToLlmRequestMs: null,
    postAsrHandoffAttributionStatus: "not_available",
    postAsrHandoffAttributionReason: "markers_unavailable_for_turn_type",
    llmRequestStartedAt: null,
    llmFirstTokenAt: null,
    llmRequestEndedAt: null,
    llmRequestDurationMs: null,
    llmStartToFirstTokenMs: null,
    llmFirstTokenToCompleteMs: null,
    llmTimingStatus: "not_available",
    llmProvider: null,
    llmModel: null,
    llmRoute: null,
    llmMaxOutputTokens: null,
    llmTimeoutMs: null,
    llmFinishReason: null,
    llmStopReason: null,
    llmStopSequence: null,
    llmUsageInputTokens: null,
    llmUsageOutputTokens: null,
    llmUsageTotalTokens: null,
    llmUsageStatus: "not_available",
    llmOutputCharLength: 0,
    llmOutputPreview: "",
    llmOutputEndingPreview: "",
    llmOutputPreviewRedactionClass: null,
    llmOutputLooksTruncated: false,
    llmOutputTruncationReason: "not_truncated",
    assistantTextReadyAt: null,
    assistantTextLength: 0,
    assistantTextPreview: "",
    assistantTextCharLength: 0,
    asrFinalToLlmRequestStartMs: null,
    asrFinalToAssistantTextReadyMs: null,
    ttsRequestTextCharLength: 0,
    ttsRequestTextPreview: "",
    assistantTextEqualsTtsRequestText: false,
    llmToTtsTextChanged: false,
    llmToTtsTextChangeReason: "none",
    presenceMainSemanticDedupDecision: "not_applicable",
    presenceMainSemanticDedupReason: "presence_acknowledgement_not_requested",
    presenceMainSemanticDedupAppliedAt: null,
    presenceMainSemanticDedupSuppressedOpening: null,
    presenceMainSemanticDedupReplacementClass: null,
    presenceMainSemanticDedupLinkedPresenceAssetId: null,
    presenceMainSemanticDedupLinkedTurnId: null,
    speakableTextSanitizerDecision: "not_applicable",
    speakableTextSanitizerReason: "no_internal_phrase_matched",
    speakableTextSanitizerAppliedAt: null,
    speakableTextSanitizerMatchedClass: null,
    speakableTextSanitizerReplacementClass: null,
    speakableTextSanitizerLinkedTurnId: null,
    speakableTextSanitizerPolicyVersion: "dec-146-v1",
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
    presenceMicroResponseCadenceLinkedTurnId: null,
    speakableOutputContractDecision: "accepted",
    speakableOutputContractReason: "natural_speakable_text",
    speakableOutputContractAppliedAt: null,
    speakableOutputContractRejectedClass: null,
    speakableOutputContractTransformClass: "no_transform",
    speakableOutputContractDeliveryIntentClass: "none",
    speakableOutputContractPolicyVersion: SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
    speakableOutputContractLinkedTurnId: null,
    speakableOutputContractLinkedPresenceAssetId: null,
    speakableOutputContractEarlyChunkStatus: "not_applicable",
    parentheticalAsideDecision: "none",
    parentheticalAsideClass: "no_parenthetical_present",
    innerStateClass: "none",
    deliveryIntentClass: "none",
    pauseRhythmClass: "none",
    presentationIntentClass: "none",
    speakableRenderingClass: "none",
    longFormNarrativeHandoffEvalEnabled: false,
    longFormNarrativeHandoffPolicyStatus: "disabled",
    longFormNarrativeHandoffMode: null,
    longFormNarrativeHandoffPolicyVersion: LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
    storyConversationalHandoffPresent: null,
    longFormRelationalReentryPresent: null,
    endingReturnsToUser: null,
    genericAssistantEndingDetected: null,
    articleLikeStructureDetected: null,
    taskCompletionEndingDetected: null,
    ownerUxFeelsLikeReadingRisk: null,
    ownerUxFeelsConversationalSignal: null,
    maxContinuousMonologueSentenceCount: null,
    speakableSentenceLengthP95: null,
    longFormNarrativeHandoffWarnings: [],
    longFormNarrativeHandoffShapingEnabled: false,
    longFormNarrativeHandoffShapingCandidatePresent: false,
    longFormNarrativeHandoffShapingMode: null,
    longFormNarrativeHandoffShapingReason: "shaping_gate_disabled",
    longFormNarrativeHandoffOriginalTextHash: null,
    longFormNarrativeHandoffProposedEndingKind: "no_candidate",
    longFormNarrativeHandoffProposedAction: "preserve_as_is",
    longFormNarrativeHandoffCandidateTone: "neutral",
    longFormNarrativeHandoffCandidateRisk: "not_applicable",
    longFormNarrativeHandoffWouldRewrite: false,
    longFormNarrativeHandoffRewriteApplied: false,
    longFormNarrativeDebugReviewEnabled: false,
    longFormNarrativeDebugReviewCandidatePresent: false,
    longFormNarrativeDebugReviewPreviewOnly: true,
    longFormNarrativeDebugReviewSource: null,
    longFormNarrativeDebugReviewOriginalHash: null,
    longFormNarrativeDebugReviewCandidateHash: null,
    longFormNarrativeDebugReviewCandidateTextPreview: null,
    longFormNarrativeDebugReviewReason: null,
    longFormNarrativeDebugReviewAntiRepetitionRisk: "not_applicable",
    longFormNarrativeDebugReviewGuardBlocked: false,
    longFormNarrativeDebugReviewBlockedReason: null,
    longFormNarrativeDebugReviewOwnerDecision: null,
    longFormNarrativeDebugReviewWouldApply: false,
    longFormNarrativeDebugReviewApplied: false,
    longFormNarrativeDebugReviewRewriteApplied: false,
    longFormNarrativeDebugReviewRewriteApplyEnabled: false,
    longFormNarrativeDebugReviewSpeakableRewriteEnabled: false,
    longFormNarrativeDebugReviewTtsRewriteEnabled: false,
    firstSpeakableChunkDecision: "disabled",
    firstSpeakableChunkReason: "early_tts_disabled",
    firstSpeakableChunkPolicyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
    firstSpeakableChunkDetectedAt: null,
    firstSpeakableChunkVerifiedAt: null,
    firstSpeakableChunkRejectedClass: null,
    firstSpeakableChunkTransformClass: null,
    firstSpeakableChunkTextCharLength: null,
    earlyTtsRequestStartedAt: null,
    earlyTtsFirstChunkStartedAt: null,
    earlyTtsFirstChunkCompletedAt: null,
    earlyTtsRequestEndedAt: null,
    earlyTtsRequestDurationMs: null,
    earlyTtsSegmentId: null,
    earlyTtsTextClass: null,
    earlyTtsSuppressedReason: null,
    earlyTtsBeforeFinalPayload: null,
    earlyTtsServerCompleted: false,
    earlyTtsChunkEmitted: false,
    earlyTtsPlaybackTruthStatus: "not_applicable",
    earlyTtsPlaybackReadyAt: null,
    earlyTtsPlaybackStartedAt: null,
    earlyTtsPlaybackEndedAt: null,
    earlyTtsReconciliationStatus: "not_applicable",
    finalTtsReconciliationDecision: "not_applicable",
    finalTtsReconciliationReason: "no_early_tts_text",
    finalTtsPrefixRemovalAllowed: false,
    earlyTtsPlaybackTruthReceived: false,
    earlyTtsPlaybackTruthMatched: false,
    earlyTtsPlaybackTruthWaitMs: null,
    earlyTtsPlaybackTruthWaitResult: "not_applicable",
    earlyTtsPlaybackTruthServerReceived: false,
    earlyTtsPlaybackTruthServerMatched: false,
    earlyTtsPlaybackTruthKey: null,
    finalTtsContinuationHandoffDecision: "not_applicable",
    finalTtsContinuationHandoffReason: "no_early_tts_text",
    earlyTtsPlayedTextCharLength: null,
    earlyTtsPlayedTextLengthClass: "none",
    finalTtsPreReconciliationTextCharLength: null,
    finalTtsPostReconciliationTextCharLength: null,
    finalTtsRequestTextLengthClass: "none",
    finalTtsDuplicateType: "none",
    finalTtsContinuationMode: "not_applicable",
    finalTtsContinuationTextGenerated: false,
    finalTtsSkippedBecauseEarlyCoveredFullFinal: false,
    earlyTtsPlaybackEndToFinalTtsRequestStartMs: null,
    finalTtsPrefixRemovalApplied: false,
    finalTtsPrefixRemovalReason: null,
    finalTtsPrefixDuplicateRisk: false,
    continuationFirstSegmentRequested: false,
    continuationFirstSegmentId: null,
    continuationFirstSegmentTextLengthClass: "none",
    continuationFirstSegmentBeforeMainTts: null,
    continuationRemainderTextLengthClass: "none",
    continuationGapReductionDecision: "not_applicable",
    continuationGapReductionReason: null,
    earlyToContinuationSegmentGapMs: null,
    continuationSegmentArtifactReadyMs: null,
    continuationSegmentPlaybackStarted: false,
    continuationMainRemainderSkippedOrNoop: false,
    continuationFirstSegmentRequestStartedAt: null,
    continuationFirstSegmentFirstChunkStartedAt: null,
    continuationFirstSegmentRequestEndedAt: null,
    memoryWriteAttempted: false,
    memoryWriteSucceeded: false,
    memoryWriteStatus: "not_available",
    memoryWriteTypes: [],
    memoryWriteCount: 0,
    memoryWriteErrorType: null,
    memoryRetrieveAttempted: false,
    memoryRetrieveStartedAt: null,
    memoryRetrieveCompletedAt: null,
    memoryRetrieveDurationMs: null,
    memoryRetrieveStatus: "not_available",
    memoryRetrieveErrorType: null,
    memoryRetrievedRecentTurnCount: 0,
    memoryRetrievedEpisodicCount: 0,
    memoryRetrievedProfileFactCount: 0,
    memoryHandoffSummaryPresent: false,
    memoryContextBuilt: false,
    memoryContextCharLength: 0,
    memoryContextRecentTurnsCount: 0,
    memoryContextEpisodicRecallsCount: 0,
    memoryContextProfileFactsCount: 0,
    memoryContextHandoffSummaryPresent: false,
    memoryTopPreview: "",
    providerReceivedMemoryContext: false,
    providerMemoryContextCharLength: 0,
    providerMemoryContextUsedInPrompt: false,
    providerMemoryInjectionStatus: "not_available",
    providerMemoryInjectionReason: "not_available",
    memoryPromptInjectionEnabled: false,
    memoryContextProvided: false,
    memoryPromptInjectionStatus: "not_available",
    memoryPromptInjectionReason: "not_available",
    memoryPromptSectionCount: 0,
    memoryPromptCharLength: 0,
    memoryPromptFingerprint: null,
    memoryPromptSourceCounts: { ...EMPTY_MEMORY_PROMPT_SOURCE_COUNTS },
    memoryPromptTruncated: false,
    memoryPromptMaxChars: 0,
    ttsProvider: null,
    ttsVoice: null,
    ttsFormat: null,
    ttsInputCharLength: null,
    ttsInputPreview: "",
    ttsSpeechNormalizationEnabled: false,
    ttsSpeechNormalizationChanged: false,
    ttsSpeechNormalizationRulesApplied: [],
    ttsOriginalRequestTextCharLength: null,
    ttsSpeechTextCharLength: null,
    ttsSpeechTextPreview: "",
    ttsSpeechTextChangedReason: null,
    ttsMarkdownLikeInputDetected: false,
    ttsChunkingStartedAt: null,
    ttsChunkingCompletedAt: null,
    ttsChunkCharLengths: [],
    ttsChunkingStrategy: null,
    ttsFirstChunkTextPreview: "",
    ttsLongestChunkCharLength: null,
    ttsRequestStartedAt: null,
    ttsFirstChunkStartedAt: null,
    ttsFirstChunkCompletedAt: null,
    ttsRequestEndedAt: null,
    ttsRequestDurationMs: null,
    llmCompleteToTtsRequestStartMs: null,
    ttsRequestToFirstChunkMs: null,
    ttsRequestToFirstChunkStartMs: null,
    ttsRequestToFirstChunkCompleteMs: null,
    ttsFirstChunkDurationMs: null,
    ttsFirstChunkToCompleteMs: null,
    ttsChunkCount: null,
    ttsChunkDurationsMs: null,
    ttsChunkDurationP50Ms: null,
    ttsChunkDurationP95Ms: null,
    ttsChunkDurationMaxMs: null,
    ttsSlowestChunkIndex: null,
    ttsSlowestChunkDurationMs: null,
    ttsSlowestChunkCharLength: null,
    ttsMergeStartedAt: null,
    ttsMergeCompletedAt: null,
    ttsMergeDurationMs: null,
    ttsArtifactWriteStartedAt: null,
    ttsArtifactWriteCompletedAt: null,
    ttsArtifactWriteDurationMs: null,
    ttsCompletedAt: null,
    audioArtifactReadyAt: null,
    ttsCompleteToArtifactReadyMs: null,
    ttsFirstChunkCompleteToArtifactReadyMs: null,
    ttsRequestToArtifactReadyMs: null,
    asrFinalToArtifactReadyMs: null,
    ttsTimingStatus: "not_available",
    dominantTtsLatencyBucket: "unknown",
    ttsLatencyWarning: null,
    ttsFirstAudioAvailableDuringSynthesis: null,
    providerMode: null,
    ttsProviderMode: null,
    cosyVoice3StreamingVerticalSliceEnabled: false,
    cosyVoice3StreamingUrlConfigured: false,
    ttsFirstByteAt: null,
    ttsFirstChunkAt: null,
    ttsFirstPlayableAt: null,
    streamResponseCompletedAt: null,
    ttsRequestToFirstByteMs: null,
    ttsRequestToFirstPlayableMs: null,
    firstPlayableBeforeFullResponse: null,
    chunkFormatClass: null,
    chunkSizeClasses: [],
    playbackUnderrunCount: null,
    segmentQueueGapMs: null,
    artifactRouteUsed: null,
    cosyVoice3StreamingFallbackUsed: false,
    cosyVoice3StreamingFallbackReason: null,
    cosyVoice3StreamingErrorClass: null,
    dominantPostAsrLatencyBucket: "unknown",
    dominantPostAsrLatencyMs: null,
    postAsrLatencyWarning: null,
    postAsrTimingCompleteness: "incomplete",
  };
}

function summarizeDurations(values: readonly number[]): ServerResponseTiming["ttsChunkDurationsMs"] {
  const sorted = values.filter((value) => Number.isFinite(value) && value >= 0).slice().sort((a, b) => a - b);
  if (!sorted.length) return null;
  return {
    count: sorted.length,
    p50: sorted[Math.floor((sorted.length - 1) / 2)] ?? null,
    max: sorted[sorted.length - 1] ?? null,
  };
}

function setDominantPostAsrLatency(timing: ServerResponseTiming): void {
  const candidates: Array<[ServerResponseTiming["dominantPostAsrLatencyBucket"], number | null]> = [
    ["llm_wait", timing.asrFinalToLlmRequestStartMs],
    ["llm_generation", timing.llmRequestDurationMs],
    ["tts_wait", timing.llmCompleteToTtsRequestStartMs],
    ["tts_first_chunk", timing.ttsRequestToFirstChunkMs],
    ["tts_synthesis", timing.ttsRequestDurationMs],
    ["tts_merge", timing.ttsMergeDurationMs],
    ["artifact_ready", timing.ttsCompleteToArtifactReadyMs],
  ];
  let bestBucket: ServerResponseTiming["dominantPostAsrLatencyBucket"] = "unknown";
  let bestValue: number | null = null;
  for (const [bucket, value] of candidates) {
    if (value === null || value < 0) continue;
    if (bestValue === null || value > bestValue) {
      bestBucket = bucket;
      bestValue = value;
    }
  }
  timing.dominantPostAsrLatencyBucket = bestBucket;
  timing.dominantPostAsrLatencyMs = bestValue;
}

function setPostAsrHandoffAttribution(timing: ServerResponseTiming): void {
  if (
    timing.transcriptFinalActionReceivedAt === null &&
    timing.asrFinalAcceptedAt === null &&
    timing.assistantTurnDispatchQueuedAt === null &&
    timing.assistantTurnDispatchStartedAt === null &&
    timing.runAssistantTurnStartedAt === null &&
    timing.llmRequestStartedAt === null
  ) {
    timing.postAsrHandoffAttributionStatus = "not_available";
    timing.postAsrHandoffAttributionReason = "markers_unavailable_for_turn_type";
  } else if (timing.transcriptFinalActionReceivedAt === null) {
    timing.postAsrHandoffAttributionStatus = "partial";
    timing.postAsrHandoffAttributionReason = "missing_transcript_final_action_received";
  } else if (timing.asrFinalAcceptedAt === null) {
    timing.postAsrHandoffAttributionStatus = "not_available";
    timing.postAsrHandoffAttributionReason = "missing_asr_final_accepted";
  } else if (timing.assistantTurnDispatchQueuedAt === null || timing.assistantTurnDispatchStartedAt === null) {
    timing.postAsrHandoffAttributionStatus = "partial";
    timing.postAsrHandoffAttributionReason = "missing_assistant_turn_dispatch";
  } else if (timing.runAssistantTurnStartedAt === null) {
    timing.postAsrHandoffAttributionStatus = "partial";
    timing.postAsrHandoffAttributionReason = "missing_run_assistant_turn_started";
  } else if (timing.llmRequestStartedAt === null) {
    timing.postAsrHandoffAttributionStatus = "partial";
    timing.postAsrHandoffAttributionReason = "missing_llm_request_started";
  } else {
    timing.postAsrHandoffAttributionStatus = "complete";
    timing.postAsrHandoffAttributionReason = "all_markers_present";
  }
}

function setResponseTimingCompleteness(timing: ServerResponseTiming): void {
  if (timing.llmTimingStatus === "observed" && timing.ttsTimingStatus === "observed") {
    timing.postAsrTimingCompleteness = "complete";
  } else if (timing.llmTimingStatus !== "observed" && timing.ttsTimingStatus === "observed") {
    timing.postAsrTimingCompleteness = "partial_llm";
  } else if (timing.llmTimingStatus === "observed" && timing.ttsTimingStatus !== "observed") {
    timing.postAsrTimingCompleteness = "partial_tts";
  } else {
    timing.postAsrTimingCompleteness = "incomplete";
  }
}

function finalizeServerResponseTiming(timing: ServerResponseTiming): ServerResponseTiming {
  timing.llmRequestDurationMs = finiteDurationMs(timing.llmRequestStartedAt, timing.llmRequestEndedAt);
  timing.llmStartToFirstTokenMs = finiteDurationMs(timing.llmRequestStartedAt, timing.llmFirstTokenAt);
  timing.llmFirstTokenToCompleteMs = finiteDurationMs(timing.llmFirstTokenAt, timing.llmRequestEndedAt);
  timing.asrFinalToLlmRequestStartMs = finiteDurationMs(timing.asrFinalReceivedAt, timing.llmRequestStartedAt);
  timing.postAsrHandoffDurationMs = finiteDurationMs(timing.asrFinalAcceptedAt, timing.llmRequestStartedAt);
  timing.asrFinalToRunAssistantTurnMs = finiteDurationMs(timing.asrFinalAcceptedAt, timing.runAssistantTurnStartedAt);
  timing.runAssistantTurnToLlmRequestMs = finiteDurationMs(timing.runAssistantTurnStartedAt, timing.llmRequestStartedAt);
  timing.asrFinalToAssistantTextReadyMs = finiteDurationMs(timing.asrFinalReceivedAt, timing.assistantTextReadyAt);
  timing.llmCompleteToTtsRequestStartMs = finiteDurationMs(timing.llmRequestEndedAt, timing.ttsRequestStartedAt);
  timing.ttsRequestDurationMs = timing.ttsRequestDurationMs ?? finiteDurationMs(timing.ttsRequestStartedAt, timing.ttsRequestEndedAt);
  timing.earlyTtsRequestDurationMs = timing.earlyTtsRequestDurationMs ?? finiteDurationMs(timing.earlyTtsRequestStartedAt, timing.earlyTtsRequestEndedAt);
  timing.ttsRequestToFirstChunkMs = timing.ttsRequestToFirstChunkMs ?? finiteDurationMs(timing.ttsRequestStartedAt, timing.ttsFirstChunkStartedAt);
  timing.ttsRequestToFirstChunkStartMs = timing.ttsRequestToFirstChunkStartMs ?? finiteDurationMs(timing.ttsRequestStartedAt, timing.ttsFirstChunkStartedAt);
  timing.ttsRequestToFirstChunkCompleteMs = timing.ttsRequestToFirstChunkCompleteMs ?? finiteDurationMs(timing.ttsRequestStartedAt, timing.ttsFirstChunkCompletedAt);
  timing.ttsFirstChunkDurationMs = timing.ttsFirstChunkDurationMs ?? finiteDurationMs(timing.ttsFirstChunkStartedAt, timing.ttsFirstChunkCompletedAt);
  timing.ttsFirstChunkToCompleteMs = finiteDurationMs(timing.ttsFirstChunkStartedAt ?? timing.ttsFirstChunkCompletedAt, timing.ttsRequestEndedAt);
  timing.ttsCompletedAt = timing.ttsCompletedAt ?? timing.ttsRequestEndedAt;
  if (timing.audioArtifactReadyAt === null) timing.audioArtifactReadyAt = timing.ttsFirstChunkStartedAt ?? timing.ttsRequestEndedAt;
  timing.ttsArtifactWriteDurationMs = timing.ttsArtifactWriteDurationMs ?? finiteDurationMs(timing.ttsArtifactWriteStartedAt, timing.ttsArtifactWriteCompletedAt);
  timing.ttsCompleteToArtifactReadyMs = timing.ttsCompleteToArtifactReadyMs ?? finiteDurationMs(timing.ttsCompletedAt, timing.audioArtifactReadyAt);
  if (timing.ttsCompleteToArtifactReadyMs === null && timing.ttsCompletedAt !== null && timing.audioArtifactReadyAt !== null) {
    timing.ttsCompleteToArtifactReadyMs = 0;
  }
  timing.ttsFirstChunkCompleteToArtifactReadyMs = timing.ttsFirstChunkCompleteToArtifactReadyMs ?? finiteDurationMs(timing.ttsFirstChunkCompletedAt, timing.audioArtifactReadyAt);
  timing.ttsRequestToArtifactReadyMs = timing.ttsRequestToArtifactReadyMs ?? finiteDurationMs(timing.ttsRequestStartedAt, timing.audioArtifactReadyAt);
  timing.asrFinalToArtifactReadyMs = finiteDurationMs(timing.asrFinalReceivedAt, timing.audioArtifactReadyAt);
  timing.llmTimingStatus = timing.llmRequestEndedAt !== null
    ? (timing.llmFirstTokenAt !== null ? "observed" : "not_observed_non_streaming")
    : "not_available";
  timing.ttsTimingStatus = timing.ttsRequestEndedAt !== null
    ? (timing.ttsFirstChunkStartedAt !== null ? "observed" : "artifact_observed_first_chunk_not_observed")
    : "not_available";
  const warnings: string[] = [];
  if (timing.llmRequestEndedAt !== null && timing.llmFirstTokenAt === null) warnings.push("llm_first_token_not_observed");
  if (timing.ttsRequestEndedAt !== null && timing.ttsFirstChunkStartedAt === null) warnings.push("tts_first_chunk_not_observed");
  if (timing.ttsRequestEndedAt === null && timing.llmRequestEndedAt !== null) warnings.push("tts_request_not_observed");
  timing.postAsrLatencyWarning = warnings.length ? warnings.join(";") : null;
  setDominantPostAsrLatency(timing);
  setPostAsrHandoffAttribution(timing);
  setResponseTimingCompleteness(timing);
  return timing;
}

function attachServerResponseTiming(
  transcript: CurrentTurnTranscript,
  timing: ServerResponseTiming,
): CurrentTurnTranscript {
  return {
    ...(transcript as ResponseTimedTranscript),
    responseTiming: finalizeServerResponseTiming(timing),
  } as CurrentTurnTranscript;
}

function isMicroResponseRuntimeLiveHookRequiredGateChainEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  return (
    envLike[MICRO_RESPONSE_RUNTIME_LIVE_HOOK_ENV_GATE] === "true" &&
    envLike[MICRO_RESPONSE_RUNTIME_DRY_RUN_RESULT_SINK_ENV_GATE] === "true" &&
    envLike[MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE] === "true" &&
    envLike[MICRO_RESPONSE_RUNTIME_DRY_RUN_SCHEDULER_BRIDGE_ENV_GATE] === "true"
  );
}

function areMicroResponseManualReviewDescriptorRequiredGatesEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  const gates = resolveMicroResponseManualReviewDescriptorSourceGates(envLike);
  return gates.source.enabled &&
    gates.file_staging.enabled &&
    gates.review_asset_staging.enabled &&
    gates.dev_only_playback.enabled &&
    gates.client_visible_audio.enabled;
}

function omitMicroResponseManualReviewDescriptorDiagnostics(
  diagnostics?: DebugSnapshotDiagnostics,
): DebugSnapshotDiagnostics | undefined {
  if (diagnostics?.[MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY] === undefined) {
    return diagnostics;
  }

  const next: Record<string, DebugSnapshotDiagnostics[string]> = {};
  for (const [key, value] of Object.entries(diagnostics)) {
    if (key !== MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY) {
      next[key] = value as DebugSnapshotDiagnostics[string];
    }
  }

  return Object.keys(next).length > 0 ? next : undefined;
}

function microResponseMainVoiceStateFromPlayback(
  playbackState: SpeechPlaybackState["state"],
): MicroResponseRuntimeMainVoiceState {
  switch (playbackState) {
    case "starting":
      return "starting";
    case "playing":
      return "playing";
    case "stopping":
      return "ending";
    case "idle":
    case "interrupted":
    case "ended":
    case "error":
      return "idle";
    default:
      return "unknown";
  }
}

function isMicroResponsePlaybackActive(playbackState: SpeechPlaybackState["state"]): boolean {
  return playbackState === "starting" || playbackState === "playing" || playbackState === "stopping";
}

function microResponseSafetyModeFromSafetyState(
  safety: SafetyFallbackState,
): MicroResponseRuntimeSafetyMode {
  if (safety.duplex_permission === "disabled") return "disabled";
  if (safety.fallback_level !== "level_0" || safety.duplex_permission !== "full") return "conservative";
  return safety.safety_mode;
}

export class DuplexOrchestrator {
  private readonly stateMachine: DuplexStateMachine;
  private readonly metrics: MetricsCollector;
  private readonly turnController: TurnController;
  private readonly responsePipeline: ResponsePipeline;
  private readonly duplexPolicy = new DuplexPolicy();
  private readonly avatarControllers = new Map<string, AvatarRuntimeController>();
  private readonly microResponseRuntimeDryRunResultSinks = new Map<string, MicroResponseRuntimeDryRunResultSink>();
  private readonly presenceMicroResponseRuntimeStates = new Map<string, PresenceMicroResponseRuntimeState>();
  private readonly earlyTtsPlaybackTruthRecords = new Map<string, EarlyTtsPlaybackTruthRecord>();
  /**
   * DEC-131 rule 10: wall-clock time of the last THROTTLED snapshot push per
   * session. Only the high-frequency lane consults this map; lifecycle pushes
   * and explicit requests bypass it. Entries are removed in cleanupSession.
   */
  private readonly snapshotFloodLastPushAt = new Map<string, number>();

  private readonly emotionMachine: EmotionStateMachine;
  private readonly emotionAuthority: EmotionAuthority;
  private readonly emotionGovernor: EmotionGovernor;
  private readonly syncClock: SyncClock;
  private readonly networkProbe: NetworkProbe;
  private readonly silentPresence: SilentPresenceController;
  private readonly memoryManager: MemoryManager;
  private readonly interruptionManager: InterruptionManager;
  private readonly deescalation: GradientDeescalation;
  private readonly manipulationDetector: ManipulationDetector;
  private readonly snapshotRecovery: SnapshotRecovery;
  private readonly modelRouter: StateAwareRouter;
  private readonly routingEvents: RoutingEventEmitter;
  private readonly escalationLlm: StreamingLLMProvider;
  private readonly utilityLlm: StreamingLLMProvider;
  private readonly primaryLlm: StreamingLLMProvider;
  private readonly ttsProviderForDiagnostics: StreamingTTSProvider;

  /** H1: Recovery context from interrupted turns, keyed by sessionId */
  private readonly recoveryContexts = new Map<string, {
    interruptedTurnId: string;
    assistantPartialText: string;
    resumeHint: string;
    interruptedAt: number;
  }>();

  /**
   * Synchronous constructor.
   *
   * @deprecated for runtime use — runtime / WebSocket server code MUST use
   * {@link DuplexOrchestrator.createAsync} so that memory hydrate completes
   * before the orchestrator handles its first message (Doc 33 v0.3 §3.3.a,
   * DEC-052 Path A).
   *
   * The synchronous constructor is retained for unit tests and back-compat.
   * It does NOT call `MemoryManager.hydrate()`, so any memory adapter passed
   * here will be wired in for future writes only — historical records on
   * disk will not be loaded into the in-memory layers.
   */
  constructor(
    private readonly bus: EventBus,
    private readonly sessions: SessionManager,
    private readonly send: (msg: ServerMessage) => void,
    private readonly recorder?: RunRecorder,
    providers?: ProviderSet,
    /**
     * Optional persistence adapter for memory layers (GAP-08).
     * When provided through the synchronous constructor it is wired in for
     * future writes only — hydrate is NOT triggered (use `createAsync`).
     */
    memoryAdapter?: MemoryPersistenceAdapter,
  ) {
    this.stateMachine = new DuplexStateMachine(sessions);
    this.metrics = new MetricsCollector(sessions, send, recorder);
    const asr = providers?.asr ?? new MockASRProvider();
    const llm = providers?.llm ?? new MockLLMProvider();
    const tts = providers?.tts ?? new MockTTSProvider();
    this.primaryLlm = llm;
    this.escalationLlm = providers?.escalationLlm ?? llm;
    this.utilityLlm = providers?.utilityLlm ?? llm;
    this.ttsProviderForDiagnostics = tts;
    // TODO(Phase-2): pass DefaultProviderRegistry instance with real providers + HealthChangeCallback
    this.modelRouter = new StateAwareRouter();
    this.routingEvents = new RoutingEventEmitter(
      (sessionId, eventName, payload, producer, confidence, turnId, traceId) => {
        this.recordEvent(
          sessionId,
          eventName as import("../types.js").EnvelopeEventName,
          payload,
          producer,
          confidence,
          turnId,
          traceId
        );
      }
    );
    this.turnController = new TurnController(sessions, this.stateMachine, asr);
    this.responsePipeline = new ResponsePipeline(llm, tts);

    const emitEvent = (sessionId: string, eventName: string, payload: Record<string, unknown>) => {
      // GAP-09 surfacing verdict is internal observability only and must not
      // be exposed to Unity/WebSocket. Filter before recordEvent so the event
      // never reaches the envelope bus, ServerMessage broadcast, or any
      // recorder downstream. MemoryManager's internal emit behavior is
      // unaffected (it still calls this closure); only the external bridge
      // is suppressed. See DEC-054.
      if (eventName === "memory_surfacing_verdict") {
        return;
      }
      this.recordEvent(sessionId, eventName as EnvelopeEventName, payload, eventName.split("_")[0], 0.9);
      // H2: When SyncClock emits a cover action, forward it to the Avatar system
      if (eventName === "timing_cover_action") {
        this.handleCoverAction(sessionId, payload);
      }
    };

    this.emotionMachine = new EmotionStateMachine(emitEvent);
    this.emotionAuthority = new EmotionAuthority(this.emotionMachine);
    this.emotionGovernor = new EmotionGovernor();
    this.syncClock = new SyncClock(emitEvent);
    this.networkProbe = new NetworkProbe();
    this.silentPresence = new SilentPresenceController(emitEvent);
    this.memoryManager = new MemoryManager(emitEvent, undefined, memoryAdapter);
    this.deescalation = new GradientDeescalation(emitEvent);
    this.manipulationDetector = new ManipulationDetector(emitEvent);
    this.interruptionManager = new InterruptionManager(
      emitEvent,
      (sid: string, tid: string) => this.handleInterrupt(sid, tid, Date.now()),
      {},
      (sid: string, tid: string, snap) => this.handleInterruptCandidate(sid, tid, snap),
      (sid: string, _tid: string) => this.handleInterruptCancelled(sid)
    );
    this.snapshotRecovery = new SnapshotRecovery(emitEvent);

    this.bus.on("envelope", (event) => {
      this.recorder?.recordEvent(event);
      this.send({
        type: "event",
        sessionId: event.session_id,
        seq: this.sessions.nextSeq(event.session_id),
        timestamp: event.timestamp_ms,
        payload: event
      });
    });
  }

  /**
   * Async factory — Doc 33 §3.3.a Path A entry point for GAP-08.
   *
   * Constructs a DuplexOrchestrator AND awaits MemoryManager.hydrate() before
   * returning. This is the **production / runtime entry point**: the WebSocket
   * server, pilot, and any code that needs a runtime-correct orchestrator
   * MUST go through this method. The synchronous constructor is preserved
   * for tests but does NOT hydrate (see constructor JSDoc).
   *
   * Doc 33 §5.1 Risk 7: caller (server.ts) MUST register the WebSocket
   * `message` handler only AFTER `await DuplexOrchestrator.createAsync(...)`
   * resolves. This prevents the half-hydrated orchestrator race.
   */
  static async createAsync(
    bus: EventBus,
    sessions: SessionManager,
    send: (msg: ServerMessage) => void,
    recorder: RunRecorder | undefined,
    providers: ProviderSet | undefined,
    memoryAdapter?: MemoryPersistenceAdapter
  ): Promise<DuplexOrchestrator> {
    const orchestrator = new DuplexOrchestrator(bus, sessions, send, recorder, providers, memoryAdapter);
    if (memoryAdapter) {
      await orchestrator.memoryManager.hydrate();
    }
    return orchestrator;
  }

  /**
   * WebSocket / 连接结束时调用：清理路由惯性及会话级子系统状态，避免 Map 泄漏与同 ID 重连串状态。
   * H3: consolidate + handoff BEFORE clearing working memory.
   * H2: clear working memory + emotion governor.
   */
  cleanupSession(sessionId: string): void {
    // H3: Consolidate working → episodic/profile before clearing
    try {
      const workingRecords = this.memoryManager.getWorkingRecords("default_user", sessionId);
      this.memoryManager.consolidate({
        userId: "default_user",
        sessionId,
        workingRecords,
        timestamp: Date.now(),
      });
    } catch (err) {
      // A4: Log consolidation errors instead of silently swallowing
      this.recordEvent(sessionId, "error", {
        phase: "cleanup_consolidation",
        message: err instanceof Error ? err.message : String(err),
      }, "memory_manager", 0.7);
    }
    try {
      this.memoryManager.generateHandoff("default_user", sessionId);
    } catch (err) {
      // A4: Log handoff errors instead of silently swallowing
      this.recordEvent(sessionId, "error", {
        phase: "cleanup_handoff",
        message: err instanceof Error ? err.message : String(err),
      }, "memory_manager", 0.7);
    }

    // H2: Clear session-scoped working memory
    this.memoryManager.clearSession("default_user", sessionId);

    // H4/H2: Clear emotion governor cross-turn state
    this.emotionGovernor.removeSession(sessionId);
    this.emotionAuthority.removeSession(sessionId);

    this.modelRouter.removeSession?.(sessionId);
    this.routingEvents.removeSession(sessionId);
    this.networkProbe.removeSession(sessionId);
    this.deescalation.removeSession(sessionId);
    this.emotionMachine.removeSession(sessionId);
    this.manipulationDetector.clearSession(sessionId);
    this.interruptionManager.reset(sessionId);
    this.snapshotRecovery.removeSnapshot(sessionId);
    this.recoveryContexts.delete(sessionId);
    for (const key of this.earlyTtsPlaybackTruthRecords.keys()) {
      if (key.startsWith(`${sessionId}${EARLY_TTS_PLAYBACK_TRUTH_KEY_SEPARATOR}`)) this.earlyTtsPlaybackTruthRecords.delete(key);
    }
    this.snapshotFloodLastPushAt.delete(sessionId);
    this.microResponseRuntimeDryRunResultSinks.delete(sessionId);
    this.presenceMicroResponseRuntimeStates.delete(sessionId);
    if (this.silentPresence.isInSilence(sessionId)) {
      this.silentPresence.exitSilence(sessionId);
      // No state machine transition needed during cleanup
    }
    this.avatarControllers.delete(sessionId);
  }

  startSession(sessionId: string, requestedMode?: Phase1Mode): void {
    const mode = resolvePhase1Mode(requestedMode ?? process.env.MODE);
    this.sessions.ensure(sessionId, mode);
    this.sessions.setMode(sessionId, mode);
    this.ensureAvatarController(sessionId);
    this.transitionState(sessionId, "listening", "session_started", {
      intrusiveness_level: PHASE1_PRESETS[mode].duplex.intrusivenessBase
    });
    this.emotionMachine.getSnapshot(sessionId);
    this.deescalation.getSnapshot(sessionId);
    this.recordEvent(sessionId, "session_started", {
      mode,
      frozen_decisions: this.sessions.snapshot(sessionId).freezeCoreDecisions
    }, "duplex_orchestrator", 1);
    const session = this.sessions.snapshot(sessionId);
    this.send({
      type: "session_started",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp: Date.now(),
      payload: {
        mode,
        duplexState: session.duplexState,
        userTurnState: session.userTurnState,
        speechPlaybackState: session.speechPlaybackState,
        safetyFallbackState: session.safetyFallbackState
      }
    });
    this.syncAvatar(sessionId);
    this.sendDebugSnapshot(sessionId, "session_started");
  }

  setMode(sessionId: string, requestedMode: Phase1Mode): void {
    const mode = resolvePhase1Mode(requestedMode);
    this.sessions.ensure(sessionId, mode);
    this.sessions.setMode(sessionId, mode);
    this.avatarControllers.set(sessionId, new AvatarRuntimeController(mode, PHASE1_PRESETS[mode], sessionId));
    this.recordEvent(sessionId, "session_started", { mode, mode_changed: true }, "duplex_orchestrator", 1);
    this.syncAvatar(sessionId);
    this.sendDebugSnapshot(sessionId, "mode_changed");
  }

  ingestAudio(frame: AudioFrame): void {
    this.sessions.ensure(frame.sessionId);
    if (this.silentPresence.isInSilence(frame.sessionId)) {
      this.silentPresence.exitSilence(frame.sessionId);
      // S1: Transition out of silent_presence through state machine
      if (this.stateMachine.getState(frame.sessionId) === "silent_presence") {
        this.transitionState(frame.sessionId, "listening", "silence_exited", {});
      }
    }
    const actions = this.turnController.ingestAudio(frame);
    this.handleTurnActions(frame.sessionId, actions);
  }

  /**
   * H2: Record a WebSocket RTT sample for network health estimation.
   * Call from the WebSocket ping/pong handler.
   */
  recordNetworkRtt(sessionId: string, rttMs: number): void {
    this.networkProbe.recordRtt(sessionId, rttMs);
  }

  recordEarlyTtsPlaybackTruth(sessionId: string, payload: EarlyTtsPlaybackTruthPayload): void {
    if (payload.lane !== "early_tts" || !payload.parentTurnId || !payload.segmentId) return;
    const eventAt = finiteNumber(payload.eventAt) ?? Date.now();
    const segmentId = normalizeEarlyTtsPlaybackTruthSegmentId(payload.parentTurnId, payload.segmentId);
    const key = earlyTtsPlaybackTruthKey(sessionId, payload.parentTurnId, segmentId);
    const existing = this.earlyTtsPlaybackTruthRecords.get(key);
    const status = payload.playbackState === "playback_ended" || existing?.status === "playback_ended"
      ? "playback_ended"
      : payload.playbackState === "playback_started" || existing?.status === "playback_started"
        ? "playback_started"
        : "playback_ready";
    this.earlyTtsPlaybackTruthRecords.set(key, {
      status,
      readyAt: existing?.readyAt ?? (payload.playbackState === "playback_ready" ? eventAt : null),
      startedAt: existing?.startedAt ?? (payload.playbackState === "playback_started" ? eventAt : null),
      endedAt: payload.playbackState === "playback_ended" ? eventAt : (existing?.endedAt ?? null),
      receivedAt: Date.now(),
      key,
    });
  }

  private readEarlyTtsPlaybackTruth(sessionId: string, parentTurnId: string, segmentId: string): EarlyTtsPlaybackTruthRecord | null {
    const normalizedSegmentId = normalizeEarlyTtsPlaybackTruthSegmentId(parentTurnId, segmentId);
    return this.earlyTtsPlaybackTruthRecords.get(earlyTtsPlaybackTruthKey(sessionId, parentTurnId, normalizedSegmentId)) ?? null;
  }

  private async waitForEarlyTtsPlaybackTruth(
    sessionId: string,
    parentTurnId: string,
    segmentId: string,
    timeoutMs = EARLY_TTS_PLAYBACK_TRUTH_WAIT_TIMEOUT_MS,
  ): Promise<EarlyTtsPlaybackTruthRecord | null> {
    const deadline = Date.now() + timeoutMs;
    let record = this.readEarlyTtsPlaybackTruth(sessionId, parentTurnId, segmentId);
    while (!record && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      record = this.readEarlyTtsPlaybackTruth(sessionId, parentTurnId, segmentId);
    }
    return record;
  }

  injectTextTurn(sessionId: string, text: string, explicitRiskFlag?: RiskFlag): void {
    this.sessions.ensure(sessionId);
    const turn = this.sessions.createTurn(sessionId);
    this.metrics.markUserSpeechStart(sessionId, turn.turnId, Date.now());
    this.metrics.markUserSpeechEnd(sessionId, turn.turnId, Date.now());
    this.metrics.markThinkingStart(sessionId, turn.turnId, Date.now());
    this.sessions.updateUserTurnState(sessionId, {
      turn_id: turn.turnId,
      confidence: 0.99,
      state: "turn_ended",
      speech_energy: 0,
      pause_duration_ms: 0,
      speaking_rate: Math.max(0.2, text.length / 20),
      is_user_likely_continuing: false
    });
    this.send({
      type: "turn_started",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp: Date.now(),
      payload: { turnId: turn.turnId, traceId: turn.traceId }
    });
    this.recordEvent(sessionId, "turn_started", { source: "inject_text_turn" }, "debug_panel", 1, turn.turnId, turn.traceId);
    this.recordEvent(sessionId, "speech_started", { source: "inject_text_turn" }, "debug_panel", 1, turn.turnId, turn.traceId);
    this.recordEvent(sessionId, "speech_ended", { text }, "debug_panel", 1, turn.turnId, turn.traceId);
    const transcript: CurrentTurnTranscript = {
      schema_version: "1.0",
      timestamp_ms: Date.now(),
      confidence: 0.96,
      session_id: sessionId,
      turn_id: turn.turnId,
      text_partial: text,
      text_final: text,
      is_final: true,
      language: "zh-CN",
      segment_start_ms: Date.now() - 500,
      segment_end_ms: Date.now(),
      source_type: "text"
    };
    const userStateVector = buildUserStateVector({
      sessionId,
      turnId: turn.turnId,
      transcript,
      userTurnState: this.sessions.snapshot(sessionId).userTurnState
    });
    const emotionHypothesis = buildEmotionHypothesis({
      sessionId,
      turnId: turn.turnId,
      transcript,
      userStateVector,
      explicitRiskFlag
    });
    const sessionSummary = buildSessionSummary({
      sessionId,
      turnId: turn.turnId,
      transcript,
      emotionHypothesis,
      previousSummary: this.sessions.snapshot(sessionId).sessionSummary
    });
    this.sessions.updateTranscript(sessionId, turn.turnId, transcript);
    const asrFinalAcceptedAt = Date.now();
    const assistantTurnDispatchQueuedAt = Date.now();
    const assistantTurnDispatchStartedAt = assistantTurnDispatchQueuedAt;
    void this.runAssistantTurn(
      sessionId,
      turn.turnId,
      transcript,
      userStateVector,
      emotionHypothesis,
      sessionSummary,
      {
        transcriptFinalActionReceivedAt: transcript.timestamp_ms,
        asrFinalAcceptedAt,
        assistantTurnDispatchQueuedAt,
        assistantTurnDispatchStartedAt,
      },
    );
  }

  getSnapshot(sessionId: string, diagnostics?: DebugSnapshotDiagnostics): ServerMessage {
    const snapshotDiagnostics = this.createDebugSnapshotDiagnostics(sessionId, diagnostics);
    return {
      type: "debug_snapshot",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp: Date.now(),
      payload: createDebugSnapshotPayload(this.sessions.snapshot(sessionId), snapshotDiagnostics)
    };
  }

  private createDebugSnapshotDiagnostics(
    sessionId: string,
    diagnostics?: DebugSnapshotDiagnostics,
  ): DebugSnapshotDiagnostics | undefined {
    const manualReviewDescriptorDiagnostics =
      this.createMicroResponseManualReviewDescriptorSnapshotDiagnostics(diagnostics);
    const summaryDiagnostics = createMicroResponseDebugSnapshotSinkSummaryDiagnostics({
      sink: this.microResponseRuntimeDryRunResultSinks.get(sessionId),
      env: process.env,
    });

    if (!summaryDiagnostics.ok || summaryDiagnostics.value == null) return manualReviewDescriptorDiagnostics;
    return { ...(manualReviewDescriptorDiagnostics ?? {}), ...summaryDiagnostics.value };
  }

  private createMicroResponseManualReviewDescriptorSnapshotDiagnostics(
    diagnostics?: DebugSnapshotDiagnostics,
  ): DebugSnapshotDiagnostics | undefined {
    const descriptor = diagnostics?.[MICRO_RESPONSE_MANUAL_REVIEW_DESCRIPTOR_DIAGNOSTICS_KEY];
    const diagnosticsWithoutDescriptor = omitMicroResponseManualReviewDescriptorDiagnostics(diagnostics);

    if (!isMicroResponseManualReviewDescriptorSourceEnabled(process.env)) {
      return diagnosticsWithoutDescriptor;
    }

    if (descriptor !== undefined &&
      areMicroResponseManualReviewDescriptorRequiredGatesEnabled(process.env) &&
      validateMicroResponseManualReviewDescriptorPayload(descriptor).ok) {
      return diagnostics;
    }

    const descriptorDiagnostics = createMicroResponseManualReviewDescriptorDiagnostics({
      env: process.env,
    });
    if (!descriptorDiagnostics.ok || descriptorDiagnostics.value == null) {
      return diagnosticsWithoutDescriptor;
    }

    return { ...(diagnosticsWithoutDescriptor ?? {}), ...descriptorDiagnostics.value };
  }

  private handleTurnActions(
    sessionId: string,
    actions: ReturnType<TurnController["ingestAudio"]>
  ): void {
    for (const action of actions) {
      switch (action.type) {
        case "barge_in": {
          const interruptedTurn = this.sessions.getTurn(sessionId, action.interruptedTurnId);
          const currentState = this.stateMachine.getState(sessionId);
          if (!isTurnAlreadyClosed(interruptedTurn) && isPreemptableAssistantTurnState(currentState)) {
            this.interruptionManager.reset(sessionId);
            this.interruptionManager.triggerCandidate(sessionId, action.interruptedTurnId);
            this.interruptionManager.commit(sessionId, action.interruptedTurnId);
          }
          break;
        }
        case "turn_started": {
          this.metrics.markUserSpeechStart(sessionId, action.turnId, action.timestamp);
          this.transitionState(sessionId, "listening", "speech_detected", {
            turn_id: action.turnId,
            intrusiveness_level: 0.12
          });
          this.send({
            type: "turn_started",
            sessionId,
            seq: this.sessions.nextSeq(sessionId),
            timestamp: action.timestamp,
            payload: { turnId: action.turnId, traceId: action.traceId }
          });
          this.recordEvent(sessionId, "turn_started", { duplex_state: "listening" }, "turn_controller", 0.96, action.turnId, action.traceId);
          break;
        }
        case "user_turn_state": {
          if (action.snapshot.state === "speech_active") {
            this.transitionState(sessionId, "listening", "speech_detected", { turn_id: action.snapshot.turn_id });
          }
          if (action.snapshot.state === "turn_ended") {
            this.metrics.markUserSpeechEnd(sessionId, action.snapshot.turn_id ?? "", action.snapshot.timestamp_ms);
            this.metrics.markThinkingStart(sessionId, action.snapshot.turn_id ?? "", action.snapshot.timestamp_ms);
            this.transitionState(sessionId, "thinking", "speech_ended", {
              turn_id: action.snapshot.turn_id,
              intrusiveness_level: 0.1
            });
          }
          this.syncAvatar(sessionId);
          // DEC-131 rule 10: user_turn_state fires once per audio frame in
          // continuous mode — the flood's biggest contributor rides the
          // throttled lane (≤1 full snapshot/s/session).
          this.sendThrottledDebugSnapshot(sessionId, `user_turn_state:${action.snapshot.state}`);
          break;
        }
        case "transcript_partial": {
          this.sessions.updateTranscript(sessionId, action.turnId, action.transcript);
          // DEC-131 rule 10: high-frequency action — throttled lane.
          this.sendThrottledDebugSnapshot(sessionId);
          break;
        }
        case "transcript_final": {
          const transcriptFinalActionReceivedAt = Date.now();
          // DEC-131 rule 8 / R1-B — server min-content gate: an empty,
          // punctuation-only (lone `。`), or single-filler final must NOT drive a
          // full LLM+TTS reply. Suppressed turns finalize lightly with a
          // `min_content_suppressed` event marker. Disabled by
          // JOI_MIN_CONTENT_GATE=off.
          const normalizedTranscript = normalizeTranscriptForTurnFinal(action.transcript);
          const finalText = normalizedTranscript.text_final || normalizedTranscript.text_partial;
          if (isMinContentGateEnabled(process.env)) {
            const gate = evaluateMinContentGate(finalText);
            if (gate.suppress) {
              this.finalizeMinContentSuppressedTurn(sessionId, action.turnId, normalizedTranscript, gate);
              break;
            }
          }
          const asrFinalAcceptedAt = Date.now();
          const assistantTurnDispatchQueuedAt = Date.now();
          const assistantTurnDispatchStartedAt = assistantTurnDispatchQueuedAt;
          void this.runAssistantTurn(
            sessionId,
            action.turnId,
            normalizedTranscript,
            action.userStateVector,
            action.emotionHypothesis,
            action.sessionSummary,
            {
              transcriptFinalActionReceivedAt,
              asrFinalAcceptedAt,
              assistantTurnDispatchQueuedAt,
              assistantTurnDispatchStartedAt,
            },
          );
          break;
        }
        case "event": {
          const turn = action.turnId ? this.sessions.getTurn(sessionId, action.turnId) : undefined;
          this.recordEvent(
            sessionId,
            action.eventName,
            action.payload,
            "turn_controller",
            0.9,
            action.turnId,
            turn?.traceId
          );
          break;
        }
        case "local_feedback": {
          if (action.turnId) {
            this.sessions.updateTurnArtifacts(sessionId, action.turnId, { localFeedback: action.feedback });
          }
          this.syncAvatar(sessionId, action.feedback);
          // DEC-131 rule 10: high-frequency action — throttled lane.
          this.sendThrottledDebugSnapshot(sessionId);
          break;
        }
        case "short_pause": {
          if (this.sessions.isActiveTurn(sessionId, action.turnId)) {
            this.metrics.markShortPauseDetected(sessionId, action.turnId, action.timestamp);
            void this.tryBackchannel(sessionId, action.turnId, action.timestamp);
          }
          break;
        }
        case "long_pause": {
          if (this.sessions.isActiveTurn(sessionId, action.turnId)) {
            this.metrics.markLongPauseDetected(sessionId, action.turnId, action.timestamp);
            void this.tryPauseFill(sessionId, action.turnId, action.timestamp, "long_pause_waiting_response");
          }
          break;
        }
      }
    }
  }

  /**
   * DEC-131 rule 8 / R1-B — finalize a min-content turn WITHOUT running LLM+TTS.
   * The turn is closed as `completed` (consistent with a normal finish) and the
   * suppression is recorded purely via a `min_content_suppressed` event marker
   * (no TurnRecord/WS schema change). State returns to `listening` (the
   * transcript_final state is `thinking`, and `thinking -> listening` is an
   * allowed transition; a no-op when already listening, e.g. injected text).
   */
  private finalizeMinContentSuppressedTurn(
    sessionId: string,
    turnId: string,
    transcript: CurrentTurnTranscript,
    gate: MinContentGateResult,
  ): void {
    const turn = this.sessions.getTurn(sessionId, turnId);
    if (!turn) return;
    if (!this.sessions.isActiveTurn(sessionId, turnId)) return;
    const traceId = turn.traceId;
    const userText = transcript.text_final || transcript.text_partial;
    const suppressionReason = minContentReasonWithAsrFailure(transcript, gate.reason);
    const asrFailurePayload = boundedAsrFailureSuppressionPayload(transcript);

    this.sessions.updateTranscript(sessionId, turnId, transcript);
    this.sessions.updateTurnArtifacts(sessionId, turnId, { userText, transcript });

    const finished = this.sessions.finishTurn(sessionId, turnId, "completed", Date.now());
    this.duplexPolicy.clearTurn(sessionId, turnId);
    // The suppression is recorded via the turn_finished event marker (no new
    // EnvelopeEventName / TurnRecord / WS-schema field is introduced).
    this.recordEvent(
      sessionId,
      "turn_finished",
      {
        status: "completed",
        min_content_suppressed: true,
        min_content_reason: suppressionReason,
        normalized_length: gate.normalized.length,
        core_length: gate.core.length,
        ...asrFailurePayload,
      },
      "duplex_orchestrator",
      0.96,
      turnId,
      traceId,
    );
    this.send({
      type: "turn_finished",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp: Date.now(),
      payload: {
        turnId,
        status: "completed",
        assistantText: "",
        transcript: finished?.transcript ?? transcript,
        responsePayload: finished?.responsePayload
      }
    });
    if (this.stateMachine.getState(sessionId) !== "listening") {
      // reuse the normal completion reason (DuplexReason is a frozen closed union);
      // the min_content_suppressed event marker carries the suppression semantics.
      this.transitionState(sessionId, "listening", "reply_finished", { intrusiveness_level: 0.1 });
    }
    this.syncClock.finalizeTurn(sessionId, turnId);
    this.syncClock.removeTurn(sessionId, turnId);
    this.sendDebugSnapshot(sessionId, "min_content_suppressed");
  }

  private async runAssistantTurn(
    sessionId: string,
    turnId: string,
    transcript: CurrentTurnTranscript,
    userStateVector: TurnRecord["userStateVector"],
    emotionHypothesis: TurnRecord["emotionHypothesis"],
    sessionSummary: TurnRecord["sessionSummary"],
    handoffTiming?: PostAsrHandoffTimingInput,
  ): Promise<void> {
    const runAssistantTurnStartedAt = Date.now();
    if (!this.sessions.getTurn(sessionId, turnId)) return;

    // Exit silent presence if active
    if (this.silentPresence.isInSilence(sessionId)) {
      this.silentPresence.exitSilence(sessionId);
      // S1: Transition out of silent_presence through state machine
      if (this.stateMachine.getState(sessionId) === "silent_presence") {
        this.transitionState(sessionId, "listening", "silence_exited", {});
      }
    }

    // SyncClock: start turn timing
    // M2: Text input has no real ASR phase — only mark asr_final (speech_onset/speech_end are audio-only)
    this.syncClock.startTurn(sessionId, turnId);
    this.syncClock.markAnchor(sessionId, turnId, "asr_final");

    this.sessions.updateTranscript(sessionId, turnId, transcript);
    this.sessions.updateTurnArtifacts(sessionId, turnId, {
      userText: transcript.text_final || transcript.text_partial,
      transcript,
      userStateVector,
      emotionHypothesis,
      sessionSummary
    });
    this.sessions.updateSessionSummary(sessionId, sessionSummary ?? {});

    // Memory: write to working memory
    const userText = transcript.text_final || transcript.text_partial;
    const memoryWriteTypes: string[] = [];
    let memoryWriteAttempted = false;
    let memoryWriteSucceeded = false;
    let memoryWriteCount = 0;
    let memoryWriteStatus: MemoryEvidenceStatus = "not_available";
    let memoryWriteErrorType: string | null = null;
    const observeMemoryWrite = (layer: string, write: () => { record: unknown; firewallVerdict?: { allowed?: boolean } }) => {
      memoryWriteAttempted = true;
      try {
        const result = write();
        if (result.record) {
          memoryWriteSucceeded = true;
          memoryWriteCount += 1;
          if (!memoryWriteTypes.includes(layer)) memoryWriteTypes.push(layer);
          memoryWriteStatus = "observed";
        } else if (memoryWriteStatus !== "observed") {
          memoryWriteStatus = result.firewallVerdict?.allowed === false ? "blocked" : "not_available";
        }
      } catch (error) {
        memoryWriteStatus = "failed";
        memoryWriteErrorType = memoryEvidenceErrorType(error);
        throw error;
      }
    };
    observeMemoryWrite("working", () => this.memoryManager.writeWorking("default_user", sessionId, {
      layer: "working",
      content: userText,
      summary: userText.slice(0, 100),
      source: "user_speech",
      confidence: transcript.confidence,
      sensitivity: "low",
      tags: emotionHypothesis ? [emotionHypothesis.emotion_category] : [],
    }));

    // EmotionAuthority: run emotion ruling
    if (emotionHypothesis) {
      const ruling = this.emotionAuthority.rule({
        sessionId,
        emotionHypothesis,
        safetyState: this.sessions.snapshot(sessionId).safetyFallbackState,
        duplexState: this.sessions.snapshot(sessionId).duplexState.state,
      });

      // H4: EmotionGovernor — cross-turn proactive governance
      const governanceState = this.emotionGovernor.observe(sessionId, emotionHypothesis);
      if (governanceState.signal !== "none") {
        this.recordEvent(sessionId, "emotion_governance_hint", {
          signal: governanceState.signal,
          consecutiveLowMoodTurns: governanceState.consecutiveLowMoodTurns,
          dependencyTurnCount: governanceState.dependencyTurnCount,
          recentCategories: governanceState.recentCategories,
        }, "emotion_governor", 0.8, turnId);
      }

      // S1 fix: Affective memory write via writeEpisodic (not writeWorking)
      // so firewall actually runs on affective content. Confidence capped at 0.5 (§10 §7).
      observeMemoryWrite("affective", () => this.memoryManager.writeEpisodic("default_user", sessionId, {
        layer: "affective",
        content: `emotion_category:${emotionHypothesis.emotion_category} target:${ruling.targetEmotion} governance:${governanceState.signal}`,
        summary: `${emotionHypothesis.emotion_category}→${ruling.targetEmotion}`,
        source: "emotion_authority",
        confidence: Math.min(emotionHypothesis.confidence * 0.5, 0.5),
        sensitivity: "medium",
        tags: [`emotion:${emotionHypothesis.emotion_category}`, `affect:${ruling.targetEmotion}`],
      }));
    }

    // ManipulationDetector: check for manipulation patterns
    const manipResult = this.manipulationDetector.analyze(sessionId, userText);
    if (manipResult.detected) {
      this.recordEvent(sessionId, "manipulation_detected", {
        signals: manipResult.signals,
        totalRiskDelta: manipResult.totalRiskDelta,
      }, "manipulation_detector", 0.88, turnId);
    }

    // GradientDeescalation: feed risk signals
    const riskFlag = emotionHypothesis?.risk_flag ?? "none";
    const riskLevel = deriveRiskLevel(riskFlag);
    const riskDelta = (riskLevel / 3) * 0.5 + manipResult.totalRiskDelta;
    if (riskDelta > 0) {
      this.deescalation.processTurn(sessionId, riskDelta);
    }

    // H2: Feed deescalation stage into safety state derivation
    const deescSnap = this.deescalation.getSnapshot(sessionId);
    const safety = deriveSafetyFallbackState({
      sessionId,
      turnId,
      emotionHypothesis: emotionHypothesis!,
      reason: emotionHypothesis?.risk_flag === "none" ? "normal" : "safety_override",
      deescalationStage: deescSnap?.stage,
      holdDurationMs: deescSnap ? Date.now() - deescSnap.enteredAt : undefined,
    });
    const previousSafety = this.sessions.snapshot(sessionId).safetyFallbackState;
    this.sessions.updateSafetyFallbackState(sessionId, safety);
    if (
      previousSafety.safety_mode !== safety.safety_mode ||
      previousSafety.risk_flag !== safety.risk_flag ||
      previousSafety.fallback_level !== safety.fallback_level
    ) {
      this.recordEvent(
        sessionId,
        "safety_mode_changed",
        {
          previous_mode: previousSafety.safety_mode,
          next_mode: safety.safety_mode,
          risk_flag: safety.risk_flag,
          fallback_level: safety.fallback_level
        },
        "safety_guard",
        safety.confidence,
        turnId,
        this.sessions.getTurn(sessionId, turnId)?.traceId
      );
    }

    const enteredFallback = safety.fallback_level !== "level_0";
    let recoveryPromptFragment: string | undefined;
    if (enteredFallback) {
      this.metrics.markFallbackCondition(sessionId, turnId, Date.now());
      this.metrics.markFallbackEntered(sessionId, turnId, Date.now());
      this.transitionState(sessionId, "fallback", safety.reason === "normal" ? "safety_override" : safety.reason, {
        turn_id: turnId,
        intrusiveness_level: 0.05
      });
      this.recordEvent(
        sessionId,
        "duplex_fallback_entered",
        { fallback_level: safety.fallback_level, reason: safety.reason },
        "duplex_coordinator",
        0.92,
        turnId,
        this.sessions.getTurn(sessionId, turnId)?.traceId
      );
      this.recordEvent(
        sessionId,
        "avatar_runtime_degraded",
        { avatar_restriction_level: safety.avatar_restriction_level },
        "avatar_runtime",
        0.9,
        turnId,
        this.sessions.getTurn(sessionId, turnId)?.traceId
      );
    } else {
      // H1+M2: Single recovery context read — state transition + prompt extraction + delete
      const recoveryCtx = this.recoveryContexts.get(sessionId);
      if (recoveryCtx) {
        this.recoveryContexts.delete(sessionId);
        const currentState = this.stateMachine.getState(sessionId);
        if (currentState === "listening" || currentState === "silent_presence" || currentState === "thinking") {
          this.transitionState(sessionId, "recovering", "recovery_started", { turn_id: turnId });
          this.recordEvent(sessionId, "recovery_started", {
            interrupted_turn_id: recoveryCtx.interruptedTurnId,
            partial_text_len: recoveryCtx.assistantPartialText.length,
          }, "duplex_orchestrator", 0.93, turnId);
        }
        // recovering -> thinking
        this.transitionState(sessionId, "thinking", "recovery_completed", { turn_id: turnId, intrusiveness_level: 0.1 });
        recoveryPromptFragment = recoveryCtx.resumeHint;
      } else {
        this.transitionState(sessionId, "thinking", "speech_ended", { turn_id: turnId, intrusiveness_level: 0.1 });
      }
    }

    const outputMode = resolveOutputModeForSafety(this.sessions.snapshot(sessionId).safetyFallbackState);

    // H1: Retrieve memory context for LLM prompt injection (§10 §9)
    const memoryRetrieveStartedAt = Date.now();
    let memoryRetrieveCompletedAt = memoryRetrieveStartedAt;
    let memoryRetrieveErrorType: string | null = null;
    let memoryContext: MemoryContextForLLM;
    try {
      memoryContext = this.buildMemoryContext("default_user", sessionId, userText);
      memoryRetrieveCompletedAt = Date.now();
    } catch (error) {
      memoryRetrieveCompletedAt = Date.now();
      memoryRetrieveErrorType = memoryEvidenceErrorType(error);
      throw error;
    }

    const llmInput = {
      sessionId,
      turnId,
      userText,
      userStateVector: userStateVector ?? undefined,
      emotionHypothesis: emotionHypothesis ?? undefined,
      sessionSummary: this.sessions.snapshot(sessionId).sessionSummary,
      outputMode,
      memoryContext,
      recoveryPromptFragment,
    };

    const routingCtx = this.buildRoutingContext(sessionId, turnId, riskFlag, outputMode);
    const decision = this.modelRouter.decide(routingCtx);
    let activeLlm = this.resolveLlmForRole(decision.selectedRole);
    let activeRole: RoutedModelRole = decision.selectedRole;

    const traceId = this.sessions.getTurn(sessionId, turnId)?.traceId;
    this.routingEvents.emitDecisionMade(decision, routingCtx, traceId);

    if (decision.usedInertia && decision.debug) {
      this.routingEvents.emitInertiaApplied(
        decision,
        decision.debug.inertiaState.turnsRemaining + 1,
        decision.debug.inertiaState.turnsRemaining,
        traceId
      );
    }

    const responseTiming = createEmptyServerResponseTiming(transcript, {
      ...handoffTiming,
      runAssistantTurnStartedAt,
    });
    responseTiming.memoryWriteAttempted = memoryWriteAttempted;
    responseTiming.memoryWriteSucceeded = memoryWriteSucceeded;
    responseTiming.memoryWriteStatus = memoryWriteStatus;
    responseTiming.memoryWriteTypes = memoryWriteTypes.slice();
    responseTiming.memoryWriteCount = memoryWriteCount;
    responseTiming.memoryWriteErrorType = memoryWriteErrorType;
    if (memoryRetrieveErrorType) {
      responseTiming.memoryRetrieveAttempted = true;
      responseTiming.memoryRetrieveStartedAt = memoryRetrieveStartedAt;
      responseTiming.memoryRetrieveCompletedAt = memoryRetrieveCompletedAt;
      responseTiming.memoryRetrieveDurationMs = finiteDurationMs(memoryRetrieveStartedAt, memoryRetrieveCompletedAt);
      responseTiming.memoryRetrieveStatus = "failed";
      responseTiming.memoryRetrieveErrorType = memoryRetrieveErrorType;
    } else {
      applyMemoryContextEvidence(responseTiming, memoryContext, memoryRetrieveStartedAt, memoryRetrieveCompletedAt);
    }
    const attachResponseTimingToTurn = () => {
      const currentTurn = this.sessions.getTurn(sessionId, turnId);
      if (!currentTurn) return;
      this.sessions.updateTurnArtifacts(sessionId, turnId, {
        transcript: attachServerResponseTiming(currentTurn.transcript, responseTiming),
      });
    };

    this.maybeRequestPresenceMicroResponseAudibleLane(sessionId, turnId, traceId, responseTiming);

    let firstTokenSeen = false;
    let speakingStarted = false;
    let fallbackFromDelay = false;
    const fallbackDelayMs = Number(process.env.FALLBACK_DELAY_MS ?? 260);
    const fallbackTimer = setTimeout(() => {
      if (firstTokenSeen || !this.sessions.isActiveTurn(sessionId, turnId)) return;
      fallbackFromDelay = true;
      this.metrics.markFallbackCondition(sessionId, turnId, Date.now());
      this.metrics.markFallbackEntered(sessionId, turnId, Date.now());
      this.sessions.updateSafetyFallbackState(sessionId, {
        turn_id: turnId,
        safety_mode: this.sessions.snapshot(sessionId).safetyFallbackState.safety_mode,
        risk_flag: this.sessions.snapshot(sessionId).safetyFallbackState.risk_flag,
        duplex_permission: "reduced",
        fallback_level: "level_2",
        avatar_restriction_level: "minimal",
        reason: "cloud_delay"
      });
      this.transitionState(sessionId, "fallback", "cloud_delay", { turn_id: turnId, intrusiveness_level: 0.05 });
      this.recordEvent(
        sessionId,
        "duplex_fallback_entered",
        { fallback_level: "level_2", reason: "cloud_delay" },
        "duplex_coordinator",
        0.86,
        turnId,
        traceId
      );
      void this.tryPauseFill(sessionId, turnId, Date.now(), "cloud_delay");
    }, fallbackDelayMs);

    const streamWithLlm = async (llm: import("../providers/interfaces.js").StreamingLLMProvider) => {
      // DEC-072 / GAP-02-B: collect the cumulative-final responsePayload
      // inside the LLM for-await loop, then issue exactly ONE
      // `responsePipeline.streamSpeak(...)` after the loop terminates.
      // Every other per-chunk side effect (artifacts, summary,
      // firstTokenSeen, speakingStarted, avatar sync) stays inside the
      // loop byte-equivalent so the Presence Console / Unity still flip
      // to the "speaking" visual on the first LLM token.
      let finalPayload: ResponsePayload | undefined;
      const firstSpeakableEarlyTtsEnabled = isFirstSpeakableChunkEarlyTtsEnabled(process.env);
      if (firstSpeakableEarlyTtsEnabled) {
        responseTiming.firstSpeakableChunkDecision = "no_candidate";
        responseTiming.firstSpeakableChunkReason = "awaiting_complete_candidate";
      }
      let earlyTtsRequested = false;
      let earlyTtsText: string | null = null;
      let earlyTtsPromise: Promise<TtsSegmentStreamResult | null> | null = null;
      let earlyTtsError: unknown = null;
      const streamTtsSegment = async (
        ttsTurnId: string,
        text: string,
        kind: "early" | "continuation" | "final",
        assistantTextForTurn: string,
      ): Promise<TtsSegmentStreamResult> => {
        if (kind === "early") responseTiming.earlyTtsRequestStartedAt = Date.now();
        else if (kind === "continuation") responseTiming.continuationFirstSegmentRequestStartedAt = Date.now();
        else responseTiming.ttsRequestStartedAt = Date.now();
        let ttsChunkCount = 0;
        let previousTtsChunkAt: number | null = null;
        const ttsInterChunkDurationsMs: number[] = [];
        await this.responsePipeline.streamSpeak(sessionId, ttsTurnId, text, (ttsChunk, isFinal, timestamp) => {
          if (!this.sessions.isActiveTurn(sessionId, turnId)) return;
          const chunkTimestamp = finiteNumber(timestamp) ?? Date.now();
          const segmentIndex = ttsChunkCount;
          const segmentArtifact = readTtsStreamingSegmentArtifact(this.ttsProviderForDiagnostics, sessionId, ttsTurnId, segmentIndex);
          const previousSegmentArtifact = segmentIndex > 0
            ? readTtsStreamingSegmentArtifact(this.ttsProviderForDiagnostics, sessionId, ttsTurnId, segmentIndex - 1)
            : null;
          const isStreamingTerminalMarker = isFinal === true
            && ttsChunk.length === 0
            && segmentArtifact === null
            && previousSegmentArtifact !== null;
          const streamingSegment = isStreamingTerminalMarker ? null : buildStreamingSegmentPayload(
            sessionId,
            turnId,
            ttsTurnId,
            kind,
            segmentIndex,
            segmentArtifact,
          );
          if (!isStreamingTerminalMarker) {
            ttsChunkCount += 1;
            if (kind === "early") {
              if (responseTiming.earlyTtsFirstChunkStartedAt === null) {
                responseTiming.earlyTtsFirstChunkStartedAt = chunkTimestamp;
                responseTiming.earlyTtsFirstChunkCompletedAt = chunkTimestamp;
              }
            } else if (kind === "continuation") {
              if (responseTiming.continuationFirstSegmentFirstChunkStartedAt === null) {
                responseTiming.continuationFirstSegmentFirstChunkStartedAt = chunkTimestamp;
                responseTiming.continuationSegmentArtifactReadyMs = finiteDurationMs(
                  responseTiming.continuationFirstSegmentRequestStartedAt,
                  chunkTimestamp,
                );
              }
            } else if (responseTiming.ttsFirstChunkStartedAt === null) {
              responseTiming.ttsFirstChunkStartedAt = chunkTimestamp;
              responseTiming.ttsFirstChunkCompletedAt = chunkTimestamp;
            }
            if (previousTtsChunkAt !== null) {
              const interChunk = finiteDurationMs(previousTtsChunkAt, chunkTimestamp);
              if (interChunk !== null) ttsInterChunkDurationsMs.push(interChunk);
            }
            previousTtsChunkAt = chunkTimestamp;
            this.syncClock.markAnchor(sessionId, turnId, "tts_first_chunk");
            this.metrics.markTtsFirstChunk(sessionId, turnId, timestamp);
            this.metrics.emit(sessionId, turnId);
          }
          this.sessions.updateSpeechPlaybackState(sessionId, {
            turn_id: ttsTurnId,
            state: isFinal ? "ended" : "playing",
            playback_id: `${ttsTurnId}-playback`,
            elapsed_ms: Math.max(0, timestamp - (this.sessions.getTurn(sessionId, turnId)?.startedAt ?? timestamp)),
            interruptible: true,
            stop_reason: isFinal ? "completed" : undefined
          });
          this.sessions.appendAssistantText(sessionId, turnId, assistantTextForTurn);
          this.send({
            type: "tts_chunk",
            sessionId,
            seq: this.sessions.nextSeq(sessionId),
            timestamp,
            payload: {
              turnId: ttsTurnId,
              text: ttsChunk,
              isFinal,
              playbackState: this.sessions.snapshot(sessionId).speechPlaybackState,
              ...(streamingSegment ? { streamingSegment } : {})
            }
          });
          this.syncAvatar(sessionId);
        });
        if (kind === "early") {
          responseTiming.earlyTtsRequestEndedAt = responseTiming.earlyTtsRequestEndedAt ?? Date.now();
          responseTiming.earlyTtsServerCompleted = true;
          responseTiming.earlyTtsChunkEmitted = ttsChunkCount > 0;
          responseTiming.earlyTtsPlaybackTruthStatus = "playback_truth_missing";
        } else if (kind === "continuation") {
          responseTiming.continuationFirstSegmentRequestEndedAt = responseTiming.continuationFirstSegmentRequestEndedAt ?? Date.now();
          responseTiming.continuationSegmentArtifactReadyMs = responseTiming.continuationSegmentArtifactReadyMs ?? finiteDurationMs(
            responseTiming.continuationFirstSegmentRequestStartedAt,
            responseTiming.continuationFirstSegmentFirstChunkStartedAt ?? responseTiming.continuationFirstSegmentRequestEndedAt,
          );
        } else {
          responseTiming.ttsRequestEndedAt = responseTiming.ttsRequestEndedAt ?? Date.now();
        }
        return { chunkCount: ttsChunkCount, interChunkDurationsMs: ttsInterChunkDurationsMs };
      };
      applyLlmProviderIdentity(responseTiming, llm, activeRole);
      responseTiming.llmRequestStartedAt = Date.now();
      for await (const chunk of this.responsePipeline.streamReplyWith(llm, llmInput)) {
        const chunkObservedAt = Date.now();
        if (!this.sessions.isActiveTurn(sessionId, turnId)) return;
        if (responseTiming.llmFirstTokenAt === null) responseTiming.llmFirstTokenAt = chunkObservedAt;
        const avatarControlPacket = buildAvatarControlPacket({
          sessionId,
          turnId,
          avatarIntent: chunk.avatarIntent,
          text: chunk.responsePayload.text,
          safety: this.sessions.snapshot(sessionId).safetyFallbackState
        });
        const currentTurn = this.sessions.getTurn(sessionId, turnId);
        this.sessions.updateTurnArtifacts(sessionId, turnId, {
          strategyPlan: chunk.strategyPlan,
          responsePayload: chunk.responsePayload,
          avatarIntent: chunk.avatarIntent,
          avatarControlPacket,
          transcript: currentTurn && isChunkTranscriptWorthReplacingTurnTranscript(currentTurn.transcript, chunk.transcript)
            ? normalizeTranscriptForTurnFinal(chunk.transcript)
            : currentTurn?.transcript ?? transcript
        });
        this.sessions.updateSessionSummary(sessionId, {
          summary_text: chunk.avatarIntent.notes,
          active_topics: this.sessions.snapshot(sessionId).sessionSummary.active_topics,
          pending_threads: this.sessions.snapshot(sessionId).sessionSummary.pending_threads
        });
        if (!firstTokenSeen) {
          clearTimeout(fallbackTimer);
          this.syncClock.markAnchor(sessionId, turnId, "llm_first_delta");
          this.metrics.markFirstToken(sessionId, turnId, Date.now());
          this.metrics.emit(sessionId, turnId);
          firstTokenSeen = true;
        }

        if (!speakingStarted) {
          let safetyBehavior = resolveSafetyBehavior(this.sessions.snapshot(sessionId).safetyFallbackState);
          const deescBehavior = this.deescalation.getBehavior(sessionId);
          if (deescBehavior) safetyBehavior = applyDeescalationOverride(safetyBehavior, deescBehavior);
          const reason: DuplexReason = enteredFallback || fallbackFromDelay ? "recovery_from_fallback" : "generation_started";
          this.transitionState(sessionId, "speaking", reason, {
            turn_id: turnId,
            intrusiveness_level: Math.min(chunk.strategyPlan?.intrusiveness ?? 0.2, safetyBehavior.maxResponseIntrusiveness)
          });
          speakingStarted = true;
          this.sessions.updateSpeechPlaybackState(sessionId, {
            turn_id: turnId,
            state: "starting",
            playback_id: `${turnId}-playback`,
            elapsed_ms: 0,
            interruptible: true,
            stop_reason: undefined
          });
          this.recordEvent(sessionId, "speaking_started", { response_id: chunk.responsePayload.response_id }, "tts_orchestrator", 0.94, turnId, traceId);
          this.syncAvatar(sessionId);
        }

        if (firstSpeakableEarlyTtsEnabled && !earlyTtsRequested) {
          const presenceTiming = responseTiming as ServerResponseTiming & PresenceMicroResponseTimingContext;
          const candidate = detectFirstSpeakableChunkCandidate({
            accumulatedText: chunk.responsePayload.text,
            emittedAlready: earlyTtsRequested,
            presenceAlreadyPlayed: presenceWasPlayedFromTiming(presenceTiming),
          });
          if (candidate.decision === "rejected_unsafe") {
            responseTiming.firstSpeakableChunkDecision = candidate.decision;
            responseTiming.firstSpeakableChunkReason = candidate.reason;
            responseTiming.firstSpeakableChunkPolicyVersion = candidate.policyVersion;
            responseTiming.firstSpeakableChunkDetectedAt = responseTiming.firstSpeakableChunkDetectedAt ?? chunkObservedAt;
            responseTiming.firstSpeakableChunkRejectedClass = candidate.rejectedClass;
            responseTiming.earlyTtsSuppressedReason = candidate.reason;
            responseTiming.earlyTtsBeforeFinalPayload = false;
          } else if (candidate.decision === "candidate_ready" && candidate.candidateText) {
            responseTiming.firstSpeakableChunkDetectedAt = responseTiming.firstSpeakableChunkDetectedAt ?? chunkObservedAt;
            const verifiedAt = Date.now();
            const verified = verifyFirstSpeakableChunkForEarlyTts({
              candidateText: candidate.candidateText,
              linkedTurnId: turnId,
              transcriptText: transcript.text_final || transcript.text_partial,
              presenceTiming,
              nowMs: verifiedAt,
            });
            responseTiming.firstSpeakableChunkVerifiedAt = verifiedAt;
            responseTiming.firstSpeakableChunkReason = verified.accepted ? candidate.reason : verified.reason;
            responseTiming.firstSpeakableChunkRejectedClass = verified.rejectedClass;
            responseTiming.firstSpeakableChunkTransformClass = verified.transformClass;
            responseTiming.earlyTtsTextClass = verified.textClass;
            if (verified.accepted && verified.text) {
              const earlyTtsTurnId = `${turnId}:early:0`;
              earlyTtsRequested = true;
              earlyTtsText = verified.text;
              responseTiming.firstSpeakableChunkDecision = "early_tts_requested";
              responseTiming.firstSpeakableChunkPolicyVersion = candidate.policyVersion;
              responseTiming.firstSpeakableChunkTextCharLength = verified.text.length;
              responseTiming.earlyTtsSegmentId = earlyTtsTurnId;
              responseTiming.earlyTtsBeforeFinalPayload = responseTiming.llmRequestEndedAt === null;
              earlyTtsPromise = streamTtsSegment(earlyTtsTurnId, verified.text, "early", verified.text)
                .catch((error: unknown) => {
                  earlyTtsError = error;
                  return null;
                });
            } else {
              responseTiming.firstSpeakableChunkDecision = "rejected_unsafe";
              responseTiming.earlyTtsSuppressedReason = verified.reason;
              responseTiming.earlyTtsBeforeFinalPayload = false;
            }
          }
        }

        finalPayload = chunk.responsePayload as ResponsePayload;
      }
      responseTiming.llmRequestEndedAt = Date.now();
      applyProviderMemoryFallback(responseTiming, llm);
      applyLlmCompletionDiagnostics(responseTiming, readLlmProviderCompletionDiagnostics(llm, sessionId, turnId));
      responseTiming.assistantTextReadyAt = responseTiming.llmRequestEndedAt;
      responseTiming.assistantTextLength = finalPayload?.text.length ?? 0;
      responseTiming.assistantTextPreview = previewResponseText(finalPayload?.text ?? "");
      applyLlmOutputDiagnostics(responseTiming, finalPayload?.text ?? "");

      // DEC-072 / GAP-02-B remains the default path: a single final
      // streamSpeak per turn. DEC-150 may add one gated early segment
      // with a derived turn id before this final handoff.
      if (!finalPayload) return;
      if (!this.sessions.isActiveTurn(sessionId, turnId)) return;
      const presenceTiming = responseTiming as ServerResponseTiming & PresenceMicroResponseTimingContext;
      const dedupedMainResponse = deduplicatePresenceMainResponseOpening({
        mainResponseText: finalPayload.text,
        presenceMicroResponseDecision: presenceTiming.presenceMicroResponseDecision,
        presenceMicroResponseTruthStatus: presenceTiming.presenceMicroResponseTruthStatus,
        presenceMicroResponseAssetId: presenceTiming.presenceMicroResponseAssetId,
        presenceMicroResponseLinkedTurnId: presenceTiming.presenceMicroResponseLinkedTurnId,
        nowMs: Date.now(),
      });
      const speakableTextSanitizerResult = sanitizeSpeakableTextInternalPhrases({
        text: dedupedMainResponse.text,
        linkedTurnId: turnId,
        nowMs: Date.now(),
      });
      const presenceContextGatingResult = applyPresenceContextRejectedStrategyGate({
        text: speakableTextSanitizerResult.text,
        rejectedStrategyClass: detectPresenceContextRejectedStrategyClass(transcript.text_final || transcript.text_partial),
        linkedTurnId: turnId,
        nowMs: Date.now(),
      });
      const speakableOutputContractResult = applySpeakableOutputContract({
        text: presenceContextGatingResult.text,
        linkedTurnId: turnId,
        linkedPresenceAssetId: presenceTiming.presenceMicroResponseAssetId,
        presenceWasPlayed: presenceTiming.presenceMicroResponseDecision === "playback_requested" ||
          presenceTiming.presenceMicroResponseTruthStatus === "playback_requested_not_yet_observed" ||
          presenceTiming.presenceMicroResponseTruthStatus === "playback_attempted" ||
          presenceTiming.presenceMicroResponseTruthStatus === "playback_started" ||
          presenceTiming.presenceMicroResponseTruthStatus === "played_truthful",
        nowMs: Date.now(),
      });
      const longFormNarrativeHandoffMode = detectLongFormNarrativeHandoffMode({
        userText: transcript.text_final || transcript.text_partial,
        assistantText: speakableOutputContractResult.speakableText,
      });
      const longFormNarrativeHandoffRuntimeResult = evaluateLongFormNarrativeHandoffRuntimeGate({
        enabled: isLongFormNarrativeHandoffRuntimeEvalEnabled(),
        mode: longFormNarrativeHandoffMode,
        text: speakableOutputContractResult.speakableText,
      });
      const longFormNarrativeHandoffShapingResult = evaluateLongFormNarrativeHandoffShapingGate({
        enabled: isLongFormNarrativeHandoffShapingEnabled(),
        runtimeResult: longFormNarrativeHandoffRuntimeResult,
        text: speakableOutputContractResult.speakableText,
      });
      const longFormNarrativeDebugReviewResult = evaluateLongFormNarrativeHandoffDebugReviewSmoke({
        enabled: isLongFormNarrativeHandoffRewriteSmokeEnabled() && isLongFormNarrativeHandoffDebugReviewEnabled(),
        originalAssistantText: speakableOutputContractResult.speakableText,
        shapingResult: longFormNarrativeHandoffShapingResult,
      });
      applyLongFormNarrativeHandoffRuntimeMetadata(responseTiming, longFormNarrativeHandoffRuntimeResult);
      applyLongFormNarrativeHandoffShapingMetadata(responseTiming, longFormNarrativeHandoffShapingResult);
      applyLongFormNarrativeHandoffDebugReviewMetadata(responseTiming, longFormNarrativeDebugReviewResult);
      let ttsRequestText = speakableOutputContractResult.speakableText;
      const earlyTtsResult = earlyTtsPromise ? await earlyTtsPromise : null;
      if (earlyTtsError) {
        responseTiming.earlyTtsSuppressedReason = responseTiming.earlyTtsSuppressedReason ?? "early_tts_stream_failed";
      }
      responseTiming.earlyTtsServerCompleted = Boolean(earlyTtsPromise && earlyTtsResult && !earlyTtsError);
      responseTiming.earlyTtsChunkEmitted = Boolean(earlyTtsResult && earlyTtsResult.chunkCount > 0 && !earlyTtsError);
      if (earlyTtsText && responseTiming.earlyTtsPlaybackTruthStatus === "not_applicable") {
        responseTiming.earlyTtsPlaybackTruthStatus = "playback_truth_missing";
      }
      if (earlyTtsText && responseTiming.earlyTtsSegmentId && responseTiming.earlyTtsChunkEmitted) {
        responseTiming.earlyTtsPlaybackTruthKey = earlyTtsPlaybackTruthKey(sessionId, turnId, responseTiming.earlyTtsSegmentId);
        const truthWaitStartedAt = Date.now();
        const truth = await this.waitForEarlyTtsPlaybackTruth(sessionId, turnId, responseTiming.earlyTtsSegmentId);
        responseTiming.earlyTtsPlaybackTruthWaitMs = Math.max(0, Date.now() - truthWaitStartedAt);
        responseTiming.earlyTtsPlaybackTruthReceived = Boolean(truth);
        responseTiming.earlyTtsPlaybackTruthMatched = Boolean(truth);
        responseTiming.earlyTtsPlaybackTruthServerReceived = Boolean(truth);
        responseTiming.earlyTtsPlaybackTruthServerMatched = Boolean(truth);
        responseTiming.earlyTtsPlaybackTruthWaitResult = truth ? "matched" : "timeout";
        if (truth) {
          responseTiming.earlyTtsPlaybackTruthKey = truth.key;
          responseTiming.earlyTtsPlaybackTruthStatus = truth.status;
          responseTiming.earlyTtsPlaybackReadyAt = truth.readyAt;
          responseTiming.earlyTtsPlaybackStartedAt = truth.startedAt;
          responseTiming.earlyTtsPlaybackEndedAt = truth.endedAt;
          responseTiming.earlyTtsPlayedTextCharLength = earlyTtsText.length;
          responseTiming.earlyTtsPlayedTextLengthClass = classifySpeakableTextLength(earlyTtsText);
        }
      } else if (earlyTtsText) {
        responseTiming.earlyTtsPlaybackTruthWaitResult = "not_waited";
      }
      const preReconciliationTtsRequestText = ttsRequestText;
      responseTiming.finalTtsPreReconciliationTextCharLength = preReconciliationTtsRequestText.length;
      const reconciliation = reconcileFinalTtsAfterEarlyPlaybackTruth({
        finalText: ttsRequestText,
        earlyText: earlyTtsText,
        earlyTtsServerCompleted: responseTiming.earlyTtsServerCompleted,
        earlyTtsChunkEmitted: responseTiming.earlyTtsChunkEmitted,
        earlyTtsPlaybackTruthStatus: responseTiming.earlyTtsPlaybackTruthStatus,
        earlyTtsError: Boolean(earlyTtsError),
      });
      ttsRequestText = reconciliation.text;
      responseTiming.earlyTtsReconciliationStatus = reconciliation.decision;
      responseTiming.finalTtsReconciliationDecision = reconciliation.decision;
      responseTiming.finalTtsReconciliationReason = reconciliation.reason;
      responseTiming.finalTtsContinuationHandoffDecision = reconciliation.decision;
      responseTiming.finalTtsContinuationHandoffReason = reconciliation.reason;
      responseTiming.finalTtsPrefixRemovalAllowed = reconciliation.prefixRemovalAllowed;
      responseTiming.finalTtsDuplicateType = reconciliation.duplicateType;
      responseTiming.finalTtsContinuationMode = reconciliation.continuationMode;
      responseTiming.finalTtsContinuationTextGenerated = Boolean(ttsRequestText);
      responseTiming.finalTtsSkippedBecauseEarlyCoveredFullFinal = reconciliation.continuationMode === "skipped_noop";
      responseTiming.finalTtsPostReconciliationTextCharLength = ttsRequestText.length;
      responseTiming.finalTtsPrefixRemovalApplied = reconciliation.decision === "prefix_removed_from_final_tts" ||
        reconciliation.decision === "final_tts_suppressed_empty_after_prefix";
      responseTiming.finalTtsPrefixRemovalReason = reconciliation.reason;
      responseTiming.finalTtsPrefixDuplicateRisk = Boolean(
        earlyTtsText &&
        responseTiming.earlyTtsChunkEmitted &&
        !responseTiming.finalTtsPrefixRemovalApplied &&
        preReconciliationTtsRequestText.startsWith(earlyTtsText),
      );
      applyPresenceMainSemanticDedupMetadata(responseTiming, dedupedMainResponse.metadata);
      applySpeakableTextSanitizerMetadata(responseTiming, speakableTextSanitizerResult.metadata);
      applyPresenceContextGatingMetadata(responseTiming, presenceContextGatingResult.metadata);
      applySpeakableOutputContractMetadata(responseTiming, speakableOutputContractResult.metadata);
      const assistantTextForTurn = reconciliation.prefixRemovalAllowed && earlyTtsText ? `${earlyTtsText}${ttsRequestText}` : ttsRequestText;
      if (ttsRequestText && reconciliation.continuationMode === "continuation_only") {
        const continuationPlan = planContinuationFirstSegment({ continuationText: ttsRequestText });
        responseTiming.continuationGapReductionDecision = continuationPlan.decision;
        responseTiming.continuationGapReductionReason = continuationPlan.reason;
        responseTiming.continuationFirstSegmentTextLengthClass = continuationPlan.firstSegmentTextLengthClass;
        responseTiming.continuationRemainderTextLengthClass = continuationPlan.remainderTextLengthClass;
        responseTiming.continuationMainRemainderSkippedOrNoop = !continuationPlan.remainderText;
        if (continuationPlan.decision === "continuation_first_segment_requested" && continuationPlan.firstSegmentText) {
          const continuationTurnId = `${turnId}:continuation:0`;
          responseTiming.continuationFirstSegmentRequested = true;
          responseTiming.continuationFirstSegmentId = continuationTurnId;
          responseTiming.continuationFirstSegmentBeforeMainTts = true;
          await streamTtsSegment(continuationTurnId, continuationPlan.firstSegmentText, "continuation", assistantTextForTurn);
          responseTiming.earlyToContinuationSegmentGapMs = finiteDurationMs(
            responseTiming.earlyTtsPlaybackEndedAt,
            responseTiming.continuationFirstSegmentRequestStartedAt,
          );
          ttsRequestText = continuationPlan.remainderText;
          responseTiming.continuationMainRemainderSkippedOrNoop = !ttsRequestText;
        }
      }
      responseTiming.finalTtsRequestTextLengthClass = classifySpeakableTextLength(ttsRequestText);
      applyTtsHandoffDiagnostics(responseTiming, finalPayload.text, ttsRequestText, assistantTextForTurn);
      if (
        dedupedMainResponse.metadata.presenceMainSemanticDedupDecision === "applied" ||
        speakableTextSanitizerResult.metadata.speakableTextSanitizerDecision === "applied" ||
        presenceContextGatingResult.metadata.presenceMicroResponseContextGatingDecision === "applied" ||
        speakableOutputContractResult.changed ||
        reconciliation.decision === "prefix_removed_from_final_tts" ||
        reconciliation.decision === "final_tts_suppressed_empty_after_prefix"
      ) {
        responseTiming.llmToTtsTextChangeReason = "sanitized";
      }
      if (ttsRequestText) {
        const finalTtsResult = await streamTtsSegment(turnId, ttsRequestText, "final", assistantTextForTurn);
        responseTiming.earlyTtsPlaybackEndToFinalTtsRequestStartMs = finiteDurationMs(
          responseTiming.earlyTtsPlaybackEndedAt,
          responseTiming.ttsRequestStartedAt,
        );
        applyTtsSynthesisDiagnostics(
          responseTiming,
          readTtsSynthesisDiagnostics(this.ttsProviderForDiagnostics, sessionId, turnId),
        );
        responseTiming.ttsRequestEndedAt = responseTiming.ttsRequestEndedAt ?? Date.now();
        responseTiming.ttsChunkCount = responseTiming.ttsChunkCount ?? finalTtsResult.chunkCount;
        responseTiming.ttsChunkDurationsMs = responseTiming.ttsChunkDurationsMs ?? summarizeDurations(finalTtsResult.interChunkDurationsMs);
      }
    };

    // DEC-073 / GAP-02-C: the inner try/catch/finally below preserves
    // the escalation→primary recovery behaviour byte-equivalent. The
    // outer try/catch wrapping it converts any terminal rejection
    // (e.g., a primary-path mid-turn TTS adapter throw) into a clean
    // failure finalisation sequence, so `runAssistantTurn` always
    // resolves instead of producing an orphan unhandled rejection at
    // the two `void this.runAssistantTurn(...)` call sites
    // (injectTextTurn / handleTurnActions:transcript_final).
    try {
      try {
        await streamWithLlm(activeLlm);
      } catch (escalationErr) {
        if (activeRole !== "primary_dialogue" && !firstTokenSeen) {
          this.routingEvents.emitFallback(
            decision,
            decision.selectedProviderId,
            "primary_dialogue",
            `default-primary_dialogue`,
            "provider_down",
            ["escalation_provider_down", "fallback_primary"],
            traceId
          );

          activeRole = "primary_dialogue";
          activeLlm = this.primaryLlm;

          await streamWithLlm(activeLlm);
        } else {
          throw escalationErr;
        }
      } finally {
        clearTimeout(fallbackTimer);
      }
    } catch (_turnErr) {
      // DEC-073 / GAP-02-C failure finalisation: reuse-only of existing
      // enums in `src/types.ts` (TurnStatus="failed" /
      // SpeechPlaybackState.state="error" / StopReason="playback_error" /
      // DuplexReason="error") and the existing ServerMessage.turn_finished
      // envelope shape (payload.status: TurnStatus already accepts
      // "failed"). Zero protocol change. Memory write and snapshot
      // capture are intentionally skipped — a failed turn never spoke
      // its reply, so writing partial text would pollute downstream
      // surfacing and replay.
      if (this.sessions.isActiveTurn(sessionId, turnId)) {
        attachResponseTimingToTurn();
        const failedTurn = this.sessions.finishTurn(sessionId, turnId, "failed", Date.now());
        this.duplexPolicy.clearTurn(sessionId, turnId);
        this.sessions.updateSpeechPlaybackState(sessionId, {
          turn_id: turnId,
          state: "error",
          playback_id: `${turnId}-playback`,
          elapsed_ms: Math.max(0, Date.now() - (failedTurn?.startedAt ?? Date.now())),
          interruptible: true,
          stop_reason: "playback_error"
        });
        this.recordEvent(sessionId, "speaking_stopped", { reason: "playback_error" }, "tts_orchestrator", 0.96, turnId, traceId);
        this.recordEvent(sessionId, "turn_finished", { status: "failed" }, "duplex_orchestrator", 0.96, turnId, traceId);
        this.send({
          type: "turn_finished",
          sessionId,
          seq: this.sessions.nextSeq(sessionId),
          timestamp: Date.now(),
          payload: {
            turnId,
            status: "failed",
            assistantText: failedTurn?.assistantText ?? "",
            transcript: failedTurn?.transcript ?? transcript,
            responsePayload: failedTurn?.responsePayload
          }
        });
        this.transitionState(sessionId, "listening", "error", { intrusiveness_level: 0.1 });
        this.syncClock.finalizeTurn(sessionId, turnId);
        this.syncClock.removeTurn(sessionId, turnId);
      }
      return;
    }

    if (!this.sessions.isActiveTurn(sessionId, turnId)) return;
    attachResponseTimingToTurn();
    const turn = this.sessions.finishTurn(sessionId, turnId, "completed", Date.now());
    this.duplexPolicy.clearTurn(sessionId, turnId);
    this.sessions.updateSpeechPlaybackState(sessionId, {
      turn_id: turnId,
      state: "ended",
      playback_id: `${turnId}-playback`,
      elapsed_ms: Math.max(0, Date.now() - (turn?.startedAt ?? Date.now())),
      interruptible: true,
      stop_reason: "completed"
    });
    this.recordEvent(sessionId, "speaking_stopped", { reason: "completed" }, "tts_orchestrator", 0.96, turnId, traceId);
    if (enteredFallback || fallbackFromDelay) {
      this.recordEvent(
        sessionId,
        "duplex_fallback_exited",
        { reason: enteredFallback ? safety.reason : "cloud_delay" },
        "duplex_coordinator",
        0.88,
        turnId,
        traceId
      );
      this.sessions.updateSafetyFallbackState(sessionId, {
        turn_id: turnId,
        duplex_permission: safety.duplex_permission,
        fallback_level: enteredFallback ? safety.fallback_level : "level_0",
        avatar_restriction_level: enteredFallback ? safety.avatar_restriction_level : "full"
      });
    }
    this.recordEvent(sessionId, "turn_finished", { status: "completed" }, "duplex_orchestrator", 0.96, turnId, traceId);
    this.send({
      type: "turn_finished",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp: Date.now(),
      payload: {
        turnId,
        status: "completed",
        assistantText: turn?.assistantText ?? "",
        transcript: turn?.transcript ?? transcript,
        responsePayload: turn?.responsePayload
      }
    });
    this.transitionState(sessionId, "listening", "reply_finished", { intrusiveness_level: 0.1 });

    // SyncClock: finalize turn timing
    this.syncClock.finalizeTurn(sessionId, turnId);
    this.syncClock.removeTurn(sessionId, turnId);

    this.maybeRunMicroResponseRuntimeLiveHook(sessionId, turnId, "turn_finished");

    // Memory: write assistant response to working memory
    if (turn?.assistantText) {
      this.memoryManager.writeWorking("default_user", sessionId, {
        layer: "working",
        content: turn.assistantText,
        summary: turn.assistantText.slice(0, 100),
        source: "joi_inference",
        confidence: 0.95,
        sensitivity: "low",
        tags: [],
      });
    }

    // Snapshot Recovery: capture periodic snapshot
    this.snapshotRecovery.captureSnapshot(
      this.sessions.snapshot(sessionId),
      this.emotionMachine.getSnapshot(sessionId)
    );

    this.syncAvatar(sessionId);
    this.sendDebugSnapshot(sessionId);

    // S1: Enter silent presence after turn ends — transition through state machine
    this.silentPresence.enterSilence(sessionId);
    const currentState = this.stateMachine.getState(sessionId);
    if (currentState === "listening") {
      this.transitionState(sessionId, "silent_presence", "silence_entered", {});
    }
  }

  /**
   * S4: Candidate phase handler — TTS volume reduction + Avatar yield prep.
   * Called by InterruptionManager when VAD detects potential barge-in (Phase 1).
   */
  private handleInterruptCandidate(sessionId: string, turnId: string, snap: InterruptionSnapshot): void {
    const traceId = this.sessions.getTurn(sessionId, turnId)?.traceId;
    this.recordEvent(sessionId, "interrupt_candidate_received", {
      turnId,
      ttsVolumeMultiplier: snap.ttsVolumeMultiplier,
      avatarYieldReady: snap.avatarYieldReady,
    }, "duplex_orchestrator", 0.92, turnId, traceId);

    // M1: Transition speaking -> speaking_yielding during candidate phase
    this.transitionState(sessionId, "speaking_yielding", "interrupt_candidate_detected", { turn_id: turnId });

    // Avatar yield prep
    this.syncAvatar(sessionId);
  }

  /**
   * M1: Cancel handler — user stopped speaking during candidate window.
   * Transitions speaking_yielding -> speaking.
   */
  private handleInterruptCancelled(sessionId: string): void {
    const currentState = this.stateMachine.getState(sessionId);
    if (currentState === "speaking_yielding") {
      this.transitionState(sessionId, "speaking", "interrupt_candidate_cancelled", {});
      this.syncAvatar(sessionId);
    }
  }

  /**
   * H2: Map SyncClock cover action events to Avatar localFeedback overrides.
   * This closes the "fire-and-forget" gap — cover actions now reach the Avatar.
   */
  private handleCoverAction(sessionId: string, payload: Record<string, unknown>): void {
    const actionType = payload.action_type as string | undefined;
    if (!actionType) return;

    // Map cover action types to Avatar localFeedback fields
    const feedbackMap: Record<string, { avatar_response: string; gaze_shift?: string }> = {
      thinking_pose: { avatar_response: "listen_hold", gaze_shift: "listening_focus" },
      gaze_shift: { avatar_response: "soft_nod", gaze_shift: "soft_follow" },
      breathing_deepen: { avatar_response: "gentle_reset", gaze_shift: "neutral_hold" },
      gentle_nod: { avatar_response: "soft_nod", gaze_shift: "listening_focus" },
    };

    const feedback = feedbackMap[actionType];
    if (!feedback) return;

    const localFeedback = {
      schema_version: "1.0" as const,
      timestamp_ms: Date.now(),
      confidence: 0.85,
      session_id: sessionId,
      trigger: "cover_action" as const,
      avatar_response: feedback.avatar_response,
      gaze_shift: feedback.gaze_shift ?? "soft_follow",
      intensity: 0.6,
      expiry_ms: 800,
    };

    this.syncAvatar(sessionId, localFeedback as never);
  }

  /**
   * H1: Two-phase interrupt commit handler.
   * Transitions: speaking -> interrupted -> (next turn) recovering -> listening/speaking.
   * S5: Captures recovery context via InterruptionManager + SnapshotRecovery.
   */
  private handleInterrupt(sessionId: string, turnId: string, timestamp: number): void {
    const traceId = this.sessions.getTurn(sessionId, turnId)?.traceId;
    this.metrics.markInterruptDetected(sessionId, turnId, timestamp);
    this.recordEvent(sessionId, "barge_in_detected", { interrupted_turn_id: turnId }, "vad_turn_detector", 0.96, turnId, traceId);

    // Abort pipeline
    this.responsePipeline.abort(sessionId, turnId);
    this.sessions.updateSpeechPlaybackState(sessionId, {
      turn_id: turnId,
      state: "interrupted",
      playback_id: `${turnId}-playback`,
      elapsed_ms: 0,
      interruptible: true,
      stop_reason: "user_barge_in"
    });

    // M1: Transition to `interrupted` state (from speaking or speaking_yielding)
    this.transitionState(sessionId, "interrupted", "interrupt_committed", { turn_id: turnId, intrusiveness_level: 0.05 });

    this.send({
      type: "stop_playback",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp,
      payload: { turnId, reason: "user_barge_in" }
    });

    // S5: Capture recovery context before finishing the turn
    const turn = this.sessions.getTurn(sessionId, turnId);
    const assistantPartialText = turn?.assistantText ?? "";
    const emotionState = this.emotionMachine.getState(sessionId) ?? "neutral";

    // Use InterruptionManager to capture structured context
    this.interruptionManager.captureContext(
      sessionId,
      assistantPartialText,
      "", // userBargeInText will be filled by next ASR result
      emotionState,
      this.sessions.snapshot(sessionId).turns.length
    );

    // S5: Save recovery context for next turn injection
    const resumePrompt = this.interruptionManager.buildResumePrompt(sessionId);
    if (resumePrompt) {
      this.recoveryContexts.set(sessionId, {
        interruptedTurnId: turnId,
        assistantPartialText,
        resumeHint: resumePrompt,
        interruptedAt: timestamp,
      });
    }

    // S5: Also capture snapshot for WebSocket recovery
    this.snapshotRecovery.captureSnapshot(this.sessions.snapshot(sessionId));

    this.metrics.markInterruptHandled(sessionId, turnId, Date.now());
    this.metrics.emit(sessionId, turnId);

    const finishedTurn = this.sessions.finishTurn(sessionId, turnId, "interrupted", Date.now());
    this.duplexPolicy.clearTurn(sessionId, turnId);
    this.recordEvent(sessionId, "turn_finished", {
      status: "interrupted",
      recovery_context_saved: !!resumePrompt,
    }, "duplex_orchestrator", 0.95, turnId, traceId);

    this.send({
      type: "turn_finished",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp: Date.now(),
      payload: {
        turnId,
        status: "interrupted",
        assistantText: finishedTurn?.assistantText ?? "",
        transcript: finishedTurn?.transcript ?? this.sessions.snapshot(sessionId).turns.at(-1)?.transcript!,
        responsePayload: finishedTurn?.responsePayload
      }
    });

    // H1: Transition from interrupted -> listening (ready for next user input)
    this.transitionState(sessionId, "listening", "user_barge_in", { turn_id: turnId });

    this.syncAvatar(sessionId);
    this.sendDebugSnapshot(sessionId);
  }

  private async tryBackchannel(sessionId: string, turnId: string, timestamp: number): Promise<void> {
    const session = this.sessions.snapshot(sessionId);
    const preset = PHASE1_PRESETS[session.mode];
    if (!preset.duplex.backchannelEnabled) return;
    if (!this.sessions.isActiveTurn(sessionId, turnId)) return;
    const policyDecision = this.duplexPolicy.evaluate({ kind: "backchannel", session, turnId, timestamp });
    if (!policyDecision.allow) {
      this.recordEvent(sessionId, "backchannel_suppressed", { reason: policyDecision.reason }, "duplex_coordinator", 0.88, turnId, this.sessions.getTurn(sessionId, turnId)?.traceId);
      return;
    }
    if (shouldSuppressBackchannel(session.safetyFallbackState)) {
      this.recordEvent(sessionId, "backchannel_suppressed", { reason: session.safetyFallbackState.risk_flag }, "duplex_coordinator", 0.88, turnId, this.sessions.getTurn(sessionId, turnId)?.traceId);
      return;
    }

    this.duplexPolicy.noteTriggered(sessionId, turnId, "backchannel", timestamp);
    this.metrics.markBackchannelTriggered(sessionId, turnId, timestamp);
    this.transitionState(sessionId, "backchannel", "short_pause", {
      turn_id: turnId,
      intrusiveness_level: preset.duplex.intrusivenessBase
    });
    this.recordEvent(sessionId, "backchannel_triggered", { text: "嗯。" }, "duplex_coordinator", 0.87, turnId, this.sessions.getTurn(sessionId, turnId)?.traceId);
    this.sessions.updateSpeechPlaybackState(sessionId, {
      turn_id: turnId,
      state: "playing",
      playback_id: `${turnId}-backchannel`,
      elapsed_ms: 0,
      interruptible: true
    });
    this.send({
      type: "tts_chunk",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp,
      payload: {
        turnId,
        text: "嗯。",
        isFinal: true,
        playbackState: this.sessions.snapshot(sessionId).speechPlaybackState
      }
    });
    this.syncAvatar(sessionId, buildLocalFeedback({ sessionId, turnId, trigger: "short_pause", intensity: 0.22 }));
    this.sessions.updateSpeechPlaybackState(sessionId, {
      turn_id: turnId,
      state: "ended",
      playback_id: `${turnId}-backchannel`,
      elapsed_ms: 80,
      interruptible: true,
      stop_reason: "completed"
    });
    this.transitionState(sessionId, "listening", "recovery_from_fallback", { turn_id: turnId, intrusiveness_level: 0.12 });
    this.sendDebugSnapshot(sessionId);
  }

  private async tryPauseFill(
    sessionId: string,
    turnId: string,
    timestamp: number,
    reason: DuplexReason
  ): Promise<void> {
    const session = this.sessions.snapshot(sessionId);
    const preset = PHASE1_PRESETS[session.mode];
    if (!preset.duplex.pauseFillEnabled) return;
    if (!this.sessions.isActiveTurn(sessionId, turnId)) return;
    const policyDecision = this.duplexPolicy.evaluate({ kind: "pause_fill", session, turnId, timestamp });
    if (!policyDecision.allow || shouldSuppressPauseFill(session.safetyFallbackState)) {
      this.recordEvent(
        sessionId,
        "pause_fill_suppressed",
        { reason: !policyDecision.allow ? policyDecision.reason : session.safetyFallbackState.risk_flag },
        "duplex_coordinator",
        0.84,
        turnId,
        this.sessions.getTurn(sessionId, turnId)?.traceId
      );
      return;
    }
    this.duplexPolicy.noteTriggered(sessionId, turnId, "pause_fill", timestamp);
    this.metrics.markPauseFillTriggered(sessionId, turnId, timestamp);
    this.recordEvent(sessionId, "pause_fill_triggered", { text: "我在听。", reason }, "duplex_coordinator", 0.85, turnId, this.sessions.getTurn(sessionId, turnId)?.traceId);
    this.sessions.updateSpeechPlaybackState(sessionId, {
      turn_id: turnId,
      state: "playing",
      playback_id: `${turnId}-pausefill`,
      elapsed_ms: 0,
      interruptible: true
    });
    this.send({
      type: "tts_chunk",
      sessionId,
      seq: this.sessions.nextSeq(sessionId),
      timestamp,
      payload: {
        turnId,
        text: "我在听。",
        isFinal: true,
        playbackState: this.sessions.snapshot(sessionId).speechPlaybackState
      }
    });
    this.syncAvatar(sessionId, buildLocalFeedback({ sessionId, turnId, trigger: "long_pause", intensity: 0.18 }));
    this.sessions.updateSpeechPlaybackState(sessionId, {
      turn_id: turnId,
      state: "ended",
      playback_id: `${turnId}-pausefill`,
      elapsed_ms: 90,
      interruptible: true,
      stop_reason: "completed"
    });
    this.sendDebugSnapshot(sessionId);
  }

  private transitionState(
    sessionId: string,
    next: DuplexStateName,
    reason: DuplexReason,
    patch: Record<string, unknown> = {}
  ): boolean {
    try {
      const result = this.stateMachine.transition(sessionId, next, reason, patch as never);
      if (!result.changed) return false;
      this.send({
        type: "state_changed",
        sessionId,
        seq: this.sessions.nextSeq(sessionId),
        timestamp: result.snapshot.timestamp_ms,
        payload: { from: result.from, to: result.to, reason }
      });
      this.recordEvent(
        sessionId,
        "duplex_state_changed",
        { from: result.from, to: result.to, reason },
        "duplex_coordinator",
        result.snapshot.confidence,
        result.snapshot.turn_id,
        result.snapshot.turn_id ? this.sessions.getTurn(sessionId, result.snapshot.turn_id)?.traceId : undefined
      );
      this.syncAvatar(sessionId);
      // DEC-131 rule 10: duplex state changes are frame-cadence-coupled in
      // continuous mode — throttled lane. Turn-level paths (finish/interrupt/
      // backchannel/pause-fill completion) push their own unthrottled
      // snapshots immediately afterwards, so turn boundaries stay fresh.
      this.sendThrottledDebugSnapshot(sessionId, `duplex_state_changed:${reason}`);
      return true;
    } catch (error) {
      this.recordEvent(
        sessionId,
        "error",
        { message: error instanceof Error ? error.message : "unknown_error" },
        "duplex_state_machine",
        1
      );
      this.send({
        type: "error",
        sessionId,
        seq: this.sessions.nextSeq(sessionId),
        timestamp: Date.now(),
        payload: { message: error instanceof Error ? error.message : "unknown_error" }
      });
      return false;
    }
  }

  private recordEvent(
    sessionId: string,
    eventName: EnvelopeEventName,
    payload: Record<string, unknown>,
    producer: string,
    confidence: number,
    turnId?: string,
    traceId?: string
  ): EventEnvelope {
    const envelope: EventEnvelope = {
      event_name: eventName,
      schema_version: "1.1",
      timestamp_ms: Date.now(),
      clock_ms: performance.now(),
      session_id: sessionId,
      turn_id: turnId,
      trace_id: traceId ?? this.sessions.nextTraceId(sessionId, turnId),
      producer,
      confidence,
      payload
    };
    this.sessions.appendEvent(sessionId, envelope);
    this.bus.emit("envelope", envelope);
    return envelope;
  }

  private maybeRequestPresenceMicroResponseAudibleLane(
    sessionId: string,
    turnId: string,
    traceId: string | undefined,
    responseTiming: ServerResponseTiming,
  ): void {
    if (!isPresenceMicroResponseAudibleLaneEnabled(process.env)) return;
    const session = this.sessions.snapshot(sessionId);
    const playbackState = session.speechPlaybackState.state;
    const userSpeaking =
      session.userTurnState.state === "speech_active" ||
      session.userTurnState.is_user_likely_continuing === true;
    const runtimeState = this.presenceMicroResponseRuntimeStates.get(sessionId) ?? createInitialPresenceMicroResponseRuntimeState();
    const result = evaluatePresenceMicroResponseAudibleLane({
      env: process.env,
      sessionId,
      turnId,
      nowMs: Date.now(),
      providerDecision: createDefaultPresenceMicroResponseProviderDecision(turnId),
      runtimeState,
      noSelfTriggerReady: !userSpeaking && !isMicroResponsePlaybackActive(playbackState),
      interruptionCandidate: this.interruptionManager.getPhase(sessionId) !== "none",
      riskGatePassed: session.safetyFallbackState.safety_mode === "normal" && session.safetyFallbackState.risk_flag === "none",
    });

    this.presenceMicroResponseRuntimeStates.set(sessionId, result.nextState);
    Object.assign(responseTiming, result.decision);
    if (result.eventPayload) {
      this.recordEvent(
        sessionId,
        "presence_micro_action",
        result.eventPayload as unknown as Record<string, unknown>,
        "presence_micro_response_audible_lane",
        0.9,
        turnId,
        traceId,
      );
    }
  }

  private maybeRunMicroResponseRuntimeLiveHook(
    sessionId: string,
    turnId: string,
    sourceEvent: MicroResponseRuntimeLiveHookSourceEvent,
  ): void {
    if (!isMicroResponseRuntimeLiveHookRequiredGateChainEnabled()) return;
    const input = this.buildMicroResponseRuntimeLiveHookInput(sessionId, turnId, sourceEvent);
    if (!input) return;
    const resultSink = this.getMicroResponseRuntimeDryRunResultSink(sessionId);

    try {
      runMicroResponseRuntimeLiveHookCoordinator(input, { resultSink });
    } catch {
      // DEC-101: runtime hook failures must remain internal and must not
      // change turn completion, client messages, playback, or debug payloads.
    }
  }

  private buildMicroResponseRuntimeLiveHookInput(
    sessionId: string,
    turnId: string,
    sourceEvent: MicroResponseRuntimeLiveHookSourceEvent,
  ): MicroResponseRuntimeLiveHookInput | null {
    const turn = this.sessions.getTurn(sessionId, turnId);
    if (!turn) return null;

    const session = this.sessions.snapshot(sessionId);
    const playbackState = session.speechPlaybackState.state;
    const userSpeaking =
      session.userTurnState.state === "speech_active" ||
      session.userTurnState.is_user_likely_continuing === true;

    return {
      sessionId,
      turnId,
      source_event: sourceEvent,
      main_voice_state: microResponseMainVoiceStateFromPlayback(playbackState),
      playback_active: isMicroResponsePlaybackActive(playbackState),
      user_speaking: userSpeaking,
      user_speaking_confidence: userSpeaking ? Math.max(0, Math.min(1, session.userTurnState.confidence)) : 0,
      interruption_candidate: this.interruptionManager.getPhase(sessionId) !== "none",
      recent_micro_response_ids: [],
      recent_output_trace_summary: {
        source: "orchestrator_turn_completion",
        turn_status: turn.status,
        duplex_state: session.duplexState.state,
        playback_state: playbackState,
        safety_mode: session.safetyFallbackState.safety_mode,
        fallback_level: session.safetyFallbackState.fallback_level,
      },
      requested_category: "acknowledgement",
      safety_mode: microResponseSafetyModeFromSafetyState(session.safetyFallbackState),
      risk_flag: session.safetyFallbackState.risk_flag,
      created_at_ms: Date.now(),
    };
  }

  private getMicroResponseRuntimeDryRunResultSink(sessionId: string): MicroResponseRuntimeDryRunResultSink {
    const existing = this.microResponseRuntimeDryRunResultSinks.get(sessionId);
    if (existing) return existing;
    const created = createMicroResponseRuntimeDryRunResultSink();
    this.microResponseRuntimeDryRunResultSinks.set(sessionId, created);
    return created;
  }

  private buildRoutingContext(
    sessionId: string,
    turnId: string,
    riskFlag: RiskFlag,
    outputMode: string
  ): RoutingContext {
    const riskLevel = deriveRiskLevel(riskFlag);
    const deescSnap = this.deescalation.getSnapshot(sessionId);
    const mode = this.sessions.snapshot(sessionId).mode;
    const runProfile: RunProfile = mode === "demo" ? "demo" : mode === "dev" ? "developer" : "product";

    // S2: Extracted to routing/inferTurnType.ts
    const turnType = inferTurnType(outputMode, riskLevel);

    const cumulativeRisk = this.manipulationDetector.getCumulativeRisk(sessionId);
    const personaDriftRisk = cumulativeRisk.score > 0.6 ? "high" as const
      : cumulativeRisk.score > 0.3 ? "medium" as const : "low" as const;

    // H3: Real values from subsystems instead of hardcoded defaults
    const inertiaSnapshot = this.modelRouter.getInertiaSnapshot(sessionId);

    return {
      sessionId,
      turnId,
      runProfile,
      riskLevel,
      riskMode: deescSnap?.stage ?? "normal",
      turnType,
      personaDriftRisk,
      // H2: Real values from SyncClock + NetworkProbe instead of hardcoded defaults
      latencyBudgetRemainingMs: this.syncClock.getRemainingBudget(sessionId, turnId),
      // GAP-10 / DEC-055: GAP-10 wires dynamic memoryUseMode at the
      // MemoryManager surfacing-gate path. The RoutingContext slot below
      // is a typed contract field that no consumer in src/routing/**
      // currently reads (verified at HEAD b3d80e8), so leaving it
      // hard-coded here keeps routing behaviour invariant. Wiring this
      // slot is deferred to a future ticket that may touch src/routing/**
      // and therefore lies outside the DEC-055 allowlist.
      memoryUseMode: "normal",
      networkHealth: this.networkProbe.getHealth(sessionId),
      routingInertiaState: inertiaSnapshot,
    };
  }

  private resolveLlmForRole(role: RoutedModelRole): StreamingLLMProvider {
    switch (role) {
      case "escalation_dialogue": return this.escalationLlm;
      case "memory_utility": return this.utilityLlm;
      case "primary_dialogue":
      case "evaluation":
      default:
        return this.primaryLlm;
    }
  }

  /**
   * S3: Delegated to MemoryManager.retrieveForLLM (§10 §9).
   *
   * GAP-10: forward the live turn's `userText` (and routing-side risk
   * snapshot, where stably available) into MemoryManager so the GAP-10
   * `MemoryUseModeResolver` can decide per-record `memoryUseMode`. The
   * forwarded snapshot is INTERNAL to the in-process call boundary —
   * the orchestrator never serializes `memoryUseMode` itself onto any
   * `ServerMessage` / envelope event / WebSocket payload. Affect labels
   * and intensities are intentionally left undefined: the runtime does
   * not yet expose a centralized affect classifier (Doc 36 §5.2), and
   * the resolver falls back safely when those signals are missing.
   */
  private buildMemoryContext(
    userId: string,
    sessionId: string,
    userText: string,
  ): MemoryContextForLLM {
    const safety = this.sessions.snapshot(sessionId).safetyFallbackState;
    const riskMode = typeof safety === "string" ? safety : undefined;

    // DEC-061 / Doc 42 §5.B: flag-off path is byte-equivalent to today's
    // behaviour — only `currentUserText` + `riskMode` reach the resolver.
    // The resolver then drives GAP-10 `memoryUseMode` via its existing
    // raw `currentUserText` anchor scan (DEC-060 §5 fallback).
    if (!this.isLayer1ProductionWiringEnabled()) {
      return this.memoryManager.retrieveForLLM(userId, sessionId, {
        currentUserText: userText,
        riskMode,
      });
    }

    // DEC-061 / Doc 42 §5.C–D: flag-on path additively merges ONLY the
    // derived `safetyStateHint === "active"` signal into `runtimeContext`.
    // The helper-built `AffectiveSignalSnapshot` carries
    // `currentTextFragility="none"` and `fragileTextAnchorsHit=[]` internally
    // to satisfy the snapshot type contract (OQ-A Option 1), but those two
    // fields are EXPLICITLY DROPPED at merge time and never enter
    // `runtimeContext`. This preserves the GAP-10 raw `currentUserText`
    // anchor fallback path (DEC-060 §5): a future separate DEC is required
    // before the resolver may see derived `currentTextFragility`.
    const snapshot = this.buildLayer1HelperSnapshot(sessionId, riskMode);
    const derived = toMemoryUseModeAffectiveInputs(snapshot);
    return this.memoryManager.retrieveForLLM(userId, sessionId, {
      currentUserText: userText,
      riskMode,
      ...(derived.safetyStateHint === "active"
        ? { safetyStateHint: "active" as const }
        : {}),
    });
  }

  /**
   * DEC-061 / Doc 42 §5.A / OQ2: per-call feature-flag parse for the
   * Layer 1 → MemoryManager production wiring path. Only the literal
   * string `"true"` enables; every other value (unset / `"false"` /
   * `"FALSE"` / `"True"` / `"1"` / `""` / any other string) disables.
   * Parsed per-call (never cached on `this`, never cached in module scope)
   * so integration tests can toggle the flag inside a single Node process
   * via save/restore patterns identical to the GAP-09 `JOI_SURFACING_GATE_
   * ENABLED` test suite. This is the ONLY `process.env` read introduced
   * by DEC-061.
   */
  private isLayer1ProductionWiringEnabled(): boolean {
    return process.env[LAYER1_PRODUCTION_WIRING_FLAG_ENV] === "true";
  }

  /**
   * DEC-061 / Doc 42 §5.C / OQ3 / OQ-A: build the v1 helper-only
   * `AffectiveSignalSnapshot` consumed by the flag-on branch of
   * `buildMemoryContext`. Governance fields are locked at:
   *
   *   - `dataClass="D2"` — internal-only runtime metadata, process-local,
   *     GCed after the call returns. Doc 39 §15 D3–D6 readiness gates
   *     remain closed.
   *   - `sourceMode="runtime_heuristic"` — derived from orchestrator
   *     turn metadata only; the helper reads NO raw `userText`, performs
   *     NO DEC-060 12-anchor scan, ingests NO multimodal signal, calls
   *     NO LLM / TTS / ASR / vendor / external service.
   *   - `governanceMode="dev_only"` — no real-user telemetry, no
   *     training dataset (D6 does not exist).
   *   - `capabilities=V1_CAPABILITIES_DEFAULT` — every capability flag
   *     literal `false`, enforced by the builder.
   *
   * `currentTextFragility="none"` and `fragileTextAnchorsHit=[]` are
   * carried inside the snapshot to satisfy the `AffectiveSignalSnapshot`
   * type contract (OQ-A Option 1) but are EXPLICITLY DROPPED at the
   * `buildMemoryContext` merge step so the resolver continues to see
   * both fields as `=== undefined` and the raw `currentUserText` fallback
   * path stays available.
   *
   * `safetyStateHint` is set to `"active"` only when `riskMode` is in
   * the OQ-B-locked local set `{ "safety", "deescalation", "boundary" }`;
   * otherwise the field is omitted from the snapshot (and therefore
   * absent from the adapter output, and therefore not merged into
   * `runtimeContext`). The helper does NOT modify
   * `src/memory/memoryUseModeResolver.ts` and does NOT import any
   * resolver constant; the duplicated literal set above is the OQ-B
   * boundary.
   */
  private buildLayer1HelperSnapshot(
    sessionId: string,
    riskMode: string | undefined,
  ): AffectiveSignalSnapshot {
    const safetyHint =
      riskMode !== undefined && LAYER1_SAFETY_MODES.has(riskMode)
        ? ("active" as const)
        : undefined;

    return buildAffectiveSignalSnapshot({
      sourceMode: "runtime_heuristic",
      dataClass: "D2",
      governanceMode: "dev_only",
      currentTextFragility: "none",
      fragileTextAnchorsHit: [],
      ...(safetyHint !== undefined ? { safetyStateHint: safetyHint } : {}),
      sessionId,
      inputsObserved: ["orchestrator.runtimeContext.riskMode"],
      capabilities: V1_CAPABILITIES_DEFAULT,
    });
  }

  private ensureAvatarController(sessionId: string): AvatarRuntimeController {
    const existing = this.avatarControllers.get(sessionId);
    if (existing) return existing;
    const mode = resolvePhase1Mode(this.sessions.getMode(sessionId));
    const controller = new AvatarRuntimeController(mode, PHASE1_PRESETS[mode], sessionId);
    this.avatarControllers.set(sessionId, controller);
    return controller;
  }

  private syncAvatar(sessionId: string, localFeedback?: TurnRecord["localFeedback"]): void {
    const session = this.sessions.snapshot(sessionId);
    const activeTurn = session.activeTurnId ? session.turns.find((turn) => turn.turnId === session.activeTurnId) : session.turns.at(-1);
    const controller = this.ensureAvatarController(sessionId);
    const snapshot = controller.apply({
      duplex: session.duplexState,
      playback: session.speechPlaybackState,
      safety: session.safetyFallbackState,
      avatarIntent: activeTurn?.avatarIntent,
      avatarControlPacket: activeTurn?.avatarControlPacket,
      localFeedback: localFeedback ?? activeTurn?.localFeedback
    });
    this.sessions.updateAvatarRuntime(sessionId, snapshot);

    // H2: Dev-mode contract validation — diagnostic only, never blocks
    if (session.mode === "dev") {
      const violations = validateContracts({
        avatarSnapshot: snapshot,
        duplexState: session.duplexState.state,
        duplexSnapshot: session.duplexState,
        safety: session.safetyFallbackState,
      });
      for (const v of violations) {
        this.recordEvent(sessionId, "error", {
          phase: "contract_violation",
          contract: v.contract,
          message: v.message,
          severity: v.severity,
        }, "contract_validator", v.severity === "error" ? 0.95 : 0.8);
      }
    }
  }

  private sendDebugSnapshot(sessionId: string, reason = "debug_snapshot"): void {
    // DEC-132 / R1-A: proactive pushes are WINDOWED (events tail + viseme trim
    // on older turns) to bound the per-push byte size; the explicit-request
    // path (getSnapshot) stays FULL. Top-level fields and the WS schema are
    // unchanged. `JOI_SNAPSHOT_PUSH_FULL=1` restores full pushes for comparison.
    const full = this.getSnapshot(sessionId);
    let snapshot = full;
    if (
      full.type === "debug_snapshot" &&
      process.env[SNAPSHOT_PUSH_FULL_ENV] !== "1"
    ) {
      snapshot = {
        ...full,
        payload: { ...full.payload, session: windowSessionForPush(full.payload.session) },
      };
    }
    if (snapshot.type === "debug_snapshot") {
      this.recorder?.recordSnapshot(sessionId, reason, snapshot.payload.session);
    }
    this.send(snapshot);
  }

  /**
   * DEC-131 rule 10 / R1-D adjust-02 — the throttled lane for HIGH-FREQUENCY
   * turn actions (`user_turn_state` / `transcript_partial` / `local_feedback` /
   * `duplex_state_changed`). Emits at most one windowed snapshot per
   * SNAPSHOT_FLOOD_MIN_PUSH_INTERVAL_MS per session; a suppressed push is
   * dropped outright — the next lifecycle push or explicit `getSnapshot`
   * request always carries the latest full state, so nothing is queued.
   * `JOI_SNAPSHOT_PUSH_LEGACY=1` bypasses the throttle (dev-only comparison
   * against the legacy per-action flood).
   */
  private sendThrottledDebugSnapshot(sessionId: string, reason = "debug_snapshot"): void {
    if (process.env[SNAPSHOT_FLOOD_LEGACY_ENV] === "1") {
      this.sendDebugSnapshot(sessionId, reason);
      return;
    }
    const now = Date.now();
    const last = this.snapshotFloodLastPushAt.get(sessionId);
    if (typeof last === "number" && now - last < SNAPSHOT_FLOOD_MIN_PUSH_INTERVAL_MS) {
      return;
    }
    this.snapshotFloodLastPushAt.set(sessionId, now);
    this.sendDebugSnapshot(sessionId, reason);
  }
}
