import { suppressNonSpeakableParentheticals } from "./parentheticalAsideSuppression.js";

export const FIRST_SPEAKABLE_CHUNK_POLICY_VERSION = "dec-150-v1" as const;
export const FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE = "JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0" as const;

export type EarlyTtsPlaybackTruthStatus =
  | "not_applicable"
  | "playback_truth_missing"
  | "playback_ready"
  | "playback_started"
  | "playback_ended";

export type FinalTtsReconciliationDecision =
  | "not_applicable"
  | "prefix_removed_from_final_tts"
  | "final_tts_unchanged"
  | "final_tts_suppressed_empty_after_prefix";

export type EarlyTtsFinalDuplicateType = "none" | "exact_prefix" | "multi_sentence_prefix" | "whole_turn_replay";
export type FinalTtsContinuationMode = "not_applicable" | "full_final" | "continuation_only" | "skipped_noop";

export type FinalTtsReconciliationReason =
  | "no_early_tts_text"
  | "early_tts_error"
  | "early_tts_server_not_completed"
  | "early_tts_no_chunk_emitted"
  | "early_tts_playback_truth_missing"
  | "early_tts_playback_truth_confirmed"
  | "early_tts_prefix_boundary_unsafe"
  | "final_tts_does_not_start_with_early_text"
  | "final_tts_empty_after_prefix_removal";

export interface FinalTtsReconciliationInput {
  readonly finalText: string;
  readonly earlyText: string | null;
  readonly earlyTtsServerCompleted: boolean;
  readonly earlyTtsChunkEmitted: boolean;
  readonly earlyTtsPlaybackTruthStatus: EarlyTtsPlaybackTruthStatus;
  readonly earlyTtsError?: boolean | null;
}

export interface FinalTtsReconciliationResult {
  readonly text: string;
  readonly decision: FinalTtsReconciliationDecision;
  readonly reason: FinalTtsReconciliationReason;
  readonly prefixRemovalAllowed: boolean;
  readonly duplicateType: EarlyTtsFinalDuplicateType;
  readonly continuationMode: FinalTtsContinuationMode;
}

export type FirstSpeakableChunkDecision = "no_candidate" | "candidate_ready" | "rejected_unsafe" | "already_emitted";
export type FirstSpeakableChunkReason =
  | "awaiting_complete_candidate"
  | "no_complete_boundary"
  | "safe_complete_sentence"
  | "too_short_for_tts"
  | "too_long_for_early_tts"
  | "unsafe_partial_fragment_rejected"
  | "internal_strategy_language_rejected"
  | "transcript_echo_scaffold_rejected"
  | "prompt_like_or_ai_meta_rejected"
  | "presence_acknowledgement_duplicate_rejected"
  | "parenthetical_aside_rejected"
  | "early_chunk_already_emitted";
export type FirstSpeakableChunkRejectedClass =
  | "unsafe_partial_fragment"
  | "internal_strategy_language"
  | "prompt_like_language"
  | "transcript_echo_scaffold"
  | "acknowledgement_duplicate_after_presence"
  | "scaffold_or_debug_echo_response"
  | "too_short_for_tts"
  | "too_long_for_early_tts"
  | "parenthetical_aside"
  | "stage_direction"
  | "meta_parenthetical"
  | null;

export interface FirstSpeakableChunkInput {
  readonly accumulatedText: string;
  readonly emittedAlready?: boolean | null;
  readonly minChars?: number | null;
  readonly maxChars?: number | null;
  readonly presenceAlreadyPlayed?: boolean | null;
}

export interface FirstSpeakableChunkResult {
  readonly decision: FirstSpeakableChunkDecision;
  readonly reason: FirstSpeakableChunkReason;
  readonly candidateText: string | null;
  readonly rejectedClass: FirstSpeakableChunkRejectedClass;
  readonly policyVersion: typeof FIRST_SPEAKABLE_CHUNK_POLICY_VERSION;
}

const DEFAULT_MIN_CHARS = 6;
const DEFAULT_MAX_CHARS = 48;
const STRONG_BOUNDARY_PATTERN = /[。！？!?；;]/u;
const STRONG_BOUNDARY_CAPTURE_PATTERN = /[。！？!?；;]/u;
const LEADING_SEPARATOR_PATTERN = /^[\s。！？?!，,、：:；;…]+/u;
const WEAK_TRAILING_SEPARATOR_PATTERN = /[\s，,、：:；;…]+$/u;

