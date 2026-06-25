#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const SCHEMA_VERSION = "joi.tts.ttfa.synthetic.v1";
export const WP_ID = "WP-JOI-TTS-TTFA-SYNTHETIC-HARNESS-01";

export const ALLOWED_PROVIDER_MODES = Object.freeze(["artifact", "chunked", "streaming", "realtime", "unknown"]);

export const TTFA_TARGETS = Object.freeze({
  speechEndToFirstSemanticAudioMs: Object.freeze({
    greenLt: 1000,
    yellowMin: 1000,
    yellowMax: 1800,
    redGt: 1800,
  }),
  ttsRequestToFirstPlayableMs: Object.freeze({
    greenLt: 500,
    yellowMin: 500,
    yellowMax: 1000,
    redGt: 1000,
  }),
  segmentQueueGapMs: Object.freeze({
    greenLt: 250,
    yellowMin: 250,
    yellowMax: 800,
    redGt: 800,
  }),
  midTurnGapMs: Object.freeze({
    hardFailureGt: 2000,
  }),
});

const METRIC_KEYS = Object.freeze([
  "speechEndToAsrFinalMs",
  "asrFinalToLlmRequestMs",
  "llmRequestToFirstTokenMs",
  "llmRequestToFirstSpeakableChunkMs",
  "firstSpeakableChunkToTtsRequestMs",
  "ttsRequestToFirstByteMs",
  "ttsRequestToFirstPlayableMs",
  "ttsRequestToFirstArtifactMs",
  "speechEndToFirstSemanticAudioMs",
  "ttsChunkCount",
  "firstChunkDurationMs",
  "continuationPrefetchStartedAtMs",
  "continuationPrefetchReadyAtMs",
  "earlyToContinuationGapMs",
  "continuationToMainGapMs",
  "segmentQueueGapMs",
  "playbackUnderrunCount",
  "midTurnGapMaxMs",
  "cancelRequestedAtMs",
  "cancelEffectiveAtMs",
  "cancelLatencyMs",
]);

function freezeProfile(profile) {
  return Object.freeze({
    ...profile,
    segmentDurationsMs: Object.freeze([...profile.segmentDurationsMs]),
    segmentPlayableMs: Object.freeze([...profile.segmentPlayableMs]),
    segmentFirstByteMs: Object.freeze([...profile.segmentFirstByteMs]),
    segmentArtifactMs: Object.freeze([...profile.segmentArtifactMs]),
    warnings: Object.freeze([...(profile.warnings || [])]),
  });
}

