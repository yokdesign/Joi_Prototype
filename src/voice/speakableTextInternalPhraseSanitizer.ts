export type SpeakableTextSanitizerDecision = "not_applicable" | "applied";
export type SpeakableTextSanitizerReason = "no_internal_phrase_matched" | "internal_phrase_sanitized";
export type SpeakableTextSanitizerMatchedClass =
  | "internal_holding_framing"
  | "meta_response_strategy"
  | "analysis_scaffold"
  | "system_meta_wording"
  | null;
export type SpeakableTextSanitizerReplacementClass =
  | "gentle_presence"
  | "direct_warm_response"
  | "soft_observation"
  | "natural_boundary_or_direct_response"
  | null;

export interface SpeakableTextSanitizerMetadata {
  readonly speakableTextSanitizerDecision: SpeakableTextSanitizerDecision;
  readonly speakableTextSanitizerReason: SpeakableTextSanitizerReason;
  readonly speakableTextSanitizerAppliedAt: number | null;
  readonly speakableTextSanitizerMatchedClass: SpeakableTextSanitizerMatchedClass;
  readonly speakableTextSanitizerReplacementClass: SpeakableTextSanitizerReplacementClass;
  readonly speakableTextSanitizerLinkedTurnId: string | null;
  readonly speakableTextSanitizerPolicyVersion: string;
}

export interface SpeakableTextSanitizerInput {
  readonly text: string;
  readonly linkedTurnId?: string | null;
  readonly nowMs?: number | null;
}

export interface SpeakableTextSanitizerResult {
  readonly text: string;
  readonly metadata: SpeakableTextSanitizerMetadata;
}

const POLICY_VERSION = "dec-146-v1";
const LEADING_SEPARATOR_PATTERN = /^[\s。！？?!，,、：:；;…]+/u;
const TRAILING_WEAK_SEPARATOR_PATTERN = /[\s，,、：:；;…]+$/u;
const STRONG_TERMINATOR_PATTERN = /[。！？?!]$/u;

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

function normalizeSanitizedText(value: string, options: { preserveTerminalPunctuation?: boolean } = {}): string {
  const next = value
    .replace(/\s*([。！？?!，,、：:；;…])\s*/gu, "$1")
    .replace(/[，,、：:；;…]+([。！？?!])/gu, "$1")
    .replace(/([。！？?!])\1+/gu, "$1")
    .trim();

  if (!next) return "";
  if (options.preserveTerminalPunctuation && !STRONG_TERMINATOR_PATTERN.test(next)) return `${next}。`;
  return next;
}

function removeLeadingPattern(text: string, pattern: RegExp): string | null {
  const match = pattern.exec(text);
  if (!match) return null;
  return cleanLeadingSeparators(text.slice(match[0].length));
}

function removeEmbeddedPattern(text: string, pattern: RegExp): string | null {
  const match = pattern.exec(text);
  if (!match) return null;

  const before = text.slice(0, match.index).replace(TRAILING_WEAK_SEPARATOR_PATTERN, "").trimEnd();
  const after = cleanLeadingSeparators(text.slice(match.index + match[0].length));
  const joinSeparator = before && after && !STRONG_TERMINATOR_PATTERN.test(before) ? "。" : "";
  const joined = before && after ? `${before}${joinSeparator}${after}` : before || after;

  return normalizeSanitizedText(joined, { preserveTerminalPunctuation: STRONG_TERMINATOR_PATTERN.test(text.trim()) });
}

function fallbackForClass(matchedClass: Exclude<SpeakableTextSanitizerMatchedClass, null>): string {
  if (matchedClass === "internal_holding_framing") return "你可以慢慢说。";
  if (matchedClass === "analysis_scaffold") return "也许这件事让你有点累。";
  if (matchedClass === "system_meta_wording") return "我可以听你说。";
  return "我们慢慢来。";
}