function finitePolicyNumber(value: number | null | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function normalizeCandidateText(value: string): string {
  return value
    .replace(/[\t\r\n]+/gu, " ")
    .replace(/\s*([。！？?!，,、：:；;…])\s*/gu, "$1")
    .replace(/[，,、：:；;…]+([。！？?!])/gu, "$1")
    .replace(/([。！？?!])\1+/gu, "$1")
    .replace(/[ ]{2,}/gu, " ")
    .trim();
}

function firstCompleteCandidate(accumulatedText: string): string | null {
  const normalized = normalizeCandidateText(accumulatedText);
  const boundary = STRONG_BOUNDARY_CAPTURE_PATTERN.exec(normalized);
  if (!boundary || boundary.index < 0) return null;
  return normalized.slice(0, boundary.index + boundary[0].length).trim();
}

function rejected(
  reason: Exclude<FirstSpeakableChunkReason, "awaiting_complete_candidate" | "no_complete_boundary" | "safe_complete_sentence" | "early_chunk_already_emitted">,
  rejectedClass: Exclude<FirstSpeakableChunkRejectedClass, null>,
): FirstSpeakableChunkResult {
  return {
    decision: "rejected_unsafe",
    reason,
    candidateText: null,
    rejectedClass,
    policyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
  };
}

function hasUnsafePartialShape(text: string): boolean {
  const value = normalizeCandidateText(text);
  if (!value) return true;
  if (!STRONG_BOUNDARY_PATTERN.test(value)) return true;
  if (/^[\s.。…！!？?，,、：:；;\-—_·~]+$/u.test(value)) return true;
  if (/^(?:呃|嗯|啊|唔)[.。…！？?!\s]*$/u.test(value)) return true;
  return false;
}

function isInternalStrategyLanguage(text: string): boolean {
  return /(?:我)?先(?:接住|承接)|先把你这句话接住|把你这句话接住|从你的表达来看|我先做一个判断|这背后可能是|我先回应你的情绪|我会用一种[^。！？?!，,、：:；;…]{0,24}方式/u.test(text);
}

function isTranscriptEchoScaffold(text: string): boolean {
  const normalized = normalizeCandidateText(text).replace(LEADING_SEPARATOR_PATTERN, "");
  return /^(?:你(?:刚刚|刚才)?说的是|你说的是(?!不)|我听到的是|识别(?:结果)?是|转写(?:结果)?是)\s*[：:]?/u.test(normalized);
}

function isPromptLikeOrAiMeta(text: string): boolean {
  return /系统指令|开发者指令|提示词|prompt|system\s+message|developer\s+message|作为(?:一个)?\s*(?:AI|人工智能|语言模型)|我是(?:一个)?\s*(?:AI|人工智能|语言模型)/iu.test(text);
}

function isDuplicatePresenceAcknowledgement(text: string): boolean {
  const normalized = normalizeCandidateText(text).replace(WEAK_TRAILING_SEPARATOR_PATTERN, "");
  if (/^(?:我在|在的|我听着|听得到|收到|嗯|好)[。！？?!]*$/u.test(normalized)) return true;
  if (/^(?:我在|在的|我听着|听得到)[，,、]?(?:你)?(?:慢慢说|可以慢慢说|不用急|不急)[。！？?!]*$/u.test(normalized)) return true;
  return false;
}

export function isFirstSpeakableChunkEarlyTtsEnabled(
  env: Readonly<Record<string, string | undefined | null>> = process.env,
): boolean {
  return env[FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE] === "true";
}

export function detectFirstSpeakableChunkCandidate(input: FirstSpeakableChunkInput): FirstSpeakableChunkResult {
  if (input.emittedAlready) {
    return {
      decision: "already_emitted",
      reason: "early_chunk_already_emitted",
      candidateText: null,
      rejectedClass: null,
      policyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
    };
  }

  const parentheticalSuppression = suppressNonSpeakableParentheticals(input.accumulatedText);
  if (parentheticalSuppression.changed && !parentheticalSuppression.text) {
    return rejected("parenthetical_aside_rejected", parentheticalSuppression.firstRejectedClass || "parenthetical_aside");
  }

  const candidateSource = parentheticalSuppression.changed ? parentheticalSuppression.text : input.accumulatedText;
  const candidate = firstCompleteCandidate(candidateSource);
  if (!candidate) {
    return {
      decision: "no_candidate",
      reason: candidateSource.trim() ? "no_complete_boundary" : "awaiting_complete_candidate",
      candidateText: null,
      rejectedClass: null,
      policyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
    };
  }

  const minChars = finitePolicyNumber(input.minChars, DEFAULT_MIN_CHARS);
  const maxChars = finitePolicyNumber(input.maxChars, DEFAULT_MAX_CHARS);

  if (hasUnsafePartialShape(candidate)) return rejected("unsafe_partial_fragment_rejected", "unsafe_partial_fragment");
  if (candidate.length < minChars) return rejected("too_short_for_tts", "too_short_for_tts");
  if (candidate.length > maxChars) return rejected("too_long_for_early_tts", "too_long_for_early_tts");
  if (isInternalStrategyLanguage(candidate)) return rejected("internal_strategy_language_rejected", "internal_strategy_language");
  if (isTranscriptEchoScaffold(candidate)) return rejected("transcript_echo_scaffold_rejected", "transcript_echo_scaffold");
  if (isPromptLikeOrAiMeta(candidate)) return rejected("prompt_like_or_ai_meta_rejected", "prompt_like_language");
  if (input.presenceAlreadyPlayed && isDuplicatePresenceAcknowledgement(candidate)) {
    return rejected("presence_acknowledgement_duplicate_rejected", "acknowledgement_duplicate_after_presence");
  }

  return {
    decision: "candidate_ready",
    reason: "safe_complete_sentence",
    candidateText: candidate,
    rejectedClass: null,
    policyVersion: FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
  };
}
function cleanFinalTtsRemainder(value: string): string {
  return value.replace(LEADING_SEPARATOR_PATTERN, "").trimStart();
}

function isSafeFinalPrefixBoundary(finalText: string, earlyText: string): boolean {
  if (finalText.length === earlyText.length) return true;
  const previous = earlyText.at(-1) ?? "";
  const next = finalText.at(earlyText.length) ?? "";
  if (!next) return true;
  if (LEADING_SEPARATOR_PATTERN.test(next)) return true;
  return LEADING_SEPARATOR_PATTERN.test(previous);
}

function hasEarlyPlaybackTruth(status: EarlyTtsPlaybackTruthStatus): boolean {
  return status === "playback_ready" || status === "playback_started" || status === "playback_ended";
}

function sentenceBoundaryCount(value: string): number {
  return (value.match(/[。！？!?；;]/gu) ?? []).length;
}

function classifyEarlyTtsDuplicateType(finalText: string, earlyText: string): EarlyTtsFinalDuplicateType {
  if (!finalText.startsWith(earlyText) || !isSafeFinalPrefixBoundary(finalText, earlyText)) return "none";
  if (finalText.trim() === earlyText.trim()) return "whole_turn_replay";
  return sentenceBoundaryCount(earlyText) >= 2 ? "multi_sentence_prefix" : "exact_prefix";
}


export type ContinuationGapReductionDecision =
  | "not_applicable"
  | "full_continuation"
  | "continuation_first_segment_requested"
  | "continuation_first_segment_skipped_noop";
export type ContinuationGapReductionReason =
  | "empty_continuation"
  | "single_safe_segment"
  | "safe_sentence_boundary"
  | "no_safe_sentence_boundary"
  | "first_segment_too_long";
export type ContinuationTextLengthClass = "none" | "short" | "medium" | "long";

export interface ContinuationFirstSegmentPlanInput {
  readonly continuationText: string;
  readonly maxChars?: number | null;
}

export interface ContinuationFirstSegmentPlanResult {
  readonly decision: ContinuationGapReductionDecision;
  readonly reason: ContinuationGapReductionReason;
  readonly firstSegmentText: string | null;
  readonly remainderText: string;
  readonly firstSegmentTextLengthClass: ContinuationTextLengthClass;
  readonly remainderTextLengthClass: ContinuationTextLengthClass;
}

const DEFAULT_CONTINUATION_FIRST_SEGMENT_MAX_CHARS = 50;

function classifyContinuationTextLength(value: string | null | undefined): ContinuationTextLengthClass {
  const length = typeof value === "string" ? value.trim().length : 0;
  if (length <= 0) return "none";
  if (length <= 24) return "short";
  if (length <= 80) return "medium";
  return "long";
}

export function planContinuationFirstSegment(input: ContinuationFirstSegmentPlanInput): ContinuationFirstSegmentPlanResult {
  const continuationText = normalizeCandidateText(input.continuationText);
  if (!continuationText) {
    return {
      decision: "continuation_first_segment_skipped_noop",
      reason: "empty_continuation",
      firstSegmentText: null,
      remainderText: "",
      firstSegmentTextLengthClass: "none",
      remainderTextLengthClass: "none",
    };
  }

  const firstSegment = firstCompleteCandidate(continuationText);
  if (!firstSegment) {
    return {
      decision: "full_continuation",
      reason: "no_safe_sentence_boundary",
      firstSegmentText: null,
      remainderText: continuationText,
      firstSegmentTextLengthClass: "none",
      remainderTextLengthClass: classifyContinuationTextLength(continuationText),
    };
  }

  const remainder = cleanFinalTtsRemainder(continuationText.slice(firstSegment.length));
  if (!remainder) {
    return {
      decision: "full_continuation",
      reason: "single_safe_segment",
      firstSegmentText: null,
      remainderText: continuationText,
      firstSegmentTextLengthClass: "none",
      remainderTextLengthClass: classifyContinuationTextLength(continuationText),
    };
  }

  const maxChars = finitePolicyNumber(input.maxChars, DEFAULT_CONTINUATION_FIRST_SEGMENT_MAX_CHARS);
  if (firstSegment.length > maxChars) {
    return {
      decision: "full_continuation",
      reason: "first_segment_too_long",
      firstSegmentText: null,
      remainderText: continuationText,
      firstSegmentTextLengthClass: "none",
      remainderTextLengthClass: classifyContinuationTextLength(continuationText),
    };
  }

  return {
    decision: "continuation_first_segment_requested",
    reason: "safe_sentence_boundary",
    firstSegmentText: firstSegment,
    remainderText: remainder,
    firstSegmentTextLengthClass: classifyContinuationTextLength(firstSegment),
    remainderTextLengthClass: classifyContinuationTextLength(remainder),
  };
}

function unchangedResult(
  input: FinalTtsReconciliationInput,
  decision: FinalTtsReconciliationDecision,
  reason: FinalTtsReconciliationReason,
  prefixRemovalAllowed: boolean,
  continuationMode: FinalTtsContinuationMode = "full_final",
): FinalTtsReconciliationResult {
  return {
    text: input.finalText,
    decision,
    reason,
    prefixRemovalAllowed,
    duplicateType: "none",
    continuationMode,
  };
}

export function reconcileFinalTtsAfterEarlyPlaybackTruth(input: FinalTtsReconciliationInput): FinalTtsReconciliationResult {
  if (!input.earlyText) {
    return unchangedResult(input, "not_applicable", "no_early_tts_text", false, "not_applicable");
  }
  if (input.earlyTtsError) {
    return unchangedResult(input, "final_tts_unchanged", "early_tts_error", false);
  }
  if (!input.earlyTtsServerCompleted) {
    return unchangedResult(input, "final_tts_unchanged", "early_tts_server_not_completed", false);
  }
  if (!input.earlyTtsChunkEmitted) {
    return unchangedResult(input, "final_tts_unchanged", "early_tts_no_chunk_emitted", false);
  }
  if (!hasEarlyPlaybackTruth(input.earlyTtsPlaybackTruthStatus)) {
    return unchangedResult(input, "final_tts_unchanged", "early_tts_playback_truth_missing", false);
  }
  if (!input.finalText.startsWith(input.earlyText)) {
    return unchangedResult(input, "final_tts_unchanged", "final_tts_does_not_start_with_early_text", true);
  }
  if (!isSafeFinalPrefixBoundary(input.finalText, input.earlyText)) {
    return unchangedResult(input, "final_tts_unchanged", "early_tts_prefix_boundary_unsafe", true);
  }
  const duplicateType = classifyEarlyTtsDuplicateType(input.finalText, input.earlyText);
  const remainder = cleanFinalTtsRemainder(input.finalText.slice(input.earlyText.length));
  if (!remainder) {
    return {
      text: "",
      decision: "final_tts_suppressed_empty_after_prefix",
      reason: "final_tts_empty_after_prefix_removal",
      prefixRemovalAllowed: true,
      duplicateType,
      continuationMode: "skipped_noop",
    };
  }
  return {
    text: remainder,
    decision: "prefix_removed_from_final_tts",
    reason: "early_tts_playback_truth_confirmed",
    prefixRemovalAllowed: true,
    duplicateType,
    continuationMode: "continuation_only",
  };
}
