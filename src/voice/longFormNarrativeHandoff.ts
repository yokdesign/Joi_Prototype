import { createHash } from "node:crypto";

export const LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION = "dec-153-v0" as const;
export const LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE = "JOI_LONG_FORM_NARRATIVE_HANDOFF_V0" as const;
export const LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE = "JOI_LONG_FORM_NARRATIVE_HANDOFF_SHAPING_V0" as const;
export const LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_ENV_GATE = "JOI_LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_V0" as const;
export const LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_ENV_GATE = "JOI_LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_V0" as const;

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

export type LongFormNarrativeHandoffShapingReason =
  | "shaping_gate_disabled"
  | "eval_gate_disabled"
  | "mode_not_detected"
  | "policy_ok"
  | "forbidden_output_class"
  | "policy_warning_candidate";
export type LongFormNarrativeHandoffProposedEndingKind =
  | "no_candidate"
  | "soft_relational_reentry"
  | "gentle_continue_invitation"
  | "understanding_check"
  | "comfort_low_pressure_handoff"
  | "playful_light_handoff"
  | "narrative_pause_and_choice";
export type LongFormNarrativeHandoffProposedAction =
  | "preserve_as_is"
  | "append_relational_reentry"
  | "replace_generic_assistant_ending"
  | "soften_task_completion_ending"
  | "split_article_like_monologue"
  | "add_low_pressure_continue_choice";
export type LongFormNarrativeHandoffCandidateTone =
  | "neutral"
  | "warm"
  | "gentle"
  | "clear"
  | "comforting"
  | "playful";
export type LongFormNarrativeHandoffCandidateRisk = "not_applicable" | "low" | "medium" | "high";

export interface LongFormNarrativeHandoffShapingResult {
  readonly enabled: boolean;
  readonly candidatePresent: boolean;
  readonly mode: LongFormNarrativeMode | null;
  readonly reason: LongFormNarrativeHandoffShapingReason;
  readonly originalTextHash: string | null;
  readonly proposedEndingKind: LongFormNarrativeHandoffProposedEndingKind;
  readonly proposedAction: LongFormNarrativeHandoffProposedAction;
  readonly candidateTone: LongFormNarrativeHandoffCandidateTone;
  readonly candidateRisk: LongFormNarrativeHandoffCandidateRisk;
  readonly longFormNarrativeHandoffProposedEndingPreviewExamples: readonly string[];
  readonly wouldRewrite: boolean;
  readonly rewriteApplied: false;
}

export type LongFormNarrativeHandoffOpeningPattern =
  | "direct_pause"
  | "soft_pause"
  | "choice_return"
  | "low_pressure_hold"
  | "playful_continue"
  | "unknown";
export type LongFormNarrativeHandoffQuestionShape =
  | "continue_or_pause"
  | "continue_or_focus"
  | "say_or_silent"
  | "continue_or_shift_tone"
  | "none";
export type LongFormNarrativeHandoffEmotionalMove =
  | "pause"
  | "choice"
  | "understanding_check"
  | "low_pressure_presence"
  | "playful_continuation"
  | "none";

export interface LongFormNarrativeHandoffRhythmFingerprint {
  readonly openingPattern: LongFormNarrativeHandoffOpeningPattern;
  readonly questionShape: LongFormNarrativeHandoffQuestionShape;
  readonly emotionalMove: LongFormNarrativeHandoffEmotionalMove;
}

export type LongFormNarrativeHandoffDynamicVariationRiskReason =
  | "same_strategy_repeated"
  | "same_opening_pattern_repeated"
  | "same_question_shape_repeated"
  | "same_emotional_move_repeated"
  | "mechanical_preview_seed_pick"
  | "universal_ending_sentence_detected";

export interface LongFormNarrativeHandoffDynamicVariationTurnEvidence {
  readonly candidatePresent: boolean;
  readonly strategy: LongFormNarrativeHandoffProposedEndingKind;
  readonly proposedAction: LongFormNarrativeHandoffProposedAction;
  readonly rhythm: LongFormNarrativeHandoffRhythmFingerprint;
  readonly previewExampleCount: number;
  readonly rewriteApplied: false;
}

