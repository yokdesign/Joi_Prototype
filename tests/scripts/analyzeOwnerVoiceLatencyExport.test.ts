import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  analyzeOwnerVoiceLatencyExport,
  runOwnerVoiceLatencyExportAnalyzerCli,
} from "../../scripts/debug/analyzeOwnerVoiceLatencyExport.mjs";

type TimelineOverrides = Record<string, unknown>;

async function withExportFixture<T>(
  timelines: TimelineOverrides[],
  fn: (dir: string) => Promise<T>,
  options: {
    playbackRecords?: Array<Record<string, unknown>>;
    segmentPlaybackRecords?: Array<Record<string, unknown>>;
    downlinkEntries?: Array<Record<string, unknown>>;
    logEntries?: Array<Record<string, unknown>>;
    omitLatency?: boolean;
  } = {},
): Promise<T> {
  const root = await mkdtemp(join(tmpdir(), "joi-latency-export-analyzer-test-"));
  const exportedAt = 1782025533469;
  const files = {
    transcript: {
      name: `owner-continuous-voice-transcript-${exportedAt}.json`,
      path: join(root, `owner-continuous-voice-transcript-${exportedAt}.json`),
      bytes: 0,
    },
    log: {
      name: `owner-continuous-voice-log-${exportedAt}.json`,
      path: join(root, `owner-continuous-voice-log-${exportedAt}.json`),
      bytes: 0,
    },
    latency: {
      name: `realtime-latency-report-${exportedAt}.json`,
      path: join(root, `realtime-latency-report-${exportedAt}.json`),
      bytes: 0,
    },
    downlink: {
      name: `downlink-lag-report-${exportedAt}.json`,
      path: join(root, `downlink-lag-report-${exportedAt}.json`),
      bytes: 0,
    },
  };

  const transcript = {
    version: "owner-continuous-voice-v0-client-v1",
    turnTranscripts: timelines.map((entry, index) => ({
      turnId: String(entry.turnId || `turn-${index + 1}`),
      transcriptTextFinal: `Owner turn ${index + 1}`,
      assistantText: `JOI response ${index + 1}`,
      status: "completed",
    })),
  };
  const log = {
    version: "owner-continuous-voice-v0-client-v1",
    logs: options.logEntries ?? [{ event: "provider_status", data: { status: "provider request timing observed" } }],
    playbackRecords: options.playbackRecords ?? timelines.map((entry, index) => ({
      turnId: String(entry.turnId || `turn-${index + 1}`),
      played: index !== 1,
      startedAt: entry.playbackStartedAt,
      endedAt: Number(entry.playbackStartedAt || 0) + 600,
      playbackEndReason: "playback_end_natural",
    })),
    turnTranscripts: [],
    segmentPlaybackRecords: options.segmentPlaybackRecords ?? [],
  };
  const latency = {
    version: "realtime-latency-v1",
    marks: [],
    turnTimelines: timelines,
  };
  const downlink = {
    version: "debug-console-downlink-lag-v1",
    report: { snapshotBytesRatio: 0.41 },
    lastEntries: options.downlinkEntries ?? [],
  };
  const manifest = {
    version: "owner-continuous-auto-export-v1",
    sessionId: "debug-offline-fixture",
    captureId: "capture-offline-fixture",
    reason: "turn_finished",
    exportedAt,
    files,
    http: {},
    summary: {
      turnCount: timelines.length,
      playbackRecordsCount: log.playbackRecords.length,
      hasPlayedTrue: log.playbackRecords.some((record) => record.played === true),
      snapshotBytesRatio: 0.41,
    },
  };

  await Promise.all([
    writeFile(files.transcript.path, JSON.stringify(transcript, null, 2)),
    writeFile(files.log.path, JSON.stringify(log, null, 2)),
    options.omitLatency ? Promise.resolve() : writeFile(files.latency.path, JSON.stringify(latency, null, 2)),
    writeFile(files.downlink.path, JSON.stringify(downlink, null, 2)),
    writeFile(join(root, "manifest.json"), JSON.stringify(manifest, null, 2)),
  ]);

  try {
    return await fn(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function timeline(overrides: TimelineOverrides = {}): TimelineOverrides {
  return {
    turnId: "turn-1",
    finalTextPreview: "我想快一点听到你回应",
    assistantTextPreview: "我在，慢慢说。",
    speechEndedAt: 1_000,
    asrFinalReceivedAt: 1_250,
    transcriptFinalActionReceivedAt: 1_350,
    llmRequestStartedAt: 1_500,
    llmFirstTokenAt: 1_900,
    llmRequestEndedAt: 2_400,
    ttsRequestStartedAt: 2_450,
    ttsFirstChunkCompletedAt: 5_450,
    audioArtifactReadyAt: 6_450,
    playbackStartedAt: 6_500,
    ...overrides,
  };
}

function pcm16Wav(samples: number[], sampleRate = 24_000): Buffer {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0, "ascii");
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8, "ascii");
  buffer.write("fmt ", 12, "ascii");
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36, "ascii");
  buffer.writeUInt32LE(dataSize, 40);
  samples.forEach((sample, index) => {
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.trunc(sample))), 44 + index * 2);
  });
  return buffer;
}

async function writeFixtureWav(path: string, samples: number[]): Promise<void> {
  await mkdir(path.split("/").slice(0, -1).join("/"), { recursive: true });
  await writeFile(path, pcm16Wav(samples));
}

