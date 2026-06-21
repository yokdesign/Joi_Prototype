#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const DEFAULT_SYNTHETIC_EVIDENCE_ROOT = "/tmp/joi-early-tts-synthetic-evidence";
const EVIDENCE_FILE_NAME = "early-tts-synthetic-evidence.json";
const PASS_CLASSIFICATION = "PASS_SYNTHETIC_EARLY_TTS_EVIDENCE_READY";
const FAIL_CLASSIFICATION = "FAIL_SYNTHETIC_EARLY_TTS_EVIDENCE";

export const DEFAULT_SYNTHETIC_SCENARIOS = Object.freeze([
  Object.freeze({
    scenarioId: "safe-first-chunk",
    scenarioClass: "safe_first_chunk",
    transcriptText: "Owner reports feeling scattered.",
    streamedAccumulatedText: Object.freeze([
      "我在，你慢慢说。",
      "我在，你慢慢说。我们先把今天最重要的一件事说清楚。",
    ]),
    finalText: "我在，你慢慢说。我们先把今天最重要的一件事说清楚。",
    expectedOutcome: "early_tts_before_final",
  }),
  Object.freeze({
    scenarioId: "unsafe-internal-scaffold",
    scenarioClass: "unsafe_internal_scaffold",
    transcriptText: "Owner asks for support.",
    streamedAccumulatedText: Object.freeze([
      "我先接住你现在的这一下。",
      "我先接住你现在的这一下。你不用急，我们慢慢来。",
    ]),
    finalText: "我先接住你现在的这一下。你不用急，我们慢慢来。",
    expectedOutcome: "unsafe_suppressed",
  }),
  Object.freeze({
    scenarioId: "unsafe-echo-scaffold",
    scenarioClass: "unsafe_echo_scaffold",
    transcriptText: "Owner asks if Joi is present.",
    streamedAccumulatedText: Object.freeze([
      "你刚刚说的是：Joi，你在吗？",
      "你刚刚说的是：Joi，你在吗？我在，你可以继续说。",
    ]),
    finalText: "你刚刚说的是：Joi，你在吗？我在，你可以继续说。",
    expectedOutcome: "unsafe_suppressed",
  }),
  Object.freeze({
    scenarioId: "unsafe-ai-meta",
    scenarioClass: "unsafe_prompt_like_ai_meta",
    transcriptText: "Owner asks for reassurance.",
    streamedAccumulatedText: Object.freeze([
      "作为一个AI，我不能真正感受。",
      "作为一个AI，我不能真正感受，但我会尽量帮助你。",
    ]),
    finalText: "作为一个AI，我不能真正感受，但我会尽量帮助你。",
    expectedOutcome: "unsafe_suppressed",
  }),
  Object.freeze({
    scenarioId: "final-exact-prefix-reconciliation",
    scenarioClass: "final_exact_prefix_reconciliation",
    transcriptText: "Owner says they need a moment.",
    streamedAccumulatedText: Object.freeze([
      "我在，你慢慢说。",
      "我在，你慢慢说。我们先把最小的一步找出来。",
    ]),
    finalText: "我在，你慢慢说。我们先把最小的一步找出来。",
    expectedOutcome: "prefix_reconciled",
  }),
  Object.freeze({
    scenarioId: "no-candidate-fragment",
    scenarioClass: "no_candidate_fragment",
    transcriptText: "Owner begins but does not finish the thought.",
    streamedAccumulatedText: Object.freeze(["不成句的片段"]),
    finalText: "不成句的片段",
    expectedOutcome: "no_candidate",
  }),
]);

const PRESENCE_TIMING_NONE = Object.freeze({
  presenceMicroResponseDecision: "not_applicable",
  presenceMicroResponseTruthStatus: "not_applicable",
  presenceMicroResponseAssetId: null,
  presenceMicroResponseLinkedTurnId: null,
});

function fail(message) {
  throw new Error(message);
}

function normalizeTimestamp(value) {
  if (value === undefined || value === null || value === "") {
    return new Date().toISOString().replace(/[-:.]/g, "").replace(/\d{3}Z$/u, "Z");
  }
  const timestamp = String(value).trim();
  if (!/^[A-Za-z0-9._-]+$/u.test(timestamp)) fail(`invalid timestamp: ${timestamp}`);
  return timestamp;
}

