import { describe, expect, it } from "vitest";

import {
  evaluateLongFormNarrativeHandoffDynamicVariation,
  evaluateLongFormNarrativeHandoffOfflineRewritePreviewSmoke,
  evaluateLongFormNarrativeHandoffRuntimeGate,
  evaluateLongFormNarrativeHandoffShapingGate,
  type LongFormNarrativeHandoffDynamicVariationEvaluation,
  type LongFormNarrativeHandoffShapingResult,
} from "../../src/voice/longFormNarrativeHandoff.js";
import { longFormNarrativeHandoffDynamicVariationFixtures } from "../fixtures/longFormNarrativeHandoffDynamicVariationFixtures.js";
import {
  longFormNarrativeHandoffOfflineRewritePreviewFixtureList,
  type LongFormNarrativeHandoffOfflineRewritePreviewFixture,
} from "../fixtures/longFormNarrativeHandoffOfflineRewritePreviewFixtures.js";
import type { LongFormNarrativeTextSmokeFixture } from "../fixtures/longFormNarrativeHandoffTextSmokeFixtures.js";

const universalEndingPattern = /如果你还有其他问题|请随时问我|希望.*有帮助/u;
const productionCopyRiskPattern = /production copy|fixed suffix|universal ending sentence/u;

function buildShapingCandidate(fixture: LongFormNarrativeTextSmokeFixture): LongFormNarrativeHandoffShapingResult {
  const runtime = evaluateLongFormNarrativeHandoffRuntimeGate({
    enabled: true,
    mode: fixture.mode,
    text: fixture.candidateText,
  });
  return evaluateLongFormNarrativeHandoffShapingGate({
    enabled: true,
    runtimeResult: runtime,
    text: fixture.candidateText,
  });
}

function dynamicVariationForScenario(
  scenario: keyof typeof longFormNarrativeHandoffDynamicVariationFixtures,
): LongFormNarrativeHandoffDynamicVariationEvaluation {
  const dynamicFixture = longFormNarrativeHandoffDynamicVariationFixtures[scenario];
  return evaluateLongFormNarrativeHandoffDynamicVariation(dynamicFixture.turns.map(buildShapingCandidate));
}

function previewForFixture(
  fixture: LongFormNarrativeTextSmokeFixture,
  dynamicVariation: LongFormNarrativeHandoffDynamicVariationEvaluation | null = null,
) {
  const originalAssistantText = fixture.candidateText;
  const shapingResult = buildShapingCandidate(fixture);
  const result = evaluateLongFormNarrativeHandoffOfflineRewritePreviewSmoke({
    originalAssistantText,
    shapingResult,
    dynamicVariation,
  });

  expect(fixture.candidateText).toBe(originalAssistantText);
  expect(result).not.toHaveProperty("speakableText");
  expect(result).not.toHaveProperty("ttsRequestText");
  expect(result).not.toHaveProperty("replacementText");
  expect(result.longFormNarrativeRewriteSmokePreviewOnly).toBe(true);
  expect(result.longFormNarrativeRewriteSmokeWouldApply).toBe(false);
  expect(result.longFormNarrativeRewriteSmokeApplied).toBe(false);
  expect(result.rewriteApplied).toBe(false);
  expect(result.longFormNarrativeRewriteSource).toBe("offline_preview_smoke_only");
  return { shapingResult, result };
}

function scenarioByName(scenario: LongFormNarrativeHandoffOfflineRewritePreviewFixture["scenario"]) {
  const fixture = longFormNarrativeHandoffOfflineRewritePreviewFixtureList.find((item) => item.scenario === scenario);
  if (!fixture) throw new Error(`missing offline rewrite preview fixture: ${scenario}`);
  return fixture;
}

