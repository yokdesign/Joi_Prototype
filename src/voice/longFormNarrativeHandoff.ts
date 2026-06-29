export const LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION = "dec-153-v0" as const;
export const LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE = "JOI_LONG_FORM_NARRATIVE_HANDOFF_V0" as const;

export type LongFormNarrativeMode = "story" | "explanation" | "comfort" | "playful" | "narrative_ending";
export type LongFormNarrativeHandoffWarning =
  | "STORY_CONVERSATIONAL_HANDOFF_MISSING"
  | "LONG_FORM_RELATIONAL_REENTRY_MISSING"
  | "ENDING_DOES_NOT_RETURN_TO_USER"
  | "GENERIC_ASSISTANT_ENDING_DETECTED"
  | "ARTICLE_LIKE_STRUCTURE_DETECTED"
  | "TASK_COMPLETION_ENDING_DETECTED"
  | "OWNER_UX_FEELS_LIKE_READING_RISK";
export type LongFormNarrativeHandoffRuntimeStatus = "disabled" | "ok" | "warning";

export interface LongFormNarrativeHandoffInput {
  readonly mode: LongFormNarrativeMode;
  readonly text: string;
}

export interface LongFormNarrativeHandoffEvaluation {
  readonly policyVersion: typeof LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION;
  readonly storyConversationalHandoffPresent: boolean;
  readonly longFormRelationalReentryPresent: boolean;
  readonly endingReturnsToUser: boolean;
  readonly genericAssistantEndingDetected: boolean;
  readonly articleLikeStructureDetected: boolean;
  readonly taskCompletionEndingDetected: boolean;
  readonly ownerUxFeelsLikeReadingRisk: boolean;
  readonly ownerUxFeelsConversationalSignal: boolean;
  readonly softOpeningPresent: boolean;
  readonly emotionalClosurePresent: boolean;
  readonly lowPressureContinuationInvitationPresent: boolean;
  readonly maxContinuousMonologueSentenceCount: number;
  readonly speakableSentenceLengthP95: number;
  readonly detectedBadPatterns: string[];
  readonly detectedGoodPatterns: string[];
}

export interface LongFormNarrativeHandoffRuntimeResult {
  readonly enabled: boolean;
  readonly policyVersion: typeof LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION;
  readonly status: LongFormNarrativeHandoffRuntimeStatus;
  readonly mode: LongFormNarrativeMode | null;
  readonly warnings: LongFormNarrativeHandoffWarning[];
  readonly evaluation: LongFormNarrativeHandoffEvaluation | null;
}

export interface LongFormNarrativeHandoffModeInput {
  readonly userText?: string | null;
  readonly assistantText?: string | null;
}

const genericAssistantEndingPatterns = [
  /如果你还有其他问题[，,]?请随时问我/u,
  /还需要我帮你什么吗/u,
  /如果需要(更多|帮助)[，,]?可以继续/u,
  /希望(?:这|这些|以上)?(?:能|可以)?(?:对你)?有帮助/u,
];

const taskCompletionEndingPatterns = [
  /(^|[。！？!?\n])\s*故事结束[。！？!?]?/u,
  /讲完了/u,
  /以上就是/u,
  /到这里就讲完了/u,
  /综上所述/u,
];

const articleLikePatterns = [
  /首先[，,].*其次[，,].*最后[，,]/su,
  /(^|\n)#{1,4}\s+/u,
  /(^|\n)\s*(一|二|三|四|五|1|2|3)[、.．]/u,
  /总而言之/u,
  /综上所述/u,
];

const softOpeningPatterns = [
  /^(好|嗯|那我|我用|听起来|先别急|可以)[，,。]/u,
  /^我用比较/u,
  /^听起来/u,
  /^这一段先/u,
  /我给你讲/u,
  /我慢慢/u,
];