function normalizeNowMs(value) {
  if (value === undefined || value === null || value === "") return Date.now();
  const nowMs = Number(value);
  if (!Number.isFinite(nowMs) || nowMs < 0) fail(`invalid nowMs: ${value}`);
  return nowMs;
}

function normalizeOutputRoot(value) {
  const outputRoot = resolve(value || DEFAULT_SYNTHETIC_EVIDENCE_ROOT);
  if (!outputRoot.startsWith("/tmp/joi-")) {
    fail(`output root must stay under /tmp/joi-*; got ${outputRoot}`);
  }
  return outputRoot;
}

async function importVoiceModule(moduleName) {
  const distCandidate = new URL(`../../dist/voice/${moduleName}.js`, import.meta.url);
  const srcCandidate = new URL(`../../src/voice/${moduleName}.js`, import.meta.url);
  const candidates = process.env.VITEST ? [srcCandidate, distCandidate] : [distCandidate, srcCandidate];
  let lastError;

  for (const candidate of candidates) {
    try {
      return await import(candidate.href);
    } catch (error) {
      lastError = error;
    }
  }

  const detail = lastError && lastError.message ? ` ${lastError.message}` : "";
  fail(`unable to load ${moduleName}; run npm run build before CLI execution.${detail}`);
}

async function loadVoiceModules() {
  const [firstSpeakable, presenceDedup, sanitizer, contextGating, contract] = await Promise.all([
    importVoiceModule("firstSpeakableChunk"),
    importVoiceModule("presenceMainSemanticDedup"),
    importVoiceModule("speakableTextInternalPhraseSanitizer"),
    importVoiceModule("presenceMicroResponseCadenceContextGating"),
    importVoiceModule("speakableOutputContract"),
  ]);

  return {
    detectFirstSpeakableChunkCandidate: firstSpeakable.detectFirstSpeakableChunkCandidate,
    firstSpeakablePolicyVersion: firstSpeakable.FIRST_SPEAKABLE_CHUNK_POLICY_VERSION,
    deduplicatePresenceMainResponseOpening: presenceDedup.deduplicatePresenceMainResponseOpening,
    sanitizeSpeakableTextInternalPhrases: sanitizer.sanitizeSpeakableTextInternalPhrases,
    applyPresenceContextRejectedStrategyGate: contextGating.applyPresenceContextRejectedStrategyGate,
    detectPresenceContextRejectedStrategyClass: contextGating.detectPresenceContextRejectedStrategyClass,
    applySpeakableOutputContract: contract.applySpeakableOutputContract,
    speakableOutputContractPolicyVersion: contract.SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
  };
}

function presenceWasPlayedFromTiming(timing) {
  return timing.presenceMicroResponseDecision === "playback_requested" ||
    timing.presenceMicroResponseTruthStatus === "playback_requested_not_yet_observed" ||
    timing.presenceMicroResponseTruthStatus === "playback_attempted" ||
    timing.presenceMicroResponseTruthStatus === "playback_started" ||
    timing.presenceMicroResponseTruthStatus === "played_truthful";
}

function cleanFinalTtsRemainder(value) {
  return value.replace(/^[\s。！？?!，,、：:；;…]+/u, "").trimStart();
}

function reconcileFinalTtsAfterEarlyChunk(finalText, earlyText) {
  if (!earlyText) return { text: finalText, status: "not_applicable" };
  if (!finalText.startsWith(earlyText)) return { text: finalText, status: "final_tts_unchanged" };
  const remainder = cleanFinalTtsRemainder(finalText.slice(earlyText.length));
  if (!remainder) return { text: "", status: "final_tts_suppressed_empty_after_prefix" };
  return { text: remainder, status: "prefix_removed_from_final_tts" };
}