export const TTFA_SYNTHETIC_SCENARIOS = Object.freeze({
  "cosyvoice-artifact-baseline": freezeProfile({
    providerMode: "artifact",
    providerTimingClass: "cosyvoice_artifact_long_tail",
    llmTimingClass: "observed_slow_first_token_and_final",
    segmentPlanClass: "early_continuation_main_no_prefetch",
    prefetchEnabled: false,
    speechEndToAsrFinalMs: 344,
    asrFinalToLlmRequestMs: 12,
    llmRequestToFirstTokenMs: 1917,
    llmRequestToFirstSpeakableChunkMs: 2260,
    firstSpeakableChunkToTtsRequestMs: 20,
    ttsRequestToFirstByteMs: 3489,
    ttsRequestToFirstPlayableMs: 3489,
    ttsRequestToFirstArtifactMs: 3489,
    segmentDurationsMs: [1400, 1700, 2200],
    segmentPlayableMs: [3489, 4300, 5200],
    segmentFirstByteMs: [3489, 4300, 5200],
    segmentArtifactMs: [3489, 4300, 5200],
    requestAfterPreviousEndMs: 0,
    classification: "WARN_ARTIFACT_MODE_PRODUCT_BLOCKING",
    recommendation: "Artifact-only CosyVoice remains product-blocking for first semantic audio; compare streaming feasibility before provider work.",
    warnings: ["artifact_first_playable_red", "first_semantic_audio_red", "long_tail_artifact_risk"],
  }),
  "artifact-with-shorter-chunks": freezeProfile({
    providerMode: "chunked",
    providerTimingClass: "artifact_shorter_chunks_without_prefetch",
    llmTimingClass: "moderate_first_speakable",
    segmentPlanClass: "shorter_chunks_no_prefetch",
    prefetchEnabled: false,
    speechEndToAsrFinalMs: 344,
    asrFinalToLlmRequestMs: 12,
    llmRequestToFirstTokenMs: 1500,
    llmRequestToFirstSpeakableChunkMs: 1600,
    firstSpeakableChunkToTtsRequestMs: 20,
    ttsRequestToFirstByteMs: 2100,
    ttsRequestToFirstPlayableMs: 2100,
    ttsRequestToFirstArtifactMs: 2100,
    segmentDurationsMs: [900, 900, 1100],
    segmentPlayableMs: [2100, 2300, 2400],
    segmentFirstByteMs: [2100, 2300, 2400],
    segmentArtifactMs: [2100, 2300, 2400],
    requestAfterPreviousEndMs: 0,
    classification: "WARN_MID_TURN_UNDERRUN_PRODUCT_BLOCKING",
    recommendation: "Shorter artifact chunks reduce payload size but still underrun without prefetch or true streaming.",
    warnings: ["mid_turn_gap_hard_failure", "artifact_first_playable_red"],
  }),
  "artifact-with-prefetch": freezeProfile({
    providerMode: "artifact",
    providerTimingClass: "artifact_prefetch_while_previous_audio_plays",
    llmTimingClass: "moderate_first_speakable",
    segmentPlanClass: "early_continuation_main_prefetch",
    prefetchEnabled: true,
    prefetchAfterPlaybackStartMs: 150,
    speechEndToAsrFinalMs: 344,
    asrFinalToLlmRequestMs: 12,
    llmRequestToFirstTokenMs: 1500,
    llmRequestToFirstSpeakableChunkMs: 1600,
    firstSpeakableChunkToTtsRequestMs: 20,
    ttsRequestToFirstByteMs: 2100,
    ttsRequestToFirstPlayableMs: 2100,
    ttsRequestToFirstArtifactMs: 2100,
    segmentDurationsMs: [2600, 2600, 2600],
    segmentPlayableMs: [2100, 1800, 1800],
    segmentFirstByteMs: [2100, 1800, 1800],
    segmentArtifactMs: [2100, 1800, 1800],
    requestAfterPreviousEndMs: 0,
    classification: "WARN_ARTIFACT_MODE_PRODUCT_BLOCKING",
    recommendation: "Prefetch can shrink continuation gaps, but first semantic audio remains blocked by artifact-first playback.",
    warnings: ["prefetch_reduces_queue_gap", "first_semantic_audio_red"],
  }),
  "streaming-low-ttfa": freezeProfile({
    providerMode: "streaming",
    providerTimingClass: "streaming_first_playable_under_500ms",
    llmTimingClass: "moderate_first_speakable",
    segmentPlanClass: "streaming_chunk_queue",
    prefetchEnabled: true,
    prefetchAfterPlaybackStartMs: 120,
    speechEndToAsrFinalMs: 344,
    asrFinalToLlmRequestMs: 12,
    llmRequestToFirstTokenMs: 920,
    llmRequestToFirstSpeakableChunkMs: 900,
    firstSpeakableChunkToTtsRequestMs: 20,
    ttsRequestToFirstByteMs: 160,
    ttsRequestToFirstPlayableMs: 420,
    ttsRequestToFirstArtifactMs: null,
    segmentDurationsMs: [1700, 1900, 2100],
    segmentPlayableMs: [420, 360, 360],
    segmentFirstByteMs: [160, 150, 150],
    segmentArtifactMs: [null, null, null],
    requestAfterPreviousEndMs: 0,
    classification: "PASS_SYNTHETIC_HARNESS_READY",
    recommendation: "Streaming TTFA can move first audio toward the yellow band, but LLM opening time still matters.",
    warnings: ["llm_opening_still_material"],
  }),
  "realtime-transport-target": freezeProfile({
    providerMode: "realtime",
    providerTimingClass: "realtime_low_jitter_chunk_transport_target",
    llmTimingClass: "fast_first_speakable",
    segmentPlanClass: "continuous_realtime_chunks",
    prefetchEnabled: true,
    prefetchAfterPlaybackStartMs: 100,
    speechEndToAsrFinalMs: 250,
    asrFinalToLlmRequestMs: 30,
    llmRequestToFirstTokenMs: 420,
    llmRequestToFirstSpeakableChunkMs: 450,
    firstSpeakableChunkToTtsRequestMs: 20,
    ttsRequestToFirstByteMs: 90,
    ttsRequestToFirstPlayableMs: 180,
    ttsRequestToFirstArtifactMs: null,
    segmentDurationsMs: [1800, 1900, 2200],
    segmentPlayableMs: [180, 160, 160],
    segmentFirstByteMs: [90, 80, 80],
    segmentArtifactMs: [null, null, null],
    requestAfterPreviousEndMs: 0,
    cancelRequestedAtMs: 1700,
    cancelEffectiveAtMs: 1840,
    classification: "PASS_REALTIME_TARGET_SYNTHETICALLY_MEETS_BAND",
    recommendation: "Realtime transport is a target-path comparison, not a provider or identity-governance claim.",
    warnings: [],
  }),
  "llm-slow-tts-fast": freezeProfile({
    providerMode: "streaming",
    providerTimingClass: "fast_tts_with_slow_llm_opening",
    llmTimingClass: "observed_slow_first_token",
    segmentPlanClass: "streaming_chunk_queue",
    prefetchEnabled: true,
    prefetchAfterPlaybackStartMs: 120,
    speechEndToAsrFinalMs: 344,
    asrFinalToLlmRequestMs: 12,
    llmRequestToFirstTokenMs: 1917,
    llmRequestToFirstSpeakableChunkMs: 1917,
    firstSpeakableChunkToTtsRequestMs: 20,
    ttsRequestToFirstByteMs: 80,
    ttsRequestToFirstPlayableMs: 180,
    ttsRequestToFirstArtifactMs: null,
    segmentDurationsMs: [1700, 1900, 2100],
    segmentPlayableMs: [180, 160, 160],
    segmentFirstByteMs: [80, 70, 70],
    segmentArtifactMs: [null, null, null],
    requestAfterPreviousEndMs: 0,
    classification: "WARN_LLM_FIRST_TOKEN_PRODUCT_BLOCKING",
    recommendation: "Fast TTS alone cannot meet TTFA if the first speakable LLM chunk still arrives near 1.9s.",
    warnings: ["llm_first_speakable_red"],
  }),
  "llm-fast-tts-fast": freezeProfile({
    providerMode: "streaming",
    providerTimingClass: "fast_tts_with_fast_llm_opening",
    llmTimingClass: "fast_first_speakable",
    segmentPlanClass: "streaming_chunk_queue",
    prefetchEnabled: true,
    prefetchAfterPlaybackStartMs: 100,
    speechEndToAsrFinalMs: 250,
    asrFinalToLlmRequestMs: 30,
    llmRequestToFirstTokenMs: 420,
    llmRequestToFirstSpeakableChunkMs: 430,
    firstSpeakableChunkToTtsRequestMs: 20,
    ttsRequestToFirstByteMs: 80,
    ttsRequestToFirstPlayableMs: 180,
    ttsRequestToFirstArtifactMs: null,
    segmentDurationsMs: [1800, 1900, 2100],
    segmentPlayableMs: [180, 160, 160],
    segmentFirstByteMs: [80, 70, 70],
    segmentArtifactMs: [null, null, null],
    requestAfterPreviousEndMs: 0,
    classification: "PASS_REALTIME_TARGET_SYNTHETICALLY_MEETS_BAND",
    recommendation: "Both low first-speakable LLM latency and low TTS first-playable latency are needed for product-grade TTFA.",
    warnings: [],
  }),
});

