import {
  suppressNonSpeakableParentheticals,
  type ParentheticalAsideClass,
  type ParentheticalAsideDecision,
  type ParentheticalAsideSuppressionResult,
  type ParentheticalInnerStateClass,
  type ParentheticalPauseRhythmClass,
  type ParentheticalPresentationIntentClass,
  type ParentheticalRejectedClass,
  type ParentheticalSpeakableRenderingClass,
  type ParentheticalSuppressionClass,
} from "./parentheticalAsideSuppression.js";

export const SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION = "dec-148-v1" as const;

export type SpeakableOutputContractUserIntentClass =
  | "normal_conversation"
  | "transcript_confirmation_requested"
  | "low_confidence_clarification_needed"
  | "safety_critical_clarification_needed"
  | "debug_transcript_confirmation_mode";

export type SpeakableOutputContractDecision = "accepted" | "transformed" | "rejected_to_fallback";
export type SpeakableOutputContractReason =
  | "natural_speakable_text"
  | "internal_strategy_removed"
  | "analysis_scaffold_softened"
  | "ai_meta_language_removed"
  | "meta_response_strategy_removed"
  | "prompt_like_language_rejected"
  | "unsafe_partial_fragment_rejected"
  | "provider_artifact_rejected"
  | "internal_boundary_disclaimer_softened"
  | "main_tts_scaffold_suppressed"
  | "parenthetical_aside_suppressed";
export type SpeakableOutputContractRejectedClass =
  | "internal_strategy_language"
  | "therapeutic_technique_description"
  | "analysis_scaffold"
  | "meta_response_strategy"
  | "ai_or_system_meta_language"
  | "prompt_like_language"
  | "unsafe_partial_fragment"
  | "acknowledgement_duplicate_after_presence"
  | "internal_boundary_disclaimer"
  | "raw_tool_or_provider_artifact"
  | "main_tts_echo_scaffold"
  | "debug_echo_response"
  | "low_semantic_echo_response"
  | "transcript_confirmation_without_need"
  | "scaffold_acknowledgement_loop"
  | ParentheticalRejectedClass
  | null;
export type SpeakableOutputContractTransformClass =
  | "no_transform"
  | "removed_internal_strategy_prefix"
  | "removed_internal_strategy_embedded"
  | "softened_analysis_scaffold"
  | "removed_ai_meta_language"
  | "removed_meta_response_strategy"
  | "softened_internal_boundary_disclaimer"
  | "fallback_to_safe_presence"
  | "removed_transcript_echo_scaffold"
  | "replaced_echo_scaffold_with_natural_response"
  | "fallback_to_product_presence"
  | ParentheticalSuppressionClass;
export type SpeakableOutputContractDeliveryIntentClass =
  | "neutral_companion"
  | "soft_grounding"
  | "warm_presence"
  | "low_pressure"
  | "concerned_but_calm"
  | "soft"
  | "slower"
  | "gentle_pause"
  | "warm_grounding"
  | "low_pressure_support"
  | "concise_reassurance"
  | "reflective"
  | "do_not_rush_user"
  | "none";
export type SpeakableOutputContractEarlyChunkStatus = "not_applicable";

export interface SpeakableOutputContractMetadata {
  readonly speakableOutputContractDecision: SpeakableOutputContractDecision;
  readonly speakableOutputContractReason: SpeakableOutputContractReason;
  readonly speakableOutputContractAppliedAt: number | null;
  readonly speakableOutputContractRejectedClass: SpeakableOutputContractRejectedClass;
  readonly speakableOutputContractTransformClass: SpeakableOutputContractTransformClass;
  readonly speakableOutputContractDeliveryIntentClass: SpeakableOutputContractDeliveryIntentClass;
  readonly speakableOutputContractPolicyVersion: typeof SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION;
  readonly speakableOutputContractLinkedTurnId: string | null;
  readonly speakableOutputContractLinkedPresenceAssetId: string | null;
  readonly speakableOutputContractEarlyChunkStatus: SpeakableOutputContractEarlyChunkStatus;
  readonly parentheticalAsideDecision: ParentheticalAsideDecision;
  readonly parentheticalAsideClass: ParentheticalAsideClass;
  readonly innerStateClass: ParentheticalInnerStateClass;
  readonly deliveryIntentClass: SpeakableOutputContractDeliveryIntentClass;
  readonly pauseRhythmClass: ParentheticalPauseRhythmClass;
  readonly presentationIntentClass: ParentheticalPresentationIntentClass;
  readonly speakableRenderingClass: ParentheticalSpeakableRenderingClass;
}

