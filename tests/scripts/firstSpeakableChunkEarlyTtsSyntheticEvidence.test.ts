import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

async function loadHarnessModule(): Promise<any> {
  return import("../../scripts/debug/firstSpeakableChunkEarlyTtsSyntheticEvidence.mjs");
}

describe("first speakable chunk early TTS synthetic evidence harness", () => {
  it("covers the required DEC-150 synthetic scenarios without real audio or runtime", async () => {
    const { buildSyntheticEvidence } = await loadHarnessModule();

    const evidence = await buildSyntheticEvidence({ nowMs: 150_000, timestamp: "20260621T010203Z" });
    const scenariosById = new Map(evidence.scenarios.map((scenario: any) => [scenario.scenarioId, scenario]));

    expect(evidence.classification).toBe("PASS_SYNTHETIC_EARLY_TTS_EVIDENCE_READY");
    expect(evidence.earlyTtsEnabled).toBe(true);
    expect(evidence.sessionId).toMatch(/^synthetic-session-/u);
    expect(evidence.turnId).toMatch(/^synthetic-turn-/u);
    expect(evidence.noRawPayloadLeak).toBe(true);
    expect([...scenariosById.keys()]).toEqual([
      "safe-first-chunk",
      "unsafe-internal-scaffold",
      "unsafe-echo-scaffold",
      "unsafe-ai-meta",
      "final-exact-prefix-reconciliation",
      "no-candidate-fragment",
    ]);

    expect(scenariosById.get("safe-first-chunk")).toMatchObject({
      firstSpeakableChunkDecision: "early_tts_requested",
      earlyTtsRequestedBeforeFinalPayload: true,
      finalPayloadObserved: true,
      unsafeChunkSuppressed: false,
      ttsCallCount: 2,
      earlyTtsCallCount: 1,
      finalTtsCallCount: 1,
      pass: true,
    });
    expect(scenariosById.get("safe-first-chunk")?.earlyTtsSegmentId).toMatch(/:early:0$/u);

    for (const scenarioId of ["unsafe-internal-scaffold", "unsafe-echo-scaffold", "unsafe-ai-meta"]) {
      expect(scenariosById.get(scenarioId)).toMatchObject({
        firstSpeakableChunkDecision: "rejected_unsafe",
        earlyTtsRequestedBeforeFinalPayload: false,
        unsafeChunkSuppressed: true,
        earlyTtsCallCount: 0,
        pass: true,
      });
    }

    expect(scenariosById.get("final-exact-prefix-reconciliation")).toMatchObject({
      earlyTtsRequestedBeforeFinalPayload: true,
      finalReconciliationDecision: "prefix_removed_from_final_tts",
      earlyTtsCallCount: 1,
      finalTtsCallCount: 1,
      pass: true,
    });
    expect(scenariosById.get("no-candidate-fragment")).toMatchObject({
      firstSpeakableChunkDecision: "no_candidate",
      earlyTtsRequestedBeforeFinalPayload: false,
      unsafeChunkSuppressed: false,
      earlyTtsCallCount: 0,
      pass: true,
    });
  });

  it("writes bounded evidence JSON under /tmp-style output without leaking raw prompts, memory, provider payloads, or audio", async () => {
    const { runSyntheticEvidenceHarness } = await loadHarnessModule();
    const outputRoot = await mkdtemp(join(tmpdir(), "joi-early-tts-synthetic-evidence-test-"));

    try {
      const result = await runSyntheticEvidenceHarness({
        nowMs: 150_000,
        outputRoot,
        timestamp: "20260621T040506Z",
      });

      expect(result.outputPath).toBe(join(outputRoot, "20260621T040506Z", "early-tts-synthetic-evidence.json"));
      expect(result.evidence.classification).toBe("PASS_SYNTHETIC_EARLY_TTS_EVIDENCE_READY");

      const raw = await readFile(result.outputPath, "utf8");
      const written = JSON.parse(raw);

      expect(written.summary).toMatchObject({
        scenarioCount: 6,
        passCount: 6,
        classification: "PASS_SYNTHETIC_EARLY_TTS_EVIDENCE_READY",
      });
      expect(raw).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/iu);
      expect(raw).not.toMatch(/我在，你慢慢说|我先接住|你刚刚说的是|作为一个AI|不成句的片段/iu);
      expect(raw).not.toMatch(/\/home\/agent|C:\\Users|sk-[A-Za-z0-9]|hf_[A-Za-z0-9]|OPENAI_API|PASSWORD|SECRET|TOKEN/iu);
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  });

  it("prints only a concise path and summary from the CLI runner", async () => {
    const { runSyntheticEvidenceCli } = await loadHarnessModule();
    const outputRoot = await mkdtemp(join(tmpdir(), "joi-early-tts-synthetic-evidence-cli-test-"));
    const logs: string[] = [];
    const errors: string[] = [];

    try {
      const exitCode = await runSyntheticEvidenceCli(
        ["--output-root", outputRoot, "--timestamp", "20260621T070809Z"],
        {
          log: (value: string) => logs.push(value),
          error: (value: string) => errors.push(value),
        },
      );

      expect(exitCode).toBe(0);
      expect(errors).toEqual([]);
      expect(logs).toEqual([
        `SYNTHETIC_EVIDENCE_PATH=${join(outputRoot, "20260621T070809Z", "early-tts-synthetic-evidence.json")}`,
        "CLASSIFICATION=PASS_SYNTHETIC_EARLY_TTS_EVIDENCE_READY",
        "SCENARIOS=6 PASS=6 EARLY_TTS_SAFE_BEFORE_FINAL=true UNSAFE_SUPPRESSED=true",
      ]);
      expect(logs.join("\n")).not.toMatch(/我在，你慢慢说|我先接住|你刚刚说的是|作为一个AI/iu);
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  });

  it("keeps the script outside product runtime paths", async () => {
    const { DEFAULT_SYNTHETIC_EVIDENCE_ROOT, DEFAULT_SYNTHETIC_SCENARIOS } = await loadHarnessModule();

    expect(resolve(repoRoot, "scripts/debug/firstSpeakableChunkEarlyTtsSyntheticEvidence.mjs")).toContain(
      "scripts/debug",
    );
    expect(DEFAULT_SYNTHETIC_EVIDENCE_ROOT).toBe("/tmp/joi-early-tts-synthetic-evidence");
    expect(DEFAULT_SYNTHETIC_SCENARIOS).toHaveLength(6);
  });
});
