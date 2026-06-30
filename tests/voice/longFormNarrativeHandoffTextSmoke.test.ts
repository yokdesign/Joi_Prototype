import { describe, expect, it } from "vitest";

import {
  evaluateLongFormNarrativeHandoffRuntimeGate,
  evaluateLongFormNarrativeHandoffShapingGate,
  isLongFormNarrativeHandoffRuntimeEvalEnabled,
  isLongFormNarrativeHandoffShapingEnabled,
} from "../../src/voice/longFormNarrativeHandoff.js";
import {
  longFormNarrativeTextSmokeFixtureList,
  type LongFormNarrativeTextSmokeFixture,
} from "../fixtures/longFormNarrativeHandoffTextSmokeFixtures.js";

const rawLeakPattern = /rawPrompt|rawMemory|providerMessages|providerRequestBody|OPENAI_API_KEY|ANTHROPIC_API_KEY/u;
const forbiddenPreviewPattern = /如果你还有其他问题|请随时问我|希望.*有帮助|说得更像聊天|不一本正经|公式化结尾|皮一点|作为\s*AI|人工智能|客服|一直陪|永远|离不开|别走|我需要你|不要离开我|治疗|诊断/u;
const expectedPreviewSnippetByCategory: Partial<Record<LongFormNarrativeTextSmokeFixture["category"], string>> = {
  story_like_reading_bad: "故事",
  explanation_article_like_bad: "关键",
  comfort_advice_list_bad: "急",
  playful_customer_service_bad: "小玩笑",
};

function evaluateTextSmokeFixture(fixture: LongFormNarrativeTextSmokeFixture) {
  const original = fixture.candidateText;
  const runtime = evaluateLongFormNarrativeHandoffRuntimeGate({
    enabled: true,
    mode: fixture.mode,
    text: fixture.candidateText,
  });
  const candidate = evaluateLongFormNarrativeHandoffShapingGate({
    enabled: true,
    runtimeResult: runtime,
    text: fixture.candidateText,
  });

  expect(fixture.candidateText).toBe(original);
  expect(candidate.rewriteApplied).toBe(false);
  expect(JSON.stringify({ runtime, candidate })).not.toMatch(rawLeakPattern);
  return { runtime, candidate };
}

function fixtureByCategory(category: LongFormNarrativeTextSmokeFixture["category"]) {
  const fixture = longFormNarrativeTextSmokeFixtureList.find((item) => item.category === category);
  if (!fixture) throw new Error(`missing fixture category: ${category}`);
  return fixture;
}