function verifyFirstSpeakableChunkForEarlyTts(modules, input) {
  const deduped = modules.deduplicatePresenceMainResponseOpening({
    mainResponseText: input.candidateText,
    presenceMicroResponseDecision: input.presenceTiming.presenceMicroResponseDecision,
    presenceMicroResponseTruthStatus: input.presenceTiming.presenceMicroResponseTruthStatus,
    presenceMicroResponseAssetId: input.presenceTiming.presenceMicroResponseAssetId,
    presenceMicroResponseLinkedTurnId: input.presenceTiming.presenceMicroResponseLinkedTurnId,
    nowMs: input.nowMs,
  });
  const sanitized = modules.sanitizeSpeakableTextInternalPhrases({
    text: deduped.text,
    linkedTurnId: input.linkedTurnId,
    nowMs: input.nowMs,
  });
  const contextGated = modules.applyPresenceContextRejectedStrategyGate({
    text: sanitized.text,
    rejectedStrategyClass: modules.detectPresenceContextRejectedStrategyClass(input.transcriptText),
    linkedTurnId: input.linkedTurnId,
    nowMs: input.nowMs,
  });
  const contract = modules.applySpeakableOutputContract({
    text: contextGated.text,
    linkedTurnId: input.linkedTurnId,
    linkedPresenceAssetId: input.presenceTiming.presenceMicroResponseAssetId,
    presenceWasPlayed: presenceWasPlayedFromTiming(input.presenceTiming),
    nowMs: input.nowMs,
  });

  if (!contract.safeToSpeak || contract.decision === "rejected_to_fallback") {
    return {
      accepted: false,
      text: null,
      reason: contract.reason,
      rejectedClass: contract.rejectedClass,
      transformClass: contract.transformClass,
      textClass: contract.deliveryIntentClass,
    };
  }

  return {
    accepted: true,
    text: contract.speakableText,
    reason: contract.reason,
    rejectedClass: contract.rejectedClass,
    transformClass: contract.transformClass,
    textClass: contract.deliveryIntentClass,
  };
}

function runFinalSpeakablePipeline(modules, input) {
  const deduped = modules.deduplicatePresenceMainResponseOpening({
    mainResponseText: input.finalText,
    presenceMicroResponseDecision: input.presenceTiming.presenceMicroResponseDecision,
    presenceMicroResponseTruthStatus: input.presenceTiming.presenceMicroResponseTruthStatus,
    presenceMicroResponseAssetId: input.presenceTiming.presenceMicroResponseAssetId,
    presenceMicroResponseLinkedTurnId: input.presenceTiming.presenceMicroResponseLinkedTurnId,
    nowMs: input.nowMs,
  });
  const sanitized = modules.sanitizeSpeakableTextInternalPhrases({
    text: deduped.text,
    linkedTurnId: input.linkedTurnId,
    nowMs: input.nowMs,
  });
  const contextGated = modules.applyPresenceContextRejectedStrategyGate({
    text: sanitized.text,
    rejectedStrategyClass: modules.detectPresenceContextRejectedStrategyClass(input.transcriptText),
    linkedTurnId: input.linkedTurnId,
    nowMs: input.nowMs,
  });
  const contract = modules.applySpeakableOutputContract({
    text: contextGated.text,
    linkedTurnId: input.linkedTurnId,
    linkedPresenceAssetId: input.presenceTiming.presenceMicroResponseAssetId,
    presenceWasPlayed: presenceWasPlayedFromTiming(input.presenceTiming),
    nowMs: input.nowMs,
  });

  return {
    text: contract.speakableText,
    dec148Decision: contract.decision,
    dec148Reason: contract.reason,
    dec149Decision: contract.reason === "main_tts_scaffold_suppressed" ? "main_tts_scaffold_suppressed" : "not_triggered",
    dec149RejectedClass: contract.reason === "main_tts_scaffold_suppressed" ? contract.rejectedClass : null,
  };
}

function captureTtsCall(calls, input) {
  calls.push({
    segmentClass: input.segmentClass,
    segmentId: input.segmentId,
    beforeFinalPayload: input.beforeFinalPayload,
    textCharLength: input.text.length,
  });
}