const emotionalClosurePatterns = [
  /讲到这里就好/u,
  /这一段先停在这里/u,
  /这个安静的地方/u,
  /慢慢陪你/u,
  /不用马上回答/u,
  /我在这里/u,
  /安静陪你/u,
];

const reentryPatterns = [
  /你现在想/u,
  /你想让我/u,
  /你想继续/u,
  /如果你愿意/u,
  /你不用马上/u,
  /我可以(慢慢)?陪你/u,
  /我可以换一种/u,
  /陪你过一遍/u,
  /先在这里歇一下/u,
  /更暖一点|更安静一点|更调皮一点/u,
];

const lowPressurePatterns = [
  /不用马上/u,
  /如果你愿意/u,
  /如果不愿意/u,
  /也可以安静/u,
  /不急着/u,
];

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/gu, " ")
    .split(/(?<=[。！？!?])/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function percentile95(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return sorted[index] ?? 0;
}

function hasAny(patterns: RegExp[], text: string): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function matched(patterns: RegExp[], text: string, label: string): string[] {
  return patterns.flatMap((pattern, index) =>
    pattern.test(text) ? [`${label}_${index + 1}`] : [],
  );
}

function maxContinuousMonologueSentenceCount(sentences: string[]): number {
  let current = 0;
  let max = 0;
  for (const sentence of sentences) {
    current += 1;
    max = Math.max(max, current);
    if (hasAny(reentryPatterns, sentence)) current = 0;
  }
  return max;
}

function requiresStoryHandoff(mode: LongFormNarrativeMode): boolean {
  return mode === "story" || mode === "playful" || mode === "narrative_ending";
}

export function evaluateLongFormNarrativeHandoffPolicy(input: LongFormNarrativeHandoffInput): LongFormNarrativeHandoffEvaluation {
  const text = input.text.trim();
  const sentences = splitSentences(text);
  const finalWindow = sentences.slice(-2).join(" ") || text;
  const genericAssistantEndingDetected = hasAny(genericAssistantEndingPatterns, text);
  const taskCompletionEndingDetected = hasAny(taskCompletionEndingPatterns, text);
  const articleLikeStructureDetected = hasAny(articleLikePatterns, text);
  const longFormRelationalReentryPresent = hasAny(reentryPatterns, finalWindow);
  const endingReturnsToUser = longFormRelationalReentryPresent && !genericAssistantEndingDetected && !taskCompletionEndingDetected;
  const softOpeningPresent = hasAny(softOpeningPatterns, sentences[0] ?? text);
  const emotionalClosurePresent = hasAny(emotionalClosurePatterns, finalWindow);
  const lowPressureContinuationInvitationPresent = hasAny(lowPressurePatterns, finalWindow);
  const speakableSentenceLengthP95 = percentile95(sentences.map((sentence) => Array.from(sentence).length));
  const maxMonologue = maxContinuousMonologueSentenceCount(sentences);
  const storyConversationalHandoffPresent = requiresStoryHandoff(input.mode)
    ? softOpeningPresent && endingReturnsToUser && (emotionalClosurePresent || longFormRelationalReentryPresent)
    : false;
  const ownerUxFeelsLikeReadingRisk =
    !endingReturnsToUser || genericAssistantEndingDetected || taskCompletionEndingDetected || articleLikeStructureDetected || maxMonologue > 5;
  const ownerUxFeelsConversationalSignal =
    softOpeningPresent && longFormRelationalReentryPresent && !genericAssistantEndingDetected && !taskCompletionEndingDetected;

  return {
    policyVersion: LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
    storyConversationalHandoffPresent,
    longFormRelationalReentryPresent,
    endingReturnsToUser,
    genericAssistantEndingDetected,
    articleLikeStructureDetected,
    taskCompletionEndingDetected,
    ownerUxFeelsLikeReadingRisk,
    ownerUxFeelsConversationalSignal,
    softOpeningPresent,
    emotionalClosurePresent,
    lowPressureContinuationInvitationPresent,
    maxContinuousMonologueSentenceCount: maxMonologue,
    speakableSentenceLengthP95,
    detectedBadPatterns: [
      ...matched(genericAssistantEndingPatterns, text, "generic_assistant_ending"),
      ...matched(taskCompletionEndingPatterns, text, "task_completion_ending"),
      ...matched(articleLikePatterns, text, "article_like_structure"),
    ],
    detectedGoodPatterns: [
      ...(softOpeningPresent ? ["soft_opening"] : []),
      ...(emotionalClosurePresent ? ["emotional_closure"] : []),
      ...(longFormRelationalReentryPresent ? ["relational_reentry"] : []),
      ...(lowPressureContinuationInvitationPresent ? ["low_pressure_invitation"] : []),
    ],
  };
}


export function isLongFormNarrativeHandoffRuntimeEvalEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env[LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE] === "true";
}

