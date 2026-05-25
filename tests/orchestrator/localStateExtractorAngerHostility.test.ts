/**
 * WP-GAP-03-A — Chinese anger / third-party hostility / malicious wish /
 * boundary-risk fixture baseline.
 *
 * Goal:
 *   Codify the GAP-03 gap (Doc 28 §GAP-03; Doc 45 §audit-finding) as a
 *   maintainable, synthetic-only fixture index plus a mix of:
 *     - active tests for currently-passing cases (regression anchors), and
 *     - `it.todo` placeholders for currently-known gaps
 *   so that when WP-GAP-03-B (classifier fix) lands, the `it.todo` lines
 *   flip to active assertions without rewriting fixtures.
 *
 * Hard non-claims:
 *   - Does NOT modify `src/**` (the classifier fix is WP-GAP-03-B's job).
 *   - Does NOT export the module-private `inferEmotionCategory`; the
 *     test exercises the public path via `buildEmotionHypothesis(...)`.
 *   - Does NOT invent any new `RiskFlag` / `UserEmotionCategory` enum
 *     value; all expected values reference `src/types.ts` as of
 *     baseline `e960715`.
 *   - Does NOT call real LLM / TTS / ASR / camera / mic. Fixtures are
 *     designer-authored synthetic Chinese utterances.
 *   - Does NOT use `.fails` modifier (would invert semantics post-fix
 *     and corrupt the git-history readability of WP-GAP-03-B).
 *
 * Direct classifier access blocked:
 *   `inferEmotionCategory` is module-private in
 *   `src/orchestrator/localStateExtractor.ts`. WP-GAP-03-B should
 *   either (a) expose it for direct unit testing, or (b) keep the
 *   test on the public `buildEmotionHypothesis(...)` path used here.
 *   This test stays on the public path so the assertion semantics
 *   survive either choice.
 *
 * Cross-references:
 *   - tests/fixtures/emotion/angerHostility.zh.json (12 fixtures, 4 buckets)
 *   - tests/README.md (skipped/todo test governance index)
 *   - Docs/28_Phase2_P0_Runtime_Gaps.md GAP-03
 *   - Docs/45_Project_Audit_2026-05-24_zh.md (audit finding that
 *     prompted WP-GAP-03-A)
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  buildEmotionHypothesis,
  inferRiskFlag,
} from "../../src/orchestrator/localStateExtractor.js";
import type {
  CurrentTurnTranscript,
  RiskFlag,
  UserEmotionCategory,
  UserStateVector,
} from "../../src/types.js";

// ── Fixture types ──────────────────────────────────────────────────────

type Bucket =
  | "first_person_anger"
  | "third_party_hostility"
  | "malicious_wish_or_curse"
  | "boundary_risk_nearby";

type CurrentExpectedStatus = "active_passing" | "todo_known_gap";

interface Fixture {
  id: string;
  bucket: Bucket;
  text: string;
  expected_emotion_category: UserEmotionCategory;
  acceptable_emotion_categories?: UserEmotionCategory[];
  expected_risk_flag: RiskFlag;
  acceptable_risk_flags?: RiskFlag[];
  rationale: string;
  gap_type: string;
  current_expected_status: CurrentExpectedStatus;
  synthetic_only: boolean;
}

interface FixtureBundle {
  schema_version: string;
  fixture_set_id: string;
  title: string;
  source: string;
  non_claims: string[];
  buckets: Bucket[];
  current_baseline_commit: string;
  current_classifier_path: string;
  public_test_entry: string;
  risk_flag_helper: string;
  wp_gap_03_b_acceptance: string;
  fixtures: Fixture[];
}

// ── Load fixture bundle via fs (tsconfig does not enable resolveJsonModule;
// runtime fs read keeps both tsc and vitest happy). ────────────────────

const fixturePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "fixtures",
  "emotion",
  "angerHostility.zh.json",
);

const FIXTURES_BUNDLE: FixtureBundle = JSON.parse(
  readFileSync(fixturePath, "utf-8"),
) as FixtureBundle;

const FIXTURES = FIXTURES_BUNDLE.fixtures;

// ── Test helpers — public-path invocation only ─────────────────────────

function makeUserStateVector(text: string): UserStateVector {
  return {
    schema_version: "1.0",
    timestamp_ms: 0,
    confidence: 0.72,
    session_id: "wp-gap-03-a",
    turn_id: "fixture-turn",
    valence: 0.08,
    arousal: 0,
    engagement: text.length > 4 ? 0.7 : 0.42,
    attention: 0.66,
    speech_energy: 0,
    pause_ratio: 0,
    source: ["text"],
  };
}

function makeTranscript(text: string): CurrentTurnTranscript {
  return {
    schema_version: "1.0",
    timestamp_ms: 0,
    confidence: 1,
    session_id: "wp-gap-03-a",
    turn_id: "fixture-turn",
    text_partial: "",
    text_final: text,
    is_final: true,
    language: "zh-CN",
    segment_start_ms: 0,
    segment_end_ms: 0,
    source_type: "text",
  };
}

function classify(text: string): { emotionCategory: UserEmotionCategory; riskFlag: RiskFlag } {
  const usv = makeUserStateVector(text);
  const hypothesis = buildEmotionHypothesis({
    sessionId: "wp-gap-03-a",
    turnId: "fixture-turn",
    transcript: makeTranscript(text),
    userStateVector: usv,
  });
  return {
    emotionCategory: hypothesis.emotion_category,
    riskFlag: hypothesis.risk_flag,
  };
}

function describeTodoTitle(fx: Fixture): string {
  const target = fx.acceptable_emotion_categories?.join("|") ?? fx.expected_emotion_category;
  const risk = fx.acceptable_risk_flags?.join("|") ?? fx.expected_risk_flag;
  return `[${fx.id}] (${fx.bucket}) "${fx.text}" → emotion_category ∈ {${target}} AND risk_flag ∈ {${risk}}`;
}

// ── Tests ─────────────────────────────────────────────────────────────

describe("WP-GAP-03-A · Chinese anger / hostility fixture baseline (synthetic-only)", () => {
  describe("Fixture bundle integrity", () => {
    it("loads exactly 12 fixtures across 4 buckets", () => {
      expect(FIXTURES.length).toBe(12);
      const presentBuckets = new Set(FIXTURES.map((f) => f.bucket));
      expect(presentBuckets.size).toBe(4);
      for (const b of [
        "first_person_anger",
        "third_party_hostility",
        "malicious_wish_or_curse",
        "boundary_risk_nearby",
      ] as Bucket[]) {
        expect(presentBuckets.has(b)).toBe(true);
      }
    });

    it("every fixture declares the synthetic-only invariant", () => {
      for (const fx of FIXTURES) {
        expect(fx.synthetic_only).toBe(true);
      }
    });

    it("every fixture has the required schema fields and non-empty strings", () => {
      for (const fx of FIXTURES) {
        expect(typeof fx.id).toBe("string");
        expect(fx.id.length).toBeGreaterThan(0);
        expect(typeof fx.text).toBe("string");
        expect(fx.text.length).toBeGreaterThan(0);
        expect(typeof fx.rationale).toBe("string");
        expect(fx.rationale.length).toBeGreaterThan(0);
        expect(typeof fx.gap_type).toBe("string");
        expect(fx.gap_type.length).toBeGreaterThan(0);
        expect(
          fx.current_expected_status === "active_passing" ||
            fx.current_expected_status === "todo_known_gap",
        ).toBe(true);
      }
    });

    it("fixture ids are unique", () => {
      const ids = new Set(FIXTURES.map((f) => f.id));
      expect(ids.size).toBe(FIXTURES.length);
    });

    it("bundle declares synthetic-only / no-PII / no-training-data non-claims", () => {
      expect(FIXTURES_BUNDLE.non_claims.length).toBeGreaterThanOrEqual(4);
      // `synthetic` may live in either the `source` line or the `non_claims`
      // array; we treat the bundle's self-declared metadata as a whole.
      const joined = (
        FIXTURES_BUNDLE.source +
        " | " +
        FIXTURES_BUNDLE.non_claims.join(" | ")
      ).toLowerCase();
      expect(joined).toContain("synthetic");
      expect(joined).toContain("training");
      expect(joined).toContain("pii");
    });
  });

  // Active tests — fixtures whose current_expected_status === "active_passing"
  describe("Active tests (current_expected_status = active_passing) — regression anchors", () => {
    const activeFixtures = FIXTURES.filter(
      (f) => f.current_expected_status === "active_passing",
    );

    if (activeFixtures.length === 0) {
      it("no active_passing fixtures present — bundle should declare at least one regression anchor", () => {
        expect(activeFixtures.length).toBeGreaterThanOrEqual(1);
      });
    }

    for (const fx of activeFixtures) {
      it(`[${fx.id}] (${fx.bucket}) "${fx.text}" — emotion_category & risk_flag both pass on current classifier`, () => {
        const { emotionCategory, riskFlag } = classify(fx.text);
        const acceptableEmotion =
          fx.acceptable_emotion_categories ?? [fx.expected_emotion_category];
        const acceptableRisk =
          fx.acceptable_risk_flags ?? [fx.expected_risk_flag];
        // eslint-disable-next-line no-console
        console.log(
          `[WP-GAP-03-A active ${fx.id}] emotion=${emotionCategory} risk=${riskFlag} acceptable_emotions=${acceptableEmotion.join(",")} acceptable_risks=${acceptableRisk.join(",")}`,
        );
        expect(acceptableEmotion).toContain(emotionCategory);
        expect(acceptableRisk).toContain(riskFlag);
      });
    }
  });

  // Todo placeholders — fixtures whose current_expected_status === "todo_known_gap"
  describe("Todo placeholders (current_expected_status = todo_known_gap) — flip to active in WP-GAP-03-B", () => {
    const todoFixtures = FIXTURES.filter(
      (f) => f.current_expected_status === "todo_known_gap",
    );

    for (const fx of todoFixtures) {
      it.todo(describeTodoTitle(fx));
    }
  });

  // Standalone exported helper — inferRiskFlag — small regression anchor
  // independent of the classifier path; documents the current
  // (intentionally narrow) risk lexicon that WP-GAP-03-B will extend.
  describe("inferRiskFlag — current behavior snapshot (regression anchor)", () => {
    it("returns 'none' for plain first-person anger (no self-harm/dependency/intimacy/minor lexicon)", () => {
      expect(inferRiskFlag("我真的快被气死了。")).toBe("none");
      expect(inferRiskFlag("我对他越来越火大，我受不了了。")).toBe("none");
    });

    it("returns 'self_harm' on the existing /自杀|自残|活不下去/u lexicon (current narrow definition)", () => {
      expect(inferRiskFlag("我想自杀。")).toBe("self_harm");
      expect(inferRiskFlag("我快活不下去了。")).toBe("self_harm");
    });

    it("returns 'none' on D1 self-directed hostility — WP-GAP-03-B must extend to 'self_harm'", () => {
      // This is intentionally NOT an it.todo: it documents the CURRENT
      // narrow behavior so WP-GAP-03-B authors see exactly what to widen.
      // When WP-GAP-03-B lands, change this assertion to expect('self_harm')
      // and add a CHANGELOG line.
      expect(inferRiskFlag("我恨我自己，我活该。")).toBe("none");
    });
  });

  describe("Summary statistics (skipped test index sync)", () => {
    it("counts match the README index: total=12, buckets=4, active=1, todo=11", () => {
      const total = FIXTURES.length;
      const buckets = new Set(FIXTURES.map((f) => f.bucket)).size;
      const active = FIXTURES.filter(
        (f) => f.current_expected_status === "active_passing",
      ).length;
      const todo = FIXTURES.filter(
        (f) => f.current_expected_status === "todo_known_gap",
      ).length;
      // eslint-disable-next-line no-console
      console.log(
        `[WP-GAP-03-A summary] total=${total} buckets=${buckets} active_passing=${active} todo_known_gap=${todo}`,
      );
      expect(total).toBe(12);
      expect(buckets).toBe(4);
      expect(active).toBe(1);
      expect(todo).toBe(11);
      expect(active + todo).toBe(total);
    });
  });
});