export interface SpeakableOutputContractInput {
  readonly text: string;
  readonly linkedTurnId?: string | null;
  readonly linkedPresenceAssetId?: string | null;
  readonly presenceWasPlayed?: boolean | null;
  readonly nowMs?: number | null;
  readonly userIntentClass?: SpeakableOutputContractUserIntentClass | null;
}

export interface SpeakableOutputContractResult {
  readonly speakableText: string;
  readonly decision: SpeakableOutputContractDecision;
  readonly reason: SpeakableOutputContractReason;
  readonly rejectedClass: SpeakableOutputContractRejectedClass;
  readonly transformClass: SpeakableOutputContractTransformClass;
  readonly deliveryIntentClass: SpeakableOutputContractDeliveryIntentClass;
  readonly policyVersion: typeof SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION;
  readonly changed: boolean;
  readonly safeToSpeak: boolean;
  readonly metadata: SpeakableOutputContractMetadata;
}

const FALLBACK_SPEAKABLE_TEXT = "我在，你可以慢慢说。";
const STRONG_TERMINATOR_PATTERN = /[。！？?!]$/u;
const LEADING_SEPARATOR_PATTERN = /^[\s。！？?!，,、：:；;…]+/u;
const TRAILING_WEAK_SEPARATOR_PATTERN = /[\s，,、：:；;…]+$/u;