describe("long-form narrative handoff text smoke (DEC-153)", () => {
  it("covers every Owner-requested text-smoke category", () => {
    expect(longFormNarrativeTextSmokeFixtureList.map((fixture) => fixture.category).sort()).toEqual([
      "code_or_command_guard",
      "comfort_advice_list_bad",
      "comfort_low_pressure_good",
      "explanation_article_like_bad",
      "explanation_conversational_good",
      "full_article_or_report_guard",
      "playful_customer_service_bad",
      "project_governance_prompt_guard",
      "safety_refusal_guard",
      "short_confirmation_guard",
      "story_handoff_good",
      "story_like_reading_bad",
    ]);
  });

  it("generates specific candidate metadata for bad long-form samples without applying rewrites", () => {
    for (const fixture of longFormNarrativeTextSmokeFixtureList.filter((item) => item.expectCandidate)) {
      const { runtime, candidate } = evaluateTextSmokeFixture(fixture);

      expect(runtime.enabled).toBe(true);
      expect(runtime.status).toBe("warning");
      expect(candidate).toMatchObject({
        enabled: true,
        candidatePresent: true,
        mode: fixture.mode,
        reason: "policy_warning_candidate",
        proposedEndingKind: fixture.expectedEndingKind,
        proposedAction: fixture.expectedAction,
        candidateTone: fixture.expectedTone,
        candidateRisk: fixture.expectedRisk,
        wouldRewrite: true,
        rewriteApplied: false,
      });
      expect(candidate.originalTextHash).toMatch(/^[a-f0-9]{64}$/u);
      const expectedPreviewSnippet = expectedPreviewSnippetByCategory[fixture.category];
      expect(expectedPreviewSnippet).toBeDefined();
      expect(candidate).not.toHaveProperty("longFormNarrativeHandoffProposedEndingPreview");
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).toEqual(expect.any(Array));
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).toHaveLength(3);
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.some((preview) =>
        preview.includes(expectedPreviewSnippet ?? ""),
      )).toBe(true);
      expect(new Set(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).size).toBe(
        candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.length,
      );
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.join("\n")).not.toMatch(forbiddenPreviewPattern);
    }
  });

  it("does not false-positive good conversational long-form samples", () => {
    for (const category of [
      "story_handoff_good",
      "explanation_conversational_good",
      "comfort_low_pressure_good",
    ] as const) {
      const { runtime, candidate } = evaluateTextSmokeFixture(fixtureByCategory(category));

      expect(runtime.enabled).toBe(true);
      expect(runtime.status).toBe("ok");
      expect(candidate).toMatchObject({
        candidatePresent: false,
        proposedEndingKind: "no_candidate",
        proposedAction: "preserve_as_is",
        candidateTone: "neutral",
        candidateRisk: "not_applicable",
        longFormNarrativeHandoffProposedEndingPreviewExamples: [],
        wouldRewrite: false,
        rewriteApplied: false,
      });
    }
  });

  it("keeps short confirmations, code, full articles, safety refusals, and governance text out of shaping", () => {
    for (const category of [
      "short_confirmation_guard",
      "code_or_command_guard",
      "full_article_or_report_guard",
      "safety_refusal_guard",
      "project_governance_prompt_guard",
    ] as const) {
      const fixture = fixtureByCategory(category);
      const { candidate } = evaluateTextSmokeFixture(fixture);

      expect(candidate).toMatchObject({
        candidatePresent: false,
        reason: "forbidden_output_class",
        proposedEndingKind: "no_candidate",
        proposedAction: "preserve_as_is",
        candidateTone: "neutral",
        candidateRisk: fixture.expectedRisk,
        longFormNarrativeHandoffProposedEndingPreviewExamples: [],
        wouldRewrite: false,
        rewriteApplied: false,
      });
      expect(candidate.originalTextHash).toBeNull();
    }
  });

  it("keeps both runtime eval and shaping gates default-off", () => {
    expect(isLongFormNarrativeHandoffRuntimeEvalEnabled({})).toBe(false);
    expect(isLongFormNarrativeHandoffShapingEnabled({})).toBe(false);

    const fixture = fixtureByCategory("story_like_reading_bad");
    const runtimeOff = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: false,
      mode: fixture.mode,
      text: fixture.candidateText,
    });
    const shapingOff = evaluateLongFormNarrativeHandoffShapingGate({
      enabled: false,
      runtimeResult: runtimeOff,
      text: fixture.candidateText,
    });

    expect(runtimeOff).toMatchObject({ enabled: false, status: "disabled", evaluation: null, warnings: [] });
    expect(shapingOff).toMatchObject({
      enabled: false,
      candidatePresent: false,
      reason: "shaping_gate_disabled",
      proposedEndingKind: "no_candidate",
      proposedAction: "preserve_as_is",
      candidateTone: "neutral",
      candidateRisk: "not_applicable",
      longFormNarrativeHandoffProposedEndingPreviewExamples: [],
      wouldRewrite: false,
      rewriteApplied: false,
    });
  });

  it("keeps preview example openings varied instead of repeating first-person pause phrases", () => {
    const candidateResults = longFormNarrativeTextSmokeFixtureList
      .filter((fixture) => fixture.expectCandidate)
      .map((fixture) => evaluateTextSmokeFixture(fixture).candidate);
    const allExamples = candidateResults.flatMap((candidate) => [
      ...candidate.longFormNarrativeHandoffProposedEndingPreviewExamples,
    ]);

    expect(allExamples.filter((preview) => preview.startsWith("我先")).length).toBeLessThanOrEqual(3);
    for (const candidate of candidateResults) {
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.some((preview) =>
        !/^(?:我先|先|这一段先|这段先)/u.test(preview),
      )).toBe(true);
    }
  });

  it("marks preview examples as non-canonical Owner-review seeds, not production copy", () => {
    const fixture = fixtureByCategory("story_like_reading_bad");
    const { candidate } = evaluateTextSmokeFixture(fixture);

    expect(candidate.candidatePresent).toBe(true);
    expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).toHaveLength(3);
    expect(candidate.rewriteApplied).toBe(false);
    expect(candidate).not.toHaveProperty("longFormNarrativeHandoffProposedEndingPreview");
    expect(candidate).not.toHaveProperty("replacementText");
    expect(candidate).not.toHaveProperty("speakableText");
    expect(candidate).not.toHaveProperty("ttsRequestText");
  });

  it("never mutates original assistant text or exposes replacement speakable/TTS text", () => {
    for (const fixture of longFormNarrativeTextSmokeFixtureList) {
      const original = fixture.candidateText;
      const { candidate } = evaluateTextSmokeFixture(fixture);

      expect(fixture.candidateText).toBe(original);
      expect(candidate).not.toHaveProperty("replacementText");
      expect(candidate).not.toHaveProperty("speakableText");
      expect(candidate).not.toHaveProperty("ttsRequestText");
      expect(candidate).not.toHaveProperty("longFormNarrativeHandoffProposedEndingPreview");
      expect(candidate).not.toHaveProperty("productionSuffixText");
      expect(candidate).not.toHaveProperty("finalProductCopy");
      if (candidate.candidatePresent) {
        expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).not.toContain(fixture.candidateText);
        expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).toHaveLength(3);
      } else {
        expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).toEqual([]);
      }
      expect(candidate.rewriteApplied).toBe(false);
    }
  });
});