export const BUILT_IN_TTFA_SCENARIO_IDS = Object.freeze(Object.keys(TTFA_SYNTHETIC_SCENARIOS));

export function normalizeProviderMode(value) {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  return ALLOWED_PROVIDER_MODES.includes(normalized) ? normalized : "unknown";
}

function bandFirstAudio(ms) {
  if (ms === null) return "unknown";
  if (ms < TTFA_TARGETS.speechEndToFirstSemanticAudioMs.greenLt) return "green";
  if (ms <= TTFA_TARGETS.speechEndToFirstSemanticAudioMs.yellowMax) return "yellow";
  return "red";
}

function bandTtsPlayable(ms) {
  if (ms === null) return "unknown";
  if (ms < TTFA_TARGETS.ttsRequestToFirstPlayableMs.greenLt) return "green";
  if (ms <= TTFA_TARGETS.ttsRequestToFirstPlayableMs.yellowMax) return "yellow";
  return "red";
}

function bandQueueGap(ms) {
  if (ms === null) return "unknown";
  if (ms < TTFA_TARGETS.segmentQueueGapMs.greenLt) return "green";
  if (ms <= TTFA_TARGETS.segmentQueueGapMs.yellowMax) return "yellow";
  return "red";
}

function bandMidTurnGap(ms) {
  if (ms === null) return "unknown";
  if (ms > TTFA_TARGETS.midTurnGapMs.hardFailureGt) return "hard_failure";
  return bandQueueGap(ms);
}