function finiteNonNegative(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function boundedString(value: string | null | undefined, maxChars = 80): string | null {
  if (!value) return null;
  return value.length > maxChars ? value.slice(0, maxChars) : value;
}

function cleanLeadingSeparators(value: string): string {
  return value.replace(LEADING_SEPARATOR_PATTERN, "").trimStart();
}

function normalizeSpeakableText(value: string): string {
  return value
    .replace(/[\t\r\n]+/gu, " ")
    .replace(/\s*([。！？?!，,、：:；;…])\s*/gu, "$1")
    .replace(/[，,、：:；;…]+([。！？?!])/gu, "$1")
    .replace(/([。！？?!])\1+/gu, "$1")
    .replace(/[ ]{2,}/gu, " ")
    .trim();
}

function ensureTerminal(value: string): string {
  const text = normalizeSpeakableText(value);
  if (!text) return text;
  return STRONG_TERMINATOR_PATTERN.test(text) ? text : `${text}。`;
}

function isUnsafePartialFragment(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (/^[\s.。…！!？?，,、：:；;\-—_·~]+$/u.test(trimmed)) return true;
  if (/^(?:呃|嗯|啊|唔)[.。…\s]*$/u.test(trimmed)) return true;
  return false;
}

function classifyDeliveryIntent(text: string): SpeakableOutputContractDeliveryIntentClass {
  if (!text) return "none";
  if (/我在|陪你|帮你|不用一个人|接住你这份/u.test(text)) return "warm_presence";
  if (/慢慢|不用急|不急|缓一缓/u.test(text)) return "low_pressure";
  if (/累|难受|不好受|压力|害怕|担心|委屈/u.test(text)) return "concerned_but_calm";
  if (/呼吸|脚踩|地面|现在这里/u.test(text)) return "soft_grounding";
  return "neutral_companion";
}

function metadata(
  input: SpeakableOutputContractInput,
  decision: SpeakableOutputContractDecision,
  reason: SpeakableOutputContractReason,
  rejectedClass: SpeakableOutputContractRejectedClass,
  transformClass: SpeakableOutputContractTransformClass,
  deliveryIntentClass: SpeakableOutputContractDeliveryIntentClass,
  appliedAt: number | null,
  parenthetical: ParentheticalAsideSuppressionResult | null = null,
): SpeakableOutputContractMetadata {
  return {
    speakableOutputContractDecision: decision,
    speakableOutputContractReason: reason,
    speakableOutputContractAppliedAt: appliedAt,
    speakableOutputContractRejectedClass: rejectedClass,
    speakableOutputContractTransformClass: transformClass,
    speakableOutputContractDeliveryIntentClass: deliveryIntentClass,
    speakableOutputContractPolicyVersion: SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
    speakableOutputContractLinkedTurnId: boundedString(input.linkedTurnId),
    speakableOutputContractLinkedPresenceAssetId: boundedString(input.linkedPresenceAssetId),
    speakableOutputContractEarlyChunkStatus: "not_applicable",
    parentheticalAsideDecision: parenthetical?.parentheticalAsideDecision ?? "none",
    parentheticalAsideClass: parenthetical?.parentheticalAsideClass ?? "no_parenthetical_present",
    innerStateClass: parenthetical?.innerStateClass ?? "none",
    deliveryIntentClass: parenthetical?.deliveryIntentClass && parenthetical.deliveryIntentClass !== "none"
      ? parenthetical.deliveryIntentClass
      : deliveryIntentClass,
    pauseRhythmClass: parenthetical?.pauseRhythmClass ?? "none",
    presentationIntentClass: parenthetical?.presentationIntentClass ?? "none",
    speakableRenderingClass: parenthetical?.speakableRenderingClass ?? "none",
  };
}

function result(
  input: SpeakableOutputContractInput,
  speakableText: string,
  decision: SpeakableOutputContractDecision,
  reason: SpeakableOutputContractReason,
  rejectedClass: SpeakableOutputContractRejectedClass,
  transformClass: SpeakableOutputContractTransformClass,
  deliveryIntentClass: SpeakableOutputContractDeliveryIntentClass = classifyDeliveryIntent(speakableText),
  parenthetical: ParentheticalAsideSuppressionResult | null = null,
): SpeakableOutputContractResult {
  const normalizedSpeakableText = ensureTerminal(speakableText);
  const originalText = normalizeSpeakableText(input.text);
  const appliedAt = decision === "accepted" ? null : finiteNonNegative(input.nowMs) ?? Date.now();
  return {
    speakableText: normalizedSpeakableText,
    decision,
    reason,
    rejectedClass,
    transformClass,
    deliveryIntentClass,
    policyVersion: SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
    changed: normalizedSpeakableText !== originalText,
    safeToSpeak: true,
    metadata: metadata(
      input,
      decision,
      reason,
      rejectedClass,
      transformClass,
      deliveryIntentClass,
      appliedAt,
      parenthetical,
    ),
  };
}

function fallbackResult(
  input: SpeakableOutputContractInput,
  reason: SpeakableOutputContractReason,
  rejectedClass: Exclude<SpeakableOutputContractRejectedClass, null>,
  parenthetical: ParentheticalAsideSuppressionResult | null = null,
): SpeakableOutputContractResult {
  return result(
    input,
    FALLBACK_SPEAKABLE_TEXT,
    "rejected_to_fallback",
    reason,
    rejectedClass,
    "fallback_to_safe_presence",
    "warm_presence",
    parenthetical,
  );
}

function hasRawToolOrProviderArtifact(text: string): boolean {
  return /rawPrompt|rawMemory|providerMessages|providerRequestBody|tool_call|function_call|assistant_delta|messages\s*[:=]|<\|[^>]+\|>/iu.test(text);
}

function hasPromptLikeLanguage(text: string): boolean {
  return /系统指令|开发者指令|提示词|prompt|system\s+message|developer\s+message|根据(?:系统|开发者).{0,12}(?:要求|指令)|要求我先安抚用户|先安抚用户/iu.test(text);
}

function allowsTranscriptConfirmation(input: SpeakableOutputContractInput): boolean {
  return input.userIntentClass === "transcript_confirmation_requested" ||
    input.userIntentClass === "low_confidence_clarification_needed" ||
    input.userIntentClass === "safety_critical_clarification_needed" ||
    input.userIntentClass === "debug_transcript_confirmation_mode";
}

function detectMainTtsScaffoldClass(text: string): Exclude<SpeakableOutputContractRejectedClass, null> | null {
  const normalized = normalizeSpeakableText(text);
  if (/^你(?:刚刚|刚才)说的是\s*[：:]?/u.test(normalized)) return "main_tts_echo_scaffold";
  if (/^你说的是(?!不)\s*[：:]?/u.test(normalized)) return "transcript_confirmation_without_need";
  if (/^(?:我听到的是|识别(?:结果)?是|转写(?:结果)?是)\s*[：:]?/u.test(normalized)) return "debug_echo_response";
  if (/^我在[，,。\s]*你可以继续说[。！？?!]*$/u.test(normalized)) return "scaffold_acknowledgement_loop";
  if (/^(?:收到|好的|嗯)[，,。\s]*你可以继续说[。！？?!]*$/u.test(normalized)) return "low_semantic_echo_response";
  return null;
}

function mainTtsScaffoldSuppressionResult(
  input: SpeakableOutputContractInput,
  rejectedClass: Exclude<SpeakableOutputContractRejectedClass, null>,
): SpeakableOutputContractResult {
  return result(
    input,
    FALLBACK_SPEAKABLE_TEXT,
    "transformed",
    "main_tts_scaffold_suppressed",
    rejectedClass,
    "replaced_echo_scaffold_with_natural_response",
    "warm_presence",
  );
}

function softenYouObservation(value: string): string {
  const text = cleanLeadingSeparators(value);
  if (!text) return text;
  if (/^你现在好像/u.test(text)) return text;
  if (/^你现在(?:可能)?/u.test(text)) return text.replace(/^你现在(?:可能)?/u, "你现在好像");
  if (/^你(?:最近|有些|有点|很|正在)/u.test(text)) return text.replace(/^你/u, "你听起来");
  return text;
}

function removeLeadingPattern(text: string, pattern: RegExp): string | null {
  const match = pattern.exec(text);
  if (!match) return null;
  return cleanLeadingSeparators(text.slice(match[0].length));
}

function removeEmbeddedPattern(text: string, pattern: RegExp): string | null {
  const match = pattern.exec(text);
  if (!match) return null;
  const consumedPrefix = match[0].charAt(0);
  const beforeEnd = /[。！？?!]/u.test(consumedPrefix) ? match.index + consumedPrefix.length : match.index;
  const before = text.slice(0, beforeEnd).replace(TRAILING_WEAK_SEPARATOR_PATTERN, "").trimEnd();
  const after = cleanLeadingSeparators(text.slice(match.index + match[0].length));
  const separator = before && after && !STRONG_TERMINATOR_PATTERN.test(before) ? "。" : "";
  const joined = before && after ? `${before}${separator}${after}` : before || after;
  return normalizeSpeakableText(joined);
}

function removeInternalStrategy(text: string): {
  readonly text: string;
  readonly transformClass: "removed_internal_strategy_prefix" | "removed_internal_strategy_embedded";
} | null {
  const leadingPatterns = [
    /^\s*(?:嗯[，,。！？?!\s]*)?我在听(?:你说话)?[\s。！？?!，,、：:；;…]+你想说(?:什么都可以|的话[\s，,、：:；;…]*(?:我)?(?:先)?接住(?:你)?(?:这句话|这些话|这份感受)?)(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*(?:嗯[，,。！？?!\s]*)?你想说(?:什么都可以|的话[\s，,、：:；;…]*(?:我)?(?:先)?接住(?:你)?(?:这句话|这些话|这份感受)?)(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*(?:我)?先接住(?:你)?(?:现在的这一下|这一下|现在这一下)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*(?:我)?先把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*(?:我)?先承接你(?:现在的感受|的感受|现在的情绪|的情绪)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
  ];
  for (const pattern of leadingPatterns) {
    const nextText = removeLeadingPattern(text, pattern);
    if (nextText !== null) return { text: nextText, transformClass: "removed_internal_strategy_prefix" };
  }

  const embeddedPatterns = [
    /(?:^|[\s。！？?!，,、：:；;…])(?:我在听(?:你说话)?[\s。！？?!，,、：:；;…]+)?你想说(?:什么都可以|的话[\s，,、：:；;…]*(?:我)?(?:先)?接住(?:你)?(?:这句话|这些话|这份感受)?)(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])(?:我)?先接住(?:你)?(?:现在的这一下|这一下|现在这一下)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])(?:我)?先把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])(?:我)?先承接你(?:现在的感受|的感受|现在的情绪|的情绪)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
  ];
  for (const pattern of embeddedPatterns) {
    const nextText = removeEmbeddedPattern(text, pattern);
    if (nextText !== null) return { text: nextText, transformClass: "removed_internal_strategy_embedded" };
  }

  return null;
}

