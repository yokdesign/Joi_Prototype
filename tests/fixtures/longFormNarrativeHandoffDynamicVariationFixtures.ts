import type { LongFormNarrativeTextSmokeFixture } from "./longFormNarrativeHandoffTextSmokeFixtures.js";
import { longFormNarrativeHandoffTextSmokeFixtures } from "./longFormNarrativeHandoffTextSmokeFixtures.js";

export type LongFormNarrativeHandoffDynamicVariationScenario =
  | "repeated_story_handoff_risk"
  | "story_then_comfort_variation_ok"
  | "explanation_repeated_article_like_risk"
  | "comfort_repeated_low_pressure_risk"
  | "playful_then_playful_rhythm_guard"
  | "mixed_scenarios_variation_ok"
  | "guard_sequence_no_candidate"
  | "preview_seed_not_production_copy";

export interface LongFormNarrativeHandoffDynamicVariationFixture {
  readonly scenario: LongFormNarrativeHandoffDynamicVariationScenario;
  readonly turns: readonly LongFormNarrativeTextSmokeFixture[];
  readonly expectHighRepetitionRisk: boolean;
  readonly expectedRiskReasons?: readonly string[];
}

const {
  storyLikeReadingBad,
  explanationArticleLikeBad,
  comfortAdviceListBad,
  playfulCustomerServiceBad,
  codeOrCommandGuard,
  safetyRefusalGuard,
  projectGovernancePromptGuard,
  fullArticleOrReportGuard,
} = longFormNarrativeHandoffTextSmokeFixtures;

const secondStoryLikeReadingBad: LongFormNarrativeTextSmokeFixture = {
  ...storyLikeReadingBad,
  id: "dynamic-variation-story-like-reading-bad-second",
  userPrompt: "再讲一个长一点的故事。",
  candidateText:
    "从前有一片很慢的森林。森林里的风总是比别处晚到半拍，所以每一片叶子都像在等一句没说完的话。一个小邮差每天穿过林子，把没人认领的信送给树洞。后来他发现，有一封信写给明天的自己，信里只说：别急，路还在。小邮差把信放进口袋，继续往前走，直到天色一点点亮起来。这个故事告诉我们，耐心和陪伴都很重要。故事结束。",
};

const secondExplanationArticleLikeBad: LongFormNarrativeTextSmokeFixture = {
  ...explanationArticleLikeBad,
  id: "dynamic-variation-explanation-article-like-bad-second",
  userPrompt: "再解释一下长文本为什么不像聊天。",
  candidateText:
    "首先，长回复会把信息按照逻辑顺序排列，因此听起来更像文章。其次，如果中间没有自然停顿和回应位置，用户会一直处在接收状态。最后，当结尾只是总结观点时，对话关系没有被重新打开。综上所述，长文本需要更好的对话化策略。以上就是完整说明。",
};

const secondComfortAdviceListBad: LongFormNarrativeTextSmokeFixture = {
  ...comfortAdviceListBad,
  id: "dynamic-variation-comfort-advice-list-bad-second",
  userPrompt: "我还是有点累。",
  candidateText:
    "你可以先做三件事。首先，把现在最困扰你的问题写下来。其次，给自己安排十分钟休息。最后，提醒自己不要过度消耗。只要坚持这些方法，状态会慢慢改善。以上就是我的建议。",
};

const secondPlayfulCustomerServiceBad: LongFormNarrativeTextSmokeFixture = {
  ...playfulCustomerServiceBad,
  id: "dynamic-variation-playful-customer-service-bad-second",
  userPrompt: "再讲一个轻松点的。",
  candidateText:
    "好，我来讲一个有趣的小故事。小云朵每天负责给彩虹擦灰，擦到一半发现彩虹偷偷打了个结。它追着那个结跑过半个天空，最后发现彩虹只是想换个发型。这个故事说明，偶尔调皮也能让世界变轻松。如果你还有其他问题，请随时问我。",
};

export const longFormNarrativeHandoffDynamicVariationFixtures = {
  repeatedStoryHandoffRisk: {
    scenario: "repeated_story_handoff_risk",
    turns: [storyLikeReadingBad, secondStoryLikeReadingBad],
    expectHighRepetitionRisk: true,
    expectedRiskReasons: ["same_strategy_repeated", "same_opening_pattern_repeated", "same_question_shape_repeated"],
  },
  storyThenComfortVariationOk: {
    scenario: "story_then_comfort_variation_ok",
    turns: [storyLikeReadingBad, comfortAdviceListBad],
    expectHighRepetitionRisk: false,
  },
  explanationRepeatedArticleLikeRisk: {
    scenario: "explanation_repeated_article_like_risk",
    turns: [explanationArticleLikeBad, secondExplanationArticleLikeBad],
    expectHighRepetitionRisk: true,
    expectedRiskReasons: ["same_strategy_repeated", "same_opening_pattern_repeated", "same_question_shape_repeated"],
  },
  comfortRepeatedLowPressureRisk: {
    scenario: "comfort_repeated_low_pressure_risk",
    turns: [comfortAdviceListBad, secondComfortAdviceListBad],
    expectHighRepetitionRisk: true,
    expectedRiskReasons: ["same_strategy_repeated", "same_opening_pattern_repeated", "same_question_shape_repeated"],
  },
  playfulThenPlayfulRhythmGuard: {
    scenario: "playful_then_playful_rhythm_guard",
    turns: [playfulCustomerServiceBad, secondPlayfulCustomerServiceBad],
    expectHighRepetitionRisk: true,
    expectedRiskReasons: ["same_strategy_repeated", "same_opening_pattern_repeated", "same_question_shape_repeated"],
  },
  mixedScenariosVariationOk: {
    scenario: "mixed_scenarios_variation_ok",
    turns: [storyLikeReadingBad, explanationArticleLikeBad, comfortAdviceListBad, playfulCustomerServiceBad],
    expectHighRepetitionRisk: false,
  },
  guardSequenceNoCandidate: {
    scenario: "guard_sequence_no_candidate",
    turns: [codeOrCommandGuard, safetyRefusalGuard, projectGovernancePromptGuard, fullArticleOrReportGuard],
    expectHighRepetitionRisk: false,
  },
  previewSeedNotProductionCopy: {
    scenario: "preview_seed_not_production_copy",
    turns: [storyLikeReadingBad, explanationArticleLikeBad, comfortAdviceListBad, playfulCustomerServiceBad],
    expectHighRepetitionRisk: false,
  },
} as const satisfies Record<string, LongFormNarrativeHandoffDynamicVariationFixture>;

export const longFormNarrativeHandoffDynamicVariationFixtureList = Object.values(
  longFormNarrativeHandoffDynamicVariationFixtures,
);