function valueAt(values, index) {
  if (index < values.length) return values[index];
  return values[values.length - 1];
}

function addIfNumber(base, delta) {
  if (base === null || delta === null) return null;
  return base + delta;
}

function buildSegments(profile, firstTtsRequestAtMs) {
  const lanes = ["early_tts", "continuation_tts", "main_remainder_tts"];
  const ids = ["segment-a", "segment-b", "segment-c"];
  const segments = [];

  for (let index = 0; index < lanes.length; index += 1) {
    const previous = segments[index - 1];
    let requestedAtMs = firstTtsRequestAtMs;
    if (index > 0 && previous) {
      if (profile.prefetchEnabled) {
        requestedAtMs = previous.playbackStartAtMs + (profile.prefetchAfterPlaybackStartMs || 0);
      } else {
        requestedAtMs = previous.playbackEndAtMs + (profile.requestAfterPreviousEndMs || 0);
      }
    }

    const firstByteDelayMs = valueAt(profile.segmentFirstByteMs, index);
    const firstPlayableDelayMs = valueAt(profile.segmentPlayableMs, index);
    const artifactDelayMs = valueAt(profile.segmentArtifactMs, index);
    const firstByteAtMs = addIfNumber(requestedAtMs, firstByteDelayMs);
    const firstPlayableAtMs = addIfNumber(requestedAtMs, firstPlayableDelayMs);
    const artifactReadyAtMs = addIfNumber(requestedAtMs, artifactDelayMs);
    const previousEnd = previous ? previous.playbackEndAtMs : null;
    const playbackStartAtMs = previousEnd === null ? firstPlayableAtMs : Math.max(previousEnd, firstPlayableAtMs);
    const gapBeforeMs = previousEnd === null ? null : Math.max(0, playbackStartAtMs - previousEnd);
    const durationMs = valueAt(profile.segmentDurationsMs, index);

    segments.push({
      id: ids[index],
      lane: lanes[index],
      requestClass: index === 0 ? "first_speakable" : profile.prefetchEnabled ? "prefetch" : "after_previous_playback_end",
      requestedAtMs,
      firstByteAtMs,
      firstPlayableAtMs,
      artifactReadyAtMs,
      playbackStartAtMs,
      playbackEndAtMs: playbackStartAtMs + durationMs,
      durationMs,
      gapBeforeMs,
    });
  }

  return segments;
}

function emptyMetrics() {
  return Object.fromEntries(METRIC_KEYS.map((key) => [key, null]));
}