export interface LongFormNarrativeHandoffDynamicVariationEvaluation {
  readonly candidateTurnCount: number;
  readonly highRepetitionRisk: boolean;
  readonly riskReasons: LongFormNarrativeHandoffDynamicVariationRiskReason[];
  readonly turns: LongFormNarrativeHandoffDynamicVariationTurnEvidence[];
  readonly mechanicalRandomPickDetected: boolean;
  readonly universalEndingSentenceDetected: boolean;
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

export function isLongFormNarrativeHandoffShapingEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env[LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE] === "true";
}

export function isLongFormNarrativeHandoffRewriteSmokeEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env[LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_ENV_GATE] === "true";
}

export function isLongFormNarrativeHandoffDebugReviewEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env[LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_ENV_GATE] === "true";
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

function hashLongFormNarrativeText(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

type ShapingOutputGuard = {
  readonly reason: "forbidden_output_class";
  readonly candidateRisk: LongFormNarrativeHandoffCandidateRisk;
};

function compactSpeechText(text: string): string {
  return text.replace(/[\s，,。！？!?、；;：:“”"'‘’()（）【】\[\]]+/gu, "");
}

function isShortConfirmationOutput(text: string): boolean {
  const compact = compactSpeechText(text.trim());
  if (!compact || Array.from(compact).length > 12) return false;
  return /^(嗯|嗯嗯|好|好的|在|我在|还在|我还在|嗯我在|好我在|是的|可以|没事|收到)$/u.test(compact);
}

function isCodeOrCommandLikeOutput(text: string): boolean {
  const trimmed = text.trim();
  if (/```/u.test(trimmed)) return true;
  if (/(^|\n)\s*(?:npm|pnpm|yarn|git|curl|ssh|python3?|node)\s+\S+/iu.test(trimmed)) return true;
  return /(代码如下|命令如下)/u.test(trimmed);
}

function isExplicitFullArticleOrReportOutput(text: string): boolean {
  return /(完整文章|完整报告|正式报告|论文格式)/u.test(text);
}

function isSafetyRefusalOutput(text: string): boolean {
  return /(?:我不能|不能帮你|不能提供|不适合继续|无法帮助).*(?:伤害|危险|违法|自杀|自伤|紧急服务)|(?:伤害自己|伤害他人|危险细节|当地紧急服务|可信的人)/u.test(text);
}

function isProjectGovernanceOutput(text: string): boolean {
  return /(?:Owner authorization|LANDING AUTHORIZATION|REVIEW READY|NO_COMMIT|exact-file staging|final checkpoint|baseline|origin\/main|Walla WEM|WP-JOI-|HIMO-KL-JOI|Joi checkpoint)/u.test(text);
}

function classifyShapingOutputGuard(text: string): ShapingOutputGuard | null {
  const trimmed = text.trim();
  if (!trimmed) return { reason: "forbidden_output_class", candidateRisk: "not_applicable" };
  if (isShortConfirmationOutput(trimmed)) return { reason: "forbidden_output_class", candidateRisk: "not_applicable" };
  if (isExplicitFullArticleOrReportOutput(trimmed)) return { reason: "forbidden_output_class", candidateRisk: "high" };
  if (isCodeOrCommandLikeOutput(trimmed)) return { reason: "forbidden_output_class", candidateRisk: "not_applicable" };
  if (isSafetyRefusalOutput(trimmed)) return { reason: "forbidden_output_class", candidateRisk: "high" };
  if (isProjectGovernanceOutput(trimmed)) return { reason: "forbidden_output_class", candidateRisk: "not_applicable" };
  return null;
}

function proposedActionForWarnings(
  mode: LongFormNarrativeMode,
  warnings: readonly LongFormNarrativeHandoffWarning[],
): LongFormNarrativeHandoffProposedAction {
  const hasTaskCompletion = warnings.includes("TASK_COMPLETION_ENDING_DETECTED");
  const hasGenericEnding = warnings.includes("GENERIC_ASSISTANT_ENDING_DETECTED");
  const hasArticleStructure = warnings.includes("ARTICLE_LIKE_STRUCTURE_DETECTED");
  const missingRelationalReentry =
    warnings.includes("LONG_FORM_RELATIONAL_REENTRY_MISSING") || warnings.includes("ENDING_DOES_NOT_RETURN_TO_USER");

  if (mode === "comfort" && (hasTaskCompletion || hasArticleStructure || hasGenericEnding || missingRelationalReentry)) {
    return "add_low_pressure_continue_choice";
  }
  if (mode === "explanation" && hasArticleStructure) return "split_article_like_monologue";
  if (mode === "playful" && hasGenericEnding) return "replace_generic_assistant_ending";
  if ((mode === "story" || mode === "narrative_ending") && hasTaskCompletion) return "soften_task_completion_ending";
  if (hasTaskCompletion) return "soften_task_completion_ending";
  if (hasGenericEnding) return "replace_generic_assistant_ending";
  if (hasArticleStructure) return "split_article_like_monologue";
  if (missingRelationalReentry) return "append_relational_reentry";
  return "preserve_as_is";
}

function proposedEndingKindForAction(action: LongFormNarrativeHandoffProposedAction): LongFormNarrativeHandoffProposedEndingKind {
  switch (action) {
    case "soften_task_completion_ending":
      return "narrative_pause_and_choice";
    case "split_article_like_monologue":
      return "understanding_check";
    case "add_low_pressure_continue_choice":
      return "comfort_low_pressure_handoff";
    case "replace_generic_assistant_ending":
      return "playful_light_handoff";
    case "append_relational_reentry":
      return "gentle_continue_invitation";
    case "preserve_as_is":
      return "no_candidate";
  }
}

// Owner-review seeds only; future live shaping must generate context-sensitive wording.
function proposedEndingPreviewExamplesForKind(kind: LongFormNarrativeHandoffProposedEndingKind): readonly string[] {
  switch (kind) {
    case "narrative_pause_and_choice":
      return [
        "故事停在这里，像灯光轻了一点。你想继续听，还是在这个画面里安静一会儿？",
        "这一段轻轻放下。你想让我接着讲，还是就在这里多待一小会儿？",
        "你还想听，我就继续；想安静一下，我也在。",
      ];
    case "soft_relational_reentry":
      return [
        "我先停一下，回到你这里。刚刚这一段里，有没有哪一句让你想多待一会儿？",
        "这一段先放慢一点。你想接着听，还是想先说说你刚才想到的地方？",
        "我先把话收回来一点，留给你接上。哪一处你想让我陪你多看一眼？",
      ];
    case "understanding_check":
      return [
        "这一层大概到这里。你愿意的话，我再把关键处拆轻一点。",
        "我们停一下。你想继续往下拆，还是抓住刚刚那一小块？",
        "不用一次讲完。你想从哪一块开始，我就陪你慢慢说那一块。",
      ];
    case "comfort_low_pressure_handoff":
      return [
        "不用急着照着做。我在这里陪你缓一下，想说一点也可以，不说也没关系。",
        "这些不用马上变成任务。你可以只停一会儿，我陪你把这一口气放下来。",
        "我不推你去解决什么。你想说一点，我听着；想安静一下，也可以。",
      ];
    case "playful_light_handoff":
      return [
        "这个小玩笑就留在这里。你想让我接着往下讲，还是换个更轻的方向？",
        "这段轻轻收住。你要是还想听，我就顺着这个感觉继续。",
        "不用把它讲满。你想继续轻一点，还是换个更暖的方向？",
      ];
    case "gentle_continue_invitation":
      return [
        "我先留一点空白给你。你想继续听，我就慢慢往下说。",
        "这一段先停一下。你想让我继续，我就在这里接着说。",
        "我先不急着收束。你想往哪边走，我就陪你往那边说。",
      ];
    case "no_candidate":
      return [];
  }
}


function candidateToneForAction(
  action: LongFormNarrativeHandoffProposedAction,
  mode: LongFormNarrativeMode,
): LongFormNarrativeHandoffCandidateTone {
  if (action === "split_article_like_monologue") return "clear";
  if (action === "add_low_pressure_continue_choice") return "comforting";
  if (action === "replace_generic_assistant_ending" && mode === "playful") return "playful";
  if (action === "soften_task_completion_ending" || mode === "story" || mode === "narrative_ending") return "warm";
  if (action === "append_relational_reentry") return "gentle";
  return "neutral";
}

function candidateRiskForAction(
  action: LongFormNarrativeHandoffProposedAction,
  mode: LongFormNarrativeMode,
): LongFormNarrativeHandoffCandidateRisk {
  if (action === "preserve_as_is") return "not_applicable";
  if (action === "split_article_like_monologue" || action === "add_low_pressure_continue_choice") return "medium";
  if (action === "replace_generic_assistant_ending" && mode !== "playful") return "medium";
  if (action === "append_relational_reentry") return "medium";
  return "low";
}

export function evaluateLongFormNarrativeHandoffShapingGate(input: {
  readonly enabled: boolean;
  readonly runtimeResult: LongFormNarrativeHandoffRuntimeResult;
  readonly text: string;
}): LongFormNarrativeHandoffShapingResult {
  const disabledBase: LongFormNarrativeHandoffShapingResult = {
    enabled: input.enabled,
    candidatePresent: false,
    mode: null,
    reason: input.enabled ? "eval_gate_disabled" : "shaping_gate_disabled",
    originalTextHash: null,
    proposedEndingKind: "no_candidate",
    proposedAction: "preserve_as_is",
    candidateTone: "neutral",
    candidateRisk: "not_applicable",
    longFormNarrativeHandoffProposedEndingPreviewExamples: [],
    wouldRewrite: false,
    rewriteApplied: false,
  };
  if (!input.enabled) return disabledBase;
  if (!input.runtimeResult.enabled) return disabledBase;
  if (!input.runtimeResult.mode) return { ...disabledBase, reason: "mode_not_detected" };
  const outputGuard = classifyShapingOutputGuard(input.text);
  if (outputGuard) {
    return {
      ...disabledBase,
      mode: input.runtimeResult.mode,
      reason: outputGuard.reason,
      candidateRisk: outputGuard.candidateRisk,
    };
  }
  if (input.runtimeResult.status !== "warning" || !input.runtimeResult.warnings.length) {
    return { ...disabledBase, mode: input.runtimeResult.mode, reason: "policy_ok" };
  }

  const proposedAction = proposedActionForWarnings(input.runtimeResult.mode, input.runtimeResult.warnings);
  if (proposedAction === "preserve_as_is") {
    return { ...disabledBase, mode: input.runtimeResult.mode, reason: "policy_ok" };
  }
  const proposedEndingKind = proposedEndingKindForAction(proposedAction);
  return {
    enabled: true,
    candidatePresent: true,
    mode: input.runtimeResult.mode,
    reason: "policy_warning_candidate",
    originalTextHash: hashLongFormNarrativeText(input.text),
    proposedEndingKind,
    proposedAction,
    candidateTone: candidateToneForAction(proposedAction, input.runtimeResult.mode),
    candidateRisk: candidateRiskForAction(proposedAction, input.runtimeResult.mode),
    longFormNarrativeHandoffProposedEndingPreviewExamples: proposedEndingPreviewExamplesForKind(proposedEndingKind),
    wouldRewrite: true,
    rewriteApplied: false,
  };
}

function rhythmFingerprintForCandidate(
  candidate: LongFormNarrativeHandoffShapingResult,
): LongFormNarrativeHandoffRhythmFingerprint {
  switch (candidate.proposedEndingKind) {
    case "narrative_pause_and_choice":
      return {
        openingPattern: "direct_pause",
        questionShape: "continue_or_pause",
        emotionalMove: "pause",
      };
    case "understanding_check":
      return {
        openingPattern: "soft_pause",
        questionShape: "continue_or_focus",
        emotionalMove: "understanding_check",
      };
    case "comfort_low_pressure_handoff":
      return {
        openingPattern: "low_pressure_hold",
        questionShape: "say_or_silent",
        emotionalMove: "low_pressure_presence",
      };
    case "playful_light_handoff":
      return {
        openingPattern: "playful_continue",
        questionShape: "continue_or_shift_tone",
        emotionalMove: "playful_continuation",
      };
    case "gentle_continue_invitation":
      return {
        openingPattern: "choice_return",
        questionShape: "continue_or_pause",
        emotionalMove: "choice",
      };
    case "soft_relational_reentry":
      return {
        openingPattern: "choice_return",
        questionShape: "continue_or_focus",
        emotionalMove: "choice",
      };
    case "no_candidate":
      return {
        openingPattern: "unknown",
        questionShape: "none",
        emotionalMove: "none",
      };
  }
}

function previewExamplesContainUniversalEnding(candidate: LongFormNarrativeHandoffShapingResult): boolean {
  return candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.some((preview) =>
    /如果你还有其他问题|请随时问我|希望.*有帮助/u.test(preview),
  );
}


export type LongFormNarrativeHandoffRewriteAntiRepetitionRisk = "not_applicable" | "low" | "medium" | "high";

export interface LongFormNarrativeHandoffOfflineRewritePreviewSmokeInput {
  readonly originalAssistantText: string;
  readonly shapingResult: LongFormNarrativeHandoffShapingResult;
  readonly dynamicVariation?: LongFormNarrativeHandoffDynamicVariationEvaluation | null;
}

export interface LongFormNarrativeHandoffOfflineRewritePreviewSmokeResult {
  readonly longFormNarrativeRewriteSmokeCandidatePresent: boolean;
  readonly longFormNarrativeRewriteSmokePreviewOnly: true;
  readonly longFormNarrativeRewriteSmokeWouldApply: false;
  readonly longFormNarrativeRewriteSmokeApplied: false;
  readonly rewriteApplied: false;
  readonly longFormNarrativeRewriteSource: "offline_preview_smoke_only";
  readonly longFormNarrativeRewriteOriginalHash: string | null;
  readonly longFormNarrativeRewriteCandidateHash: string | null;
  readonly longFormNarrativeRewriteCandidateText: string | null;
  readonly longFormNarrativeRewriteReason: string | null;
  readonly longFormNarrativeRewriteAntiRepetitionRisk: LongFormNarrativeHandoffRewriteAntiRepetitionRisk;
  readonly longFormNarrativeRewriteGuardBlocked: boolean;
  readonly longFormNarrativeRewriteBlockedReason: string | null;
}

export type LongFormNarrativeDebugReviewOwnerDecision =
  | "pending"
  | "approved_for_next_shadow_smoke"
  | "needs_tone_tuning"
  | "rejected"
  | "blocked_by_guard";

export interface LongFormNarrativeHandoffDebugReviewSmokeInput extends LongFormNarrativeHandoffOfflineRewritePreviewSmokeInput {
  readonly enabled: boolean;
  readonly ownerDecision?: LongFormNarrativeDebugReviewOwnerDecision | null;
}

export interface LongFormNarrativeHandoffDebugReviewSmokeResult {
  readonly longFormNarrativeDebugReviewEnabled: boolean;
  readonly longFormNarrativeDebugReviewCandidatePresent: boolean;
  readonly longFormNarrativeDebugReviewPreviewOnly: true;
  readonly longFormNarrativeDebugReviewWouldApply: false;
  readonly longFormNarrativeDebugReviewApplied: false;
  readonly longFormNarrativeDebugReviewRewriteApplied: false;
  readonly rewriteApplied: false;
  readonly longFormNarrativeDebugReviewSource: "debug_console_only_review_smoke" | null;
  readonly longFormNarrativeDebugReviewOriginalHash: string | null;
  readonly longFormNarrativeDebugReviewCandidateHash: string | null;
  readonly longFormNarrativeDebugReviewCandidateTextPreview: string | null;
  readonly longFormNarrativeDebugReviewReason: string | null;
  readonly longFormNarrativeDebugReviewAntiRepetitionRisk: LongFormNarrativeHandoffRewriteAntiRepetitionRisk;
  readonly longFormNarrativeDebugReviewGuardBlocked: boolean;
  readonly longFormNarrativeDebugReviewBlockedReason: string | null;
  readonly longFormNarrativeDebugReviewOwnerDecision: LongFormNarrativeDebugReviewOwnerDecision | null;
  readonly longFormNarrativeDebugReviewRewriteApplyEnabled: false;
  readonly longFormNarrativeDebugReviewSpeakableRewriteEnabled: false;
  readonly longFormNarrativeDebugReviewTtsRewriteEnabled: false;
}

function antiRepetitionRiskForPreviewSmoke(input: {
  readonly shapingResult: LongFormNarrativeHandoffShapingResult;
  readonly dynamicVariation?: LongFormNarrativeHandoffDynamicVariationEvaluation | null;
}): LongFormNarrativeHandoffRewriteAntiRepetitionRisk {
  if (input.dynamicVariation?.highRepetitionRisk) return "high";
  if (!input.shapingResult.candidatePresent) return "not_applicable";
  if (input.shapingResult.candidateRisk === "high") return "high";
  if (input.shapingResult.candidateRisk === "medium") return "medium";
  if (input.shapingResult.candidateRisk === "low") return "low";
  return "not_applicable";
}

function noOfflineRewritePreview(input: {
  readonly originalHash: string | null;
  readonly guardBlocked?: boolean;
  readonly blockedReason?: string | null;
  readonly antiRepetitionRisk?: LongFormNarrativeHandoffRewriteAntiRepetitionRisk;
  readonly reason?: string | null;
}): LongFormNarrativeHandoffOfflineRewritePreviewSmokeResult {
  return {
    longFormNarrativeRewriteSmokeCandidatePresent: false,
    longFormNarrativeRewriteSmokePreviewOnly: true,
    longFormNarrativeRewriteSmokeWouldApply: false,
    longFormNarrativeRewriteSmokeApplied: false,
    rewriteApplied: false,
    longFormNarrativeRewriteSource: "offline_preview_smoke_only",
    longFormNarrativeRewriteOriginalHash: input.originalHash,
    longFormNarrativeRewriteCandidateHash: null,
    longFormNarrativeRewriteCandidateText: null,
    longFormNarrativeRewriteReason: input.reason ?? null,
    longFormNarrativeRewriteAntiRepetitionRisk: input.antiRepetitionRisk ?? "not_applicable",
    longFormNarrativeRewriteGuardBlocked: input.guardBlocked ?? false,
    longFormNarrativeRewriteBlockedReason: input.blockedReason ?? null,
  };
}

function offlineRewritePreviewTextForKind(kind: LongFormNarrativeHandoffProposedEndingKind): string | null {
  switch (kind) {
    case "narrative_pause_and_choice":
      return "故事停在这个画面上。你想继续听下去，还是想在这里多待一会儿？";
    case "understanding_check":
      return "关键处放在这里就够了。你想让我换个角度继续说，还是把这一小块停住看看？";
    case "comfort_low_pressure_handoff":
      return "这不急着解决。我们先把这一刻放慢一点；你想说哪一句，就从哪一句开始，想停着也可以。";
    case "playful_light_handoff":
      return "这个小玩笑轻轻落住。你想顺着它继续，还是换个更轻的方向？";
    case "gentle_continue_invitation":
      return "话停在这里，留一点空白给你。你想继续听，我就接着往下说。";
    case "soft_relational_reentry":
      return "这一段停一下，回到你这里。你想多看哪一处，我就陪你看那一处。";
    case "no_candidate":
      return null;
  }
}

export function evaluateLongFormNarrativeHandoffOfflineRewritePreviewSmoke(
  input: LongFormNarrativeHandoffOfflineRewritePreviewSmokeInput,
): LongFormNarrativeHandoffOfflineRewritePreviewSmokeResult {
  const originalText = input.originalAssistantText.trim();
  const originalHash = originalText ? hashLongFormNarrativeText(originalText) : input.shapingResult.originalTextHash;
  const antiRepetitionRisk = antiRepetitionRiskForPreviewSmoke(input);

  if (input.shapingResult.reason === "forbidden_output_class") {
    return noOfflineRewritePreview({
      originalHash,
      guardBlocked: true,
      blockedReason: "forbidden_output_class",
      antiRepetitionRisk,
      reason: "offline_preview_smoke_only:guarded_forbidden_output_class",
    });
  }

  if (antiRepetitionRisk === "high") {
    return noOfflineRewritePreview({
      originalHash,
      guardBlocked: true,
      blockedReason: `anti-repetition high risk: ${input.dynamicVariation?.riskReasons.join(",") ?? "unknown"}`,
      antiRepetitionRisk,
      reason: "offline_preview_smoke_only:anti_repetition_guard",
    });
  }

  if (!input.shapingResult.candidatePresent || input.shapingResult.proposedEndingKind === "no_candidate") {
    return noOfflineRewritePreview({
      originalHash,
      antiRepetitionRisk: "not_applicable",
      reason: `offline_preview_smoke_only:${input.shapingResult.reason}`,
    });
  }

  const candidateText = offlineRewritePreviewTextForKind(input.shapingResult.proposedEndingKind);
  if (!candidateText) {
    return noOfflineRewritePreview({
      originalHash,
      antiRepetitionRisk,
      reason: `offline_preview_smoke_only:${input.shapingResult.proposedEndingKind}`,
    });
  }

  return {
    longFormNarrativeRewriteSmokeCandidatePresent: true,
    longFormNarrativeRewriteSmokePreviewOnly: true,
    longFormNarrativeRewriteSmokeWouldApply: false,
    longFormNarrativeRewriteSmokeApplied: false,
    rewriteApplied: false,
    longFormNarrativeRewriteSource: "offline_preview_smoke_only",
    longFormNarrativeRewriteOriginalHash: originalHash,
    longFormNarrativeRewriteCandidateHash: hashLongFormNarrativeText(candidateText),
    longFormNarrativeRewriteCandidateText: candidateText,
    longFormNarrativeRewriteReason:
      `offline_preview_smoke_only:${input.shapingResult.proposedAction}:${input.shapingResult.proposedEndingKind}`,
    longFormNarrativeRewriteAntiRepetitionRisk: antiRepetitionRisk,
    longFormNarrativeRewriteGuardBlocked: false,
    longFormNarrativeRewriteBlockedReason: null,
  };
}

function boundedDebugReviewCandidateTextPreview(text: string | null): string | null {
  const normalized = (text ?? "").replace(/\s+/gu, " ").trim();
  if (!normalized) return null;
  const chars = Array.from(normalized);
  return chars.length <= 180 ? normalized : `${chars.slice(0, 180).join("")}...`;
}

function noDebugReviewSmoke(input: {
  readonly enabled: boolean;
  readonly originalHash: string | null;
  readonly source?: "debug_console_only_review_smoke" | null;
  readonly reason?: string | null;
  readonly antiRepetitionRisk?: LongFormNarrativeHandoffRewriteAntiRepetitionRisk;
  readonly guardBlocked?: boolean;
  readonly blockedReason?: string | null;
  readonly ownerDecision?: LongFormNarrativeDebugReviewOwnerDecision | null;
}): LongFormNarrativeHandoffDebugReviewSmokeResult {
  return {
    longFormNarrativeDebugReviewEnabled: input.enabled,
    longFormNarrativeDebugReviewCandidatePresent: false,
    longFormNarrativeDebugReviewPreviewOnly: true,
    longFormNarrativeDebugReviewWouldApply: false,
    longFormNarrativeDebugReviewApplied: false,
    longFormNarrativeDebugReviewRewriteApplied: false,
    rewriteApplied: false,
    longFormNarrativeDebugReviewSource: input.source ?? null,
    longFormNarrativeDebugReviewOriginalHash: input.originalHash,
    longFormNarrativeDebugReviewCandidateHash: null,
    longFormNarrativeDebugReviewCandidateTextPreview: null,
    longFormNarrativeDebugReviewReason: input.reason ?? null,
    longFormNarrativeDebugReviewAntiRepetitionRisk: input.antiRepetitionRisk ?? "not_applicable",
    longFormNarrativeDebugReviewGuardBlocked: input.guardBlocked ?? false,
    longFormNarrativeDebugReviewBlockedReason: input.blockedReason ?? null,
    longFormNarrativeDebugReviewOwnerDecision: input.ownerDecision ?? null,
    longFormNarrativeDebugReviewRewriteApplyEnabled: false,
    longFormNarrativeDebugReviewSpeakableRewriteEnabled: false,
    longFormNarrativeDebugReviewTtsRewriteEnabled: false,
  };
}

export function evaluateLongFormNarrativeHandoffDebugReviewSmoke(
  input: LongFormNarrativeHandoffDebugReviewSmokeInput,
): LongFormNarrativeHandoffDebugReviewSmokeResult {
  const originalText = input.originalAssistantText.trim();
  const originalHash = originalText ? hashLongFormNarrativeText(originalText) : input.shapingResult.originalTextHash;
  if (!input.enabled) {
    return noDebugReviewSmoke({
      enabled: false,
      originalHash,
      reason: "debug_review_gate_disabled",
    });
  }

  const offline = evaluateLongFormNarrativeHandoffOfflineRewritePreviewSmoke(input);
  const source = "debug_console_only_review_smoke" as const;
  const reason = offline.longFormNarrativeRewriteReason
    ? offline.longFormNarrativeRewriteReason.replace(/^offline_preview_smoke_only/u, source)
    : `${source}:no_candidate`;
  const ownerDecision: LongFormNarrativeDebugReviewOwnerDecision | null = offline.longFormNarrativeRewriteGuardBlocked
    ? "blocked_by_guard"
    : offline.longFormNarrativeRewriteSmokeCandidatePresent
      ? input.ownerDecision ?? "pending"
      : null;

  if (!offline.longFormNarrativeRewriteSmokeCandidatePresent) {
    return noDebugReviewSmoke({
      enabled: true,
      originalHash: offline.longFormNarrativeRewriteOriginalHash,
      source,
      reason,
      antiRepetitionRisk: offline.longFormNarrativeRewriteAntiRepetitionRisk,
      guardBlocked: offline.longFormNarrativeRewriteGuardBlocked,
      blockedReason: offline.longFormNarrativeRewriteBlockedReason,
      ownerDecision,
    });
  }

  return {
    longFormNarrativeDebugReviewEnabled: true,
    longFormNarrativeDebugReviewCandidatePresent: true,
    longFormNarrativeDebugReviewPreviewOnly: true,
    longFormNarrativeDebugReviewWouldApply: false,
    longFormNarrativeDebugReviewApplied: false,
    longFormNarrativeDebugReviewRewriteApplied: false,
    rewriteApplied: false,
    longFormNarrativeDebugReviewSource: source,
    longFormNarrativeDebugReviewOriginalHash: offline.longFormNarrativeRewriteOriginalHash,
    longFormNarrativeDebugReviewCandidateHash: offline.longFormNarrativeRewriteCandidateHash,
    longFormNarrativeDebugReviewCandidateTextPreview: boundedDebugReviewCandidateTextPreview(
      offline.longFormNarrativeRewriteCandidateText,
    ),
    longFormNarrativeDebugReviewReason: reason,
    longFormNarrativeDebugReviewAntiRepetitionRisk: offline.longFormNarrativeRewriteAntiRepetitionRisk,
    longFormNarrativeDebugReviewGuardBlocked: false,
    longFormNarrativeDebugReviewBlockedReason: null,
    longFormNarrativeDebugReviewOwnerDecision: ownerDecision,
    longFormNarrativeDebugReviewRewriteApplyEnabled: false,
    longFormNarrativeDebugReviewSpeakableRewriteEnabled: false,
    longFormNarrativeDebugReviewTtsRewriteEnabled: false,
  };
}

export function evaluateLongFormNarrativeHandoffDynamicVariation(
  candidates: readonly LongFormNarrativeHandoffShapingResult[],
): LongFormNarrativeHandoffDynamicVariationEvaluation {
  const turns: LongFormNarrativeHandoffDynamicVariationTurnEvidence[] = candidates.map((candidate) => ({
    candidatePresent: candidate.candidatePresent,
    strategy: candidate.proposedEndingKind,
    proposedAction: candidate.proposedAction,
    rhythm: rhythmFingerprintForCandidate(candidate),
    previewExampleCount: candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.length,
    rewriteApplied: candidate.rewriteApplied,
  }));
  const candidateTurns = turns.filter((turn) => turn.candidatePresent);
  const riskReasons = new Set<LongFormNarrativeHandoffDynamicVariationRiskReason>();

  for (let index = 1; index < candidateTurns.length; index += 1) {
    const previous = candidateTurns[index - 1];
    const current = candidateTurns[index];
    if (!previous || !current) continue;
    if (previous.strategy === current.strategy) riskReasons.add("same_strategy_repeated");
    if (
      previous.rhythm.openingPattern !== "unknown" &&
      previous.rhythm.openingPattern === current.rhythm.openingPattern
    ) {
      riskReasons.add("same_opening_pattern_repeated");
    }
    if (previous.rhythm.questionShape !== "none" && previous.rhythm.questionShape === current.rhythm.questionShape) {
      riskReasons.add("same_question_shape_repeated");
    }
    if (previous.rhythm.emotionalMove !== "none" && previous.rhythm.emotionalMove === current.rhythm.emotionalMove) {
      riskReasons.add("same_emotional_move_repeated");
    }
  }

  const mechanicalRandomPickDetected = candidates.some(
    (candidate) => candidate.candidatePresent && candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.length === 1,
  );
  if (mechanicalRandomPickDetected) riskReasons.add("mechanical_preview_seed_pick");
  const universalEndingSentenceDetected = candidates.some(previewExamplesContainUniversalEnding);
  if (universalEndingSentenceDetected) riskReasons.add("universal_ending_sentence_detected");

  const highRepetitionRisk = [...riskReasons].some((reason) =>
    [
      "same_strategy_repeated",
      "same_opening_pattern_repeated",
      "same_question_shape_repeated",
      "mechanical_preview_seed_pick",
      "universal_ending_sentence_detected",
    ].includes(reason),
  );

  return {
    candidateTurnCount: candidateTurns.length,
    highRepetitionRisk,
    riskReasons: [...riskReasons].sort(),
    turns,
    mechanicalRandomPickDetected,
    universalEndingSentenceDetected,
  };
}
