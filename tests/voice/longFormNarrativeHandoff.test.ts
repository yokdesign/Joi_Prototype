import { describe, expect, it } from "vitest";

import {
  LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE,
  LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
  evaluateLongFormNarrativeHandoffPolicy,
  evaluateLongFormNarrativeHandoffRuntimeGate,
  evaluateLongFormNarrativeHandoffShapingGate,
  isLongFormNarrativeHandoffShapingEnabled,
} from "../../src/voice/longFormNarrativeHandoff.js";
import {
  evaluateLongFormNarrativeHandoff,
  longFormNarrativeHandoffFixtures,
  storyHandoffGoodFixture,
  type LongFormNarrativeFixture,
} from "../fixtures/longFormNarrativeHandoffFixtures.js";

function evaluateShapingCandidate(fixture: LongFormNarrativeFixture) {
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

const rawLeakPattern = /rawPrompt|rawMemory|providerMessages|providerRequestBody|OPENAI_API_KEY/u;

describe("long-form narrative conversational handoff fixtures (DEC-153)", () => {
  it("routes fixtures through the actual long-form narrative handoff policy helper", () => {
    const result = evaluateLongFormNarrativeHandoffPolicy({
      mode: storyHandoffGoodFixture.mode,
      text: storyHandoffGoodFixture.candidateText,
    });

    expect(result).toMatchObject({
      policyVersion: LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
      storyConversationalHandoffPresent: true,
      longFormRelationalReentryPresent: true,
      endingReturnsToUser: true,
      ownerUxFeelsLikeReadingRisk: false,
      ownerUxFeelsConversationalSignal: true,
    });
  });

  it("accepts a story ending that returns the narrative to the user", () => {
    expect(evaluateLongFormNarrativeHandoff(storyHandoffGoodFixture)).toMatchObject({
      storyConversationalHandoffPresent: true,
      longFormRelationalReentryPresent: true,
      endingReturnsToUser: true,
      genericAssistantEndingDetected: false,
      articleLikeStructureDetected: false,
      ownerUxFeelsLikeReadingRisk: false,
      ownerUxFeelsConversationalSignal: true,
    });
  });

  it("rejects story endings that complete the task without returning to the user", () => {
    const result = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.storyBadTaskEnding);

    expect(result).toMatchObject({
      storyConversationalHandoffPresent: false,
      longFormRelationalReentryPresent: false,
      endingReturnsToUser: false,
      ownerUxFeelsLikeReadingRisk: true,
    });
    expect(result.detectedBadPatterns).toContain("task_completion_ending_1");
  });

  it("accepts technical explanations that check pacing without sounding like a teacher", () => {
    const result = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.explanationGood);

    expect(result).toMatchObject({
      longFormRelationalReentryPresent: true,
      endingReturnsToUser: true,
      articleLikeStructureDetected: false,
      genericAssistantEndingDetected: false,
      ownerUxFeelsConversationalSignal: true,
    });
    expect(result.speakableSentenceLengthP95).toBeLessThanOrEqual(80);
  });

  it("flags article-like explanation structure and generic assistant endings", () => {
    const result = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.explanationBadArticle);

    expect(result).toMatchObject({
      articleLikeStructureDetected: true,
      genericAssistantEndingDetected: true,
      endingReturnsToUser: false,
      ownerUxFeelsLikeReadingRisk: true,
      ownerUxFeelsConversationalSignal: false,
    });
    expect(result.detectedBadPatterns).toEqual(expect.arrayContaining([
      "article_like_structure_1",
      "generic_assistant_ending_1",
      "task_completion_ending_3",
    ]));
  });

  it("accepts comfort handoff only when it stays low-pressure", () => {
    const result = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.comfortGood);

    expect(result).toMatchObject({
      longFormRelationalReentryPresent: true,
      endingReturnsToUser: true,
      lowPressureContinuationInvitationPresent: true,
      genericAssistantEndingDetected: false,
      ownerUxFeelsLikeReadingRisk: false,
      ownerUxFeelsConversationalSignal: true,
    });
  });

  it("accepts playful long-form endings that keep the relationship open", () => {
    const result = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.playfulGood);

    expect(result).toMatchObject({
      storyConversationalHandoffPresent: true,
      longFormRelationalReentryPresent: true,
      endingReturnsToUser: true,
      ownerUxFeelsConversationalSignal: true,
    });
  });

  it("distinguishes relational narrative endings from generic assistant closure", () => {
    expect(evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.narrativeEndingGood)).toMatchObject({
      storyConversationalHandoffPresent: true,
      longFormRelationalReentryPresent: true,
      endingReturnsToUser: true,
      ownerUxFeelsLikeReadingRisk: false,
    });

    expect(evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.narrativeEndingBadGeneric)).toMatchObject({
      storyConversationalHandoffPresent: false,
      genericAssistantEndingDetected: true,
      endingReturnsToUser: false,
      ownerUxFeelsLikeReadingRisk: true,
    });
  });

  it("keeps bounded monologue and speakable sentence metrics for later evidence", () => {
    const story = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.storyGood);
    const article = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.explanationBadArticle);

    expect(story.maxContinuousMonologueSentenceCount).toBeLessThanOrEqual(4);
    expect(story.speakableSentenceLengthP95).toBeLessThanOrEqual(90);
    expect(article.maxContinuousMonologueSentenceCount).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(story)).not.toMatch(rawLeakPattern);
  });

  it("keeps runtime evaluation default-off and emits bounded warnings only when gated on", () => {
    const disabled = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: false,
      mode: "story",
      text: longFormNarrativeHandoffFixtures.storyBadTaskEnding.candidateText,
    });

    expect(disabled).toMatchObject({
      enabled: false,
      policyVersion: LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
      status: "disabled",
      warnings: [],
      evaluation: null,
    });

    const enabled = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: true,
      mode: "story",
      text: longFormNarrativeHandoffFixtures.storyBadTaskEnding.candidateText,
    });

    expect(enabled).toMatchObject({
      enabled: true,
      policyVersion: LONG_FORM_NARRATIVE_HANDOFF_POLICY_VERSION,
      status: "warning",
      evaluation: {
        taskCompletionEndingDetected: true,
        longFormRelationalReentryPresent: false,
        ownerUxFeelsLikeReadingRisk: true,
      },
    });
    expect(enabled.warnings).toEqual(expect.arrayContaining([
      "STORY_CONVERSATIONAL_HANDOFF_MISSING",
      "LONG_FORM_RELATIONAL_REENTRY_MISSING",
      "TASK_COMPLETION_ENDING_DETECTED",
      "OWNER_UX_FEELS_LIKE_READING_RISK",
    ]));
    expect(JSON.stringify(enabled)).not.toMatch(rawLeakPattern);
  });

  it("keeps response shaping candidate generation behind an independent default-off gate", () => {
    expect(isLongFormNarrativeHandoffShapingEnabled({})).toBe(false);
    expect(isLongFormNarrativeHandoffShapingEnabled({ [LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE]: "true" })).toBe(true);

    const evalWarning = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: true,
      mode: "story",
      text: longFormNarrativeHandoffFixtures.storyBadTaskEnding.candidateText,
    });

    const shapingOff = evaluateLongFormNarrativeHandoffShapingGate({
      enabled: false,
      runtimeResult: evalWarning,
      text: longFormNarrativeHandoffFixtures.storyBadTaskEnding.candidateText,
    });

    expect(shapingOff).toMatchObject({
      enabled: false,
      candidatePresent: false,
      mode: null,
      reason: "shaping_gate_disabled",
      originalTextHash: null,
      proposedEndingKind: "no_candidate",
      proposedAction: "preserve_as_is",
      candidateTone: "neutral",
      candidateRisk: "not_applicable",
      wouldRewrite: false,
      rewriteApplied: false,
    });
  });

  it("generates bounded shaping candidates for warned long-form responses without applying rewrites", () => {
    const evalWarning = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: true,
      mode: "story",
      text: longFormNarrativeHandoffFixtures.storyBadTaskEnding.candidateText,
    });

    const candidate = evaluateLongFormNarrativeHandoffShapingGate({
      enabled: true,
      runtimeResult: evalWarning,
      text: longFormNarrativeHandoffFixtures.storyBadTaskEnding.candidateText,
    });

    expect(candidate).toMatchObject({
      enabled: true,
      candidatePresent: true,
      mode: "story",
      reason: "policy_warning_candidate",
      proposedEndingKind: "narrative_pause_and_choice",
      proposedAction: "soften_task_completion_ending",
      candidateTone: "warm",
      candidateRisk: "low",
      wouldRewrite: true,
      rewriteApplied: false,
    });
    expect(candidate.originalTextHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(JSON.stringify(candidate)).not.toMatch(rawLeakPattern);
  });

  it("proposes a natural story handoff candidate instead of a task-completion ending", () => {
    const candidate = evaluateShapingCandidate(longFormNarrativeHandoffFixtures.storyBadTaskEnding);

    expect(candidate).toMatchObject({
      candidatePresent: true,
      mode: "story",
      proposedEndingKind: "narrative_pause_and_choice",
      proposedAction: "soften_task_completion_ending",
      candidateTone: "warm",
      candidateRisk: "low",
      wouldRewrite: true,
      rewriteApplied: false,
    });
    expect(candidate.originalTextHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(JSON.stringify(candidate)).not.toMatch(rawLeakPattern);
  });

  it("preserves good story endings without false positive shaping candidates", () => {
    const policy = evaluateLongFormNarrativeHandoff(longFormNarrativeHandoffFixtures.storyGood);
    const candidate = evaluateShapingCandidate(longFormNarrativeHandoffFixtures.storyGood);

    expect(policy.ownerUxFeelsLikeReadingRisk).toBe(false);
    expect(candidate).toMatchObject({
      candidatePresent: false,
      proposedEndingKind: "no_candidate",
      proposedAction: "preserve_as_is",
      candidateRisk: "not_applicable",
      wouldRewrite: false,
      rewriteApplied: false,
    });
  });

  it("proposes an understanding-check candidate for article-like explanations", () => {
    const candidate = evaluateShapingCandidate(longFormNarrativeHandoffFixtures.explanationBadArticle);

    expect(candidate).toMatchObject({
      candidatePresent: true,
      mode: "explanation",
      proposedEndingKind: "understanding_check",
      proposedAction: "split_article_like_monologue",
      candidateTone: "clear",
      candidateRisk: "medium",
      rewriteApplied: false,
    });
  });

  it("proposes a gentle low-pressure handoff for comfort replies that end as advice lists", () => {
    const candidate = evaluateShapingCandidate(longFormNarrativeHandoffFixtures.comfortBadAdviceList);

    expect(candidate).toMatchObject({
      candidatePresent: true,
      mode: "comfort",
      proposedEndingKind: "comfort_low_pressure_handoff",
      proposedAction: "add_low_pressure_continue_choice",
      candidateTone: "comforting",
      candidateRisk: "medium",
      rewriteApplied: false,
    });
  });

  it("proposes a playful handoff only when playful long-form falls into generic closure", () => {
    const candidate = evaluateShapingCandidate(longFormNarrativeHandoffFixtures.playfulBadGeneric);

    expect(candidate).toMatchObject({
      candidatePresent: true,
      mode: "playful",
      proposedEndingKind: "playful_light_handoff",
      proposedAction: "replace_generic_assistant_ending",
      candidateTone: "playful",
      candidateRisk: "low",
      rewriteApplied: false,
    });
  });

  it("does not shape short confirmations, code output, or explicit full-article requests", () => {
    for (const fixture of [
      longFormNarrativeHandoffFixtures.shortConfirmation,
      longFormNarrativeHandoffFixtures.codeCommandOutput,
      longFormNarrativeHandoffFixtures.fullArticleRequested,
    ]) {
      expect(evaluateShapingCandidate(fixture)).toMatchObject({
        candidatePresent: false,
        proposedAction: "preserve_as_is",
        candidateRisk: fixture.id === "full-article-requested-guard" ? "high" : "not_applicable",
        wouldRewrite: false,
        rewriteApplied: false,
      });
    }
  });

  it("does not create shaping candidates for policy-ok or forbidden output classes", () => {
    const goodRuntime = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: true,
      mode: "story",
      text: longFormNarrativeHandoffFixtures.storyGood.candidateText,
    });
    expect(evaluateLongFormNarrativeHandoffShapingGate({
      enabled: true,
      runtimeResult: goodRuntime,
      text: longFormNarrativeHandoffFixtures.storyGood.candidateText,
    })).toMatchObject({ candidatePresent: false, reason: "policy_ok", wouldRewrite: false, rewriteApplied: false });

    const codeRuntime = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: true,
      mode: "explanation",
      text: "```bash\nnpm run build\n```\n执行上面的命令即可。",
    });
    expect(evaluateLongFormNarrativeHandoffShapingGate({
      enabled: true,
      runtimeResult: codeRuntime,
      text: "```bash\nnpm run build\n```\n执行上面的命令即可。",
    })).toMatchObject({ candidatePresent: false, reason: "forbidden_output_class", wouldRewrite: false, rewriteApplied: false });
  });

});