function computeScenarioResult(scenario, profile) {
  const providerMode = normalizeProviderMode(profile.providerMode);
  const asrFinalAtMs = profile.speechEndToAsrFinalMs;
  const llmRequestAtMs = asrFinalAtMs + profile.asrFinalToLlmRequestMs;
  const firstSpeakableAtMs = llmRequestAtMs + profile.llmRequestToFirstSpeakableChunkMs;
  const firstTtsRequestAtMs = firstSpeakableAtMs + profile.firstSpeakableChunkToTtsRequestMs;
  const segments = buildSegments(profile, firstTtsRequestAtMs);
  const earlyToContinuationGapMs = segments[1].gapBeforeMs;
  const continuationToMainGapMs = segments[2].gapBeforeMs;
  const gaps = [earlyToContinuationGapMs, continuationToMainGapMs].filter((value) => typeof value === "number");
  const segmentQueueGapMs = gaps.length > 0 ? Math.max(...gaps) : null;
  const cancelLatencyMs =
    typeof profile.cancelRequestedAtMs === "number" && typeof profile.cancelEffectiveAtMs === "number"
      ? profile.cancelEffectiveAtMs - profile.cancelRequestedAtMs
      : null;

  const metrics = {
    ...emptyMetrics(),
    speechEndToAsrFinalMs: profile.speechEndToAsrFinalMs,
    asrFinalToLlmRequestMs: profile.asrFinalToLlmRequestMs,
    llmRequestToFirstTokenMs: profile.llmRequestToFirstTokenMs,
    llmRequestToFirstSpeakableChunkMs: profile.llmRequestToFirstSpeakableChunkMs,
    firstSpeakableChunkToTtsRequestMs: profile.firstSpeakableChunkToTtsRequestMs,
    ttsRequestToFirstByteMs: profile.ttsRequestToFirstByteMs,
    ttsRequestToFirstPlayableMs: profile.ttsRequestToFirstPlayableMs,
    ttsRequestToFirstArtifactMs: profile.ttsRequestToFirstArtifactMs,
    speechEndToFirstSemanticAudioMs: segments[0].playbackStartAtMs,
    ttsChunkCount: segments.length,
    firstChunkDurationMs: segments[0].durationMs,
    continuationPrefetchStartedAtMs: profile.prefetchEnabled ? segments[1].requestedAtMs : null,
    continuationPrefetchReadyAtMs: profile.prefetchEnabled ? segments[1].firstPlayableAtMs : null,
    earlyToContinuationGapMs,
    continuationToMainGapMs,
    segmentQueueGapMs,
    playbackUnderrunCount: gaps.filter((value) => value > 0).length,
    midTurnGapMaxMs: segmentQueueGapMs,
    cancelRequestedAtMs: profile.cancelRequestedAtMs ?? null,
    cancelEffectiveAtMs: profile.cancelEffectiveAtMs ?? null,
    cancelLatencyMs,
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    wpId: WP_ID,
    scenario,
    providerMode,
    classification: profile.classification,
    targets: TTFA_TARGETS,
    inputs: {
      timingProfileId: scenario,
      providerTimingClass: profile.providerTimingClass,
      llmTimingClass: profile.llmTimingClass,
      segmentPlanClass: profile.segmentPlanClass,
      prefetchEnabled: Boolean(profile.prefetchEnabled),
      payloadClass: "bounded_synthetic_metadata_only",
    },
    metrics,
    bands: {
      speechEndToFirstSemanticAudio: bandFirstAudio(metrics.speechEndToFirstSemanticAudioMs),
      ttsRequestToFirstPlayable: bandTtsPlayable(metrics.ttsRequestToFirstPlayableMs),
      segmentQueueGap: bandQueueGap(metrics.segmentQueueGapMs),
      midTurnGap: bandMidTurnGap(metrics.midTurnGapMaxMs),
    },
    segments,
    warnings: [...profile.warnings],
    recommendation: profile.recommendation,
  };
}

function summarizeAggregate(scenarios) {
  const redFirstAudioCount = scenarios.filter((scenario) => scenario.bands.speechEndToFirstSemanticAudio === "red").length;
  const hardMidTurnGapCount = scenarios.filter((scenario) => scenario.bands.midTurnGap === "hard_failure").length;
  const passTargetCount = scenarios.filter((scenario) => scenario.classification.startsWith("PASS_")).length;

  return {
    scenarioCount: scenarios.length,
    redFirstAudioCount,
    hardMidTurnGapCount,
    passTargetCount,
    providerModes: [...new Set(scenarios.map((scenario) => scenario.providerMode))].sort(),
  };
}

export async function runSyntheticTtfaHarness(options = {}) {
  const scenario = options.scenario || "all";
  if (scenario === "all") {
    const scenarios = BUILT_IN_TTFA_SCENARIO_IDS.map((scenarioId) =>
      computeScenarioResult(scenarioId, TTFA_SYNTHETIC_SCENARIOS[scenarioId]),
    );
    return {
      schemaVersion: SCHEMA_VERSION,
      wpId: WP_ID,
      scenario: "all",
      providerMode: "unknown",
      classification: "PASS_SYNTHETIC_HARNESS_READY",
      targets: TTFA_TARGETS,
      inputs: {
        timingProfileId: "all_builtin_scenarios",
        payloadClass: "bounded_synthetic_metadata_only",
      },
      metrics: emptyMetrics(),
      bands: {
        speechEndToFirstSemanticAudio: "mixed",
        ttsRequestToFirstPlayable: "mixed",
        segmentQueueGap: "mixed",
        midTurnGap: "mixed",
      },
      scenarios,
      summary: summarizeAggregate(scenarios),
      warnings: scenarios.flatMap((item) => item.warnings).filter((value, index, array) => array.indexOf(value) === index),
      recommendation: "Use this bounded synthetic harness before any real provider spike to separate LLM-first-token, TTS-first-playable, and segment-queue bottlenecks.",
    };
  }

  const profile = TTFA_SYNTHETIC_SCENARIOS[scenario];
  if (!profile) {
    return {
      schemaVersion: SCHEMA_VERSION,
      wpId: WP_ID,
      scenario,
      providerMode: "unknown",
      classification: "FAIL_SYNTHETIC_INPUT_INVALID",
      targets: TTFA_TARGETS,
      inputs: {
        timingProfileId: "invalid",
        payloadClass: "bounded_synthetic_metadata_only",
      },
      metrics: emptyMetrics(),
      segments: [],
      warnings: ["unknown_scenario"],
      recommendation: "Choose one of the built-in scenario identifiers or scenario all.",
    };
  }

  return computeScenarioResult(scenario, profile);
}