describe("analyzeOwnerVoiceLatencyExport", () => {
  it("parses a synthetic complete export bundle and reports turn and playback counts", async () => {
    await withExportFixture([timeline(), timeline({ turnId: "turn-2", playbackStartedAt: 7_000 })], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.sessionId).toBe("debug-offline-fixture");
      expect(analysis.turnCount).toBe(2);
      expect(analysis.playbackRecordCount).toBe(2);
      expect(analysis.playedTrueCount).toBe(1);
      expect(analysis.turns[0].turnId).toBe("turn-1");
    });
  });

  it("surfaces long-form narrative handoff warnings from latency timelines", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-long-story",
        longFormNarrativeHandoffEvalEnabled: true,
        longFormNarrativeHandoffPolicyStatus: "warning",
        longFormNarrativeHandoffMode: "story",
        longFormNarrativeHandoffPolicyVersion: "dec-153-v0",
        taskCompletionEndingDetected: true,
        longFormRelationalReentryPresent: false,
        ownerUxFeelsLikeReadingRisk: true,
        maxContinuousMonologueSentenceCount: 6,
        speakableSentenceLengthP95: 42,
        longFormNarrativeHandoffShapingEnabled: true,
        longFormNarrativeHandoffShapingCandidatePresent: true,
        longFormNarrativeHandoffShapingMode: "story",
        longFormNarrativeHandoffShapingReason: "policy_warning_candidate",
        longFormNarrativeHandoffOriginalTextHash: "a".repeat(64),
        longFormNarrativeHandoffProposedEndingKind: "narrative_pause_and_choice",
        longFormNarrativeHandoffProposedAction: "soften_task_completion_ending",
        longFormNarrativeHandoffCandidateTone: "warm",
        longFormNarrativeHandoffCandidateRisk: "low",
        longFormNarrativeHandoffWouldRewrite: true,
        longFormNarrativeHandoffRewriteApplied: false,
        longFormNarrativeDebugReviewEnabled: true,
        longFormNarrativeDebugReviewCandidatePresent: true,
        longFormNarrativeDebugReviewPreviewOnly: true,
        longFormNarrativeDebugReviewSource: "debug_console_only_review_smoke",
        longFormNarrativeDebugReviewOriginalHash: "c".repeat(64),
        longFormNarrativeDebugReviewCandidateHash: "d".repeat(64),
        longFormNarrativeDebugReviewCandidateTextPreview: "故事停在这个画面上。你想继续听下去，还是想在这里多待一会儿？",
        longFormNarrativeDebugReviewReason: "debug_console_only_review_smoke:soften_task_completion_ending:narrative_pause_and_choice",
        longFormNarrativeDebugReviewAntiRepetitionRisk: "low",
        longFormNarrativeDebugReviewGuardBlocked: false,
        longFormNarrativeDebugReviewBlockedReason: null,
        longFormNarrativeDebugReviewOwnerDecision: "pending",
        longFormNarrativeDebugReviewWouldApply: false,
        longFormNarrativeDebugReviewApplied: false,
        longFormNarrativeDebugReviewRewriteApplied: false,
        longFormNarrativeDebugReviewRewriteApplyEnabled: false,
        longFormNarrativeDebugReviewSpeakableRewriteEnabled: false,
        longFormNarrativeDebugReviewTtsRewriteEnabled: false,
        longFormNarrativeHandoffWarnings: [
          "STORY_CONVERSATIONAL_HANDOFF_MISSING",
          "LONG_FORM_RELATIONAL_REENTRY_MISSING",
          "TASK_COMPLETION_ENDING_DETECTED",
        ],
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        turnId: "turn-long-story",
        longFormNarrativeHandoffEvalEnabled: true,
        longFormNarrativeHandoffPolicyStatus: "warning",
        longFormNarrativeHandoffMode: "story",
        taskCompletionEndingDetected: true,
        longFormRelationalReentryPresent: false,
        ownerUxFeelsLikeReadingRisk: true,
        maxContinuousMonologueSentenceCount: 6,
        speakableSentenceLengthP95: 42,
        longFormNarrativeHandoffShapingEnabled: true,
        longFormNarrativeHandoffShapingCandidatePresent: true,
        longFormNarrativeHandoffShapingMode: "story",
        longFormNarrativeHandoffShapingReason: "policy_warning_candidate",
        longFormNarrativeHandoffOriginalTextHash: "a".repeat(64),
        longFormNarrativeHandoffProposedEndingKind: "narrative_pause_and_choice",
        longFormNarrativeHandoffProposedAction: "soften_task_completion_ending",
        longFormNarrativeHandoffCandidateTone: "warm",
        longFormNarrativeHandoffCandidateRisk: "low",
        longFormNarrativeHandoffWouldRewrite: true,
        longFormNarrativeHandoffRewriteApplied: false,
        longFormNarrativeDebugReviewEnabled: true,
        longFormNarrativeDebugReviewCandidatePresent: true,
        longFormNarrativeDebugReviewPreviewOnly: true,
        longFormNarrativeDebugReviewSource: "debug_console_only_review_smoke",
        longFormNarrativeDebugReviewOriginalHash: "c".repeat(64),
        longFormNarrativeDebugReviewCandidateHash: "d".repeat(64),
        longFormNarrativeDebugReviewCandidateTextPreview: "故事停在这个画面上。你想继续听下去，还是想在这里多待一会儿？",
        longFormNarrativeDebugReviewReason: "debug_console_only_review_smoke:soften_task_completion_ending:narrative_pause_and_choice",
        longFormNarrativeDebugReviewAntiRepetitionRisk: "low",
        longFormNarrativeDebugReviewGuardBlocked: false,
        longFormNarrativeDebugReviewOwnerDecision: "pending",
        longFormNarrativeDebugReviewWouldApply: false,
        longFormNarrativeDebugReviewApplied: false,
        longFormNarrativeDebugReviewRewriteApplied: false,
      });
      expect(analysis.turns[0].longFormNarrativeHandoffWarnings).toEqual([
        "STORY_CONVERSATIONAL_HANDOFF_MISSING",
        "LONG_FORM_RELATIONAL_REENTRY_MISSING",
        "TASK_COMPLETION_ENDING_DETECTED",
      ]);
      expect(analysis.longFormNarrativeHandoffWarningCounts).toMatchObject({
        STORY_CONVERSATIONAL_HANDOFF_MISSING: 1,
        LONG_FORM_RELATIONAL_REENTRY_MISSING: 1,
        TASK_COMPLETION_ENDING_DETECTED: 1,
      });
      expect(analysis.longFormNarrativeHandoffShapingCandidateTurnCount).toBe(1);
      expect(analysis.longFormNarrativeHandoffShapingActionCounts).toMatchObject({
        soften_task_completion_ending: 1,
      });
      expect(analysis.longFormNarrativeDebugReviewCandidateTurnCount).toBe(1);
      expect(analysis.longFormNarrativeDebugReviewOwnerDecisionCounts).toMatchObject({ pending: 1 });
      expect(analysis.longFormNarrativeDebugReviewGuardBlockedTurnCount).toBe(0);
      expect(analysis.warnings).toEqual(expect.arrayContaining([
        "long_form_narrative_handoff_warning",
        "long_form_narrative_handoff_shaping_candidate",
        "long_form_narrative_debug_review_candidate",
        "TASK_COMPLETION_ENDING_DETECTED",
      ]));
      expect(JSON.stringify(analysis)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|OPENAI_API_KEY/u);
    });
  });

  it("classifies ASR abort empty turns separately from true empty turns", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-asr-abort",
        speechStartedAt: 1_000,
        speechEndedAt: 11_240,
        partialCount: 0,
        asrRequestStartedAt: 11_260,
        asrRequestEndedAt: 11_500,
        asrRequestTimingStatus: "observed",
        asrErrorClass: "abort",
        asrAbortDetected: true,
        asrTimeoutDetected: false,
        asrEmptyAfterFailure: true,
        asrFinalReceivedAt: null,
        transcriptFinalActionReceivedAt: 11_700,
        minContentSuppressed: true,
        minContentSuppressionReason: "asr_abort_empty",
        minContentLength: 0,
        minContentCoreLength: 0,
        finalTextPreview: "",
        assistantTextPreview: "",
        llmRequestStartedAt: null,
        playbackStartedAt: null,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        asrEmptyTurnClass: "asr_abort_empty_turn",
        emptyTurnReason: "asr_abort_empty",
        asrAttempted: true,
        asrRequestStarted: true,
        asrRequestCompleted: true,
        asrErrorClass: "abort",
        asrAbortDetected: true,
        asrTimeoutDetected: false,
        asrEmptyAfterFailure: true,
        asrFailureSuppressedAsEmpty: true,
        speechWindowMs: 10_240,
        partialCount: 0,
      });
      expect(analysis.asrEmptyTurnClassCounts).toMatchObject({ asr_abort_empty_turn: 1 });
      expect(analysis.warnings).toContain("asr_abort_empty_turn");
      expect(analysis.warnings).toContain("asr_failure_suppressed_as_empty");
    });
  });

  it("classifies ASR timeout empty turns separately", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-asr-timeout",
        speechStartedAt: 1_000,
        speechEndedAt: 8_000,
        partialCount: 0,
        asrRequestStartedAt: 8_020,
        asrRequestEndedAt: 10_020,
        asrRequestTimingStatus: "observed",
        asrErrorClass: "timeout",
        asrAbortDetected: true,
        asrTimeoutDetected: true,
        asrEmptyAfterFailure: true,
        asrFinalReceivedAt: null,
        minContentSuppressed: true,
        minContentSuppressionReason: "asr_timeout_empty",
        finalTextPreview: "",
        assistantTextPreview: "",
        llmRequestStartedAt: null,
        playbackStartedAt: null,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0].asrEmptyTurnClass).toBe("asr_timeout_empty_turn");
      expect(analysis.asrEmptyTurnClassCounts).toMatchObject({ asr_timeout_empty_turn: 1 });
      expect(analysis.warnings).toContain("asr_timeout_empty_turn");
    });
  });

  it("warns when a speech window has no ASR request or final", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-missing-asr",
        speechStartedAt: 1_000,
        speechEndedAt: 11_240,
        partialCount: 0,
        asrRequestStartedAt: null,
        asrRequestEndedAt: null,
        asrFinalReceivedAt: null,
        minContentSuppressed: true,
        minContentSuppressionReason: "empty",
        finalTextPreview: "",
        assistantTextPreview: "",
        llmRequestStartedAt: null,
        playbackStartedAt: null,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        asrEmptyTurnClass: "speech_window_without_asr_request",
        emptyTurnReason: "speech_window_without_asr_request",
        asrAttempted: false,
        asrRequestStarted: false,
        asrRequestCompleted: false,
        speechWindowMs: 10_240,
        partialCount: 0,
      });
      expect(analysis.asrEmptyTurnClassCounts).toMatchObject({ speech_window_without_asr_request: 1 });
      expect(analysis.warnings).toContain("asr_speech_window_without_asr_request");
    });
  });

  it("keeps true empty turns distinct when no speech window exists", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-true-empty",
        speechStartedAt: null,
        speechEndedAt: null,
        partialCount: 0,
        asrRequestStartedAt: null,
        asrRequestEndedAt: null,
        asrFinalReceivedAt: null,
        minContentSuppressed: true,
        minContentSuppressionReason: "empty",
        finalTextPreview: "",
        assistantTextPreview: "",
        llmRequestStartedAt: null,
        playbackStartedAt: null,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        asrEmptyTurnClass: "true_empty_turn",
        emptyTurnReason: "empty",
        asrFailureSuppressedAsEmpty: false,
      });
      expect(analysis.warnings).not.toContain("asr_abort_empty_turn");
      expect(analysis.warnings).not.toContain("asr_speech_window_without_asr_request");
    });
  });

  it("computes min, p50, p90, and max for known latency fields", async () => {
    await withExportFixture([
      timeline({ turnId: "turn-1", speechEndToAsrFinalMs: 100 }),
      timeline({ turnId: "turn-2", speechEndToAsrFinalMs: 300 }),
      timeline({ turnId: "turn-3", speechEndToAsrFinalMs: 500 }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.aggregate.speechEndToAsrFinalMs).toMatchObject({
        count: 3,
        min: 100,
        p50: 300,
        p90: 500,
        max: 500,
      });
    });
  });

  it("classifies tts_artifact_generation when TTS dominates", async () => {
    await withExportFixture([timeline({ ttsRequestStartedAt: 2_000, audioArtifactReadyAt: 9_200, playbackStartedAt: 9_240 })], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0].dominantBottleneck).toBe("tts_artifact_generation");
      expect(analysis.bottleneckClassification).toBe("tts_artifact_generation");
    });
  });

  it("classifies browser_playback_startup when playback startup dominates", async () => {
    await withExportFixture([timeline({ audioArtifactReadyAt: 2_800, playbackStartedAt: 7_800 })], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0].dominantBottleneck).toBe("browser_playback_startup");
      expect(analysis.bottleneckClassification).toBe("browser_playback_startup");
    });
  });

  it("handles missing optional early TTS fields gracefully", async () => {
    await withExportFixture([timeline()], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0].firstSpeakableChunkDetectedAt).toBeNull();
      expect(analysis.warnings).not.toContain("missing_early_tts_fields");
    });
  });

  it("preserves early TTS evidence fields when present", async () => {
    await withExportFixture([
      timeline({
        firstSpeakableChunkDetectedAt: 1_760,
        earlyTtsRequestedAt: 1_800,
        earlyTtsBeforeFinalPayload: true,
        earlyTtsSegmentId: "turn-1:early:0",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        firstSpeakableChunkDetectedAt: 1_760,
        earlyTtsRequestedAt: 1_800,
        earlyTtsBeforeFinalPayload: true,
        earlyTtsSegmentId: "turn-1:early:0",
      });
    });
  });



  it("warns when early TTS reaches downlink but browser playback truth is missing", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-early",
        firstSpeakableChunkDetectedAt: 1_760,
        earlyTtsRequestStartedAt: 1_800,
        earlyTtsSegmentId: "turn-early:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
        finalTtsPrefixRemovalAllowed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        earlyTtsSegmentId: "turn-early:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsDownlinkDelivered: true,
        earlyTtsBrowserPlaybackRecordCount: 0,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      });
      expect(analysis.warnings).toContain("early_tts_playback_truth_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
      downlinkEntries: [{
        type: "tts_chunk",
        turnId: "turn-early:early:0",
        eventName: "tts_chunk",
      }],
    });
  });


  it("warns when frontend streaming is requested but backend segment artifacts are missing", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-mismatch",
        streamingVoiceRequested: true,
        streamingVoiceEnabled: true,
        segmentPlaybackQueueEnabled: true,
        segmentPlaybackDisabledReason: null,
        firstSpeakableChunkDetectedAt: 1_760,
        earlyTtsRequestStartedAt: 1_800,
        earlyTtsSegmentId: "turn-mismatch:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_playback_truth_missing");
      expect(analysis.warnings).toContain("early_tts_backend_streaming_gate_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-mismatch:early:0" }],
      logEntries: [
        {
          event: "streaming_segment_audio_missing",
          data: {
            turnId: "turn-mismatch:early:0",
            reason: "HEAD 404 wav segment",
            audioUri: "/audio/tts-audio/debug-test/turn-mismatch_early_0-seg-000.wav",
          },
        },
      ],
    });
  });


  it("normalizes CosyVoice3 HTTP streaming evidence fields and warns when playback truth is missing", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-cosy-stream",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        cosyVoice3StreamingUrlConfigured: true,
        ttsFirstByteAt: 2_500,
        ttsFirstChunkAt: 2_650,
        ttsFirstPlayableAt: 2_700,
        streamResponseCompletedAt: 3_500,
        ttsRequestToFirstByteMs: 50,
        ttsRequestToFirstPlayableMs: 250,
        firstPlayableBeforeFullResponse: true,
        chunkFormatClass: "wav_complete_per_chunk",
        chunkSizeClasses: ["small", "small"],
        playbackUnderrunCount: 0,
        segmentQueueGapMs: 120,
        artifactRouteUsed: false,
        cosyVoice3StreamingFallbackUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        cosyVoice3StreamingUrlConfigured: true,
        ttsFirstByteAt: 2_500,
        ttsFirstChunkAt: 2_650,
        ttsFirstPlayableAt: 2_700,
        streamResponseCompletedAt: 3_500,
        ttsRequestToFirstPlayableMs: 250,
        firstPlayableBeforeFullResponse: true,
        chunkFormatClass: "wav_complete_per_chunk",
        chunkSizeClasses: ["small", "small"],
        playbackUnderrunCount: 0,
        segmentQueueGapMs: 120,
        artifactRouteUsed: false,
        cosyVoice3StreamingFallbackUsed: false,
      });
      expect(analysis.warnings).toContain("cosyvoice3_streaming_playback_truth_missing");
      expect(analysis.warnings).not.toContain("cosyvoice3_streaming_first_chunk_missing");
      expect(analysis.warnings).not.toContain("cosyvoice3_streaming_fallback_to_artifact");
      expect(analysis.warnings).not.toContain("cosyvoice3_streaming_chunk_format_unknown");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
    });
  });

  it("distinguishes server CosyVoice3 streaming chunks from browser streaming playback chunks", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-cosy-stream-played",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 3,
        ttsFirstChunkAt: 2_650,
        ttsFirstPlayableAt: 2_700,
        streamResponseCompletedAt: 3_500,
        firstPlayableBeforeFullResponse: true,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        serverStreamingChunkCount: 3,
        browserStreamingChunkPlaybackCount: 2,
        segmentPlaybackRecordCount: 2,
        firstPlayableBeforeFullResponse: true,
      });
      expect(analysis.warnings).not.toContain("cosyvoice3_streaming_server_chunks_without_browser_playback");
      expect(analysis.warnings).not.toContain("cosyvoice3_streaming_playback_truth_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-cosy-stream-played",
        parentTurnId: "turn-cosy-stream-played",
        segmentId: "turn-cosy-stream-played:cosyvoice3:chunk:0",
        lane: "main_tts",
        chunkIndex: 0,
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 2_720,
        endedAt: 3_000,
      }, {
        turnId: "turn-cosy-stream-played",
        parentTurnId: "turn-cosy-stream-played",
        segmentId: "turn-cosy-stream-played:cosyvoice3:chunk:1",
        lane: "main_tts",
        chunkIndex: 1,
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 3_020,
        endedAt: 3_260,
      }],
    });
  });

  it("attributes long-form CosyVoice3 TTFA and segment seam gaps without claiming fake playback wins", async () => {
    const segmentRecords = Array.from({ length: 13 }, (_, index) => {
      const startedAt = index === 0 ? 5_000 : 5_000 + index * 650;
      const endedAt = startedAt + 420;
      return {
        turnId: "turn-long-form",
        parentTurnId: "turn-long-form",
        segmentId: `turn-long-form:cosyvoice3:chunk:${index}`,
        lane: "main_tts",
        segmentIndex: index,
        chunkIndex: index,
        audioUri: `/audio/tts-audio/debug-x/turn-long-form-seg-${String(index).padStart(3, "0")}.wav`,
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        audioFormat: "wav:pcm16:24000:mono",
        textPreview: index === 0 ? "好啊。 有个人每天都会路过一家旧书店。" : `故事继续第${index}段。`,
        played: true,
        readyAt: index === 0 ? 4_700 : startedAt - 90,
        preloadStartAt: index === 0 ? 4_710 : startedAt - 320,
        loadedMetadataAt: index === 0 ? 4_760 : startedAt - 250,
        canPlayAt: index === 0 ? 4_820 : startedAt - 210,
        playbackStartRequestedAt: startedAt - 32,
        startedAt,
        endedAt,
        durationMs: 420,
      };
    });

    await withExportFixture([
      timeline({
        turnId: "turn-long-form",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 13,
        speechEndedAt: 1_000,
        asrFinalReceivedAt: 1_320,
        transcriptFinalActionReceivedAt: 1_360,
        llmRequestStartedAt: 1_420,
        llmFirstTokenAt: 3_220,
        ttsRequestStartedAt: 3_500,
        ttsFirstChunkCompletedAt: 4_700,
        audioArtifactReadyAt: 28_500,
        playbackStartedAt: 5_000,
        ttsRequestToArtifactReadyMs: 25_000,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
        cosyVoice3StreamingFallbackUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
      const turn = analysis.turns[0];

      expect(turn).toMatchObject({
        longFormTurnDetected: true,
        longFormMainTtsSegmentCount: 13,
        asrFinalToLlmFirstTokenMs: 1_900,
        llmFirstTokenToFirstTtsArtifactReadyMs: 1_480,
        firstTtsArtifactReadyToPlaybackStartMs: 300,
        asrFinalToFirstPlaybackStartMs: 3_680,
        fullTurnTtsArtifactDurationMs: 25_000,
        longFormTtsSegmentationSeamRisk: true,
        openingChunkLatencyWarning: "LLM_FIRST_TOKEN_OR_OPENING_CHUNK_LATENCY",
      });
      expect(turn.segmentSeamGapOver150Count).toBe(12);
      expect(turn.segmentSeamGapOver300Count).toBe(0);
      expect(turn.segmentGapSourceCounts).toMatchObject({ BROWSER_QUEUE_SCHEDULING_GAP: 12 });
      expect(turn.segmentGapWarnings).toContain("long_form_main_tts_segment_count_high");
      expect(analysis.warnings).toContain("long_form_tts_segmentation_seam_risk");
      expect(analysis.warnings).toContain("LLM_FIRST_TOKEN_OR_OPENING_CHUNK_LATENCY");
      expect(analysis.aggregate.segmentSeamGapMs.p50).toBe(230);
      expect(analysis.aggregate.browserStartLagMs.p50).toBe(32);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: segmentRecords,
    });
  });

  it("separates first playable streaming segment attribution from full artifact readiness", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-first-playable-attribution",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 5,
        speechEndedAt: 1_000,
        asrFinalReceivedAt: 1_300,
        transcriptFinalActionReceivedAt: 1_360,
        llmRequestStartedAt: 1_420,
        llmFirstTokenAt: 2_100,
        ttsRequestStartedAt: 3_000,
        ttsFirstChunkCompletedAt: 4_200,
        audioArtifactReadyAt: 18_000,
        playbackStartedAt: 4_650,
        ttsRequestToArtifactReadyMs: 15_000,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
        cosyVoice3StreamingFallbackUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
      const turn = analysis.turns[0];

      expect(turn).toMatchObject({
        firstStreamingSegmentReadyToQueuedMs: 40,
        firstQueuedToStartRequestedMs: 210,
        firstStartRequestedToActualStartMs: 200,
        firstActualPlaybackStartToPlaybackReadySentMs: 15,
        firstPlaybackReadySentToConsumedMs: 25,
        firstStreamingSegmentReadyToActualPlaybackStartMs: 450,
        asrFinalToFirstStreamingSegmentReadyMs: 2_900,
        asrFinalToFirstActualPlaybackStartMs: 3_350,
        firstPlayableBlocker: "BROWSER_QUEUE_START_LAG",
        firstPlayableWarning: "BROWSER_QUEUE_START_LAG",
      });
      expect(turn.firstTtsArtifactReadyToPlaybackStartMs).toBe(450);
      expect(turn.artifactReadyToPlaybackStartMs).toBeNull();
      expect(turn.fullTurnTtsArtifactDurationMs).toBe(15_000);
      expect(analysis.aggregate.firstStreamingSegmentReadyToActualPlaybackStartMs.p50).toBe(450);
      expect(analysis.warnings).toContain("BROWSER_QUEUE_START_LAG");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-first-playable-attribution",
        parentTurnId: "turn-first-playable-attribution",
        segmentId: "turn-first-playable-attribution:cosyvoice3:chunk:0",
        lane: "main_tts",
        segmentIndex: 0,
        chunkIndex: 0,
        audioUri: "/audio/tts-audio/debug-x/turn-first-playable-attribution-seg-000.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        audioFormat: "wav:pcm16:24000:mono",
        played: true,
        readyAt: 4_200,
        queuedAt: 4_240,
        playbackStartRequestedAt: 4_450,
        startedAt: 4_650,
        playbackReadySentAt: 4_665,
        playbackReadyConsumedAt: 4_690,
        endedAt: 5_050,
      }],
    });
  });

  it("flags when server streaming chunks are buffered until final artifact before browser playback", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-streaming-buffered-until-final",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 6,
        speechEndedAt: 1_000,
        asrFinalReceivedAt: 1_320,
        transcriptFinalActionReceivedAt: 1_420,
        llmRequestStartedAt: 1_520,
        llmFirstTokenAt: 2_300,
        ttsRequestStartedAt: 3_000,
        ttsFirstChunkCompletedAt: 4_200,
        audioArtifactReadyAt: 18_000,
        playbackStartedAt: 18_050,
        ttsRequestToArtifactReadyMs: 15_000,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
        cosyVoice3StreamingFallbackUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
      const turn = analysis.turns[0];

      expect(turn).toMatchObject({
        serverFirstStreamingChunkToBrowserFirstSegmentReadyMs: 13_740,
        finalArtifactReadyToBrowserFirstSegmentReadyMs: null,
        firstStreamingSegmentReadyToActualPlaybackStartMs: 110,
        firstPlayableBlocker: "STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT",
        firstPlayableWarning: "STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT",
      });
      expect(analysis.aggregate.serverFirstStreamingChunkToBrowserFirstSegmentReadyMs.p50).toBe(13_740);
      expect(analysis.warnings).toContain("STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-streaming-buffered-until-final",
        parentTurnId: "turn-streaming-buffered-until-final",
        segmentId: "turn-streaming-buffered-until-final:cosyvoice3:chunk:1",
        lane: "main_tts",
        segmentIndex: 0,
        chunkIndex: 1,
        audioUri: "/audio/tts-audio/debug-x/turn-streaming-buffered-until-final-seg-001.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        audioFormat: "wav:pcm16:24000:mono",
        played: true,
        readyAt: 17_940,
        queuedAt: 17_940,
        playbackStartRequestedAt: 17_940,
        startedAt: 18_050,
        endedAt: 18_700,
      }],
    });
  });

  it("marks first playable as not queued when a ready streaming segment never reaches browser queue", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-first-segment-not-queued",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsFirstChunkCompletedAt: 4_200,
        audioArtifactReadyAt: 9_200,
        playbackStartedAt: null,
        artifactRouteUsed: false,
        cosyVoice3StreamingFallbackUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
      const turn = analysis.turns[0];

      expect(turn).toMatchObject({
        firstStreamingSegmentReadyToQueuedMs: null,
        firstStreamingSegmentReadyToActualPlaybackStartMs: null,
        firstPlayableBlocker: "FIRST_SEGMENT_NOT_QUEUED",
        firstPlayableWarning: "FIRST_SEGMENT_NOT_QUEUED",
      });
      expect(analysis.warnings).toContain("FIRST_SEGMENT_NOT_QUEUED");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
    });
  });
  it("flags bounded low-energy and Owner-reported prosody boundary artifacts without inventing waveform proof", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-owner-laugh-note",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 2,
        ttsRequestStartedAt: 2_000,
        ttsFirstChunkCompletedAt: 2_600,
        playbackStartedAt: 2_750,
        chunkFormatClass: "wav_complete_per_chunk",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
      const turn = analysis.turns[0];

      expect(turn.segmentLowEnergyWarningCounts).toMatchObject({
        WAV_LEADING_LOW_ENERGY: 1,
        WAV_TRAILING_LOW_ENERGY: 1,
      });
      expect(turn.segmentGapWarnings).toContain("COSYVOICE3_PROSODY_OR_BOUNDARY_ARTIFACT_SUSPECTED_BY_OWNER_NOTE");
      expect(analysis.warnings).toContain("WAV_LEADING_LOW_ENERGY");
      expect(analysis.warnings).toContain("COSYVOICE3_PROSODY_OR_BOUNDARY_ARTIFACT_SUSPECTED_BY_OWNER_NOTE");
      expect(JSON.stringify(analysis)).not.toMatch(/providerRequestBody|rawPrompt|rawMemory|audioBase64|pcm16Base64/i);
    }, {
      playbackRecords: [],
      logEntries: [{ event: "owner_audible_note", data: { turnId: "turn-owner-laugh-note", noteClass: "unexpected_laugh_or_boundary_artifact" } }],
      segmentPlaybackRecords: [{
        turnId: "turn-owner-laugh-note",
        parentTurnId: "turn-owner-laugh-note",
        segmentId: "turn-owner-laugh-note:cosyvoice3:chunk:0",
        lane: "main_tts",
        segmentIndex: 0,
        chunkIndex: 0,
        audioUri: "/audio/tts-audio/debug-x/turn-owner-laugh-note-seg-000.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        audioFormat: "wav:pcm16:24000:mono",
        wavSampleRate: 24_000,
        wavBitsPerSample: 16,
        wavChannels: 1,
        leadingLowEnergyMs: 740,
        trailingLowEnergyMs: 540,
        peakSampleRatio: 0.42,
        rmsSampleRatio: 0.08,
        zeroishSampleRatio: 0.21,
        played: true,
        readyAt: 2_600,
        playbackStartRequestedAt: 2_720,
        startedAt: 2_750,
        endedAt: 3_150,
      }],
    });
  });

  it("classifies bounded WAV boundary click suspects without claiming clipping", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-boundary-click",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 2,
        ttsRequestStartedAt: 2_000,
        ttsFirstChunkCompletedAt: 2_600,
        playbackStartedAt: 2_750,
        chunkFormatClass: "wav_complete_per_chunk",
      }),
    ], async (dir) => {
      await writeFixtureWav(join(dir, "audio/tts-audio/debug-x/turn-boundary-click-seg-000.wav"), [
        0, 28_000, 2_000, 2_000, 2_000, 10_000,
      ]);
      await writeFixtureWav(join(dir, "audio/tts-audio/debug-x/turn-boundary-click-seg-001.wav"), [
        -10_000, -10_000, -10_000, -10_000, -10_000, -10_000,
      ]);

      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
      const turn = analysis.turns[0];

      expect(turn.audioBoundaryClickSuspectCount).toBe(2);
      expect(turn.audioBoundaryClickClassCounts).toMatchObject({
        COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT_SUSPECTED: 1,
        BROWSER_SEGMENT_TRANSITION_CLICK_ARTIFACT_SUSPECTED: 1,
      });
      expect(turn.audioBoundaryClickLocationCounts).toMatchObject({
        segment_start: 1,
        playback_transition: 1,
      });
      expect(turn.audioBoundaryEvidenceStatusCounts).toMatchObject({ present: 2 });
      expect(turn.audioBoundaryClickSuspectSegments).toEqual([
        "turn-boundary-click:cosyvoice3:chunk:0",
        "turn-boundary-click:cosyvoice3:chunk:0->turn-boundary-click:cosyvoice3:chunk:1",
      ]);
      expect(turn.streamingSegmentStats[0]).toMatchObject({
        audioBoundaryClickArtifactClass: "COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT_SUSPECTED",
        audioBoundaryClickLocation: "segment_start",
      });
      expect(analysis.warnings).toContain("AUDIO_BOUNDARY_CLICK_ARTIFACT_SUSPECTED");
      expect(analysis.warnings).toContain("COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT_SUSPECTED");
      expect(analysis.warnings).toContain("BROWSER_SEGMENT_TRANSITION_CLICK_ARTIFACT_SUSPECTED");
      expect(JSON.stringify(analysis)).not.toMatch(/audioBase64|pcm16Base64|wav blob|providerRequestBody|rawPrompt/i);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-boundary-click",
        parentTurnId: "turn-boundary-click",
        segmentId: "turn-boundary-click:cosyvoice3:chunk:0",
        lane: "main_tts",
        segmentIndex: 0,
        chunkIndex: 0,
        audioUri: "/audio/tts-audio/debug-x/turn-boundary-click-seg-000.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        readyAt: 2_600,
        playbackStartRequestedAt: 2_720,
        startedAt: 2_750,
        endedAt: 3_150,
      }, {
        turnId: "turn-boundary-click",
        parentTurnId: "turn-boundary-click",
        segmentId: "turn-boundary-click:cosyvoice3:chunk:1",
        lane: "main_tts",
        segmentIndex: 1,
        chunkIndex: 1,
        audioUri: "/audio/tts-audio/debug-x/turn-boundary-click-seg-001.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        readyAt: 3_100,
        playbackStartRequestedAt: 3_150,
        startedAt: 3_170,
        endedAt: 3_570,
      }],
    });
  });

  it("summarizes WebAudio streaming scheduler decode and transition-gap evidence", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-webaudio-scheduler",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 2,
        ttsFirstChunkAt: 2_650,
        ttsFirstPlayableAt: 2_700,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
      const turn = analysis.turns[0];

      expect(turn).toMatchObject({
        browserPlaybackEngineCounts: { web_audio: 2 },
        webAudioSchedulerEnabledCount: 2,
        webAudioFallbackCount: 0,
        webAudioDecodeErrorCount: 0,
        webAudioDecodeMs: 40,
        webAudioScheduleLeadMs: 32,
        webAudioTransitionGapMs: 24,
      });
      expect(turn.streamingSegmentStats[0]).toMatchObject({
        browserPlaybackEngine: "web_audio",
        webAudioSchedulerEnabled: true,
        webAudioDecodeMs: 40,
        webAudioBoundaryRampMs: 8,
      });
      expect(analysis).toMatchObject({
        webAudioSchedulerEnabledCount: 2,
        webAudioFallbackCount: 0,
        webAudioDecodeErrorCount: 0,
      });
      expect(analysis.browserPlaybackEngineCounts).toMatchObject({ web_audio: 2 });
      expect(analysis.aggregate.webAudioDecodeMs.p50).toBe(40);
      expect(analysis.aggregate.webAudioTransitionGapMs.p50).toBe(24);
      expect(JSON.stringify(analysis)).not.toMatch(/audioBase64|pcm16Base64|providerRequestBody|rawPrompt|rawMemory/i);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-webaudio-scheduler",
        parentTurnId: "turn-webaudio-scheduler",
        segmentId: "turn-webaudio-scheduler:cosyvoice3:chunk:0",
        lane: "main_tts",
        segmentIndex: 0,
        chunkIndex: 0,
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        browserPlaybackEngine: "web_audio",
        webAudioSchedulerEnabled: true,
        webAudioDecodeStartAt: 2_650,
        webAudioDecodeEndAt: 2_690,
        webAudioDecodeMs: 40,
        webAudioScheduledStartAt: 2_730,
        webAudioActualStartAt: 2_732,
        webAudioEndedAt: 3_100,
        webAudioScheduleLeadMs: 32,
        webAudioBoundaryRampMs: 8,
        webAudioTransitionGapMs: null,
        webAudioTransitionOverlapMs: 0,
        readyAt: 2_650,
        playbackStartRequestedAt: 2_700,
        startedAt: 2_732,
        endedAt: 3_100,
      }, {
        turnId: "turn-webaudio-scheduler",
        parentTurnId: "turn-webaudio-scheduler",
        segmentId: "turn-webaudio-scheduler:cosyvoice3:chunk:1",
        lane: "main_tts",
        segmentIndex: 1,
        chunkIndex: 1,
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        browserPlaybackEngine: "web_audio",
        webAudioSchedulerEnabled: true,
        webAudioDecodeStartAt: 3_040,
        webAudioDecodeEndAt: 3_080,
        webAudioDecodeMs: 40,
        webAudioScheduledStartAt: 3_124,
        webAudioActualStartAt: 3_126,
        webAudioEndedAt: 3_500,
        webAudioScheduleLeadMs: 35,
        webAudioBoundaryRampMs: 8,
        webAudioTransitionGapMs: 24,
        webAudioTransitionOverlapMs: 0,
        readyAt: 3_040,
        playbackStartRequestedAt: 3_090,
        startedAt: 3_126,
        endedAt: 3_500,
      }],
    });
  });

  it("resolves route audioUri to repo-local tts-audio artifact for boundary evidence", async () => {
    const audioDir = join(process.cwd(), "artifacts", "tts-audio", "debug-route-fixture");
    await mkdir(audioDir, { recursive: true });
    const wavPath = join(audioDir, "turn-route-audio-uri-seg-000.wav");
    await writeFixtureWav(wavPath, [0, 0, 420, 540, 450, 220, 0, 0]);

    try {
      await withExportFixture([
        timeline({
          turnId: "turn-route-audio-uri",
          providerMode: "cosyvoice3_http_chunked_wav",
          ttsProviderMode: "cosyvoice3_http_chunked_wav",
          cosyVoice3StreamingVerticalSliceEnabled: true,
          ttsChunkCount: 1,
          ttsFirstChunkAt: 2_650,
          ttsFirstPlayableAt: 2_700,
          chunkFormatClass: "wav_complete_per_chunk",
          artifactRouteUsed: false,
        }),
      ], async (dir) => {
        const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });
        const turn = analysis.turns.find((entry) => entry.turnId === "turn-route-audio-uri");

        expect(turn?.audioBoundaryEvidenceStatusCounts).toMatchObject({ present: 1 });
        expect(turn?.streamingSegmentStats[0]).toMatchObject({
          wavArtifactSource: "repo_tts_audio_route",
          wavBoundaryEvidenceStatus: "present",
          wavSampleRate: 24_000,
        });
        expect(analysis.audioBoundaryEvidenceStatusCounts).toMatchObject({ present: 1 });
      }, {
        playbackRecords: [],
        segmentPlaybackRecords: [{
          turnId: "turn-route-audio-uri",
          parentTurnId: "turn-route-audio-uri",
          segmentId: "turn-route-audio-uri:cosyvoice3:chunk:0",
          lane: "main_tts",
          segmentIndex: 0,
          chunkIndex: 0,
          audioUri: "/audio/tts-audio/debug-route-fixture/turn-route-audio-uri-seg-000.wav",
          providerMode: "cosyvoice3_http_chunked_wav",
          chunkFormatClass: "wav_complete_per_chunk",
          played: true,
          readyAt: 2_600,
          playbackStartRequestedAt: 2_720,
          startedAt: 2_750,
          endedAt: 3_150,
        }],
      });
    } finally {
      await rm(audioDir, { recursive: true, force: true });
    }
  });

  it("reports browser streaming segment playback truth separately from full artifact playback truth", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-cosy-stream-browser-truth",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 2,
        ttsFirstChunkAt: 2_650,
        ttsFirstPlayableAt: 2_700,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis).toMatchObject({
        playbackRecordCount: 0,
        playedTrueCount: 0,
        segmentPlaybackRecordCount: 2,
        segmentPlayedTrueCount: 2,
        streamingSegmentPlaybackRecordCount: 2,
        streamingSegmentPlayedTrueCount: 2,
        streamingSegmentPlaybackTruthStatus: "browser_segment_truth_observed",
      });
      expect(analysis.turns[0]).toMatchObject({
        fullArtifactPlaybackTruthStatus: "not_observed",
        browserSegmentPlaybackTruthStatus: "browser_segment_truth_observed",
        browserSegmentPlayedTrueCount: 2,
        streamingSegmentPlaybackTruthStatus: "browser_segment_truth_observed",
      });
      expect(analysis.warnings).not.toContain("streaming_segment_playback_truth_missing");
      expect(analysis.warnings).not.toContain("cosyvoice3_streaming_playback_truth_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-cosy-stream-browser-truth",
        parentTurnId: "turn-cosy-stream-browser-truth",
        segmentId: "turn-cosy-stream-browser-truth:cosyvoice3:chunk:0",
        lane: "main_tts",
        chunkIndex: 0,
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 2_720,
        endedAt: 3_000,
      }, {
        turnId: "turn-cosy-stream-browser-truth",
        parentTurnId: "turn-cosy-stream-browser-truth",
        segmentId: "turn-cosy-stream-browser-truth:cosyvoice3:chunk:1",
        lane: "main_tts",
        chunkIndex: 1,
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 3_020,
        endedAt: 3_260,
      }],
    });
  });

  it("warns when server CosyVoice3 streaming chunks exist but browser playback chunks are missing", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-cosy-stream-missing-browser",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 3,
        ttsFirstChunkAt: 2_650,
        ttsFirstPlayableAt: 2_700,
        streamResponseCompletedAt: 3_500,
        firstPlayableBeforeFullResponse: true,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        serverStreamingChunkCount: 3,
        browserStreamingChunkPlaybackCount: 0,
        segmentPlaybackRecordCount: 0,
        firstPlayableBeforeFullResponse: false,
      });
      expect(analysis.warnings).toContain("cosyvoice3_streaming_server_chunks_without_browser_playback");
      expect(analysis.warnings).toContain("cosyvoice3_streaming_playback_truth_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
    });
  });


  it("warns when CosyVoice3 streaming playback repeats the same audioUri", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-cosy-stream-dup-uri",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 3,
        ttsFirstChunkAt: 2_650,
        firstPlayableBeforeFullResponse: true,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        duplicatedStreamingAudioUriGroupCount: 1,
        duplicateStreamingAudioUriPlayed: true,
        browserStreamingChunkPlaybackCount: 2,
      });
      expect(analysis.warnings).toContain("cosyvoice3_streaming_duplicate_audio_uri_played");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-cosy-stream-dup-uri",
        parentTurnId: "turn-cosy-stream-dup-uri",
        segmentId: "turn-cosy-stream-dup-uri:cosyvoice3:chunk:0",
        lane: "main_tts",
        segmentIndex: 0,
        chunkIndex: 1,
        audioUri: "/audio/tts-audio/debug-x/turn-cosy-stream-dup-uri-seg-001.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 2_720,
        endedAt: 3_000,
      }, {
        turnId: "turn-cosy-stream-dup-uri",
        parentTurnId: "turn-cosy-stream-dup-uri",
        segmentId: "turn-cosy-stream-dup-uri:cosyvoice3:chunk:1",
        lane: "main_tts",
        segmentIndex: 1,
        chunkIndex: 1,
        audioUri: "/audio/tts-audio/debug-x/turn-cosy-stream-dup-uri-seg-001.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 3_020,
        endedAt: 3_260,
      }],
    });
  });

  it("warns when CosyVoice3 streaming lanes replay the same audioUri", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-cosy-stream-lane-replay",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingVerticalSliceEnabled: true,
        ttsChunkCount: 3,
        ttsFirstChunkAt: 2_650,
        firstPlayableBeforeFullResponse: true,
        chunkFormatClass: "wav_complete_per_chunk",
        artifactRouteUsed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        duplicatedStreamingAudioUriGroupCount: 1,
        duplicateStreamingAudioUriPlayed: true,
        cosyVoice3StreamingLaneReplayOverlapCount: 1,
      });
      expect(analysis.warnings).toContain("cosyvoice3_streaming_duplicate_audio_uri_played");
      expect(analysis.warnings).toContain("cosyvoice3_streaming_lane_replay_overlap");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-cosy-stream-lane-replay:early:0",
        parentTurnId: "turn-cosy-stream-lane-replay",
        segmentId: "turn-cosy-stream-lane-replay:early:0",
        lane: "early_tts",
        segmentIndex: 0,
        chunkIndex: 1,
        audioUri: "/audio/tts-audio/debug-x/turn-cosy-stream-lane-replay-seg-001.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 2_720,
        endedAt: 3_000,
      }, {
        turnId: "turn-cosy-stream-lane-replay:continuation:0",
        parentTurnId: "turn-cosy-stream-lane-replay",
        segmentId: "turn-cosy-stream-lane-replay:continuation:0",
        lane: "continuation_tts",
        segmentIndex: 1,
        chunkIndex: 1,
        audioUri: "/audio/tts-audio/debug-x/turn-cosy-stream-lane-replay-seg-001.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
        played: true,
        startedAt: 3_020,
        endedAt: 3_260,
      }],
    });
  });

  it("warns when CosyVoice3 HTTP streaming falls back to artifact or has unknown chunk format", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-cosy-fallback",
        providerMode: "cosyvoice3_http_chunked_wav",
        ttsProviderMode: "cosyvoice3_http_chunked_wav",
        cosyVoice3StreamingFallbackUsed: true,
        streamingFallbackUsed: true,
        chunkFormatClass: "unknown",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("cosyvoice3_streaming_first_chunk_missing");
      expect(analysis.warnings).toContain("cosyvoice3_streaming_fallback_to_artifact");
      expect(analysis.warnings).toContain("cosyvoice3_streaming_chunk_format_unknown");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
    });
  });


  it("does not warn backend gate missing when server segment writer is explicitly enabled", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-enabled",
        streamingVoiceRequested: true,
        streamingVoiceEnabled: true,
        firstSpeakableChunkDetectedAt: 1_760,
        earlyTtsSegmentId: "turn-enabled:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
        ttsStreamingVerticalSliceServerEnabled: true,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_playback_truth_missing");
      expect(analysis.warnings).not.toContain("early_tts_backend_streaming_gate_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-enabled:early:0" }],
      logEntries: [
        {
          event: "streaming_segment_audio_missing",
          data: {
            turnId: "turn-enabled:early:0",
            reason: "HEAD 404 wav segment",
            audioUri: "/audio/tts-audio/debug-test/turn-enabled_early_0-seg-000.wav",
          },
        },
      ],
    });
  });



  it("derives legacy early TTS segment ids from downlink when latency export lacks explicit early fields", async () => {
    await withExportFixture([
      timeline({ turnId: "turn-legacy" }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        earlyTtsSegmentId: "turn-legacy:early:0",
        earlyTtsDownlinkDelivered: true,
        earlyTtsBrowserPlaybackRecordCount: 0,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      });
      expect(analysis.warnings).toContain("early_tts_playback_truth_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-legacy:early:0" }],
    });
  });

  it("does not count early server or downlink chunks as browser playback truth", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-early",
        earlyTtsSegmentId: "turn-early:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0].earlyTtsBrowserPlaybackRecordCount).toBe(0);
      expect(analysis.turns[0].earlyTtsPlaybackTruthStatus).toBe("playback_truth_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-early:early:0" }],
    });
  });

  it("accepts parent-owned early segment playback records as browser playback truth", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-early",
        earlyTtsSegmentId: "turn-early:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        earlyTtsSegmentId: "turn-early:early:0",
        earlyTtsDownlinkDelivered: true,
        earlyTtsBrowserPlaybackRecordCount: 1,
        earlyTtsPlaybackTruthStatus: "playback_ended",
        earlyTtsPlaybackStartedAt: 3_100,
        earlyTtsPlaybackEndedAt: 3_900,
      });
      expect(analysis.warnings).not.toContain("early_tts_playback_truth_missing");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-early",
        parentTurnId: "turn-early",
        segmentId: "turn-early:early:0",
        earlyTtsSegmentId: "turn-early:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 3_100,
        endedAt: 3_900,
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-early:early:0" }],
    });
  });

  it("warns when early playback truth exists but final TTS still repeats the early prefix", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-prefix-dup",
        earlyTtsSegmentId: "turn-prefix-dup:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
        ttsRequestTextPreview: "我在，你慢慢说。我们继续。",
        assistantTextPreview: "我在，你慢慢说。我们继续。",
        finalTtsReconciliationDecision: "final_tts_unchanged",
        finalTtsReconciliationReason: "early_tts_playback_truth_missing",
        finalTtsPrefixRemovalAllowed: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_final_prefix_duplicate");
      expect(analysis.warnings).toContain("early_tts_final_whole_turn_replay");
      expect(analysis.warnings).toContain("early_tts_final_continuation_gap");
      expect(analysis.warnings).toContain("early_tts_playback_truth_not_consumed_by_server");
      expect(analysis.warnings).toContain("early_tts_playback_truth_upstream_missing");
      expect(analysis.turns[0]).toMatchObject({
        earlyTtsPlaybackTruthStatus: "playback_ended",
        serverEarlyTtsPlaybackTruthStatus: "playback_truth_missing",
        earlyTtsBrowserPlaybackRecordCount: 1,
        earlyTtsFinalPrefixDuplicate: true,
        earlyTtsFinalDuplicateType: "whole_turn_replay",
        earlyTtsFinalContinuationGap: true,
        earlyTtsPlaybackEndToMainPlaybackStartMs: 1700,
        earlyTtsPlaybackTruthUpstreamState: "missing",
        earlyTtsPlaybackTruthServerReceived: false,
        earlyTtsPlaybackTruthServerMatched: false,
      });
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-prefix-dup",
        parentTurnId: "turn-prefix-dup",
        segmentId: "turn-prefix-dup:early:0",
        earlyTtsSegmentId: "turn-prefix-dup:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 3_100,
        endedAt: 3_900,
        textPreview: "我在，你慢慢说。",
      }, {
        turnId: "turn-prefix-dup",
        parentTurnId: "turn-prefix-dup",
        lane: "main_tts",
        played: true,
        startedAt: 5_600,
        endedAt: 6_500,
        textPreview: "我在，你慢慢说。我们继续。",
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-prefix-dup:early:0" }],
    });
  });

  it("classifies multi-sentence early duplicate without raw transcript leakage", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-multi-dup",
        earlyTtsSegmentId: "turn-multi-dup:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        ttsRequestTextPreview: "我在。你慢慢说。我们继续。",
        assistantTextPreview: "我们继续。",
        finalTtsReconciliationDecision: "final_tts_unchanged",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_final_multi_sentence_duplicate");
      expect(analysis.turns[0]).toMatchObject({
        earlyTtsFinalDuplicateType: "multi_sentence_prefix",
        earlyTtsFinalPrefixDuplicate: true,
        earlyTtsPlaybackTextLengthClass: "short",
        finalMainTtsRequestTextLengthClass: "short",
      });
      expect(analysis.noRawPayloadPrinted).toBe(true);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-multi-dup",
        parentTurnId: "turn-multi-dup",
        segmentId: "turn-multi-dup:early:0",
        earlyTtsSegmentId: "turn-multi-dup:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 2_000,
        endedAt: 2_700,
        textPreview: "我在。你慢慢说。",
      }, {
        turnId: "turn-multi-dup",
        parentTurnId: "turn-multi-dup",
        lane: "main_tts",
        played: true,
        startedAt: 3_000,
        endedAt: 4_000,
        textPreview: "我在。你慢慢说。我们继续。",
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-multi-dup:early:0" }],
    });
  });


  it("classifies early to next playback delay when next streaming audio was already ready", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-browser-queue-gap",
        earlyTtsSegmentId: "turn-browser-queue-gap:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_ended",
        earlyTtsPlaybackTruthServerReceived: true,
        earlyTtsPlaybackTruthServerMatched: true,
        finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
        continuationFirstSegmentRequested: true,
        continuationFirstSegmentId: "turn-browser-queue-gap:continuation:0",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        earlyToNextAudioReadyGapMs: 0,
        earlyToNextPlaybackStartGapMs: 2_000,
        queueWaitMs: 2_000,
        upstreamWaitMs: 0,
        gapSource: "BROWSER_QUEUE_SCHEDULING_GAP",
        gapWarning: "early_to_next_playback_start_gap",
      });
      expect(analysis.warnings).toContain("early_tts_final_continuation_gap");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-browser-queue-gap",
        parentTurnId: "turn-browser-queue-gap",
        segmentId: "turn-browser-queue-gap:early:0",
        lane: "early_tts",
        played: true,
        readyAt: 1_800,
        startedAt: 2_000,
        endedAt: 3_000,
      }, {
        turnId: "turn-browser-queue-gap:continuation:0",
        parentTurnId: "turn-browser-queue-gap",
        segmentId: "turn-browser-queue-gap:continuation:0",
        lane: "continuation_tts",
        played: true,
        readyAt: 2_700,
        startedAt: 5_000,
        endedAt: 5_700,
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-browser-queue-gap:early:0" }],
    });
  });

  it("reports continuation first segment timing and attributes remaining gap without duplicate warnings", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-continuation",
        earlyTtsSegmentId: "turn-continuation:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_ended",
        earlyTtsPlaybackTruthServerReceived: true,
        earlyTtsPlaybackTruthServerMatched: true,
        finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
        finalTtsReconciliationReason: "early_tts_playback_truth_confirmed",
        finalTtsContinuationMode: "continuation_only",
        continuationFirstSegmentRequested: true,
        continuationFirstSegmentId: "turn-continuation:continuation:0",
        continuationGapReductionDecision: "continuation_first_segment_requested",
        continuationGapReductionReason: "safe_sentence_boundary",
        continuationMainRemainderSkippedOrNoop: false,
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0]).toMatchObject({
        earlyTtsFinalDuplicateType: "none",
        earlyTtsFinalPrefixDuplicate: false,
        continuationFirstSegmentRequested: true,
        continuationFirstSegmentId: "turn-continuation:continuation:0",
        continuationFirstSegmentPlaybackStarted: true,
        earlyTtsPlaybackEndToContinuationFirstSegmentPlaybackStartMs: 700,
        continuationFirstSegmentEndToMainPlaybackStartMs: 1700,
        continuationGapDominantCause: "main_tts_artifact_generation",
      });
      expect(analysis.warnings).not.toContain("early_tts_final_prefix_duplicate");
      expect(analysis.warnings).not.toContain("early_tts_final_whole_turn_replay");
      expect(analysis.warnings).toContain("early_tts_final_continuation_gap");
      expect(analysis.noRawPayloadPrinted).toBe(true);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-continuation",
        parentTurnId: "turn-continuation",
        segmentId: "turn-continuation:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 2_000,
        endedAt: 2_800,
        textPreview: "我在，你慢慢说。",
      }, {
        turnId: "turn-continuation:continuation:0",
        parentTurnId: "turn-continuation",
        segmentId: "turn-continuation:continuation:0",
        lane: "continuation_tts",
        played: true,
        startedAt: 3_500,
        endedAt: 4_000,
        textPreview: "我们先确认第一件事。",
      }, {
        turnId: "turn-continuation",
        parentTurnId: "turn-continuation",
        lane: "main_tts",
        played: true,
        startedAt: 5_700,
        endedAt: 6_500,
        textPreview: "然后再看第二件事。",
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-continuation:early:0" }],
    });
  });

  it("infers continuation playback from historical rawTurnId when lane was exported as main_tts", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-historical-continuation",
        earlyTtsSegmentId: "turn-historical-continuation:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_ended",
        earlyTtsPlaybackTruthServerReceived: true,
        earlyTtsPlaybackTruthServerMatched: true,
        finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
        finalTtsReconciliationReason: "early_tts_playback_truth_confirmed",
        finalTtsContinuationMode: "continuation_only",
        continuationFirstSegmentRequested: true,
        continuationFirstSegmentId: "turn-historical-continuation:continuation:0",
        continuationGapReductionDecision: "continuation_first_segment_requested",
        continuationGapReductionReason: "safe_sentence_boundary",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.segmentPlaybackLaneCounts).toMatchObject({
        early_tts: 1,
        continuation_tts: 1,
        main_tts: 1,
      });
      expect(analysis.turns[0]).toMatchObject({
        continuationFirstSegmentPlaybackStarted: true,
        earlyTtsPlaybackEndToContinuationFirstSegmentPlaybackStartMs: 520,
        continuationFirstSegmentEndToMainPlaybackStartMs: 280,
        earlyTtsFinalDuplicateType: "none",
        earlyTtsFinalPrefixDuplicate: false,
      });
      expect(analysis.warnings).not.toContain("early_tts_final_prefix_duplicate");
      expect(analysis.warnings).not.toContain("early_tts_final_whole_turn_replay");
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-historical-continuation",
        parentTurnId: "turn-historical-continuation",
        segmentId: "turn-historical-continuation:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 2_000,
        endedAt: 2_800,
      }, {
        turnId: "turn-historical-continuation",
        parentTurnId: "turn-historical-continuation",
        rawTurnId: "turn-historical-continuation:continuation:0",
        lane: "main_tts",
        played: true,
        startedAt: 3_320,
        endedAt: 4_000,
      }, {
        turnId: "turn-historical-continuation",
        parentTurnId: "turn-historical-continuation",
        rawTurnId: "turn-historical-continuation",
        lane: "main_tts",
        played: true,
        startedAt: 4_280,
        endedAt: 5_000,
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-historical-continuation:early:0" }],
    });
  });

  it("treats legacy false server truth without wait result as missing server evidence", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-legacy-false-server-truth",
        earlyTtsSegmentId: "turn-legacy-false-server-truth:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
        earlyTtsPlaybackTruthServerReceived: false,
        earlyTtsPlaybackTruthServerMatched: false,
        finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_playback_truth_server_evidence_missing");
      expect(analysis.warnings).not.toContain("early_tts_playback_truth_not_received_by_server");
      expect(analysis.turns[0]).toMatchObject({
        earlyTtsPlaybackTruthStatus: "playback_ended",
        earlyTtsPlaybackTruthUpstreamState: "sent",
        earlyTtsPlaybackTruthServerReceived: false,
        earlyTtsPlaybackTruthServerEvidenceStatus: "missing_or_ambiguous",
      });
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-legacy-false-server-truth",
        parentTurnId: "turn-legacy-false-server-truth",
        segmentId: "turn-legacy-false-server-truth:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 3_100,
        endedAt: 3_900,
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-legacy-false-server-truth:early:0" }],
      logEntries: [{ event: "early_tts_playback_truth_upstream_sent", data: { parentTurnId: "turn-legacy-false-server-truth", segmentId: "turn-legacy-false-server-truth:early:0", lane: "early_tts" } }],
    });
  });

  it("does not claim server not-received when upstream truth was sent but server evidence fields are absent", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-server-evidence-missing",
        earlyTtsSegmentId: "turn-server-evidence-missing:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_playback_truth_server_evidence_missing");
      expect(analysis.warnings).not.toContain("early_tts_playback_truth_not_received_by_server");
      expect(analysis.turns[0]).toMatchObject({
        earlyTtsPlaybackTruthUpstreamState: "sent",
        earlyTtsPlaybackTruthUpstreamEmitted: true,
        earlyTtsPlaybackTruthServerReceived: null,
        earlyTtsPlaybackTruthServerMatched: null,
      });
      expect(JSON.stringify(analysis)).not.toMatch(/raw prompt|memory context|provider body|pcm16|base64/i);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-server-evidence-missing",
        parentTurnId: "turn-server-evidence-missing",
        segmentId: "turn-server-evidence-missing:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 3_100,
        endedAt: 3_900,
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-server-evidence-missing:early:0" }],
      logEntries: [{ event: "early_tts_playback_truth_upstream_sent", data: { parentTurnId: "turn-server-evidence-missing", segmentId: "turn-server-evidence-missing:early:0", lane: "early_tts" } }],
    });
  });

  it("classifies sent-but-not-received early playback truth as transport missing", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-transport-missing",
        earlyTtsSegmentId: "turn-transport-missing:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
        earlyTtsPlaybackTruthServerReceived: false,
        earlyTtsPlaybackTruthServerMatched: false,
        earlyTtsPlaybackTruthWaitResult: "timeout",
        ttsRequestTextPreview: "我在，慢慢说。我们继续。",
        assistantTextPreview: "我在，慢慢说。我们继续。",
        finalTtsReconciliationDecision: "final_tts_unchanged",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_playback_truth_transport_missing");
      expect(analysis.warnings).toContain("early_tts_playback_truth_not_received_by_server");
      expect(analysis.warnings).not.toContain("early_tts_playback_truth_upstream_missing");
      expect(analysis.turns[0]).toMatchObject({
        earlyTtsPlaybackTruthUpstreamState: "sent",
        earlyTtsPlaybackTruthUpstreamEmitted: true,
        earlyTtsPlaybackTruthServerReceived: false,
        earlyTtsPlaybackTruthServerMatched: false,
        earlyTtsPlaybackTruthWaitResult: "timeout",
        earlyTtsPlaybackTruthServerEvidenceStatus: "not_received_timeout",
        earlyTtsPlaybackTruthMissingReason: "transport_missing",
      });
      expect(JSON.stringify(analysis)).not.toMatch(/raw prompt|memory context|provider body|pcm16|base64/i);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-transport-missing",
        parentTurnId: "turn-transport-missing",
        segmentId: "turn-transport-missing:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 3_100,
        endedAt: 3_900,
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-transport-missing:early:0" }],
      logEntries: [
        { event: "early_tts_playback_truth_upstream_sent", data: { parentTurnId: "turn-transport-missing", segmentId: "turn-transport-missing:early:0", lane: "early_tts" } },
        { event: "early_tts_playback_truth_upstream_retry_sent", data: { parentTurnId: "turn-transport-missing", segmentId: "turn-transport-missing:early:0", lane: "early_tts", retryAttempt: 1 } },
      ],
    });
  });

  it("distinguishes upstream truth sent from server key mismatch without raw text leakage", async () => {
    await withExportFixture([
      timeline({
        turnId: "turn-key-mismatch",
        earlyTtsSegmentId: "turn-key-mismatch:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_truth_missing",
        earlyTtsPlaybackTruthServerReceived: true,
        earlyTtsPlaybackTruthServerMatched: false,
        earlyTtsPlaybackTruthKey: "turn-key-mismatch::early-tts-truth::wrong-segment",
        ttsRequestTextPreview: "我在，你慢慢说。我们继续。",
        assistantTextPreview: "我在，你慢慢说。我们继续。",
        finalTtsReconciliationDecision: "final_tts_unchanged",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.warnings).toContain("early_tts_playback_truth_key_mismatch");
      expect(analysis.warnings).not.toContain("early_tts_playback_truth_upstream_missing");
      expect(analysis.turns[0]).toMatchObject({
        earlyTtsPlaybackTruthUpstreamState: "sent",
        earlyTtsPlaybackTruthUpstreamEmitted: true,
        earlyTtsPlaybackTruthServerReceived: true,
        earlyTtsPlaybackTruthServerMatched: false,
      });
      expect(JSON.stringify(analysis)).not.toMatch(/raw prompt|memory context|provider body|pcm16|base64/i);
    }, {
      playbackRecords: [],
      segmentPlaybackRecords: [{
        turnId: "turn-key-mismatch",
        parentTurnId: "turn-key-mismatch",
        segmentId: "turn-key-mismatch:early:0",
        lane: "early_tts",
        played: true,
        startedAt: 3_100,
        endedAt: 3_900,
      }],
      downlinkEntries: [{ type: "tts_chunk", turnId: "turn-key-mismatch:early:0" }],
      logEntries: [{ event: "early_tts_playback_truth_upstream_sent", data: { parentTurnId: "turn-key-mismatch", segmentId: "turn-key-mismatch:early:0", lane: "early_tts" } }],
    });
  });

  it("writes bounded JSON analysis under /tmp when writeJson is enabled", async () => {
    await withExportFixture([timeline()], async (dir) => {
      const outputRoot = await mkdtemp(join(tmpdir(), "joi-latency-export-analysis-test-"));
      try {
        const analysis = await analyzeOwnerVoiceLatencyExport(dir, {
          outputRoot,
          timestamp: "20260621T101010Z",
          writeJson: true,
        });
        expect(analysis.analysisJsonPath).toBe(join(outputRoot, "20260621T101010Z", "analysis.json"));
        const written = JSON.parse(await readFile(analysis.analysisJsonPath, "utf8"));
        expect(written.noRawPayloadPrinted).toBe(true);
        expect(written.turns[0].utterancePreview.length).toBeLessThanOrEqual(48);
      } finally {
        await rm(outputRoot, { recursive: true, force: true });
      }
    });
  });

  it("reports forbidden marker class and count without exposing full raw text", async () => {
    await withExportFixture([
      timeline({
        assistantTextPreview: "你刚刚说的是一段很长很长很长很长很长很长的内容，后面还有很多不该完整打印的文本",
      }),
    ], async (dir) => {
      const logs: string[] = [];
      const code = await runOwnerVoiceLatencyExportAnalyzerCli([dir, "--no-write"], {
        log: (value: string) => logs.push(value),
        error: (value: string) => logs.push(value),
      });
      const output = logs.join("\n");

      expect(code).toBe(0);
      expect(output).toContain("scaffold_echo:1");
      expect(output).not.toContain("后面还有很多不该完整打印的文本");
    });
  });

  it("classifies unsafe parenthetical aside previews without printing the full aside", async () => {
    await withExportFixture([
      timeline({
        ttsRequestTextPreview: "嗯，我听到了。（关于延迟的事...我在这儿，会等你说完的。）你慢慢说。",
      }),
    ], async (dir) => {
      const logs: string[] = [];
      const code = await runOwnerVoiceLatencyExportAnalyzerCli([dir, "--no-write"], {
        log: (value: string) => logs.push(value),
        error: (value: string) => logs.push(value),
      });
      const output = logs.join("\n");

      expect(code).toBe(0);
      expect(output).toContain("parenthetical_aside:1");
      expect(output).not.toContain("会等你说完");
    });
  });


  it("counts bounded parenthetical extraction and rendering classes without exposing raw aside text", async () => {
    await withExportFixture([
      timeline({
        parentheticalAsideClass: "inner_state_aside_extracted",
        innerStateClass: "patient_waiting",
        deliveryIntentClass: "do_not_rush_user",
      }),
      timeline({
        parentheticalAsideClass: "semantic_parenthetical_rendered",
        speakableRenderingClass: "parenthetical_to_natural_speech",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.parentheticalAsideClassCounts).toMatchObject({
        inner_state_aside_extracted: 1,
        semantic_parenthetical_rendered: 1,
      });
      expect(JSON.stringify(analysis)).not.toContain("我先不急着打断你");
    });
  });

  it("does not treat pre-contract assistant previews as spoken playback text", async () => {
    await withExportFixture([
      timeline({
        assistantTextPreview: "我先接住你现在的这一下。你可以慢慢说。",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0].playbackTextPreview).toBe("");
      expect(JSON.stringify(analysis.turns[0])).not.toContain("我先接住");
      expect(analysis.forbiddenMarkerScan.countsByClass.internal_scaffold).toBeGreaterThanOrEqual(1);
      expect(analysis.forbiddenMarkerScan.matches[0]).toMatchObject({
        markerClass: "internal_scaffold",
        fieldName: "assistantTextPreview",
      });
    });
  });

  it("does not report preserved natural JOI openings as forbidden markers", async () => {
    await withExportFixture([
      timeline({
        assistantTextPreview: "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。",
        ttsRequestTextPreview: "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。",
      }),
    ], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.turns[0].playbackTextPreview).toContain("嗯...我确实不像你那样");
      expect(analysis.forbiddenMarkerScan.matches).toEqual([]);
    });
  });

  it("does not treat provider status text as provider request body leakage", async () => {
    await withExportFixture([timeline({ providerStatus: "provider request completed" })], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.forbiddenMarkerScan.matches).toEqual([]);
    });
  });

  it("handles incomplete exports with export_missing_or_incomplete", async () => {
    await withExportFixture([timeline()], async (dir) => {
      const analysis = await analyzeOwnerVoiceLatencyExport(dir, { writeJson: false });

      expect(analysis.bottleneckClassification).toBe("export_missing_or_incomplete");
      expect(analysis.warnings).toContain("missing latency export file");
    }, { omitLatency: true });
  });
});