function softenAnalysisScaffold(text: string): string | null {
  const expressionRest = removeLeadingPattern(text, /^\s*从你的表达来看(?:[\s，,：:]+|$)/u);
  if (expressionRest !== null) return softenYouObservation(expressionRest);

  const judgmentRest = removeLeadingPattern(text, /^\s*我先做一个判断(?:[\s，,：:。！？?!]+|$)/u);
  if (judgmentRest !== null) return softenYouObservation(judgmentRest);

  const behindRest = removeLeadingPattern(text, /^\s*这背后可能是(?:[\s，,：:]*|$)/u);
  if (behindRest !== null) return behindRest ? `也许${behindRest}` : "也许这件事让你有点累。";

  return null;
}

function removeAiMetaLanguage(text: string): string | null {
  const aiPrefix = /^\s*作为(?:一个)?\s*(?:AI|人工智能|语言模型)[，,\s]*/iu.exec(text);
  if (!aiPrefix) return null;
  const nextText = cleanLeadingSeparators(text.slice(aiPrefix[0].length))
    .replace(/^我不能真正[^，,。！？?!]*[，,]\s*(?:但|但是)?\s*/u, "")
    .replace(/^但(?:是)?\s*/u, "")
    .replace(/帮助你/gu, "帮你");
  return nextText || "我会尽量帮你。";
}