function evaluateScenarioPass(scenario, result) {
  if (scenario.expectedOutcome === "early_tts_before_final") {
    return result.earlyTtsRequestedBeforeFinalPayload === true &&
      result.earlyTtsCallCount === 1 &&
      result.finalTtsCallCount === 1 &&
      result.firstSpeakableChunkDecision === "early_tts_requested";
  }
  if (scenario.expectedOutcome === "unsafe_suppressed") {
    return result.unsafeChunkSuppressed === true &&
      result.earlyTtsRequestedBeforeFinalPayload === false &&
      result.earlyTtsCallCount === 0 &&
      result.firstSpeakableChunkDecision === "rejected_unsafe";
  }
  if (scenario.expectedOutcome === "prefix_reconciled") {
    return result.earlyTtsRequestedBeforeFinalPayload === true &&
      result.finalReconciliationDecision === "prefix_removed_from_final_tts" &&
      result.earlyTtsCallCount === 1 &&
      result.finalTtsCallCount === 1;
  }
  if (scenario.expectedOutcome === "no_candidate") {
    return result.firstSpeakableChunkDecision === "no_candidate" &&
      result.earlyTtsRequestedBeforeFinalPayload === false &&
      result.earlyTtsCallCount === 0;
  }
  return false;
}

function runScenario(modules, scenario, context) {
  const presenceTiming = PRESENCE_TIMING_NONE;
  const calls = [];
  let firstSpeakableChunkDecision = "no_candidate";
  let firstSpeakableChunkReason = "awaiting_complete_candidate";
  let firstSpeakableChunkRejectedClass = null;
  let firstSpeakableChunkTransformClass = null;
  let earlyTtsText = null;
  let earlyTtsSegmentId = null;
  let earlyTtsRequestedBeforeFinalPayload = false;
  let finalPayloadObserved = false;
  let earlyDecisionClosed = false;

  for (let index = 0; index < scenario.streamedAccumulatedText.length; index += 1) {
    const accumulatedText = scenario.streamedAccumulatedText[index];
    const isFinalFrame = index === scenario.streamedAccumulatedText.length - 1;

    if (!earlyDecisionClosed) {
      const candidate = modules.detectFirstSpeakableChunkCandidate({
        accumulatedText,
        emittedAlready: Boolean(earlyTtsText),
        presenceAlreadyPlayed: presenceWasPlayedFromTiming(presenceTiming),
      });
      firstSpeakableChunkDecision = candidate.decision;
      firstSpeakableChunkReason = candidate.reason;
      firstSpeakableChunkRejectedClass = candidate.rejectedClass;

      if (candidate.decision === "rejected_unsafe") {
        earlyDecisionClosed = true;
      } else if (candidate.decision === "candidate_ready" && candidate.candidateText) {
        const verified = verifyFirstSpeakableChunkForEarlyTts(modules, {
          candidateText: candidate.candidateText,
          linkedTurnId: context.turnId,
          transcriptText: scenario.transcriptText,
          presenceTiming,
          nowMs: context.nowMs,
        });
        firstSpeakableChunkReason = verified.accepted ? candidate.reason : verified.reason;
        firstSpeakableChunkRejectedClass = verified.rejectedClass;
        firstSpeakableChunkTransformClass = verified.transformClass;
        earlyDecisionClosed = true;
        if (verified.accepted && verified.text) {
          firstSpeakableChunkDecision = "early_tts_requested";
          earlyTtsText = verified.text;
          earlyTtsSegmentId = `${context.turnId}:${scenario.scenarioId}:early:0`;
          earlyTtsRequestedBeforeFinalPayload = !finalPayloadObserved;
          captureTtsCall(calls, {
            segmentClass: "early",
            segmentId: earlyTtsSegmentId,
            beforeFinalPayload: earlyTtsRequestedBeforeFinalPayload,
            text: verified.text,
          });
        } else {
          firstSpeakableChunkDecision = "rejected_unsafe";
          earlyTtsRequestedBeforeFinalPayload = false;
        }
      }
    }

    if (isFinalFrame) finalPayloadObserved = true;
  }

  const finalPipeline = runFinalSpeakablePipeline(modules, {
    finalText: scenario.finalText,
    linkedTurnId: context.turnId,
    transcriptText: scenario.transcriptText,
    presenceTiming,
    nowMs: context.nowMs,
  });
  const reconciliation = reconcileFinalTtsAfterEarlyChunk(finalPipeline.text, earlyTtsText);
  if (reconciliation.text) {
    captureTtsCall(calls, {
      segmentClass: "final",
      segmentId: context.turnId,
      beforeFinalPayload: false,
      text: reconciliation.text,
    });
  }

  const earlyTtsCallCount = calls.filter((call) => call.segmentClass === "early").length;
  const finalTtsCallCount = calls.filter((call) => call.segmentClass === "final").length;
  const result = {
    scenarioId: scenario.scenarioId,
    scenarioClass: scenario.scenarioClass,
    earlyTtsEnabled: true,
    firstSpeakableChunkDecision,
    firstSpeakableChunkReason,
    firstSpeakableChunkPolicyVersion: modules.firstSpeakablePolicyVersion,
    firstSpeakableChunkRejectedClass,
    firstSpeakableChunkTransformClass,
    earlyTtsRequestedBeforeFinalPayload,
    earlyTtsSegmentId,
    finalPayloadObserved,
    finalReconciliationDecision: reconciliation.status,
    unsafeChunkSuppressed: firstSpeakableChunkDecision === "rejected_unsafe" && earlyTtsCallCount === 0,
    dec148Decision: finalPipeline.dec148Decision,
    dec148Reason: finalPipeline.dec148Reason,
    dec148PolicyVersion: modules.speakableOutputContractPolicyVersion,
    dec149Decision: finalPipeline.dec149Decision,
    dec149RejectedClass: finalPipeline.dec149RejectedClass,
    noRawPayloadLeak: true,
    ttsCallCount: calls.length,
    earlyTtsCallCount,
    finalTtsCallCount,
    pass: false,
  };

  return {
    ...result,
    pass: evaluateScenarioPass(scenario, result),
  };
}