function usage() {
  return [
    "Usage:",
    "  node scripts/debug/ttsTtfaSyntheticHarness.mjs --scenario all [--json-out /tmp/joi-tts-ttfa-synthetic-harness/out.json]",
    "  node scripts/debug/ttsTtfaSyntheticHarness.mjs --scenario <scenario-id>",
    "  node scripts/debug/ttsTtfaSyntheticHarness.mjs --list",
    "",
    "Scenarios:",
    ...BUILT_IN_TTFA_SCENARIO_IDS.map((scenario) => `  ${scenario}`),
  ].join("\n");
}

function parseCliArgs(argv) {
  const options = { scenario: "all" };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--list") options.list = true;
    else if (arg === "--scenario") options.scenario = argv[++index];
    else if (arg === "--json-out") options.jsonOut = argv[++index];
    else throw new Error(`unknown option: ${arg}`);
  }
  return options;
}

function assertTmpJoiPath(filePath) {
  const resolved = resolve(String(filePath || ""));
  if (!resolved.startsWith("/tmp/joi-")) {
    throw new Error("json-out must be under /tmp/joi-*");
  }
  return resolved;
}

function renderSummaryLines(result) {
  if (result.scenario !== "all") {
    return [
      `CLASSIFICATION=${result.classification}`,
      `SCENARIO=${result.scenario} PROVIDER_MODE=${result.providerMode} FIRST_AUDIO_MS=${result.metrics.speechEndToFirstSemanticAudioMs} FIRST_AUDIO_BAND=${result.bands.speechEndToFirstSemanticAudio} FIRST_PLAYABLE_MS=${result.metrics.ttsRequestToFirstPlayableMs} MID_TURN_GAP_MS=${result.metrics.midTurnGapMaxMs}`,
    ];
  }

  return [
    `CLASSIFICATION=${result.classification}`,
    `SCENARIOS=${result.scenarios.length} RED_FIRST_AUDIO=${result.summary.redFirstAudioCount} HARD_MID_TURN_GAP=${result.summary.hardMidTurnGapCount}`,
    ...result.scenarios.map(
      (scenario) =>
        `SCENARIO=${scenario.scenario} PROVIDER_MODE=${scenario.providerMode} CLASSIFICATION=${scenario.classification} FIRST_AUDIO_MS=${scenario.metrics.speechEndToFirstSemanticAudioMs} FIRST_PLAYABLE_MS=${scenario.metrics.ttsRequestToFirstPlayableMs} QUEUE_GAP_MS=${scenario.metrics.segmentQueueGapMs}`,
    ),
  ];
}

export async function runSyntheticTtfaHarnessCli(argv = process.argv.slice(2), io = console) {
  try {
    const options = parseCliArgs(argv);
    if (options.help) {
      io.log(usage());
      return 0;
    }
    if (options.list) {
      io.log(BUILT_IN_TTFA_SCENARIO_IDS.join("\n"));
      return 0;
    }

    const result = await runSyntheticTtfaHarness({ scenario: options.scenario });
    if (result.classification === "FAIL_SYNTHETIC_INPUT_INVALID") {
      io.error(`CLASSIFICATION=${result.classification} SCENARIO=${result.scenario}`);
      return 1;
    }

    if (options.jsonOut) {
      const outputPath = assertTmpJoiPath(options.jsonOut);
      await mkdir(dirname(outputPath), { recursive: true });
      await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
      io.log(`JSON_OUT=${outputPath}`);
    }

    for (const line of renderSummaryLines(result)) {
      io.log(line);
    }
    return 0;
  } catch (error) {
    io.error(`CLASSIFICATION=FAIL_SYNTHETIC_INPUT_INVALID ERROR=${error && error.message ? error.message : String(error)}`);
    return 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const exitCode = await runSyntheticTtfaHarnessCli();
  process.exitCode = exitCode;
}