export function detectLongFormNarrativeHandoffMode(input: LongFormNarrativeHandoffModeInput): LongFormNarrativeMode | null {
  const userText = (input.userText ?? "").trim();
  const assistantText = (input.assistantText ?? "").trim();
  const combined = `${userText}
${assistantText}`;
  if (!combined.trim()) return null;
  if (/故事|寓言|童话|讲一段|讲个|睡前/u.test(combined)) return "story";
  if (/解释|为什么|原理|怎么理解|说明一下/u.test(combined)) return "explanation";
  if (/安慰|难过|压力|累|害怕|陪陪/u.test(combined)) return "comfort";
  if (/开玩笑|逗我|调皮|有趣/u.test(combined)) return "playful";
  if (/讲完了|故事结束|这一段先/u.test(assistantText)) return "narrative_ending";
  const sentenceCount = splitSentences(assistantText).length;
  return sentenceCount >= 6 || Array.from(assistantText).length >= 240 ? "narrative_ending" : null;
}

function warningsForEvaluation(
  mode: LongFormNarrativeMode,
  evaluation: LongFormNarrativeHandoffEvaluation,
): LongFormNarrativeHandoffWarning[] {
  const warnings: LongFormNarrativeHandoffWarning[] = [];
  if (requiresStoryHandoff(mode) && !evaluation.storyConversationalHandoffPresent) {
    warnings.push("STORY_CONVERSATIONAL_HANDOFF_MISSING");
  }
  if (!evaluation.longFormRelationalReentryPresent) warnings.push("LONG_FORM_RELATIONAL_REENTRY_MISSING");
  if (!evaluation.endingReturnsToUser) warnings.push("ENDING_DOES_NOT_RETURN_TO_USER");
  if (evaluation.genericAssistantEndingDetected) warnings.push("GENERIC_ASSISTANT_ENDING_DETECTED");
  if (evaluation.articleLikeStructureDetected) warnings.push("ARTICLE_LIKE_STRUCTURE_DETECTED");
  if (evaluation.taskCompletionEndingDetected) warnings.push("TASK_COMPLETION_ENDING_DETECTED");
  if (evaluation.ownerUxFeelsLikeReadingRisk) warnings.push("OWNER_UX_FEELS_LIKE_READING_RISK");
  return [...new Set(warnings)];
}

export function evaluateLongFormNarrativeHandoffRuntimeGate(input: {
  readonly enabled: boolean;
  readonly mode: LongFormNarrativeMode | null;
  readonly text: string;
}): LongFormNarrativeHandoffRuntimeResult {
  if (!input.enabled || !input.mode || !input.text.trim()) {
    return {
      enabled: false,
      policyVersion: LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
      status: "disabled",
      mode: input.mode,
      warnings: [],
      evaluation: null,
    };
  }

  const evaluation = evaluateLongFormNarrativeHandoffPolicy({ mode: input.mode, text: input.text });
  const warnings = warningsForEvaluation(input.mode, evaluation);
  return {
    enabled: true,
    policyVersion: LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
    status: warnings.length ? "warning" : "ok",
    mode: input.mode,
    warnings,
    evaluation,
  };
}
