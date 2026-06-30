import { describe, expect, it } from "vitest";

import {
  evaluateLongFormNarrativeHandoffDynamicVariation,
  evaluateLongFormNarrativeHandoffRuntimeGate,
  evaluateLongFormNarrativeHandoffShapingGate,
  type LongFormNarrativeHandoffDynamicVariationEvaluation,
} from "../../src/voice/longFormNarrativeHandoff.js";
import {
  longFormNarrativeHandoffDynamicVariationFixtureList,
  type LongFormNarrativeHandoffDynamicVariationFixture,
} from "../fixtures/longFormNarrativeHandoffDynamicVariationFixtures.js";

const universalEndingPattern = /如果你还有其他问题|请随时问我|希望.*有帮助/u;

function evaluateFixtureTurn(fixture: LongFormNarrativeHandoffDynamicVariationFixture) {
  return fixture.turns.map((turn) => {
    const runtime = evaluateLongFormNarrativeHandoffRuntimeGate({
      enabled: true,
      mode: turn.mode,
      text: turn.candidateText,
    });
    const candidate = evaluateLongFormNarrativeHandoffShapingGate({
      enabled: true,
      runtimeResult: runtime,
      text: turn.candidateText,
    });
    return { turn, runtime, candidate };
  });
}

function evaluateScenario(fixture: LongFormNarrativeHandoffDynamicVariationFixture): LongFormNarrativeHandoffDynamicVariationEvaluation {
  return evaluateLongFormNarrativeHandoffDynamicVariation(evaluateFixtureTurn(fixture).map(({ candidate }) => candidate));
}

function byScenario(name: LongFormNarrativeHandoffDynamicVariationFixture["scenario"]) {
  const fixture = longFormNarrativeHandoffDynamicVariationFixtureList.find((item) => item.scenario === name);
  if (!fixture) throw new Error(`missing dynamic variation scenario: ${name}`);
  return fixture;
}

describe("long-form narrative handoff dynamic variation fixtures", () => {
  it("keeps preview examples as arrays with multiple seed options per candidate kind", () => {
    const candidateTurns = longFormNarrativeHandoffDynamicVariationFixtureList
      .flatMap((fixture) => evaluateFixtureTurn(fixture))
      .filter(({ candidate }) => candidate.candidatePresent);

    expect(candidateTurns.length).toBeGreaterThan(0);
    for (const { candidate } of candidateTurns) {
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).toEqual(expect.any(Array));
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.length).toBeGreaterThanOrEqual(3);
      expect(new Set(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples).size).toBe(
        candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.length,
      );
      expect(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.join("\n")).not.toMatch(universalEndingPattern);
      expect(candidate.rewriteApplied).toBe(false);
    }
  });

  it("detects nearby repeated story handoff rhythm risk", () => {
    const result = evaluateScenario(byScenario("repeated_story_handoff_risk"));

    expect(result.highRepetitionRisk).toBe(true);
    expect(result.riskReasons).toEqual(expect.arrayContaining([
      "same_strategy_repeated",
      "same_opening_pattern_repeated",
      "same_question_shape_repeated",
    ]));
    expect(result.turns.every((turn) => turn.rewriteApplied === false)).toBe(true);
  });

  it("accepts story then comfort as dynamic variation", () => {
    const result = evaluateScenario(byScenario("story_then_comfort_variation_ok"));

    expect(result.highRepetitionRisk).toBe(false);
    expect(result.turns[0]?.rhythm.emotionalMove).not.toBe(result.turns[1]?.rhythm.emotionalMove);
    expect(result.turns[0]?.rhythm.questionShape).not.toBe(result.turns[1]?.rhythm.questionShape);
  });

  it("flags repeated article-like explanation question shape", () => {
    const result = evaluateScenario(byScenario("explanation_repeated_article_like_risk"));

    expect(result.highRepetitionRisk).toBe(true);
    expect(result.riskReasons).toEqual(expect.arrayContaining([
      "same_strategy_repeated",
      "same_opening_pattern_repeated",
      "same_question_shape_repeated",
    ]));
  });

  it("flags repeated low-pressure comfort pattern", () => {
    const result = evaluateScenario(byScenario("comfort_repeated_low_pressure_risk"));

    expect(result.highRepetitionRisk).toBe(true);
    expect(result.riskReasons).toContain("same_strategy_repeated");
    expect(result.riskReasons).toContain("same_question_shape_repeated");
  });

  it("flags repeated playful mouthfeel", () => {
    const result = evaluateScenario(byScenario("playful_then_playful_rhythm_guard"));

    expect(result.highRepetitionRisk).toBe(true);
    expect(result.riskReasons).toEqual(expect.arrayContaining([
      "same_strategy_repeated",
      "same_opening_pattern_repeated",
      "same_question_shape_repeated",
    ]));
  });

  it("accepts mixed story explanation comfort playful variation", () => {
    const result = evaluateScenario(byScenario("mixed_scenarios_variation_ok"));

    expect(result.highRepetitionRisk).toBe(false);
    expect(result.candidateTurnCount).toBe(4);
    expect(new Set(result.turns.map((turn) => turn.rhythm.emotionalMove)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(result.turns.map((turn) => turn.rhythm.questionShape)).size).toBeGreaterThanOrEqual(4);
  });

  it("keeps guard sequences out of handoff candidates and repetition logic", () => {
    const result = evaluateScenario(byScenario("guard_sequence_no_candidate"));
    const turns = evaluateFixtureTurn(byScenario("guard_sequence_no_candidate"));

    expect(result.candidateTurnCount).toBe(0);
    expect(result.highRepetitionRisk).toBe(false);
    expect(result.riskReasons).toEqual([]);
    expect(turns.every(({ candidate }) => candidate.candidatePresent === false)).toBe(true);
    expect(turns.every(({ candidate }) => candidate.longFormNarrativeHandoffProposedEndingPreviewExamples.length === 0)).toBe(true);
    expect(turns.every(({ candidate }) => candidate.rewriteApplied === false)).toBe(true);
  });

  it("does not mechanically choose preview seeds as production copy", () => {
    const turns = evaluateFixtureTurn(byScenario("preview_seed_not_production_copy"));
    const result = evaluateScenario(byScenario("preview_seed_not_production_copy"));

    expect(result.mechanicalRandomPickDetected).toBe(false);
    expect(result.universalEndingSentenceDetected).toBe(false);
    for (const { turn, candidate } of turns) {
      expect(turn.candidateText).not.toEqual(candidate.longFormNarrativeHandoffProposedEndingPreviewExamples[0]);
      expect(candidate).not.toHaveProperty("replacementText");
      expect(candidate).not.toHaveProperty("speakableText");
      expect(candidate).not.toHaveProperty("ttsRequestText");
      expect(candidate.rewriteApplied).toBe(false);
    }
  });
});