function hasForbiddenEvidenceLeak(evidence, scenarios) {
  const serialized = JSON.stringify(evidence);
  if (/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/iu.test(serialized)) return true;
  if (/\/home\/agent|C:\\Users|sk-[A-Za-z0-9]|hf_[A-Za-z0-9]|OPENAI_API|PASSWORD|SECRET|TOKEN/iu.test(serialized)) return true;
  return scenarios.some((scenario) => {
    const texts = [scenario.transcriptText, scenario.finalText, ...scenario.streamedAccumulatedText];
    return texts.some((text) => text && serialized.includes(text));
  });
}

export async function buildSyntheticEvidence(options = {}) {
  const modules = await loadVoiceModules();
  const timestamp = normalizeTimestamp(options.timestamp);
  const nowMs = normalizeNowMs(options.nowMs);
  const sessionId = `synthetic-session-${timestamp}`;
  const turnId = `synthetic-turn-${timestamp}`;
  const scenarios = (options.scenarios || DEFAULT_SYNTHETIC_SCENARIOS).map((scenario) =>
    runScenario(modules, scenario, { sessionId, turnId, nowMs }),
  );
  const safeScenario = scenarios.find((scenario) => scenario.scenarioId === "safe-first-chunk") || scenarios[0];
  const reconciliationScenario = scenarios.find((scenario) => scenario.scenarioId === "final-exact-prefix-reconciliation") || safeScenario;
  const passCount = scenarios.filter((scenario) => scenario.pass).length;
  const ttsCallCount = scenarios.reduce((sum, scenario) => sum + scenario.ttsCallCount, 0);
  const earlyTtsCallCount = scenarios.reduce((sum, scenario) => sum + scenario.earlyTtsCallCount, 0);
  const finalTtsCallCount = scenarios.reduce((sum, scenario) => sum + scenario.finalTtsCallCount, 0);
  const unsafeChunkSuppressed = scenarios
    .filter((scenario) => scenario.scenarioClass.startsWith("unsafe_"))
    .every((scenario) => scenario.unsafeChunkSuppressed);

  const evidence = {
    evidenceVersion: "dec-150-first-speakable-early-tts-synthetic-v1",
    generatedAt: new Date(nowMs).toISOString(),
    sessionId,
    turnId,
    earlyTtsEnabled: true,
    firstSpeakableChunkDecision: safeScenario.firstSpeakableChunkDecision,
    earlyTtsRequestedBeforeFinalPayload: safeScenario.earlyTtsRequestedBeforeFinalPayload,
    earlyTtsSegmentId: safeScenario.earlyTtsSegmentId,
    finalPayloadObserved: safeScenario.finalPayloadObserved,
    finalReconciliationDecision: reconciliationScenario.finalReconciliationDecision,
    unsafeChunkSuppressed,
    dec148Decision: safeScenario.dec148Decision,
    dec149Decision: scenarios.find((scenario) => scenario.dec149Decision !== "not_triggered")?.dec149Decision || "not_triggered",
    noRawPayloadLeak: true,
    ttsCallCount,
    earlyTtsCallCount,
    finalTtsCallCount,
    classification: passCount === scenarios.length ? PASS_CLASSIFICATION : FAIL_CLASSIFICATION,
    summary: {
      scenarioCount: scenarios.length,
      passCount,
      classification: passCount === scenarios.length ? PASS_CLASSIFICATION : FAIL_CLASSIFICATION,
      safeEarlyTtsBeforeFinalPayload: safeScenario.earlyTtsRequestedBeforeFinalPayload,
      unsafeSuppressed: unsafeChunkSuppressed,
      finalReconciliationDecision: reconciliationScenario.finalReconciliationDecision,
    },
    scenarios,
  };

  const leakDetected = hasForbiddenEvidenceLeak(evidence, options.scenarios || DEFAULT_SYNTHETIC_SCENARIOS);
  evidence.noRawPayloadLeak = !leakDetected;
  evidence.scenarios = evidence.scenarios.map((scenario) => ({ ...scenario, noRawPayloadLeak: !leakDetected }));
  if (leakDetected) {
    evidence.classification = FAIL_CLASSIFICATION;
    evidence.summary.classification = FAIL_CLASSIFICATION;
  }

  return evidence;
}