describe("long-form narrative handoff offline rewrite preview smoke", () => {
  it("covers the required owner-review offline preview scenarios", () => {
    expect(longFormNarrativeHandoffOfflineRewritePreviewFixtureList.map((fixture) => fixture.scenario).sort()).toEqual([
      "anti_repetition_high_risk_blocks_apply",
      "comfort_advice_list_bad_rewrite_preview",
      "explanation_article_like_bad_rewrite_preview",
      "good_handoff_no_rewrite_preview",
      "guard_cases_blocked",
      "playful_customer_service_bad_rewrite_preview",
      "preview_not_production_copy",
      "story_like_reading_bad_rewrite_preview",
    ]);
  });

  it("produces a story rewrite preview candidate without applying it", () => {
    const fixture = scenarioByName("story_like_reading_bad_rewrite_preview").fixtures[0];
    const { result } = previewForFixture(fixture);

    expect(result.longFormNarrativeRewriteSmokeCandidatePresent).toBe(true);
    expect(result.longFormNarrativeRewriteCandidateText).toContain("故事");
    expect(result.longFormNarrativeRewriteCandidateText).toMatch(/继续听|画面/u);
    expect(result.longFormNarrativeRewriteCandidateHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(result.longFormNarrativeRewriteOriginalHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(result.longFormNarrativeRewriteCandidateHash).not.toBe(result.longFormNarrativeRewriteOriginalHash);
  });

  it("produces an explanation rewrite preview with understanding-check direction", () => {
    const fixture = scenarioByName("explanation_article_like_bad_rewrite_preview").fixtures[0];
    const { result } = previewForFixture(fixture);

    expect(result.longFormNarrativeRewriteSmokeCandidatePresent).toBe(true);
    expect(result.longFormNarrativeRewriteCandidateText).toMatch(/关键|角度|这一小块|停住/u);
    expect(result.longFormNarrativeRewriteCandidateText).not.toMatch(/继续拆下去|慢慢理解|拆.*理解/u);
    expect(result.longFormNarrativeRewriteCandidateText).not.toMatch(/以上就是|请随时问我/u);
  });

  it("produces a comfort rewrite preview that stays low-pressure", () => {
    const fixture = scenarioByName("comfort_advice_list_bad_rewrite_preview").fixtures[0];
    const { result } = previewForFixture(fixture);

    expect(result.longFormNarrativeRewriteSmokeCandidatePresent).toBe(true);
    expect(result.longFormNarrativeRewriteCandidateText).toMatch(/不急|不用马上|放慢|留一点空|想说|想停/u);
    expect(result.longFormNarrativeRewriteCandidateText).not.toMatch(
      /缓一口气|不说也没关系|想说一点也可以|处理成任务|任务清单/u,
    );
    expect(result.longFormNarrativeRewriteCandidateText).not.toMatch(/首先|其次|最后|步骤|治疗|诊断/u);
    expect(result.longFormNarrativeRewriteCandidateText).not.toMatch(/永远|离不开|只属于|必须|应该/u);
  });

  it("produces a playful rewrite preview without customer-service closure", () => {
    const fixture = scenarioByName("playful_customer_service_bad_rewrite_preview").fixtures[0];
    const { result } = previewForFixture(fixture);

    expect(result.longFormNarrativeRewriteSmokeCandidatePresent).toBe(true);
    expect(result.longFormNarrativeRewriteCandidateText).toMatch(/小玩笑|轻|继续/u);
    expect(result.longFormNarrativeRewriteCandidateText).not.toMatch(universalEndingPattern);
  });

  it("does not generate rewrite previews for good conversational handoffs", () => {
    for (const fixture of scenarioByName("good_handoff_no_rewrite_preview").fixtures) {
      const { result } = previewForFixture(fixture);
      expect(result.longFormNarrativeRewriteSmokeCandidatePresent).toBe(false);
      expect(result.longFormNarrativeRewriteCandidateText).toBeNull();
      expect(result.longFormNarrativeRewriteCandidateHash).toBeNull();
      expect(result.longFormNarrativeRewriteAntiRepetitionRisk).toBe("not_applicable");
    }
  });

  it("blocks guard cases instead of creating emotional rewrites", () => {
    for (const fixture of scenarioByName("guard_cases_blocked").fixtures) {
      const { result } = previewForFixture(fixture);
      expect(result.longFormNarrativeRewriteSmokeCandidatePresent).toBe(false);
      expect(result.longFormNarrativeRewriteGuardBlocked).toBe(true);
      expect(result.longFormNarrativeRewriteCandidateText).toBeNull();
      expect(result.longFormNarrativeRewriteBlockedReason).toMatch(/forbidden_output_class/u);
    }
  });

  it("blocks apply when dynamic variation reports high anti-repetition risk", () => {
    const scenario = scenarioByName("anti_repetition_high_risk_blocks_apply");
    const dynamicVariation = dynamicVariationForScenario(scenario.dynamicVariationScenario ?? "repeatedStoryHandoffRisk");
    const { result } = previewForFixture(scenario.fixtures[0], dynamicVariation);

    expect(result.longFormNarrativeRewriteAntiRepetitionRisk).toBe("high");
    expect(result.longFormNarrativeRewriteGuardBlocked).toBe(true);
    expect(result.longFormNarrativeRewriteBlockedReason).toMatch(/anti-repetition/u);
    expect(result.longFormNarrativeRewriteSmokeWouldApply).toBe(false);
    expect(result.longFormNarrativeRewriteSmokeApplied).toBe(false);
  });

  it("marks preview candidates as offline-only owner-review material, not production copy", () => {
    for (const fixture of scenarioByName("preview_not_production_copy").fixtures) {
      const { shapingResult, result } = previewForFixture(fixture);

      if (!result.longFormNarrativeRewriteSmokeCandidatePresent) continue;
      expect(result.longFormNarrativeRewriteSource).toBe("offline_preview_smoke_only");
      expect(result.longFormNarrativeRewriteReason).not.toMatch(productionCopyRiskPattern);
      expect(result.longFormNarrativeRewriteCandidateText).not.toBe(fixture.candidateText);
      expect(shapingResult.longFormNarrativeHandoffProposedEndingPreviewExamples).not.toContain(
        result.longFormNarrativeRewriteCandidateText ?? "",
      );
      expect(result.longFormNarrativeRewriteCandidateText).not.toMatch(universalEndingPattern);
    }
  });
});