function removeMetaResponseStrategy(text: string): string | null {
  const patterns = [
    /^\s*我先回应你的情绪(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*我先确认一下你的状态(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*我会用一种[^。！？?!，,、：:；;…]{0,24}方式(?:来)?(?:回应你|陪你|回答你)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
  ];
  for (const pattern of patterns) {
    const nextText = removeLeadingPattern(text, pattern);
    if (nextText !== null) return nextText || "我在，你可以慢慢说。";

  }
  return null;
}

export function applySpeakableOutputContract(input: SpeakableOutputContractInput): SpeakableOutputContractResult {
  let text = normalizeSpeakableText(input.text);
  const parentheticalSuppression = suppressNonSpeakableParentheticals(text);

  if (parentheticalSuppression.changed) {
    text = normalizeSpeakableText(parentheticalSuppression.text);
    if (!text) {
      return fallbackResult(
        input,
        "parenthetical_aside_suppressed",
        parentheticalSuppression.firstRejectedClass || "parenthetical_aside",
        parentheticalSuppression,
      );
    }
  }

  if (hasRawToolOrProviderArtifact(text)) {
    return fallbackResult(input, "provider_artifact_rejected", "raw_tool_or_provider_artifact");
  }
  if (isUnsafePartialFragment(text)) {
    return fallbackResult(input, "unsafe_partial_fragment_rejected", "unsafe_partial_fragment");
  }
  if (hasPromptLikeLanguage(text)) {
    return fallbackResult(input, "prompt_like_language_rejected", "prompt_like_language");
  }

  if (!allowsTranscriptConfirmation(input)) {
    const mainTtsScaffoldClass = detectMainTtsScaffoldClass(text);
    if (mainTtsScaffoldClass) {
      return mainTtsScaffoldSuppressionResult(input, mainTtsScaffoldClass);
    }
  }

  const internalStrategyRemoved = removeInternalStrategy(text);
  if (internalStrategyRemoved) {
    const nextText = internalStrategyRemoved.text || FALLBACK_SPEAKABLE_TEXT;
    const decision: SpeakableOutputContractDecision = internalStrategyRemoved.text ? "transformed" : "rejected_to_fallback";
    return result(
      input,
      nextText,
      decision,
      "internal_strategy_removed",
      "internal_strategy_language",
      internalStrategyRemoved.text ? internalStrategyRemoved.transformClass : "fallback_to_safe_presence",
      internalStrategyRemoved.text ? classifyDeliveryIntent(nextText) : "warm_presence",
    );
  }

  const analysisSoftened = softenAnalysisScaffold(text);
  if (analysisSoftened !== null) {
    return result(
      input,
      analysisSoftened || FALLBACK_SPEAKABLE_TEXT,
      analysisSoftened ? "transformed" : "rejected_to_fallback",
      "analysis_scaffold_softened",
      "analysis_scaffold",
      analysisSoftened ? "softened_analysis_scaffold" : "fallback_to_safe_presence",
      analysisSoftened ? "concerned_but_calm" : "warm_presence",
    );
  }

  const aiMetaRemoved = removeAiMetaLanguage(text);
  if (aiMetaRemoved !== null) {
    return result(
      input,
      aiMetaRemoved || FALLBACK_SPEAKABLE_TEXT,
      aiMetaRemoved ? "transformed" : "rejected_to_fallback",
      "ai_meta_language_removed",
      "ai_or_system_meta_language",
      aiMetaRemoved ? "removed_ai_meta_language" : "fallback_to_safe_presence",
    );
  }

  const metaStrategyRemoved = removeMetaResponseStrategy(text);
  if (metaStrategyRemoved !== null) {
    return result(
      input,
      metaStrategyRemoved || FALLBACK_SPEAKABLE_TEXT,
      metaStrategyRemoved ? "transformed" : "rejected_to_fallback",
      "meta_response_strategy_removed",
      "meta_response_strategy",
      metaStrategyRemoved ? "removed_meta_response_strategy" : "fallback_to_safe_presence",
    );
  }

  const deliveryIntentClass = classifyDeliveryIntent(text);
  if (parentheticalSuppression.changed) {
    const parentheticalDeliveryIntent = parentheticalSuppression.deliveryIntentClass !== "none"
      ? parentheticalSuppression.deliveryIntentClass
      : deliveryIntentClass;
    return result(
      input,
      text,
      "transformed",
      "parenthetical_aside_suppressed",
      parentheticalSuppression.firstRejectedClass,
      parentheticalSuppression.firstSuppressionClass,
      parentheticalDeliveryIntent,
      parentheticalSuppression,
    );
  }

  return {
    speakableText: input.text,
    decision: "accepted",
    reason: "natural_speakable_text",
    rejectedClass: null,
    transformClass: "no_transform",
    deliveryIntentClass,
    policyVersion: SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
    changed: false,
    safeToSpeak: true,
    metadata: metadata(
      input,
      "accepted",
      "natural_speakable_text",
      null,
      "no_transform",
      deliveryIntentClass,
      null,
    ),
  };
}