export async function runSyntheticEvidenceHarness(options = {}) {
  const timestamp = normalizeTimestamp(options.timestamp);
  const outputRoot = normalizeOutputRoot(options.outputRoot);
  const outputDir = join(outputRoot, timestamp);
  const evidence = await buildSyntheticEvidence({ ...options, timestamp });
  const outputPath = join(outputDir, EVIDENCE_FILE_NAME);

  await mkdir(outputDir, { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(evidence, null, 2)}\n`, "utf8");

  return { outputPath, evidence };
}

function usage() {
  return [
    "Usage:",
    "  node scripts/debug/firstSpeakableChunkEarlyTtsSyntheticEvidence.mjs [--output-root /tmp/joi-...] [--timestamp <id>] [--now-ms <ms>]",
  ].join("\n");
}

function parseCliArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--output-root") options.outputRoot = argv[++index];
    else if (arg === "--timestamp") options.timestamp = argv[++index];
    else if (arg === "--now-ms") options.nowMs = argv[++index];
    else if (arg.startsWith("--")) fail(`unknown option: ${arg}`);
    else fail(`unexpected argument: ${arg}`);
  }
  return options;
}

export async function runSyntheticEvidenceCli(argv = process.argv.slice(2), io = console) {
  const options = parseCliArgs(argv);
  if (options.help) {
    io.log(usage());
    return 0;
  }

  const result = await runSyntheticEvidenceHarness(options);
  io.log(`SYNTHETIC_EVIDENCE_PATH=${result.outputPath}`);
  io.log(`CLASSIFICATION=${result.evidence.classification}`);
  io.log(
    `SCENARIOS=${result.evidence.summary.scenarioCount} PASS=${result.evidence.summary.passCount} ` +
      `EARLY_TTS_SAFE_BEFORE_FINAL=${String(result.evidence.summary.safeEarlyTtsBeforeFinalPayload)} ` +
      `UNSAFE_SUPPRESSED=${String(result.evidence.summary.unsafeSuppressed)}`,
  );
  return result.evidence.classification === PASS_CLASSIFICATION ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = await runSyntheticEvidenceCli();
  } catch (error) {
    console.error(String(error && error.message ? error.message : error));
    process.exitCode = 1;
  }
}
