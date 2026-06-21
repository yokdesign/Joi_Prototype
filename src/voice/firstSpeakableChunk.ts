export const FIRST_SPEAKABLE_CHUNK_POLICY_VERSION = "dec-150-v1" as const;
export const FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE = "JOI_FIRST_SPEAKABLE_CHUNK_EARLY_TTS_V0" as const;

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

  const candidate = firstCompleteCandidate(input.accumulatedText);
  if (!candidate) {
    return {
      decision: "no_candidate",
      reason: input.accumulatedText.trim() ? "no_complete_boundary" : "awaiting_complete_candidate",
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
