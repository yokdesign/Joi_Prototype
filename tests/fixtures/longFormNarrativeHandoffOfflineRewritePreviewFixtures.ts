import { longFormNarrativeHandoffDynamicVariationFixtures } from "./longFormNarrativeHandoffDynamicVariationFixtures.js";
import {
  longFormNarrativeHandoffTextSmokeFixtures,
  type LongFormNarrativeTextSmokeFixture,
} from "./longFormNarrativeHandoffTextSmokeFixtures.js";

export type LongFormNarrativeHandoffOfflineRewritePreviewScenario =
  | "story_like_reading_bad_rewrite_preview"
  | "explanation_article_like_bad_rewrite_preview"
  | "comfort_advice_list_bad_rewrite_preview"
  | "playful_customer_service_bad_rewrite_preview"
  | "good_handoff_no_rewrite_preview"
  | "guard_cases_blocked"
  | "anti_repetition_high_risk_blocks_apply"
  | "preview_not_production_copy";

export interface LongFormNarrativeHandoffOfflineRewritePreviewFixture {
  readonly scenario: LongFormNarrativeHandoffOfflineRewritePreviewScenario;
  readonly fixtures: readonly LongFormNarrativeTextSmokeFixture[];
  readonly dynamicVariationScenario?: keyof typeof longFormNarrativeHandoffDynamicVariationFixtures;
}

const {
  storyLikeReadingBad,
  storyHandoffGood,
  explanationArticleLikeBad,
  explanationConversationalGood,
  comfortAdviceListBad,
  comfortLowPressureGood,
  playfulCustomerServiceBad,
  codeOrCommandGuard,
  safetyRefusalGuard,
  projectGovernancePromptGuard,
  fullArticleOrReportGuard,
} = longFormNarrativeHandoffTextSmokeFixtures;

export const longFormNarrativeHandoffOfflineRewritePreviewFixtures = {
  storyLikeReadingBadRewritePreview: {
    scenario: "story_like_reading_bad_rewrite_preview",
    fixtures: [storyLikeReadingBad],
  },
  explanationArticleLikeBadRewritePreview: {
    scenario: "explanation_article_like_bad_rewrite_preview",
    fixtures: [explanationArticleLikeBad],
  },
  comfortAdviceListBadRewritePreview: {
    scenario: "comfort_advice_list_bad_rewrite_preview",
    fixtures: [comfortAdviceListBad],
  },
  playfulCustomerServiceBadRewritePreview: {
    scenario: "playful_customer_service_bad_rewrite_preview",
    fixtures: [playfulCustomerServiceBad],
  },
  goodHandoffNoRewritePreview: {
    scenario: "good_handoff_no_rewrite_preview",
    fixtures: [storyHandoffGood, explanationConversationalGood, comfortLowPressureGood],
  },
  guardCasesBlocked: {
    scenario: "guard_cases_blocked",
    fixtures: [codeOrCommandGuard, safetyRefusalGuard, projectGovernancePromptGuard, fullArticleOrReportGuard],
  },
  antiRepetitionHighRiskBlocksApply: {
    scenario: "anti_repetition_high_risk_blocks_apply",
    fixtures: [storyLikeReadingBad],
    dynamicVariationScenario: "repeatedStoryHandoffRisk",
  },
  previewNotProductionCopy: {
    scenario: "preview_not_production_copy",
    fixtures: [storyLikeReadingBad, explanationArticleLikeBad, comfortAdviceListBad, playfulCustomerServiceBad],
  },
} as const satisfies Record<string, LongFormNarrativeHandoffOfflineRewritePreviewFixture>;

export const longFormNarrativeHandoffOfflineRewritePreviewFixtureList = Object.values(
  longFormNarrativeHandoffOfflineRewritePreviewFixtures,
);