function softenYouObservation(value: string): string {
  const text = cleanLeadingSeparators(value);
  if (!text) return text;
  if (/^你现在好像/u.test(text)) return text;
  if (/^你现在/u.test(text)) return text.replace(/^你现在/u, "你现在好像");
  if (/^你(?:最近|有些|有点|很|正在)/u.test(text)) return text.replace(/^你/u, "你听起来");
  return text;
}

function softenPressureObservation(value: string): string {
  return value
    .replace(/压力很大/gu, "压力有点大")
    .replace(/特别难过/gu, "有点难过")
    .replace(/非常难过/gu, "有点难过");
}

interface SanitizeMatch {
  readonly text: string;
  readonly matchedClass: Exclude<SpeakableTextSanitizerMatchedClass, null>;
  readonly replacementClass: Exclude<SpeakableTextSanitizerReplacementClass, null>;
}

function matchInternalHoldingFraming(text: string): SanitizeMatch | null {
  const leadingPatterns = [
    /^\s*(?:我)?先接住(?:你)?(?:现在的这一下|这一下)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*接住你(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*(?:我)?先承接你(?:现在的感受|的感受|现在的情绪|的情绪)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*(?:我)?先把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
  ];
  for (const pattern of leadingPatterns) {
    const nextText = removeLeadingPattern(text, pattern);
    if (nextText !== null) {
      return {
        text: nextText || fallbackForClass("internal_holding_framing"),
        matchedClass: "internal_holding_framing",
        replacementClass: "gentle_presence",
      };
    }
  }

  const embeddedPatterns = [
    /(?:^|[\s。！？?!，,、：:；;…])(?:我)?先接住(?:你)?(?:现在的这一下|这一下)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])接住你(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])(?:我)?先承接你(?:现在的感受|的感受|现在的情绪|的情绪)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])(?:我)?先把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /(?:^|[\s。！？?!，,、：:；;…])把你这句话接住(?:[\s。！？?!，,、：:；;…]+|$)/u,
  ];
  for (const pattern of embeddedPatterns) {
    const nextText = removeEmbeddedPattern(text, pattern);
    if (nextText !== null) {
      return {
        text: nextText || fallbackForClass("internal_holding_framing"),
        matchedClass: "internal_holding_framing",
        replacementClass: "gentle_presence",
      };
    }
  }

  return null;
}

function matchMetaResponseStrategy(text: string): SanitizeMatch | null {
  const patterns = [
    /^\s*我先回应你的情绪(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*我先确认一下你的状态(?:[\s。！？?!，,、：:；;…]+|$)/u,
    /^\s*我会用一种[^。！？?!，,、：:；;…]{0,24}方式(?:来)?(?:回应你|陪你|回答你)?(?:[\s。！？?!，,、：:；;…]+|$)/u,
  ];
  for (const pattern of patterns) {
    const nextText = removeLeadingPattern(text, pattern);
    if (nextText !== null) {
      return {
        text: nextText || fallbackForClass("meta_response_strategy"),
        matchedClass: "meta_response_strategy",
        replacementClass: "direct_warm_response",
      };
    }
  }
  return null;
}

function matchAnalysisScaffold(text: string): SanitizeMatch | null {
  const expressionRest = removeLeadingPattern(text, /^\s*从你的表达来看(?:[\s，,：:]+|$)/u);
  if (expressionRest !== null) {
    const softened = softenYouObservation(expressionRest);
    return {
      text: softened || fallbackForClass("analysis_scaffold"),
      matchedClass: "analysis_scaffold",
      replacementClass: "soft_observation",
    };
  }

  const behindRest = removeLeadingPattern(text, /^\s*这背后可能是(?:[\s，,：:]*|$)/u);
  if (behindRest !== null) {
    const softened = softenPressureObservation(behindRest);
    return {
      text: softened ? `也许${softened}` : fallbackForClass("analysis_scaffold"),
      matchedClass: "analysis_scaffold",
      replacementClass: "soft_observation",
    };
  }

  const judgmentRest = removeLeadingPattern(text, /^\s*我先做一个判断(?:[\s，,：:。！？?!]+|$)/u);
  if (judgmentRest !== null) {
    const softened = softenYouObservation(judgmentRest);
    return {
      text: softened ? `也许${softened}` : fallbackForClass("analysis_scaffold"),
      matchedClass: "analysis_scaffold",
      replacementClass: "soft_observation",
    };
  }

  return null;
}

function matchSystemMetaWording(text: string): SanitizeMatch | null {
  const aiPrefix = /^\s*作为一个\s*AI[，,\s]*/iu.exec(text);
  if (aiPrefix) {
    const afterAi = cleanLeadingSeparators(text.slice(aiPrefix[0].length))
      .replace(/^我不能真正[^，,。！？?!]*[，,]\s*(?:但|但是)?\s*/u, "")
      .replace(/^但(?:是)?\s*/u, "");
    return {
      text: afterAi || fallbackForClass("system_meta_wording"),
      matchedClass: "system_meta_wording",
      replacementClass: "natural_boundary_or_direct_response",
    };
  }

  const inputJudgment = /^\s*根据你的输入[，,\s]*我判断你/u.exec(text);
  if (inputJudgment) {
    const rest = cleanLeadingSeparators(text.slice(inputJudgment[0].length));
    return {
      text: rest ? `你听起来${rest}` : fallbackForClass("system_meta_wording"),
      matchedClass: "system_meta_wording",
      replacementClass: "natural_boundary_or_direct_response",
    };
  }

  const inputPrefix = /^\s*根据你的输入(?:[\s，,：:]+|$)/u.exec(text);
  if (inputPrefix) {
    const rest = cleanLeadingSeparators(text.slice(inputPrefix[0].length)).replace(/^我判断/u, "");
    return {
      text: rest || fallbackForClass("system_meta_wording"),
      matchedClass: "system_meta_wording",
      replacementClass: "natural_boundary_or_direct_response",
    };
  }

  const willPrefix = /^\s*我将会/u.exec(text);
  if (willPrefix) {
    return {
      text: `我会${text.slice(willPrefix[0].length)}`.trimStart(),
      matchedClass: "system_meta_wording",
      replacementClass: "natural_boundary_or_direct_response",
    };
  }

  return null;
}

function metadata(
  input: SpeakableTextSanitizerInput,
  decision: SpeakableTextSanitizerDecision,
  reason: SpeakableTextSanitizerReason,
  overrides: Partial<SpeakableTextSanitizerMetadata> = {},
): SpeakableTextSanitizerMetadata {
  return {
    speakableTextSanitizerDecision: decision,
    speakableTextSanitizerReason: reason,
    speakableTextSanitizerAppliedAt: null,
    speakableTextSanitizerMatchedClass: null,
    speakableTextSanitizerReplacementClass: null,
    speakableTextSanitizerLinkedTurnId: boundedString(input.linkedTurnId),
    speakableTextSanitizerPolicyVersion: POLICY_VERSION,
    ...overrides,
  };
}

export function sanitizeSpeakableTextInternalPhrases(
  input: SpeakableTextSanitizerInput,
): SpeakableTextSanitizerResult {
  const originalText = input.text;
  const match = matchInternalHoldingFraming(originalText) ??
    matchMetaResponseStrategy(originalText) ??
    matchAnalysisScaffold(originalText) ??
    matchSystemMetaWording(originalText);

  if (!match) {
    return {
      text: originalText,
      metadata: metadata(input, "not_applicable", "no_internal_phrase_matched"),
    };
  }

  const nextText = match.text.trim();
  return {
    text: nextText || fallbackForClass(match.matchedClass),
    metadata: metadata(input, "applied", "internal_phrase_sanitized", {
      speakableTextSanitizerAppliedAt: finiteNonNegative(input.nowMs) ?? Date.now(),
      speakableTextSanitizerMatchedClass: match.matchedClass,
      speakableTextSanitizerReplacementClass: match.replacementClass,
    }),
  };
}
