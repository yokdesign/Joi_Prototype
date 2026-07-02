import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const MODULE_PATH = "public/debug-console-owner-continuous-voice.js";

type LoadModuleOptions = {
  Audio?: any;
  earlyTtsPlaybackTruthReporter?: (...args: any[]) => unknown;
  setTimeout?: (...args: any[]) => unknown;
  clearTimeout?: (...args: any[]) => unknown;
};

function loadModule(search = "", windowGate?: string, options: LoadModuleOptions = {}) {
  const sandbox: Record<string, any> = {
    window: {
      location: { search },
      URLSearchParams,
      btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    },
    URLSearchParams,
    btoa: (s: string) => Buffer.from(s, "binary").toString("base64"),
    module: { exports: {} },
    console: { warn: vi.fn(), error: vi.fn() },
    Date,
  };
  if (windowGate !== undefined) sandbox.window.JOI_OWNER_CONTINUOUS_EXPERIENCE_V0 = windowGate;
  if (options.Audio) sandbox.window.Audio = options.Audio;
  if (options.earlyTtsPlaybackTruthReporter) sandbox.window.__joiEarlyTtsPlaybackTruthReporter = options.earlyTtsPlaybackTruthReporter;
  if (options.setTimeout) sandbox.window.setTimeout = options.setTimeout;
  if (options.clearTimeout) sandbox.window.clearTimeout = options.clearTimeout;
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(MODULE_PATH, "utf8"), sandbox, { filename: MODULE_PATH });
  return sandbox.window.__joiOwnerContinuousVoice__;
}

function fakeStream() {
  const track = { stop: vi.fn(), getSettings: () => ({ echoCancellation: true, noiseSuppression: true, autoGainControl: true }) };
  return {
    getAudioTracks: () => [track],
    getTracks: () => [track],
    _track: track,
  };
}

describe("WP-VOICE-OWNER-CONTINUOUS-EXPERIENCE-HARDENING-CORE-IMPLEMENT live-mic module (DEC-128)", () => {
  it("references the owner voice script after the dev loop script in debug.html", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    const loopIndex = body.indexOf('<script src="/debug-console-realtime-duplex-dev-loop.js"></script>');
    const voiceIndex = body.indexOf('<script src="/debug-console-owner-continuous-voice.js"></script>');
    expect(loopIndex).toBeGreaterThan(-1);
    expect(voiceIndex).toBeGreaterThan(loopIndex);
  });

  it("wires the dev-only owner voice controls and audio_chunk uplink in debug.html", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain('id="ownerContinuousVoiceCard"');
    expect(body).toContain('id="ownerVoiceStartBtn"');
    expect(body).toContain("window.__joiOwnerContinuousVoice__.onServerMessage(msg)");
    expect(body).toContain('send({ type: "audio_chunk", payload: frame })');
    // card hidden by default (display:none) until the flag flips it on
    expect(body).toContain('id="ownerContinuousVoiceCard" class="audio-label" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(148,163,184,0.25); display: none;');
    // the module <script> loads at end of <body> (after this inline block), so
    // the wiring MUST be deferred to window "load"; running it inline would
    // early-return (module not yet loaded) and the card would never appear.
    expect(body).toContain('window.addEventListener("load", wireOwnerContinuousVoice)');
  });

  it("exposes a stable api with the v0 version and safe defaults", () => {
    const api = loadModule();
    expect(api.version).toBe("owner-continuous-voice-v0-client-v1");
    expect(api.envGate).toBe("JOI_OWNER_CONTINUOUS_EXPERIENCE_V0");
    expect(api.targetSampleRate).toBe(24000);
    expect(api.frameSamples).toBe(480);
    expect(api.productionPlaybackEnabled).toBe(false);
  });

  it("is OFF by default and ON only via ?ownerContinuousVoiceV0=1|true", () => {
    expect(loadModule("").isEnabled()).toBe(false);
    expect(loadModule("?foo=bar").isEnabled()).toBe(false);
    expect(loadModule("?ownerContinuousVoiceV0=0").isEnabled()).toBe(false);
    expect(loadModule("?ownerContinuousVoiceV0=1").isEnabled()).toBe(true);
    expect(loadModule("?ownerContinuousVoiceV0=true").isEnabled()).toBe(true);
  });

  it("is ON when the window gate is the literal \"true\"", () => {
    expect(loadModule("", "true").isEnabled()).toBe(true);
    expect(loadModule("", "1").isEnabled()).toBe(false);
  });

  it("keeps the TTS streaming vertical slice off by default and exposes a separate debug gate", () => {
    expect(loadModule("?ownerContinuousVoiceV0=1").isTtsStreamingVerticalSliceEnabled()).toBe(false);
    expect(loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1").isTtsStreamingVerticalSliceEnabled()).toBe(true);
    expect(loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=true").isTtsStreamingVerticalSliceEnabled()).toBe(true);
  });

  it("exports explicit streaming flag state for flagged and unflagged sessions", () => {
    function finishTurn(api: any, turnId: string) {
      api.registerVoiceTurn(turnId);
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 2_000,
        payload: {
          turnId,
          startedAt: 1_000,
          finishedAt: 2_000,
          userText: "测试流式标记。",
          transcript: {
            text_final: "测试流式标记。",
            text_partial: "",
            responseTiming: {
              version: "server-response-timing-v1",
              streamingVoiceEnabled: true,
              segmentArtifactCount: 2,
              ttsFirstSegmentArtifactReadyAt: 1_700,
            },
          },
          assistantText: "最终合并音频。",
          status: "completed",
        },
      });
      api.recordPlaybackReady({
        turnId,
        generation: 1,
        audioUri: `/audio/tts-audio/debug-x/${turnId}.wav`,
        assistantText: "最终合并音频。",
        ttsRequestText: "最终合并音频。",
      });
    }

    const flagged = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    finishTurn(flagged, "turn-flagged");
    flagged.recordSegmentPlaybackReady({ turnId: "turn-flagged", generation: 1, segmentIndex: 0, audioUri: "/audio/tts-audio/debug-x/turn-flagged-seg-000.wav" });
    flagged.recordSegmentPlaybackStart({ turnId: "turn-flagged", generation: 1, segmentIndex: 0, audioUri: "/audio/tts-audio/debug-x/turn-flagged-seg-000.wav" });
    flagged.recordSegmentPlaybackEnd("natural", { turnId: "turn-flagged", generation: 1, segmentIndex: 0, audioUri: "/audio/tts-audio/debug-x/turn-flagged-seg-000.wav" });
    const flaggedTimeline = flagged.getLatencyTurnTimelines()[0];
    expect(flaggedTimeline).toMatchObject({
      streamingVoiceRequested: true,
      streamingVoiceEnabled: true,
      streamingVoiceFlagSource: "query",
      streamingVoiceDisabledReason: null,
      segmentPlaybackQueueEnabled: true,
      segmentPlaybackRecordCount: 1,
      segmentPlaybackTruthStatus: "truthful",
    });

    const unflagged = loadModule("?ownerContinuousVoiceV0=1&realtimeLatencyV0=1");
    finishTurn(unflagged, "turn-unflagged");
    const unflaggedTimeline = unflagged.getLatencyTurnTimelines()[0];
    expect(unflaggedTimeline).toMatchObject({
      streamingVoiceRequested: false,
      streamingVoiceEnabled: false,
      streamingVoiceFlagSource: null,
      streamingVoiceDisabledReason: "streaming_flag_absent",
      segmentPlaybackQueueEnabled: false,
      segmentPlaybackDisabledReason: "streaming_flag_absent",
      segmentPlaybackRecordCount: 0,
      segmentArtifactCount: 2,
    });
  });

  it("records truthful segment playback separately from final merged artifact playback", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    api.registerVoiceTurn("turn-stream");
    api.recordSegmentPlaybackReady({
      turnId: "turn-stream",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-stream-seg-000.wav",
      textPreview: "第一段先出声。",
      isFinalSegment: false,
    });
    api.recordSegmentPlaybackStart({ turnId: "turn-stream", generation: 1, segmentIndex: 0 });
    api.recordSegmentPlaybackEnd("natural", { turnId: "turn-stream", generation: 1, segmentIndex: 0 });
    api.recordPlaybackReady({
      turnId: "turn-stream",
      generation: 1,
      audioUri: "/audio/tts-audio/debug-x/turn-stream.wav",
      assistantText: "第一段先出声。第二段最终合并。",
      ttsRequestText: "第一段先出声。第二段最终合并。",
    });

    const log = JSON.parse(api.exportLog());
    expect(log.playbackRecords).toHaveLength(0);
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-stream",
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-stream-seg-000.wav",
      played: true,
      playbackEndReason: "streaming_segment_end_natural",
    });
    expect(log.logs.map((entry: any) => entry.event)).toContain("streaming_segment_audio_ready");
    expect(log.logs.map((entry: any) => entry.event)).toContain("audio_artifact_ready");
    expect(JSON.stringify(log)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|audioData|audioBuffer/i);
  });

  it("records CosyVoice3 streaming chunk identity in segment playback records without raw audio", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    const segment = {
      turnId: "turn-cosy",
      parentTurnId: "turn-cosy",
      segmentId: "turn-cosy:cosyvoice3:chunk:0",
      lane: "main_tts",
      generation: 1,
      segmentIndex: 0,
      chunkIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-cosy-seg-000.wav",
      textPreview: "第一段。",
      isFinalSegment: false,
      providerMode: "cosyvoice3_http_chunked_wav",
      chunkFormatClass: "wav_complete_per_chunk",
      audioFormat: "audio/wav",
      byteLength: 4096,
    };

    api.registerVoiceTurn("turn-cosy");
    api.recordSegmentPlaybackReady(segment);
    api.recordSegmentPlaybackAttempt(segment);
    api.recordSegmentPlaybackStart(segment);
    api.recordSegmentPlaybackEnd("natural", segment);

    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-cosy",
      parentTurnId: "turn-cosy",
      segmentId: "turn-cosy:cosyvoice3:chunk:0",
      lane: "main_tts",
      segmentIndex: 0,
      chunkIndex: 0,
      providerMode: "cosyvoice3_http_chunked_wav",
      chunkFormatClass: "wav_complete_per_chunk",
      audioFormat: "audio/wav",
      played: true,
      playbackEndReason: "streaming_segment_end_natural",
    });
    expect(JSON.stringify(log.segmentPlaybackRecords[0])).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob|rawAudio/i);
  });

  it("suppresses duplicate CosyVoice3 streaming audioUri records across segment indexes", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    const segment = {
      turnId: "turn-cosy-dup",
      parentTurnId: "turn-cosy-dup",
      segmentId: "turn-cosy-dup:cosyvoice3:chunk:0",
      lane: "main_tts",
      generation: 1,
      segmentIndex: 0,
      chunkIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-cosy-dup-seg-001.wav",
      textPreview: "第一段。",
      isFinalSegment: false,
      providerMode: "cosyvoice3_http_chunked_wav",
      chunkFormatClass: "wav_complete_per_chunk",
      audioFormat: "audio/wav",
      byteLength: 4096,
    };
    const duplicate = {
      ...segment,
      segmentId: "turn-cosy-dup:cosyvoice3:chunk:1",
      segmentIndex: 1,
      chunkIndex: 1,
    };

    api.registerVoiceTurn("turn-cosy-dup");
    api.recordSegmentPlaybackReady(segment);
    api.recordSegmentPlaybackAttempt(segment);
    api.recordSegmentPlaybackStart(segment);
    api.recordSegmentPlaybackEnd("natural", segment);
    api.recordSegmentPlaybackReady(duplicate);
    api.recordSegmentPlaybackAttempt(duplicate);
    api.recordSegmentPlaybackStart(duplicate);
    api.recordSegmentPlaybackEnd("natural", duplicate);

    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-cosy-dup",
      segmentIndex: 0,
      chunkIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-cosy-dup-seg-001.wav",
      played: true,
    });
    expect(log.logs.map((entry: any) => entry.event)).toContain("cosyvoice3_streaming_duplicate_audio_uri_suppressed");
  });

  it("suppresses repeated playback lifecycle events for the same streaming segment identity", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    const segment = {
      turnId: "turn-repeat:continuation:0",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-repeat_continuation_0-seg-000.wav",
      textPreview: "这段不能重播。",
    };

    api.registerVoiceTurn("turn-repeat");
    api.recordSegmentPlaybackReady(segment);
    api.recordSegmentPlaybackAttempt(segment);
    api.recordSegmentPlaybackStart(segment);
    api.recordSegmentPlaybackEnd("natural", segment);
    api.recordSegmentPlaybackAttempt(segment);
    api.recordSegmentPlaybackStart(segment);
    api.recordSegmentPlaybackEnd("natural", segment);

    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-repeat",
      segmentId: "turn-repeat:continuation:0",
      lane: "continuation_tts",
      played: true,
      segmentPlaybackState: "ended",
    });
    expect(log.logs.filter((entry: any) => entry.event === "streaming_segment_playback_start")).toHaveLength(1);
    expect(log.logs.filter((entry: any) => entry.event === "streaming_segment_playback_end")).toHaveLength(1);
    expect(log.logs.map((entry: any) => entry.event)).toContain("streaming_segment_playback_duplicate_suppressed");
  });

  it("debug.html keeps the CosyVoice3 streaming audioUri queue idempotent", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain("queuedAudioUriKeys");
    expect(body).toContain("queuedSegmentKeys");
    expect(body).toContain("playedSegmentKeys");
    expect(body).toContain("streamingSegmentAudioUriQueueKey");
    expect(body).toContain("streamingSegmentIdentityQueueKey");
    expect(body).toContain("cosyvoice3_streaming_duplicate_audio_uri_suppressed");
    expect(body).toContain("browser_queue_duplicate_segment");
    expect(body).toContain("browser_queue_already_played_segment");
  });

  it("debug.html prefers explicit streaming chunk audioUri over legacy synthetic segment probes", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain("streamingSegmentAudioCandidateFromMessage");
    expect(body).toContain("payload.streamingSegment");
    expect(body).toContain("candidate.explicit === true");
    expect(body).toContain("audioUri: candidate.url");
  });

  it("records streaming segment preload and playback startup timestamps for seam attribution", () => {
    let now = 10_000;
    const originalNow = Date.now;
    vi.spyOn(Date, "now").mockImplementation(() => {
      now += 37;
      return now;
    });
    try {
      const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
      const segment = {
        turnId: "turn-preload",
        parentTurnId: "turn-preload",
        segmentId: "turn-preload:cosyvoice3:chunk:0",
        lane: "main_tts",
        generation: 1,
        segmentIndex: 0,
        chunkIndex: 0,
        audioUri: "/audio/tts-audio/debug-x/turn-preload-seg-000.wav",
        providerMode: "cosyvoice3_http_chunked_wav",
        chunkFormatClass: "wav_complete_per_chunk",
      };

      api.recordSegmentPlaybackReady({ ...segment, preloadStartAt: 10_010, loadedMetadataAt: 10_020, canPlayAt: 10_030, canPlayThroughAt: 10_040 });
      api.recordSegmentPlaybackAttempt({ ...segment, playbackStartRequestedAt: 10_050 });
      api.recordSegmentPlaybackStart(segment);
      api.recordSegmentPlaybackEnd("natural", segment);

      const rec = JSON.parse(api.exportLog()).segmentPlaybackRecords[0];
      expect(rec).toMatchObject({
        queuedAt: expect.any(Number),
        preloadStartAt: 10_010,
        loadedMetadataAt: 10_020,
        canPlayAt: 10_030,
        canPlayThroughAt: 10_040,
        playbackStartRequestedAt: 10_050,
        browserStartLagMs: expect.any(Number),
      });
      expect(rec.browserStartLagMs).toBeGreaterThanOrEqual(0);
      expect(JSON.stringify(rec)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
    } finally {
      Date.now = originalNow;
      vi.restoreAllMocks();
    }
  });

  it("debug.html preloads the next streaming segment and starts it directly after ended", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain("preparedAudioBySegmentKey");
    expect(body).toContain("preloadStreamingSegmentAudio");
    expect(body).toContain("playbackStartRequestedAt");
    expect(body).toContain("recordStreamingSegmentMediaEvent");
    expect(body).toContain("playNextStreamingSegment()");
  });

  it("debug.html gates the experimental WebAudio streaming seam scheduler behind an explicit default-off flag", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");

    expect(body).toContain("webAudioStreamingSeamSchedulerV0");
    expect(body).toContain("isWebAudioStreamingSeamSchedulerEnabled");
    expect(body).toContain("getStreamingSegmentAudioContext");
    expect(body).toContain("scheduleStreamingSegmentWithWebAudio");
    expect(body).toContain("playStreamingSegmentWithHtmlAudio");
    expect(body).toContain("browserPlaybackEngine: \"web_audio\"");
    expect(body).toContain("browserPlaybackEngine: \"html_audio\"");
    expect(body).toContain("webAudioBoundaryRampMs");
    expect(body).toContain("linearRampToValueAtTime");
    expect(body).toContain("fallbackToHtmlAudioReason");
  });

  it("preserves WebAudio scheduler evidence in streaming segment playback records", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    const segment = {
      turnId: "turn-webaudio",
      parentTurnId: "turn-webaudio",
      segmentId: "turn-webaudio:cosyvoice3:chunk:0",
      lane: "main_tts",
      generation: 1,
      segmentIndex: 0,
      chunkIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-webaudio-seg-000.wav",
      providerMode: "cosyvoice3_http_chunked_wav",
      chunkFormatClass: "wav_complete_per_chunk",
      browserPlaybackEngine: "web_audio",
      webAudioSchedulerEnabled: true,
      webAudioDecodeStartAt: 10_000,
      webAudioDecodeEndAt: 10_044,
      webAudioDecodeMs: 44,
      webAudioScheduledStartAt: 10_082,
      webAudioActualStartAt: 10_083,
      webAudioEndedAt: 10_503,
      webAudioScheduleLeadMs: 38,
      webAudioBoundaryRampMs: 8,
      webAudioTransitionGapMs: 12,
      webAudioTransitionOverlapMs: 0,
    };

    api.recordSegmentPlaybackReady(segment);
    api.recordSegmentPlaybackAttempt({ ...segment, playbackStartRequestedAt: 10_045 });
    api.recordSegmentPlaybackStart(segment);
    api.recordSegmentPlaybackEnd("natural", segment);

    const rec = JSON.parse(api.exportLog()).segmentPlaybackRecords[0];
    expect(rec).toMatchObject({
      browserPlaybackEngine: "web_audio",
      webAudioSchedulerEnabled: true,
      webAudioDecodeStartAt: 10_000,
      webAudioDecodeEndAt: 10_044,
      webAudioDecodeMs: 44,
      webAudioScheduledStartAt: 10_082,
      webAudioActualStartAt: 10_083,
      webAudioEndedAt: 10_503,
      webAudioScheduleLeadMs: 38,
      webAudioBoundaryRampMs: 8,
      webAudioTransitionGapMs: 12,
      webAudioTransitionOverlapMs: 0,
    });
    expect(JSON.stringify(rec)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("debug.html keeps legacy HEAD probes only for synthesized segment candidates", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain("candidate.explicit !== true");
    expect(body).toContain("streaming_segment_audio_probe_retry");
    expect(body).toContain("streaming_segment_audio_missing");
  });

  it("records early TTS segment playback under the parent turn with bounded identity", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    api.registerVoiceTurn("turn-early");
    api.recordSegmentPlaybackReady({
      turnId: "turn-early:early:0",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-early_early_0-seg-000.wav",
      textPreview: "我听到了。",
      isFinalSegment: false,
    });
    api.recordSegmentPlaybackAttempt({ turnId: "turn-early:early:0", generation: 1, segmentIndex: 0 });
    api.recordSegmentPlaybackStart({ turnId: "turn-early:early:0", generation: 1, segmentIndex: 0 });
    api.recordSegmentPlaybackEnd("natural", { turnId: "turn-early:early:0", generation: 1, segmentIndex: 0 });

    expect(api.hasSegmentPlaybackForTurn("turn-early")).toBe(true);
    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-early",
      parentTurnId: "turn-early",
      segmentId: "turn-early:early:0",
      earlyTtsSegmentId: "turn-early:early:0",
      lane: "early_tts",
      attempted: true,
      played: true,
      segmentPlaybackState: "ended",
      playbackEndReason: "streaming_segment_end_natural",
    });
    expect(typeof log.segmentPlaybackRecords[0].requestedAt).toBe("number");
    expect(typeof log.segmentPlaybackRecords[0].attemptedAt).toBe("number");

    const timeline = api.getLatencyTurnTimelines()[0];
    expect(timeline.segmentPlaybackRecordCount).toBe(1);
    expect(timeline.segmentPlaybackTruthStatus).toBe("truthful");
  });


  it("records continuation TTS segment playback under the parent turn with bounded identity", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    api.registerVoiceTurn("turn-continuation");
    api.recordSegmentPlaybackReady({
      turnId: "turn-continuation:continuation:0",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-continuation_continuation_0-seg-000.wav",
      textPreview: "我们先确认第一件事。",
      isFinalSegment: false,
    });
    api.recordSegmentPlaybackStart({ turnId: "turn-continuation:continuation:0", generation: 1, segmentIndex: 0 });
    api.recordSegmentPlaybackEnd("natural", { turnId: "turn-continuation:continuation:0", generation: 1, segmentIndex: 0 });

    expect(api.hasSegmentPlaybackForTurn("turn-continuation")).toBe(true);
    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-continuation",
      parentTurnId: "turn-continuation",
      rawTurnId: "turn-continuation:continuation:0",
      segmentId: "turn-continuation:continuation:0",
      lane: "continuation_tts",
      played: true,
      segmentPlaybackState: "ended",
      playbackEndReason: "streaming_segment_end_natural",
    });
    expect(JSON.stringify(log.segmentPlaybackRecords[0])).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("keeps continuation identity when a stale caller passes main_tts lane", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    api.registerVoiceTurn("turn-continuation-stale-lane");
    api.recordSegmentPlaybackReady({
      turnId: "turn-continuation-stale-lane:continuation:0",
      lane: "main_tts",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-continuation-stale-lane_continuation_0-seg-000.wav",
      textPreview: "先接这一句。",
      isFinalSegment: false,
    });
    api.recordSegmentPlaybackStart({ turnId: "turn-continuation-stale-lane:continuation:0", lane: "main_tts", generation: 1, segmentIndex: 0 });
    api.recordSegmentPlaybackEnd("natural", { turnId: "turn-continuation-stale-lane:continuation:0", lane: "main_tts", generation: 1, segmentIndex: 0 });

    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-continuation-stale-lane",
      parentTurnId: "turn-continuation-stale-lane",
      rawTurnId: "turn-continuation-stale-lane:continuation:0",
      segmentId: "turn-continuation-stale-lane:continuation:0",
      lane: "continuation_tts",
      played: true,
      segmentPlaybackState: "ended",
    });
    expect(JSON.stringify(log.segmentPlaybackRecords[0])).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("emits bounded early TTS playback ready truth as soon as a segment is accepted", () => {
    const emitted: any[] = [];
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1", undefined, {
      earlyTtsPlaybackTruthReporter: (info, playbackState, eventAt) => {
        emitted.push({ info, playbackState, eventAt });
        return { status: "sent" };
      },
    });

    api.recordSegmentPlaybackReady({
      turnId: "turn-ready:early:0",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-ready_early_0-seg-000.wav",
      textPreview: "这段不能进 truth。",
    });

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toMatchObject({
      info: {
        parentTurnId: "turn-ready",
        segmentId: "turn-ready:early:0",
        lane: "early_tts",
      },
      playbackState: "playback_ready",
    });
    expect(typeof emitted[0].eventAt).toBe("number");
    const events = JSON.parse(api.exportLog()).logs.map((entry: any) => entry.event);
    expect(events).toContain("early_tts_playback_truth_upstream_sent");
    expect(JSON.stringify(emitted[0])).not.toMatch(/这段不能|textPreview|audioUri|rawPrompt|provider|memory|pcm16|base64/i);
  });

  it("emits bounded early TTS playback truth for segment start and end", () => {
    const emitted: any[] = [];
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1", undefined, {
      earlyTtsPlaybackTruthReporter: (info, playbackState, eventAt) => {
        emitted.push({ info, playbackState, eventAt });
        return { status: "sent" };
      },
    });

    api.recordSegmentPlaybackReady({
      turnId: "turn-early:early:0",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-early_early_0-seg-000.wav",
      textPreview: "这段不能进 truth。",
    });
    api.recordSegmentPlaybackStart({ turnId: "turn-early:early:0", generation: 1, segmentIndex: 0 });
    api.recordSegmentPlaybackEnd("natural", { turnId: "turn-early:early:0", generation: 1, segmentIndex: 0 });

    expect(emitted).toHaveLength(3);
    expect(emitted.map((entry) => entry.playbackState)).toEqual(["playback_ready", "playback_started", "playback_ended"]);
    for (const entry of emitted) {
      expect(entry.info).toEqual({
        parentTurnId: "turn-early",
        segmentId: "turn-early:early:0",
        lane: "early_tts",
      });
      expect(typeof entry.eventAt).toBe("number");
      expect(JSON.stringify(entry)).not.toMatch(/textPreview|audioUri|rawPrompt|provider|memory|pcm16|base64/i);
    }
    const events = JSON.parse(api.exportLog()).logs.map((entry: any) => entry.event);
    expect(events).toContain("early_tts_playback_truth_upstream_sent");
  });

  it("keeps a bounded retry window after early TTS playback truth is sent", () => {
    const emitted: any[] = [];
    const timers: Array<{ callback: () => void; delay: number }> = [];
    const setTimeoutMock = vi.fn((callback: () => void, delay: number) => {
      timers.push({ callback, delay });
      return timers.length;
    });
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1", undefined, {
      setTimeout: setTimeoutMock,
      earlyTtsPlaybackTruthReporter: (info, playbackState, eventAt) => {
        emitted.push({ info, playbackState, eventAt });
        return { status: "sent" };
      },
    });

    api.recordSegmentPlaybackReady({
      turnId: "turn-retry:early:0",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-retry_early_0-seg-000.wav",
      textPreview: "这段不该出现在 truth 重发里。",
    });
    api.recordSegmentPlaybackStart({ turnId: "turn-retry:early:0", generation: 1, segmentIndex: 0 });

    expect(emitted).toHaveLength(2);
    expect(emitted.map((entry) => entry.playbackState)).toEqual(["playback_ready", "playback_started"]);
    expect(setTimeoutMock).toHaveBeenCalled();
    expect(timers.length).toBeGreaterThanOrEqual(2);
    timers.slice(0, 2).forEach((timer) => timer.callback());

    expect(emitted.length).toBeGreaterThanOrEqual(4);
    expect(new Set(emitted.map((entry) => entry.playbackState))).toEqual(new Set(["playback_ready", "playback_started"]));
    for (const entry of emitted) {
      expect(entry.info).toEqual({
        parentTurnId: "turn-retry",
        segmentId: "turn-retry:early:0",
        lane: "early_tts",
      });
    }
    const log = JSON.parse(api.exportLog());
    const truthLogs = log.logs.filter((entry: any) => String(entry.event).startsWith("early_tts_playback_truth_"));
    const events = truthLogs.map((entry: any) => entry.event);
    expect(events).toContain("early_tts_playback_truth_upstream_sent");
    expect(events).toContain("early_tts_playback_truth_upstream_retry_sent");
    expect(api.getEarlyTtsPlaybackTruthQueueState()).toMatchObject({
      queued: 0,
      retryMaxAttempts: expect.any(Number),
    });
    expect(JSON.stringify(truthLogs)).not.toMatch(/这段不该|textPreview|audioUri|rawPrompt|provider|memory|pcm16|base64/i);
  });

  it("queues early TTS playback truth when the upstream reporter is unavailable and flushes it later", () => {
    const emitted: any[] = [];
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");

    api.recordSegmentPlaybackReady({
      turnId: "turn-queued:early:0",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-queued_early_0-seg-000.wav",
      textPreview: "这段也不能进 truth。",
    });
    api.recordSegmentPlaybackStart({ turnId: "turn-queued:early:0", generation: 1, segmentIndex: 0 });
    api.recordSegmentPlaybackEnd("natural", { turnId: "turn-queued:early:0", generation: 1, segmentIndex: 0 });

    expect(api.getEarlyTtsPlaybackTruthQueueState()).toMatchObject({ queued: 3 });
    api.setEarlyTtsPlaybackTruthReporterForTests((info: any, playbackState: string, eventAt: number) => {
      emitted.push({ info, playbackState, eventAt });
      return { status: "sent" };
    });
    expect(api.flushEarlyTtsPlaybackTruthQueue()).toMatchObject({ flushed: 3, queued: 0 });
    expect(emitted.map((entry) => entry.playbackState)).toEqual(["playback_ready", "playback_started", "playback_ended"]);
    expect(JSON.stringify(emitted)).not.toMatch(/textPreview|audioUri|rawPrompt|provider|memory|pcm16|base64/i);
  });

  it("marks unplayed streaming segments as canceled without fake played=true", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1");
    api.recordSegmentPlaybackReady({ turnId: "turn-cancel", generation: 1, segmentIndex: 1, audioUri: "/audio/tts-audio/debug-x/turn-cancel-seg-001.wav" });
    api.recordSegmentPlaybackCanceled({ turnId: "turn-cancel", generation: 1, segmentIndex: 1, reason: "owner_live_barge_in" });
    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      played: false,
      segmentPlaybackState: "canceled",
      status: "canceled",
      disabledReason: "owner_live_barge_in",
      segmentPlaybackDisabledReason: "owner_live_barge_in",
      playbackEndReason: "streaming_segment_canceled_owner_live_barge_in",
    });
  });

  it("records segment playback attempt state before play resolves or rejects", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    api.registerVoiceTurn("turn-attempt");
    api.recordSegmentPlaybackReady({
      turnId: "turn-attempt",
      generation: 1,
      segmentIndex: 0,
      audioUri: "/audio/tts-audio/debug-x/turn-attempt-seg-000.wav",
      isFinalSegment: false,
    });

    expect(api.hasPendingOrActiveSegmentPlaybackForTurn("turn-attempt")).toBe(true);
    api.recordSegmentPlaybackAttempt({ turnId: "turn-attempt", generation: 1, segmentIndex: 0 });

    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      turnId: "turn-attempt",
      segmentIndex: 0,
      played: false,
      attempted: true,
      segmentPlaybackState: "attempting",
      playbackEndReason: null,
    });
    expect(typeof log.segmentPlaybackRecords[0].segmentPlaybackAttemptedAt).toBe("number");
    expect(log.logs.map((entry: any) => entry.event)).toContain("streaming_segment_playback_attempt");
  });

  it("preserves safe segment playback rejection evidence without marking the segment played", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1&ttsStreamingVerticalSliceV0=1&realtimeLatencyV0=1");
    api.registerVoiceTurn("turn-reject");
    api.recordSegmentPlaybackReady({ turnId: "turn-reject", generation: 1, segmentIndex: 0, audioUri: "/audio/tts-audio/debug-x/turn-reject-seg-000.wav" });
    api.recordSegmentPlaybackAttempt({ turnId: "turn-reject", generation: 1, segmentIndex: 0, audioUri: "/audio/tts-audio/debug-x/turn-reject-seg-000.wav" });
    api.recordSegmentPlaybackCanceled({
      turnId: "turn-reject",
      generation: 1,
      segmentIndex: 0,
      reason: "autoplay_rejected",
      rejectionName: "NotAllowedError",
      rejectionMessage: "play() request was interrupted by a new load request",
    });

    expect(api.hasPendingOrActiveSegmentPlaybackForTurn("turn-reject")).toBe(false);
    const log = JSON.parse(api.exportLog());
    expect(log.segmentPlaybackRecords).toHaveLength(1);
    expect(log.segmentPlaybackRecords[0]).toMatchObject({
      played: false,
      attempted: true,
      segmentPlaybackState: "canceled",
      playbackEndReason: "streaming_segment_canceled_autoplay_rejected",
      segmentPlaybackRejectName: "NotAllowedError",
      segmentPlaybackRejectMessage: "play() request was interrupted by a new load request",
    });
    expect(typeof log.segmentPlaybackRecords[0].segmentPlaybackPlayRejectedAt).toBe("number");
    expect(JSON.stringify(log)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|audioData|audioBuffer|base64/i);
  });

  it("always requests the AEC constraints mandated by DEC-128", () => {
    const c = loadModule().getConstraints();
    expect(c.audio.echoCancellation).toBe(true);
    expect(c.audio.noiseSuppression).toBe(true);
    expect(c.audio.autoGainControl).toBe(true);
    expect(c.audio.channelCount).toBe(1);
  });

  it("does NOT capture when the flag is off (production-safe default)", async () => {
    const api = loadModule("");
    const getUserMedia = vi.fn(() => Promise.resolve(fakeStream()));
    const result = await api.start({ win: { location: { search: "" }, URLSearchParams }, mediaDevices: { getUserMedia } });
    expect(result.started).toBe(false);
    expect(result.reason).toBe("flag_off");
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(api.isCapturing()).toBe(false);
  });

  it("start requires an explicit gesture + flag and calls getUserMedia with AEC constraints", async () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const stream = fakeStream();
    const getUserMedia = vi.fn(() => Promise.resolve(stream));
    const win = { location: { search: "?ownerContinuousVoiceV0=1" }, URLSearchParams };
    const result = await api.start({ win, mediaDevices: { getUserMedia } });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    const constraints = getUserMedia.mock.calls[0][0];
    expect(constraints.audio.echoCancellation).toBe(true);
    expect(constraints.audio.noiseSuppression).toBe(true);
    expect(constraints.audio.autoGainControl).toBe(true);
    expect(result.started).toBe(true);
    expect(api.isCapturing()).toBe(true);
  });

  it("stop releases the mic tracks and resets capture state", async () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const stream = fakeStream();
    const getUserMedia = vi.fn(() => Promise.resolve(stream));
    const win = { location: { search: "?ownerContinuousVoiceV0=1" }, URLSearchParams };
    await api.start({ win, mediaDevices: { getUserMedia } });
    api.stop();
    expect(stream._track.stop).toHaveBeenCalledTimes(1);
    expect(api.isCapturing()).toBe(false);
  });

  it("updates playback state from server messages (no-self-trigger guard)", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    api.onServerMessage({ type: "state_changed", payload: { to: "speaking" } });
    expect(api.getState().playbackActive).toBe(true);
    api.onServerMessage({ type: "stop_playback" });
    expect(api.getState().playbackActive).toBe(false);
  });

  it("push-to-talk only emits frames while held; no frame without a gesture", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const frames: any[] = [];
    // simulate a started capture by injecting onFrame via getState path:
    // use handleSamples directly with a loud block at 24kHz
    api.setMode("push_to_talk");
    // wire onFrame through start with a no-op stream
    return api
      .start({
        win: { location: { search: "?ownerContinuousVoiceV0=1" }, URLSearchParams },
        mediaDevices: { getUserMedia: () => Promise.resolve(fakeStream()) },
        onFrame: (f: any) => frames.push(f),
      })
      .then(() => {
        const loud = new Float32Array(480);
        loud.fill(0.8);
        api.setPttHeld(false);
        api.handleSamples(loud, 24000);
        expect(frames.length).toBe(0); // released => suppressed
        api.setPttHeld(true);
        api.handleSamples(loud, 24000);
        expect(frames.length).toBe(1); // held => emitted
        expect(frames[0].sampleRate).toBe(24000);
        expect(frames[0].channels).toBe(1);
        expect(frames[0].frameMs).toBe(20);
      });
  });

  it("continuous mode suppresses self-trigger during playback below threshold", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const frames: any[] = [];
    return api
      .start({
        win: { location: { search: "?ownerContinuousVoiceV0=1" }, URLSearchParams },
        mediaDevices: { getUserMedia: () => Promise.resolve(fakeStream()) },
        onFrame: (f: any) => frames.push(f),
      })
      .then(() => {
        api.setMode("continuous");
        api.setPlaybackActive(true);
        const quiet = new Float32Array(480);
        quiet.fill(0.001);
        api.handleSamples(quiet, 24000);
        expect(frames.length).toBe(0);
        expect(api.getState().framesSuppressed).toBeGreaterThan(0);
      });
  });

  it("exports a JSON log", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    api.onServerMessage({ type: "stop_playback" });
    api.onServerMessage({ type: "debug_snapshot", payload: { session: { turns: [] } } });
    const json = api.exportLog();
    const parsed = JSON.parse(json);
    expect(parsed.version).toBe("owner-continuous-voice-v0-client-v1");
    expect(Array.isArray(parsed.logs)).toBe(true);
    expect(Array.isArray(parsed.playbackRecords)).toBe(true);
    expect(Array.isArray(parsed.turnTranscripts)).toBe(true);
    expect(api.exportTranscriptLog()).toContain("turnTranscripts");
  });

  it("allows the debug shell to append auto-export events to the Owner Continuous log", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    expect(typeof api.recordDebugEvent).toBe("function");
    api.recordDebugEvent("auto_export_attempt", { reason: "turn_finished" });
    api.recordDebugEvent("auto_export_success", { status: 200 });
    const parsed = JSON.parse(api.exportLog());
    const events = parsed.logs.map((entry: any) => entry.event);
    expect(events).toContain("auto_export_attempt");
    expect(events).toContain("auto_export_success");
    expect(parsed.logs.find((entry: any) => entry.event === "auto_export_success")?.data?.status).toBe(200);
  });
});

describe("WP-VOICE-OWNER-CONTINUOUS-LIVE-BARGE-IN-FIX-IMPLEMENT (Sub-WP 2)", () => {
  function loudBlock(frames: number) {
    const a = new Float32Array(480 * frames);
    a.fill(0.4); // ~13107 Int16 -> energy >> threshold
    return a;
  }

  it("setPlaybackActive(true) arms barge-in and logs playback_active", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    api.setPlaybackActive(true);
    const log = JSON.parse(api.exportLog());
    const events = log.logs.map((e: any) => e.event);
    expect(events).toContain("playback_active");
    expect(api.getState().playbackActive).toBe(true);
  });

  it("commits live barge-in on sustained Owner speech during playback and stops local playback", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const stops: any[] = [];
    api.setOnBargeIn((info: any) => stops.push(info));
    api.setMode("continuous");
    // Echo-aware: start the grace clock at t=0, then evaluate frames AFTER the
    // grace window with the higher frames-to-commit count (6 sustained frames).
    api.setPlaybackActive(true, 0);
    api.handleSamples(loudBlock(6), 24000, 2000); // past grace + >= frames-to-commit
    expect(stops.length).toBe(1);
    expect(stops[0].reason).toBe("owner_live_barge_in");
    const s = api.getState();
    expect(s.bargeInCommitted).toBe(true);
    expect(s.playbackActive).toBe(false); // commit stops playback
    const events = JSON.parse(api.exportLog()).logs.map((e: any) => e.event);
    expect(events).toContain("barge_in_armed");
    expect(events).toContain("barge_in_candidate");
    expect(events).toContain("barge_in_commit");
    expect(events).toContain("playback_stop");
  });

  it("does NOT mute all mic input during playback — silence is suppressed but no fake turn / no barge-in", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const stops: any[] = [];
    api.setOnBargeIn((info: any) => stops.push(info));
    api.setMode("continuous");
    api.setPlaybackActive(true);
    const quiet = new Float32Array(480 * 5);
    quiet.fill(0.001);
    api.handleSamples(quiet, 24000);
    expect(stops.length).toBe(0);
    expect(api.getState().bargeInCommitted).toBe(false);
    expect(api.getState().playbackActive).toBe(true); // still playing, no barge-in
  });

  it("does not barge-in when playback is inactive even with loud input", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const stops: any[] = [];
    api.setOnBargeIn((info: any) => stops.push(info));
    api.setMode("continuous");
    // playbackActive defaults false
    api.handleSamples(loudBlock(5), 24000);
    expect(stops.length).toBe(0);
    expect(api.getState().bargeInCommitted).toBe(false);
  });

  it("accepts mic chunks as the next turn after a committed barge-in", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    const frames: any[] = [];
    return api
      .start({
        win: { location: { search: "?ownerContinuousVoiceV0=1" }, URLSearchParams },
        mediaDevices: { getUserMedia: () => Promise.resolve(fakeStream()) },
        onFrame: (f: any) => frames.push(f),
        onBargeIn: () => { /* stop playback */ },
      })
      .then(() => {
        api.setMode("continuous");
        api.setPlaybackActive(true, 0);
        api.handleSamples(loudBlock(7), 24000, 2000); // past grace + commit + 1 post-barge frame
        // playback stopped, and frames continue flowing as the next turn
        expect(api.getState().bargeInCommitted).toBe(true);
        expect(frames.length).toBeGreaterThan(0);
        expect(api.getState().chunksAfterBargeIn).toBeGreaterThan(0);
      });
  });

  it("exposes the pure evaluateLiveBargeIn mirror with the same debounce", () => {
    const api = loadModule("?ownerContinuousVoiceV0=1");
    expect(api.bargeInRequiredFrames).toBe(3);
    expect(api.evaluateLiveBargeIn(false, 9999, 600, 9).commit).toBe(false);
    expect(api.evaluateLiveBargeIn(true, 5000, 600, 2).commit).toBe(true);
    expect(api.evaluateLiveBargeIn(true, 50, 600, 2).state).toBe("suppressed");
  });

  it("wires the live barge-in fix in debug.html (audio play -> setPlaybackActive, onBargeIn -> stopPlayback)", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain("voice.setPlaybackActive(true)");
    expect(body).toContain("voice.setPlaybackActive(false)");
    expect(body).toContain("onBargeIn:");
    expect(body).toContain('loop.stopPlayback(document.getElementById("turnAudio"))');
  });
});

describe("WP-VOICE-OWNER-CONTINUOUS-CLIENT-PLAYBACK-TURN-GUARD-IMPLEMENT (B+C)", () => {
  function events(api: any): string[] {
    return JSON.parse(api.exportLog()).logs.map((e: any) => e.event);
  }

  describe("active voice-turn / generation guard (B)", () => {
    it("registerVoiceTurn bumps the generation and logs active turn + generation", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      const r1 = api.registerVoiceTurn("turn-1");
      const r2 = api.registerVoiceTurn("turn-2");
      expect(r1.generation).toBe(1);
      expect(r2.generation).toBe(2);
      expect(api.getState().activeTurnId).toBe("turn-2");
      expect(api.getState().activeGeneration).toBe(2);
      const ev = events(api);
      expect(ev).toContain("active_voice_turn_set");
      expect(ev).toContain("active_generation_set");
    });

    it("a stale OLDER turn cannot set audio src (guard discards it)", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1"); // gen 1
      api.registerVoiceTurn("turn-2"); // gen 2 (newer arrived)
      const guard = api.evaluatePlaybackTurnGuard(1); // old gen 1's delayed artifact
      expect(guard.allow).toBe(false);
      expect(guard.reason).toBe("stale_turn_discarded");
    });

    it("the newer active turn CAN set audio src", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.registerVoiceTurn("turn-2");
      const guard = api.evaluatePlaybackTurnGuard(2);
      expect(guard.allow).toBe(true);
      expect(guard.reason).toBe("active_turn_accept");
    });

    it("recordPlaybackStale logs stale_turn_discarded and a playback_stop reason, never marks played", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.registerVoiceTurn("turn-2");
      api.recordPlaybackStale({ turnId: "turn-1", generation: 1, assistantText: "旧轮回复" });
      const ev = events(api);
      expect(ev).toContain("stale_turn_discarded");
      expect(ev).toContain("playback_stop");
      const recs = api.getPlaybackRecords();
      const stale = recs.find((r: any) => r.playbackEndReason === "stale_turn_discarded");
      expect(stale).toBeTruthy();
      expect(stale.played).toBe(false);
    });

    it("a current playing turn is NOT silently replaced by a stale turn", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.recordPlaybackStart({ turnId: "turn-1", generation: 1, audioUri: "/audio/a.wav", assistantText: "回复一" });
      // a newer turn registers; the OLD turn's delayed artifact must be discarded
      api.registerVoiceTurn("turn-2");
      const guard = api.evaluatePlaybackTurnGuard(1);
      expect(guard.allow).toBe(false);
      // the currently-playing (gen 1) record is untouched until it ends
      expect(api.getState().playingGeneration).toBe(1);
    });

    it("a newer turn supersedes an older playing turn (observable, not silent)", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.recordPlaybackStart({ turnId: "turn-1", generation: 1, audioUri: "/audio/a.wav", assistantText: "回复一" });
      api.registerVoiceTurn("turn-2");
      const guard = api.evaluatePlaybackTurnGuard(2);
      expect(guard.allow).toBe(true);
      expect(guard.supersededGeneration).toBe(1);
      api.recordPlaybackEnd("newer_turn_superseded");
      const recs = api.getPlaybackRecords();
      const superseded = recs.find((r: any) => r.playbackEndReason === "newer_turn_superseded");
      expect(superseded).toBeTruthy();
      expect(superseded.turnId).toBe("turn-1");
      expect(events(api)).toContain("playback_stop");
    });
  });

  describe("playback completion guard + observable records (B+C)", () => {
    it("records a natural playback end with the observable fields", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.recordPlaybackStart({
        turnId: "turn-1",
        generation: 1,
        audioUri: "/audio/tts-audio/s/turn-1.wav",
        assistantText: "当然可以。你喜欢什么样的故事呢？温暖、冒险还是奇幻的？",
        ttsRequestText: "当然可以。你喜欢什么样的故事呢？温暖、冒险还是奇幻的？",
      });
      const ended = api.recordPlaybackEnd("natural");
      expect(ended.recorded).toBe(true);
      expect(events(api)).toContain("playback_end_natural");
      const rec = api.getPlaybackRecords()[0];
      expect(rec.playbackEndReason).toBe("playback_end_natural");
      expect(rec.playbackStartTurnId).toBe("turn-1");
      expect(rec.audioUri).toBe("/audio/tts-audio/s/turn-1.wav");
      expect(rec.assistantText.length).toBeGreaterThan(0);
      expect(rec.ttsRequestText).toBe(rec.assistantText);
    });

    it("records a barge-in stop reason and is idempotent (only first terminator wins)", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.recordPlaybackStart({ turnId: "turn-1", generation: 1, audioUri: "/a.wav", assistantText: "x" });
      const first = api.recordPlaybackEnd("owner_live_barge_in");
      const second = api.recordPlaybackEnd("natural"); // late pause event
      expect(first.recorded).toBe(true);
      expect(second.recorded).toBe(false);
      const recs = api.getPlaybackRecords();
      expect(recs).toHaveLength(1);
      expect(recs[0].playbackEndReason).toBe("owner_live_barge_in");
    });

    it("records interrupted waveform/playback state for owner barge-in", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-interrupt");
      api.recordPlaybackStart({ turnId: "turn-interrupt", generation: 1, audioUri: "/a.wav", assistantText: "x" });
      api.recordPlaybackEnd("owner_live_barge_in");
      expect(api.getPlaybackRecords()[0].playbackEndReason).toBe("owner_live_barge_in");
    });

    it("recordPlaybackEnd is a no-op when nothing is playing", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      expect(api.recordPlaybackEnd("natural").recorded).toBe(false);
    });

    it("audio artifact readiness alone is not treated as played", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-ready");
      api.recordPlaybackReady({
        turnId: "turn-ready",
        generation: 1,
        audioUri: "/audio/tts-audio/s/turn-ready.wav",
        assistantText: "reply",
      });
      expect(api.getPlaybackRecords()).toHaveLength(0);
      expect(api.recordPlaybackEnd("natural").recorded).toBe(false);
      expect(events(api)).toContain("audio_artifact_ready");
      expect(events(api)).not.toContain("playback_end_natural");
    });

    it("logs missing audio artifact without pretending playback occurred", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-missing");
      api.recordPlaybackArtifactMissing({
        turnId: "turn-missing",
        generation: 1,
        reason: "HEAD 404 wav",
        assistantText: "long reply",
      });
      const parsed = JSON.parse(api.exportLog());
      expect(parsed.logs.map((entry: any) => entry.event)).toContain("audio_artifact_missing");
      expect(parsed.logs.find((entry: any) => entry.event === "audio_artifact_missing").data).toMatchObject({
        turnId: "turn-missing",
        generation: 1,
        reason: "HEAD 404 wav",
        assistantTextLength: "long reply".length,
      });
      expect(api.getPlaybackRecords()).toHaveLength(0);
    });

    it("logs interrupted artifacts as not expected without pretending playback occurred", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-interrupted-long");
      api.recordPlaybackArtifactNotExpected({
        turnId: "turn-interrupted-long",
        generation: 1,
        reason: "audio_artifact_not_expected_interrupted",
        assistantText: "long reply canceled by owner interruption",
      });
      const parsed = JSON.parse(api.exportLog());
      const names = parsed.logs.map((entry: any) => entry.event);
      expect(names).toContain("audio_artifact_not_expected");
      expect(names).not.toContain("audio_artifact_missing");
      expect(parsed.logs.find((entry: any) => entry.event === "audio_artifact_not_expected").data).toMatchObject({
        turnId: "turn-interrupted-long",
        generation: 1,
        reason: "audio_artifact_not_expected_interrupted",
        assistantTextLength: "long reply canceled by owner interruption".length,
      });
      expect(api.getPlaybackRecords()).toHaveLength(0);
    });

    it("successful owner autoplay creates a truthful played record with start and end times", async () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.armPlayback({ source: "test" });
      api.registerVoiceTurn("turn-play");
      api.recordPlaybackReady({
        turnId: "turn-play",
        generation: 1,
        audioUri: "/audio/tts-audio/s/turn-play.wav",
        assistantText: "reply",
      });
      const audio = { play: vi.fn(() => Promise.resolve()) };
      const result = await api.attemptAutoplay(audio, { turnId: "turn-play", generation: 1 });
      expect(result.played).toBe(true);
      expect(events(api)).toContain("playback_autoplay_attempt");
      expect(events(api)).toContain("playback_record_start");
      api.recordPlaybackEnd("natural");
      const rec = api.getPlaybackRecords()[0];
      expect(rec.audioUri).toBe("/audio/tts-audio/s/turn-play.wav");
      expect(rec.played).toBe(true);
      expect(typeof rec.startedAt).toBe("number");
      expect(typeof rec.endedAt).toBe("number");
      expect(rec.playbackEndReason).toBe("playback_end_natural");
    });

    it("rejected owner autoplay is logged and never marked as played", async () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.armPlayback({ source: "test" });
      api.registerVoiceTurn("turn-blocked");
      api.recordPlaybackReady({
        turnId: "turn-blocked",
        generation: 1,
        audioUri: "/audio/tts-audio/s/turn-blocked.wav",
        assistantText: "reply",
      });
      const audio = { play: vi.fn(() => Promise.reject(new Error("NotAllowedError"))) };
      const result = await api.attemptAutoplay(audio, { turnId: "turn-blocked", generation: 1 });
      expect(result.played).toBe(false);
      expect(result.reason).toBe("play_rejected");
      expect(events(api)).toContain("playback_autoplay_rejected");
      expect(events(api)).not.toContain("playback_record_start");
      expect(events(api)).not.toContain("playback_end_natural");
      const rec = api.getPlaybackRecords()[0];
      expect(rec.played).toBe(false);
      expect(rec.playbackEndReason).toBe("autoplay_rejected");
      expect(rec.rejectReason).toBe("play_rejected");
      expect(rec.rejectionMessage).toContain("NotAllowedError");
      expect(rec.startedAt).toBeUndefined();
      expect(rec.endedAt).toBeUndefined();
    });

    it("Start mic arms owner autoplay when the browser permits it", async () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      const stream = fakeStream();
      const getUserMedia = vi.fn(() => Promise.resolve(stream));
      await api.start({
        win: { location: { search: "?ownerContinuousVoiceV0=1" }, URLSearchParams },
        mediaDevices: { getUserMedia },
      });
      expect(api.isPlaybackArmed()).toBe(true);
      expect(api.getState().playbackArmed).toBe(true);
      expect(events(api)).toContain("playback_armed");
    });

    it("exported log carries playbackRecords and NO audio payload", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.recordPlaybackStart({ turnId: "turn-1", generation: 1, audioUri: "/a.wav", assistantText: "回复" });
      api.recordPlaybackEnd("natural");
      const json = api.exportLog();
      const parsed = JSON.parse(json);
      expect(Array.isArray(parsed.playbackRecords)).toBe(true);
      expect(parsed.playbackRecords.length).toBe(1);
      expect(json).not.toContain("pcm16Base64");
    });
  });


  describe("Owner Continuous transcript export", () => {
    it("adds turnTranscripts from debug_snapshot.session.turns without opening Raw JSON", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.onServerMessage({
        type: "debug_snapshot",
        payload: {
          session: {
            turns: [
              {
                id: "turn-1",
                generation: 1,
                startedAt: 100,
                finishedAt: 250,
                userText: "Owner said a long sentence",
                transcript: {
                  text_final: "识别到的一长句",
                  text_partial: "识别到的",
                },
                assistantText: "JOI answered softly",
                status: "completed",
              },
            ],
          },
        },
      });
      const parsed = JSON.parse(api.exportLog());
      expect(parsed.turnTranscripts).toEqual([
        {
          turnId: "turn-1",
          generation: 1,
          startedAt: 100,
          finishedAt: 250,
          userText: "Owner said a long sentence",
          transcriptTextFinal: "识别到的一长句",
          transcriptTextPartial: "识别到的",
          assistantText: "JOI answered softly",
          playbackEndReason: null,
          status: "completed",
        },
      ]);
    });

    it("falls back to turn_finished transcript metadata before the next snapshot arrives", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.onServerMessage({
        type: "turn_finished",
        payload: {
          turnId: "turn-2",
          startedAt: 300,
          finishedAt: 480,
          userText: "manual expected phrase",
          transcript: { text_final: "ASR final", text_partial: "ASR" },
          assistantText: "assistant reply",
          status: "completed",
        },
      });
      const parsed = JSON.parse(api.exportLog());
      expect(parsed.turnTranscripts[0].turnId).toBe("turn-2");
      expect(parsed.turnTranscripts[0].transcriptTextFinal).toBe("ASR final");
      expect(parsed.turnTranscripts[0].userText).toBe("manual expected phrase");
      expect(parsed.turnTranscripts[0].assistantText).toBe("assistant reply");
    });

    it("exports a diagnostic final fallback when snapshot userText is non-empty but text_final is empty", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.onServerMessage({
        type: "debug_snapshot",
        payload: {
          session: {
            turns: [{
              turnId: "turn-fallback",
              startedAt: 10,
              finishedAt: 20,
              userText: "现在我说一个稍长一点的句子。",
              transcript: { text_final: "", text_partial: "" },
              assistantText: "assistant reply",
              status: "completed",
            }],
          },
        },
      });
      const parsed = JSON.parse(api.exportTranscriptLog());
      expect(parsed.turnTranscripts[0].transcriptTextFinal).toBe("现在我说一个稍长一点的句子。");
    });

    it("uses a longer partial as the exported final when final text is a prefix", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.onServerMessage({
        type: "turn_finished",
        payload: {
          turnId: "turn-prefix-final",
          userText: "好的，这一轮就到",
          transcript: {
            text_final: "好的，这一轮就到",
            text_partial: "好的，这一轮就到这里。",
          },
          assistantText: "assistant reply",
          status: "completed",
        },
      });
      const parsed = JSON.parse(api.exportTranscriptLog());
      expect(parsed.turnTranscripts[0].transcriptTextFinal).toBe("好的，这一轮就到这里。");
      expect(parsed.turnTranscripts[0].transcriptTextPartial).toBe("好的，这一轮就到这里。");
    });

    it("does not let a windowed lightweight snapshot overwrite an existing full transcript ledger entry", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.onServerMessage({
        type: "turn_finished",
        payload: {
          turnId: "turn-windowed",
          userText: "full user text",
          transcript: { text_final: "full ASR final", text_partial: "full ASR" },
          assistantText: "full assistant reply",
          status: "completed",
        },
      });
      api.onServerMessage({
        type: "debug_snapshot",
        payload: {
          session: {
            turns: [{
              turnId: "turn-windowed",
              userText: "summary user text",
              transcript: { text_final: "", text_partial: "summary partial" },
              assistantText: "",
              status: "completed",
            }],
          },
        },
      });
      const parsed = JSON.parse(api.exportLog());
      expect(parsed.turnTranscripts[0].userText).toBe("full user text");
      expect(parsed.turnTranscripts[0].transcriptTextFinal).toBe("full ASR final");
      expect(parsed.turnTranscripts[0].assistantText).toBe("full assistant reply");
    });

    it("merges playback end reason into transcript exports and keeps transcript-only export free of audio/base64 payloads", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-3");
      api.recordPlaybackStart({ turnId: "turn-3", generation: 7, audioUri: "/audio/tts-audio/s/t.wav", assistantText: "reply" });
      api.recordPlaybackEnd("natural");
      api.onServerMessage({ type: "debug_snapshot", payload: { session: { turns: [{ id: "turn-3", transcript: { text_final: "final" }, assistantText: "reply", status: "completed" }] } } });
      const json = api.exportTranscriptLog();
      const parsed = JSON.parse(json);
      expect(parsed.turnTranscripts[0].generation).toBe(7);
      expect(parsed.turnTranscripts[0].playbackEndReason).toBe("playback_end_natural");
      expect(json).not.toContain("pcm16Base64");
      expect(json).not.toContain("audioBase64");
      expect(json).not.toContain("base64");
      expect(json).not.toContain("audioUri");
      expect(json).not.toContain("/audio/tts-audio");
    });
  });

  describe("minimum content gate (C)", () => {
    it("suppresses pure punctuation / empty / single-filler and logs min_content_suppressed", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      expect(api.evaluateMinContent("。").suppress).toBe(true);
      expect(api.evaluateMinContent("").suppress).toBe(true);
      expect(api.evaluateMinContent("嗯。").suppress).toBe(true);
      expect(events(api).filter((e) => e === "min_content_suppressed").length).toBeGreaterThanOrEqual(3);
    });

    it("does NOT suppress normal short commands", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      for (const phrase of ["在吗", "等一下", "继续", "讲故事"]) {
        expect(api.evaluateMinContent(phrase).suppress, phrase).toBe(false);
      }
      expect(events(api)).not.toContain("min_content_suppressed");
    });
  });

  describe("post-barge state hygiene", () => {
    it("registering a new turn closes the post-barge window (chunks counter reset)", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.setMode("continuous");
      api.setPlaybackActive(true, 0);
      const loud = new Float32Array(480 * 7);
      loud.fill(0.4);
      api.handleSamples(loud, 24000, 2000); // past grace: commit barge-in + stream post-barge frames
      expect(api.getState().chunksAfterBargeIn).toBeGreaterThan(0);
      api.registerVoiceTurn("turn-next");
      expect(api.getState().bargeInCommitted).toBe(false);
      expect(api.getState().chunksAfterBargeIn).toBe(0);
      expect(events(api)).toContain("post_barge_window_closed");
    });
  });

  describe("governance: production / micro-response stay blocked, no audio export", () => {
    it("production default playback remains blocked and micro-response stays off", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      expect(api.productionPlaybackEnabled).toBe(false);
      // module exposes no micro-response playback enablement
      expect((api as any).enableMicroResponsePlayback).toBeUndefined();
      expect((api as any).microResponsePlaybackEnabled).toBeUndefined();
    });
  });

  describe("presence micro-response audible lane client evidence (DEC-144)", () => {
    it("keeps the audible lane off by default and exposes it only through a separate debug gate", () => {
      const off = loadModule("?ownerContinuousVoiceV0=1");
      expect(off.isPresenceMicroResponseAudibleLaneEnabled()).toBe(false);
      expect(off.getPresenceMicroResponsePlaybackRecords()).toEqual([]);

      const on = loadModule("?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1");
      expect(on.isPresenceMicroResponseAudibleLaneEnabled()).toBe(true);
    });

    function presencePlaybackRequest(turnId = "turn-presence") {
      return {
        type: "event",
        timestamp: 2_000,
        payload: {
          event_name: "presence_micro_action",
          turn_id: turnId,
          payload: {
            kind: "presence_micro_response_playback_request",
            linkedTurnId: turnId,
            assetId: "micro_presence_zh_soft_002",
            assetHash: "7".repeat(64),
            assetDurationMs: 820,
            playbackUri: "/audio/tts-audio/presence-micro-response/micro_presence_zh_soft_002.wav",
            requestedAt: 2_000,
            queuedAt: 2_000,
            noSelfTriggerStatus: "passed",
            cooldownStatus: "passed",
            riskGateStatus: "passed",
            mainResponsePolicy: "main_response_continues",
          },
        },
      };
    }

    function makePresenceAudio(created: any[]) {
      return class FakePresenceAudio {
        src: string;
        preload = "";
        currentTime = 0;
        duration = 0.82;
        ended = false;
        listeners: Record<string, Array<() => void>> = {};
        play: any;
        pause: any;

        constructor(src: string) {
          this.src = src;
          created.push(this);
          this.play = vi.fn(() => {
            this.dispatch("canplay");
            this.dispatch("playing");
            this.ended = true;
            this.currentTime = this.duration;
            this.dispatch("ended");
            return Promise.resolve();
          });
          this.pause = vi.fn(() => {
            this.dispatch("pause");
          });
        }

        addEventListener(name: string, fn: () => void) {
          if (!this.listeners[name]) this.listeners[name] = [];
          this.listeners[name].push(fn);
        }

        removeEventListener(name: string, fn: () => void) {
          this.listeners[name] = (this.listeners[name] || []).filter((entry) => entry !== fn);
        }

        dispatch(name: string) {
          for (const fn of this.listeners[name] || []) fn();
        }
      };
    }

    it("handles presence_micro_action by playing the cached asset on the separate audible lane when armed", async () => {
      const createdAudio: any[] = [];
      const Audio = makePresenceAudio(createdAudio);
      const api = loadModule(
        "?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&realtimeLatencyV0=1",
        undefined,
        { Audio },
      );
      api.armPlayback({ source: "test_owner_gesture" });

      api.onServerMessage(presencePlaybackRequest("turn-presence-auto"));
      await Promise.resolve();
      await Promise.resolve();

      expect(createdAudio).toHaveLength(1);
      expect(createdAudio[0].src).toBe("/audio/tts-audio/presence-micro-response/micro_presence_zh_soft_002.wav");
      expect(createdAudio[0].play).toHaveBeenCalledTimes(1);
      expect(api.getPlaybackRecords()).toEqual([]);

      const records = api.getPresenceMicroResponsePlaybackRecords();
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        turnId: "turn-presence-auto",
        assetId: "micro_presence_zh_soft_002",
        played: true,
        attempted: true,
        presenceMicroResponsePlaybackState: "ended",
        playbackEndReason: "presence_micro_response_end_natural",
        presenceMicroResponseTruthStatus: "played_truthful",
        noSelfTriggerStatus: "passed",
        cooldownStatus: "passed",
        riskGateStatus: "passed",
        mainResponsePolicy: "main_response_continues",
      });

      const timeline = api.getLatencyTurnTimelines()[0];
      expect(timeline).toMatchObject({
        turnId: "turn-presence-auto",
        presenceMicroResponseAssetId: "micro_presence_zh_soft_002",
        presenceMicroResponseTruthStatus: "played_truthful",
        presenceMicroResponseNoSelfTriggerStatus: "passed",
        presenceMicroResponseCooldownStatus: "passed",
        presenceMicroResponseRiskGateStatus: "passed",
        presenceMicroResponseMainResponsePolicy: "main_response_continues",
      });
      const log = JSON.parse(api.exportLog());
      const logEvents = log.logs.map((entry: any) => entry.event);
      expect(logEvents).toContain("presence_micro_response_playback_request");
      expect(logEvents).toContain("presence_micro_response_playback_attempt");
      expect(logEvents).toContain("presence_micro_response_media_canplay");
      expect(logEvents).toContain("presence_micro_response_playback_start");
      expect(logEvents).toContain("presence_micro_response_playback_end");
      expect(log.presenceMicroResponsePlaybackRecords).toHaveLength(1);
      expect(JSON.stringify(log)).not.toContain("/data/joi-voice-lab");
      expect(JSON.stringify(log)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|audioData|audioBuffer|base64/i);
    });

    it("does not attempt playback or emit truth records when the presence audible lane gate is off", async () => {
      const createdAudio: any[] = [];
      const Audio = makePresenceAudio(createdAudio);
      const api = loadModule("?ownerContinuousVoiceV0=1&realtimeLatencyV0=1", undefined, { Audio });
      api.armPlayback({ source: "test_owner_gesture" });

      api.onServerMessage(presencePlaybackRequest("turn-presence-gate-off"));
      await Promise.resolve();

      expect(createdAudio).toHaveLength(0);
      expect(api.getPresenceMicroResponsePlaybackRecords()).toEqual([]);
      const log = JSON.parse(api.exportLog());
      expect(log.presenceMicroResponsePlaybackRecords).toEqual([]);
      expect(JSON.stringify(log)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|audioData|audioBuffer|base64/i);
    });

    it("records a bounded canceled truth result when the presence asset arrives before audio is armed", async () => {
      const createdAudio: any[] = [];
      const Audio = makePresenceAudio(createdAudio);
      const api = loadModule(
        "?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&realtimeLatencyV0=1",
        undefined,
        { Audio },
      );

      api.onServerMessage(presencePlaybackRequest("turn-presence-not-armed"));
      await Promise.resolve();

      expect(createdAudio).toHaveLength(0);
      const records = api.getPresenceMicroResponsePlaybackRecords();
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        turnId: "turn-presence-not-armed",
        assetId: "micro_presence_zh_soft_002",
        played: false,
        attempted: false,
        presenceMicroResponsePlaybackState: "canceled",
        presenceMicroResponseTruthStatus: "canceled_truthful",
        playbackEndReason: "presence_micro_response_canceled_not_armed",
        presenceMicroResponseCancelReason: "not_armed",
      });
      const log = JSON.parse(api.exportLog());
      const logEvents = log.logs.map((entry: any) => entry.event);
      expect(logEvents).toContain("presence_micro_response_playback_request");
      expect(logEvents).toContain("presence_micro_response_playback_canceled");
      expect(logEvents).not.toContain("presence_micro_response_playback_attempt");
      expect(JSON.stringify(log)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|audioData|audioBuffer|base64/i);
    });

    it("cancels active presence playback truthfully on stop_playback without touching main TTS records", async () => {
      const createdAudio: any[] = [];
      const Audio = class ControllablePresenceAudio {
        src: string;
        ended = false;
        listeners: Record<string, Array<() => void>> = {};
        play: any;
        pause: any;

        constructor(src: string) {
          this.src = src;
          createdAudio.push(this);
          this.play = vi.fn(() => {
            this.dispatch("canplay");
            this.dispatch("playing");
            return Promise.resolve();
          });
          this.pause = vi.fn(() => {
            this.dispatch("pause");
          });
        }

        addEventListener(name: string, fn: () => void) {
          if (!this.listeners[name]) this.listeners[name] = [];
          this.listeners[name].push(fn);
        }

        dispatch(name: string) {
          for (const fn of this.listeners[name] || []) fn();
        }
      };
      const api = loadModule(
        "?ownerContinuousVoiceV0=1&presenceMicroResponseAudibleLaneV0=1&realtimeLatencyV0=1",
        undefined,
        { Audio },
      );
      api.armPlayback({ source: "test_owner_gesture" });

      api.onServerMessage(presencePlaybackRequest("turn-presence-stop"));
      await Promise.resolve();
      api.onServerMessage({ type: "stop_playback" });
      await Promise.resolve();

      expect(createdAudio).toHaveLength(1);
      expect(createdAudio[0].pause).toHaveBeenCalledTimes(1);
      expect(api.getPlaybackRecords()).toEqual([]);
      const records = api.getPresenceMicroResponsePlaybackRecords();
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        turnId: "turn-presence-stop",
        assetId: "micro_presence_zh_soft_002",
        played: false,
        attempted: true,
        presenceMicroResponsePlaybackState: "canceled",
        presenceMicroResponseTruthStatus: "canceled_truthful",
        playbackEndReason: "presence_micro_response_canceled_stop_playback",
        presenceMicroResponseCancelReason: "stop_playback",
      });
      const log = JSON.parse(api.exportLog());
      const logEvents = log.logs.map((entry: any) => entry.event);
      expect(logEvents).toContain("presence_micro_response_playback_attempt");
      expect(logEvents).toContain("presence_micro_response_playback_start");
      expect(logEvents).toContain("presence_micro_response_playback_canceled");
      expect(JSON.stringify(log)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|audioData|audioBuffer|base64/i);
    });
  });

  describe("debug.html wiring (B+C)", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    it("registers the active voice turn and applies the min-content gate on turn_finished", () => {
      expect(body).toContain("voiceMod.registerVoiceTurn(msg.payload.turnId)");
      expect(body).toContain("voiceMod.evaluateMinContent(userFinal)");
      // playback still happens through the SAME guarded call site for completed turns
      expect(body).toContain("updateAudioWidget(msg.sessionId, msg.payload.turnId);");
    });

    it("does not probe Main Voice artifacts for interrupted turns", () => {
      expect(body).toContain('turnStatus === "interrupted"');
      expect(body).toContain("voiceMod.recordPlaybackArtifactNotExpected");
      expect(body).toContain("audio_artifact_not_expected_interrupted");
      expect(body).toContain("!minContentSuppressed && !artifactNotExpected");
    });
    it("guards updateAudioWidget with active-turn logic and separates artifact-ready from playback-start", () => {
      expect(body).toContain("voice.evaluatePlaybackTurnGuard(capturedGeneration)");
      expect(body).toContain("voice.recordPlaybackStale(");
      expect(body).toContain('voice.recordPlaybackEnd("newer_turn_superseded")');
      expect(body).toContain("voice.recordPlaybackReady(");
      expect(body).toContain("voice.attemptAutoplay(");
      expect(body).not.toContain("Record the observable playback start (assistantText / ttsRequestText");
      expect(body).toContain("hasPendingOrActiveSegmentPlaybackForTurn");
      expect(body).toContain("recordFinalArtifactDeferredForSegment");
    });
    it("defers final artifact takeover while a streaming segment decision is pending", () => {
      const body = readFileSync(DEBUG_HTML_PATH, "utf8");
      const updateAudioWidgetIndex = body.indexOf("async function updateAudioWidget");
      const pendingGuardIndex = body.indexOf("const streamingSegmentDecisionPending", updateAudioWidgetIndex);
      const audioSrcIndex = body.indexOf("audio.src = selected.url;", updateAudioWidgetIndex);
      expect(pendingGuardIndex).toBeGreaterThan(-1);
      expect(pendingGuardIndex).toBeLessThan(audioSrcIndex);
    });
    it("records distinct playback-end reasons for natural end vs interrupt", () => {
      expect(body).toContain('onPlaybackEnd("natural")');
      // Live-run erratum: browsers fire "pause" BEFORE "ended" on natural
      // completion, so the pause handler must check the natural-end position
      // before recording owner_live_barge_in (13/13 mislabels observed live).
      expect(body).toContain('onPlaybackEnd(isAtNaturalEnd() ? "natural" : "owner_live_barge_in")');
      expect(body).toContain("const isAtNaturalEnd = () => {");
      expect(body).toContain("if (audio.ended) return true;");
    });
    it("renders Main Voice as a waveform rather than visible native audio controls", () => {
      expect(body).toContain('id="mainVoiceWaveform"');
      expect(body).toContain('voice-waveform--idle');
      expect(body).toContain('voice-waveform--speaking');
      expect(body).toContain('voice-waveform--blocked');
      expect(body).toContain('setMainVoiceWaveformState("arming"');
      expect(body).toContain('setMainVoiceWaveformState("speaking"');
      expect(body).toContain('setMainVoiceWaveformState(reason === "natural" ? "completed" : "interrupted"');
      expect(body).toContain('setMainVoiceWaveformState("blocked"');
      const audioTag = body.match(/<audio[\s\S]*?id="turnAudio"[\s\S]*?><\/audio>/);
      expect(audioTag && audioTag[0]).not.toContain("controls");
    });
    it("does not smuggle a forbidden audio url literal", () => {
      expect(body).not.toContain("audioUrl");
      expect(body).not.toContain("audio_url");
    });
  });
});

describe("WP-VOICE-OWNER-CONTINUOUS-FALSE-BARGE-IN-AND-LATENCY-MARKER-FIX (D + latency)", () => {
  function loudBlock(frames: number, fill = 0.4) {
    const a = new Float32Array(480 * frames);
    a.fill(fill);
    return a;
  }
  function events(api: any): string[] {
    return JSON.parse(api.exportLog()).logs.map((e: any) => e.event);
  }

  describe("echo-aware barge-in guards (D)", () => {
    it("exposes the echo-aware constants", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      expect(api.playbackBargeInGraceMs).toBe(1000);
      expect(api.playbackBargeInFramesToCommit).toBe(6);
      expect(api.playbackBargeInEnergyMultiplier).toBe(2);
      expect(api.bargeInCooldownMs).toBe(800);
    });

    it("grace period suppresses an immediate echo barge-in at playback onset", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      const stops: any[] = [];
      api.setOnBargeIn((info: any) => stops.push(info));
      api.setMode("continuous");
      api.setPlaybackActive(true, 0);
      // Loud frames WITHIN the grace window (now=300 < 1000) must NOT commit.
      api.handleSamples(loudBlock(8), 24000, 300);
      expect(stops.length).toBe(0);
      expect(api.getState().bargeInCommitted).toBe(false);
      expect(api.getState().playbackActive).toBe(true);
      // ...and the suppression is observable.
      expect(events(api)).toContain("false_barge_in_suppressed");
    });

    it("a sustained Owner barge-in still commits AFTER the grace window", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      const stops: any[] = [];
      api.setOnBargeIn((info: any) => stops.push(info));
      api.setMode("continuous");
      api.setPlaybackActive(true, 0);
      api.handleSamples(loudBlock(6), 24000, 1500); // past grace, >= frames-to-commit
      expect(stops.length).toBe(1);
      expect(api.getState().bargeInCommitted).toBe(true);
      expect(api.getState().playbackActive).toBe(false);
    });

    it("pure: a single spike does not commit (frames-to-commit not reached)", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      const d = api.evaluateEchoAwareBargeIn({
        playbackActive: true,
        energy: 9000,
        baseThreshold: 600,
        consecutiveAbove: 0,
        msSincePlaybackStart: 2000,
        msSinceLastCommit: null,
      });
      expect(d.commit).toBe(false);
      expect(d.state).toBe("candidate");
      expect(d.consecutiveAbove).toBe(1);
    });

    it("pure: sustained frames reach the commit threshold", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      let run = 0;
      let committed = false;
      for (let i = 0; i < 6; i++) {
        const d = api.evaluateEchoAwareBargeIn({
          playbackActive: true,
          energy: 9000,
          baseThreshold: 600,
          consecutiveAbove: run,
          msSincePlaybackStart: 2000,
          msSinceLastCommit: null,
        });
        run = d.consecutiveAbove;
        if (d.commit) committed = true;
      }
      expect(committed).toBe(true);
    });

    it("pure: echo above base but below the higher playback threshold never commits", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      let run = 0;
      let committed = false;
      for (let i = 0; i < 20; i++) {
        const d = api.evaluateEchoAwareBargeIn({
          playbackActive: true,
          energy: 900, // > base 600 but < playback threshold 1200
          baseThreshold: 600,
          consecutiveAbove: run,
          msSincePlaybackStart: 2000,
          msSinceLastCommit: null,
        });
        run = d.consecutiveAbove;
        if (d.commit) committed = true;
        expect(d.reason).toBe("below_playback_threshold");
        expect(d.suppressedFalseBarge).toBe(true); // above base => observable
      }
      expect(committed).toBe(false);
    });

    it("pure: cooldown after a recent commit blocks a re-commit", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      const d = api.evaluateEchoAwareBargeIn({
        playbackActive: true,
        energy: 9000,
        baseThreshold: 600,
        consecutiveAbove: 5,
        msSincePlaybackStart: 5000,
        msSinceLastCommit: 200, // < cooldown 800
      });
      expect(d.state).toBe("cooldown");
      expect(d.commit).toBe(false);
      expect(d.consecutiveAbove).toBe(0); // run reset under cooldown
    });

    it("pure: a custom playback threshold override is honored", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      const d = api.evaluateEchoAwareBargeIn({
        playbackActive: true,
        energy: 4000,
        baseThreshold: 600,
        consecutiveAbove: 0,
        msSincePlaybackStart: 2000,
        msSinceLastCommit: null,
        playbackThresholdOverride: 8000, // 4000 < 8000 => below
      });
      expect(d.effectiveThreshold).toBe(8000);
      expect(d.reason).toBe("below_playback_threshold");
    });

    it("natural playback completion remains observable (playback_end_natural)", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      api.registerVoiceTurn("turn-1");
      api.recordPlaybackStart({ turnId: "turn-1", generation: 1, audioUri: "/a.wav", assistantText: "完整回复" });
      const ended = api.recordPlaybackEnd("natural");
      expect(ended.recorded).toBe(true);
      expect(events(api)).toContain("playback_end_natural");
    });
  });

  describe("latency markers per-cycle reset", () => {
    function withLatency() {
      return loadModule("?ownerContinuousVoiceV0=1&realtimeLatencyV0=1");
    }

    it("tags marks with the current cycle and bumps cycles", () => {
      const api = withLatency();
      const L = api.latency;
      expect(L.getCycle()).toBe(0);
      expect(L.bumpCycle()).toBe(1);
      L.mark("audio_chunk_first_sent", undefined, 10);
      expect(L.getMarks().slice(-1)[0].cycle).toBe(1);
      expect(L.bumpCycle()).toBe(2);
      L.mark("audio_chunk_first_sent", undefined, 20);
      expect(L.getMarks().slice(-1)[0].cycle).toBe(2);
    });

    it("does NOT reuse a previous cycle's audio_chunk_last_sent (per-cycle null)", () => {
      const api = withLatency();
      const L = api.latency;
      L.bumpCycle(); // cycle 1
      L.mark("audio_chunk_last_sent", undefined, 100);
      L.mark("asr_final_received", undefined, 300);
      L.bumpCycle(); // cycle 2 — sends NO fresh frames (no last_sent)
      L.mark("asr_final_received", undefined, 1000);
      const byCycle = L.deriveByCycle();
      const c1 = byCycle.find((c: any) => c.cycle === 1);
      const c2 = byCycle.find((c: any) => c.cycle === 2);
      expect(c1.derived.speechEndToAsrFinalMs).toBe(200);
      // cycle 2 has no last_sent of its own → null, NOT cycle 1's 100 reused.
      expect(c2.derived.speechEndToAsrFinalMs).toBeNull();
    });

    it("export carries a byCycle breakdown and no audio payload", () => {
      const api = withLatency();
      const L = api.latency;
      L.bumpCycle();
      L.mark("audio_chunk_last_sent", undefined, 100);
      L.mark("asr_final_received", undefined, 300);
      const json = L["export"]();
      const parsed = JSON.parse(json);
      expect(Array.isArray(parsed.byCycle)).toBe(true);
      expect(parsed.byCycle.length).toBeGreaterThanOrEqual(1);
      expect(json).not.toContain("pcm16Base64");
    });

    it("exports bounded per-turn ASR pause timelines without raw audio payloads", () => {
      const api = withLatency();
      const L = api.latency;
      api.recordDebugEvent("mic_start_request", { constraints: { audio: { echoCancellation: true } } });
      api.recordDebugEvent("capture_session_start", { captureSessionId: "ptt-test" });
      api.recordDebugEvent("mic_start", { effectiveConstraints: { sampleRate: 48000 }, mode: "continuous" });
      api.registerVoiceTurn("turn-latency");
      L.bumpCycle();
      L.mark("audio_chunk_first_sent", undefined, 100);
      L.mark("audio_chunk_last_sent", undefined, 900);
      api.onServerMessage({
        type: "debug_snapshot",
        timestamp: 1_100,
        payload: {
          session: {
            turns: [{
              id: "turn-latency",
              generation: 1,
              startedAt: 1_000,
              transcript: { text_partial: "这一句用于测试中途停顿，我先说前半句。" },
              status: "listening",
            }],
          },
        },
      });
      api.onServerMessage({
        type: "debug_snapshot",
        timestamp: 1_200,
        payload: {
          session: {
            turns: [{
              id: "turn-latency",
              generation: 1,
              transcript: { text_partial: "这一句用于测试中途停顿，我先说前半句，然后停一下。" },
              status: "listening",
            }],
          },
        },
      });
      L.mark("asr_final_received", undefined, 1_500);
      L.mark("llm_text_received", undefined, 1_550);
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 1_600,
        payload: {
          turnId: "turn-latency",
          startedAt: 1_000,
          finishedAt: 1_600,
          userText: "这一句用于测试中途停顿，我先说前半句。这一句用于测试中途停顿，我先说前半句，然后停一下，再继续说后半句。",
          transcript: {
            text_final: "",
            text_partial: "这一句用于测试中途停顿，我先说前半句。",
            asrTiming: {
              speechEndedAt: 900,
              asrRequestStartedAt: 940,
              asrRequestEndedAt: 1_500,
              asrRequestDurationMs: 560,
              speechEndToAsrRequestStartMs: 40,
              asrRequestStartToFinalMs: 560,
              asrProviderDurationMs: 88,
              asrRequestTimingStatus: "observed",
              asrProviderTimingStatus: "observed_provider_infer_ms_only",
              asrFinalReceivedAt: 1_500,
              transcriptFinalMergedAt: 1_510,
              finalMergeSource: "provider_final",
              finalMergeDurationMs: 10,
              partialCountAtFinal: 2,
              finalTextPreview: "这一句用于测试中途停顿，我先说前半句。",
            },
          },
          assistantText: "我听到了。",
          status: "completed",
        },
      });
      L.mark("tts_audio_uri_received", undefined, 1_900);
      api.recordPlaybackReady({ turnId: "turn-latency", generation: 1, audioUri: "/audio/tts-audio/debug/turn-latency.wav", assistantText: "我听到了。" });
      L.mark("audio_download_ready", undefined, 1_900);
      api.recordPlaybackStart({ turnId: "turn-latency", generation: 1, audioUri: "/audio/tts-audio/debug/turn-latency.wav", assistantText: "我听到了。" });
      L.mark("playback_start", undefined, 2_000);
      api.recordPlaybackEnd("natural");
      L.mark("playback_end", undefined, 4_000);

      const json = L["export"]();
      const parsed = JSON.parse(json);
      expect(parsed.turnTimelines).toHaveLength(1);
      const timeline = parsed.turnTimelines[0];
      expect(timeline.turnId).toBe("turn-latency");
      expect(timeline.generation).toBe(1);
      expect(typeof timeline.micStartRequestedAt).toBe("number");
      expect(typeof timeline.captureSessionStartedAt).toBe("number");
      expect(typeof timeline.micStartedAt).toBe("number");
      expect(["number", "object"]).toContain(typeof timeline.micReadyToSpeechStartMs);
      expect(["number", "object"]).toContain(typeof timeline.captureReadyToSpeechStartMs);
      expect(timeline.speechDurationMs).toBe(800);
      expect(timeline.speechEndToAsrFinalMs).toBe(600);
      expect(timeline.clientSpeechEndToAsrFinalMs).toBe(600);
      expect(timeline.serverSpeechEndToAsrFinalMs).toBe(600);
      expect(timeline.speechEndToAsrFinalSource).toBe("server_asr_timing");
      expect(timeline.speechEndToAsrFinalConflictMs).toBe(0);
      expect(timeline.latencyAttributionWarning).toBeNull();
      expect(timeline.asrRequestStartedAt).toBe(940);
      expect(timeline.asrRequestEndedAt).toBe(1_500);
      expect(timeline.asrRequestDurationMs).toBe(560);
      expect(timeline.speechEndToAsrRequestStartMs).toBe(40);
      expect(timeline.asrRequestStartToFinalMs).toBe(560);
      expect(timeline.asrProviderDurationMs).toBe(88);
      expect(timeline.asrRequestTimingStatus).toBe("observed");
      expect(timeline.asrProviderTimingStatus).toBe("observed_provider_infer_ms_only");
      expect(timeline.asrFinalReceivedAt).toBe(1_500);
      expect(timeline.transcriptFinalMergedAt).toBe(1_510);
      expect(timeline.asrFinalMergeSource).toBe("provider_final");
      expect(timeline.finalMergeDurationMs).toBe(10);
      expect(timeline.partialCountAtFinal).toBe(2);
      expect(timeline.partialCount).toBe(2);
      expect(timeline.partialSequencePreview.length).toBeLessThanOrEqual(8);
      expect(timeline.partialSequencePreview.every((p: string) => p.length <= 120)).toBe(true);
      expect(timeline.finalMergeSource).toBe("user_text_fallback");
      expect(timeline.finalMergeChangedText).toBe(true);
      expect(timeline.duplicatePhraseDetected).toBe(true);
      expect(timeline.playbackEndReason).toBe("playback_end_natural");
      expect(typeof timeline.audioArtifactReadyAt).toBe("number");
      expect(typeof timeline.playbackStartedAt).toBe("number");
      expect(typeof timeline.playbackEndedAt).toBe("number");
      expect(json).not.toContain("pcm16Base64");
      expect(json).not.toContain("audioBase64");
      expect(json).not.toContain("rawAudio");
      expect(json).not.toContain("audioBlob");
    });

    it("exports ASR timeout empty-turn evidence without treating it as ordinary empty", () => {
      const api = withLatency();
      const L = api.latency;

      api.onServerMessage({
        type: "event",
        timestamp: 1_000,
        payload: {
          event_name: "speech_started",
          turn_id: "turn-asr-timeout",
          timestamp_ms: 1_000,
          payload: {},
        },
      });
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 11_200,
        payload: {
          turnId: "turn-asr-timeout",
          startedAt: 1_000,
          finishedAt: 11_200,
          transcript: {
            text_final: "",
            text_partial: "",
            asrTiming: {
              speechEndedAt: 11_200,
              asrRequestStartedAt: 9_000,
              asrRequestEndedAt: 11_000,
              asrRequestDurationMs: 2_000,
              asrRequestTimingStatus: "observed",
              asrProviderTimingStatus: "not_observed_provider_black_box",
              asrFinalReceivedAt: null,
              finalMergeSource: "provider_empty_fallback",
              partialCountAtFinal: 0,
              finalTextPreview: "",
              asrErrorClass: "timeout",
              asrAbortDetected: true,
              asrTimeoutDetected: true,
              asrEmptyAfterFailure: true,
            },
          },
          assistantText: "",
          status: "completed",
        },
      });

      const parsed = JSON.parse(L["export"]());
      const timeline = parsed.turnTimelines[0];
      expect(timeline.turnId).toBe("turn-asr-timeout");
      expect(timeline.speechWindowMs).toBe(10_200);
      expect(timeline.partialCount).toBe(0);
      expect(timeline.asrErrorClass).toBe("timeout");
      expect(timeline.asrAttempted).toBe(true);
      expect(timeline.asrRequestStarted).toBe(true);
      expect(timeline.asrRequestCompleted).toBe(true);
      expect(timeline.asrAbortDetected).toBe(true);
      expect(timeline.asrTimeoutDetected).toBe(true);
      expect(timeline.asrEmptyAfterFailure).toBe(true);
      expect(timeline.asrFailureSuppressedAsEmpty).toBe(true);
      expect(timeline.minContentSuppressionReason).toBe("asr_timeout_empty");
      expect(JSON.stringify(timeline)).not.toMatch(/audio_b64|pcm16Base64|audioBase64|rawAudio|audioBlob|provider request|provider body/);
    });

    it("exports post-ASR LLM/TTS/first-audio timing attribution without raw audio", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-post-asr");
      L.bumpCycle();
      L.mark("audio_chunk_first_sent", undefined, 100);
      L.mark("audio_chunk_last_sent", undefined, 900);
      L.mark("asr_final_received", undefined, 1_200);
      L.mark("llm_text_received", undefined, 2_500);
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 2_600,
        payload: {
          turnId: "turn-post-asr",
          startedAt: 100,
          finishedAt: 2_600,
          userText: "我现在测试后 ASR 延迟归因。",
          transcript: {
            text_final: "我现在测试后 ASR 延迟归因。",
            text_partial: "",
            asrTiming: {
              speechEndedAt: 900,
              asrRequestStartedAt: 940,
              asrRequestEndedAt: 1_200,
              asrRequestDurationMs: 260,
              speechEndToAsrRequestStartMs: 40,
              asrRequestStartToFinalMs: 260,
              asrProviderDurationMs: 52,
              asrRequestTimingStatus: "observed",
              asrProviderTimingStatus: "observed_provider_infer_ms_only",
              asrFinalReceivedAt: 1_200,
              transcriptFinalMergedAt: 1_205,
              finalMergeSource: "provider_final",
              finalMergeDurationMs: 5,
              partialCountAtFinal: 1,
              finalTextPreview: "我现在测试后 ASR 延迟归因。",
            },
          },
          assistantText: "我听到了，我们现在把后 ASR 的等待拆开看。",
          status: "completed",
        },
      });
      L.mark("tts_audio_uri_received", undefined, 7_600);
      api.recordPlaybackReady({
        turnId: "turn-post-asr",
        generation: 1,
        audioUri: "/audio/tts-audio/debug/turn-post-asr.wav",
        assistantText: "我听到了，我们现在把后 ASR 的等待拆开看。",
        ttsRequestText: "我听到了，我们现在把后 ASR 的等待拆开看。",
      });
      L.mark("audio_download_start", undefined, 7_620);
      L.mark("audio_download_ready", undefined, 7_740);
      api.armPlayback({ source: "owner_start_mic" });
      const audio = { play: vi.fn(() => Promise.resolve()) };
      return api.attemptAutoplay(audio, {
        turnId: "turn-post-asr",
        generation: 1,
        audioUri: "/audio/tts-audio/debug/turn-post-asr.wav",
        assistantText: "我听到了，我们现在把后 ASR 的等待拆开看。",
        ttsRequestText: "我听到了，我们现在把后 ASR 的等待拆开看。",
      }).then(() => {
        L.mark("playback_start", undefined, 7_900);
        api.recordPlaybackEnd("natural");
        L.mark("playback_end", undefined, 9_500);

        const json = L["export"]();
        const parsed = JSON.parse(json);
        expect(parsed.turnTimelines).toHaveLength(1);
        const timeline = parsed.turnTimelines[0];
        expect(timeline.asrFinalToLlmRequestStartMs).toBe(0);
        expect(timeline.llmRequestStartedAt).toBe(1_200);
        expect(timeline.llmFirstTokenAt).toBeNull();
        expect(timeline.llmCompletedAt).toBe(2_500);
        expect(timeline.llmRequestDurationMs).toBe(1_300);
        expect(timeline.llmTimingStatus).toBe("not_observed_non_streaming");
        expect(timeline.assistantTextReadyAt).toBe(2_500);
        expect(timeline.asrFinalToAssistantTextReadyMs).toBe(1_300);
        expect(timeline.assistantTextPreview.length).toBeLessThanOrEqual(120);
        expect(timeline.ttsRequestStartedAt).toBe(2_500);
        expect(timeline.ttsFirstChunkStartedAt).toBeNull();
        expect(timeline.ttsFirstChunkCompletedAt).toBeNull();
        expect(timeline.ttsCompletedAt).toBe(7_600);
        expect(timeline.ttsRequestDurationMs).toBe(5_100);
        expect(timeline.ttsRequestToFirstChunkMs).toBeNull();
        expect(timeline.ttsFirstChunkToCompleteMs).toBeNull();
        expect(timeline.ttsChunkCount).toBe(1);
        expect(timeline.ttsMergeStartedAt).toBeNull();
        expect(timeline.ttsMergeCompletedAt).toBe(7_600);
        expect(timeline.ttsMergeDurationMs).toBeNull();
        expect(timeline.ttsTimingStatus).toBe("artifact_observed_first_chunk_not_observed");
        expect(timeline.ttsCompleteToArtifactReadyMs).toBe(0);
        expect(timeline.asrFinalToArtifactReadyMs).toBe(6_400);
        expect(timeline.playbackAutoplayAttemptAt).toBeGreaterThanOrEqual(timeline.audioArtifactReadyAt);
        expect(timeline.audioArtifactReadyToPlaybackStartMs).toBeGreaterThanOrEqual(0);
        expect(timeline.asrFinalToPlaybackStartMs).toBeGreaterThanOrEqual(0);
        expect(timeline.playbackEndReason).toBe("playback_end_natural");
        expect(timeline.dominantPostAsrLatencyBucket).toBe("tts_synthesis");
        expect(timeline.postAsrLatencyWarning).toContain("llm_first_token_not_observed");
        expect(timeline.postAsrLatencyWarning).toContain("tts_first_chunk_not_observed");
        expect(json).not.toContain("pcm16Base64");
        expect(json).not.toContain("audioBase64");
        expect(json).not.toContain("rawAudio");
        expect(json).not.toContain("audioBlob");
      });
    });


    it("exports partial post-ASR handoff attribution without inventing missing markers", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-partial-handoff");
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 1_781_361_000_300,
        payload: {
          turnId: "turn-partial-handoff",
          startedAt: 1_781_361_000_100,
          finishedAt: 1_781_361_000_300,
          userText: "部分 marker 测试。",
          transcript: {
            text_final: "部分 marker 测试。",
            text_partial: "",
            responseTiming: {
              version: "server-response-timing-v1",
              transcriptFinalActionReceivedAt: 1_781_361_000_206,
              asrFinalAcceptedAt: 1_781_361_000_207,
              assistantTurnDispatchQueuedAt: 1_781_361_000_208,
              assistantTurnDispatchStartedAt: 1_781_361_000_209,
              postAsrHandoffAttributionStatus: "partial",
              postAsrHandoffAttributionReason: "missing_run_assistant_turn_started",
              postAsrTimingCompleteness: "incomplete",
            },
          },
          assistantText: "",
          status: "failed",
        },
      });

      const json = L["export"]();
      const timeline = JSON.parse(json).turnTimelines[0];
      expect(timeline.transcriptFinalActionReceivedAt).toBe(1_781_361_000_206);
      expect(timeline.asrFinalAcceptedAt).toBe(1_781_361_000_207);
      expect(timeline.assistantTurnDispatchQueuedAt).toBe(1_781_361_000_208);
      expect(timeline.assistantTurnDispatchStartedAt).toBe(1_781_361_000_209);
      expect(timeline.runAssistantTurnStartedAt).toBeNull();
      expect(timeline.postAsrHandoffDurationMs).toBeNull();
      expect(timeline.asrFinalToRunAssistantTurnMs).toBeNull();
      expect(timeline.runAssistantTurnToLlmRequestMs).toBeNull();
      expect(timeline.postAsrHandoffAttributionStatus).toBe("partial");
      expect(timeline.postAsrHandoffAttributionReason).toBe("missing_run_assistant_turn_started");
      expect(timeline.postAsrTimingCompleteness).toBe("incomplete");
      expect(json).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|OPENAI_API_KEY|Bearer|rawPrompt/i);
    });


    it("prefers server LLM/TTS provider timing from turn_finished transcript metadata", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-server-response-timing");
      L.bumpCycle();
      L.mark("audio_chunk_first_sent", undefined, 100);
      L.mark("audio_chunk_last_sent", undefined, 900);
      L.mark("asr_final_received", undefined, 1_200);
      L.mark("llm_text_received", undefined, 2_500);
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 1_781_360_006_300,
        payload: {
          turnId: "turn-server-response-timing",
          startedAt: 1_781_360_000_100,
          finishedAt: 1_781_360_006_300,
          userText: "服务端计时归因测试。",
          transcript: {
            text_final: "服务端计时归因测试。",
            text_partial: "",
            asrTiming: {
              speechEndedAt: 1_781_360_000_900,
              asrRequestStartedAt: 1_781_360_000_940,
              asrRequestEndedAt: 1_781_360_001_200,
              asrRequestDurationMs: 260,
              speechEndToAsrRequestStartMs: 40,
              asrRequestStartToFinalMs: 260,
              asrProviderDurationMs: 52,
              asrRequestTimingStatus: "observed",
              asrProviderTimingStatus: "observed_provider_infer_ms_only",
              asrFinalReceivedAt: 1_781_360_001_200,
              transcriptFinalMergedAt: 1_781_360_001_205,
              finalMergeSource: "provider_final",
              finalMergeDurationMs: 5,
              partialCountAtFinal: 1,
              finalTextPreview: "服务端计时归因测试。",
            },
            responseTiming: {
              version: "server-response-timing-v1",
              transcriptFinalActionReceivedAt: 1_781_360_001_206,
              asrFinalAcceptedAt: 1_781_360_001_207,
              assistantTurnDispatchQueuedAt: 1_781_360_001_208,
              assistantTurnDispatchStartedAt: 1_781_360_001_209,
              runAssistantTurnStartedAt: 1_781_360_001_210,
              llmRequestStartedAt: 1_781_360_001_250,
              llmFirstTokenAt: 1_781_360_001_420,
              llmRequestEndedAt: 1_781_360_002_200,
              llmRequestDurationMs: 950,
              llmStartToFirstTokenMs: 170,
              llmFirstTokenToCompleteMs: 780,
              llmTimingStatus: "observed",
              assistantTextReadyAt: 1_781_360_002_200,
              assistantTextLength: 16,
              assistantTextPreview: "好的，我会拆开看。",
              asrFinalToLlmRequestStartMs: 50,
              postAsrHandoffDurationMs: 43,
              asrFinalToRunAssistantTurnMs: 3,
              runAssistantTurnToLlmRequestMs: 40,
              postAsrHandoffAttributionStatus: "complete",
              postAsrHandoffAttributionReason: "all_markers_present",
              asrFinalToAssistantTextReadyMs: 1000,
              ttsRequestStartedAt: 1_781_360_002_320,
              ttsProvider: "cosyvoice3-opc-a2-v1",
              ttsVoice: "default",
              ttsFormat: "audio/wav",
              ttsInputCharLength: 84,
              ttsInputPreview: "好的，我会拆开看。",
              ttsChunkingStartedAt: 1_781_360_002_321,
              ttsChunkingCompletedAt: 1_781_360_002_322,
              ttsChunkCharLengths: [30, 28, 26],
              ttsChunkingStrategy: "punctuation_aware",
              ttsFirstChunkTextPreview: "第一段。",
              ttsLongestChunkCharLength: 30,
              ttsFirstChunkStartedAt: 1_781_360_006_100,
              ttsFirstChunkCompletedAt: 1_781_360_006_100,
              ttsRequestEndedAt: 1_781_360_006_300,
              ttsRequestDurationMs: 3980,
              llmCompleteToTtsRequestStartMs: 120,
              ttsRequestToFirstChunkMs: 3780,
              ttsRequestToFirstChunkStartMs: 20,
              ttsRequestToFirstChunkCompleteMs: 1320,
              ttsFirstChunkDurationMs: 1300,
              ttsFirstChunkToCompleteMs: 200,
              ttsChunkCount: 4,
              ttsChunkDurationsMs: { count: 4, p50: 920, max: 1300 },
              ttsChunkDurationP50Ms: 920,
              ttsChunkDurationP95Ms: 1300,
              ttsChunkDurationMaxMs: 1300,
              ttsSlowestChunkIndex: 1,
              ttsSlowestChunkDurationMs: 1300,
              ttsSlowestChunkCharLength: 30,
              ttsMergeStartedAt: 1_781_360_006_000,
              ttsMergeCompletedAt: 1_781_360_006_050,
              ttsMergeDurationMs: 50,
              ttsArtifactWriteStartedAt: 1_781_360_006_050,
              ttsArtifactWriteCompletedAt: 1_781_360_006_100,
              ttsArtifactWriteDurationMs: 50,
              ttsCompletedAt: 1_781_360_006_300,
              audioArtifactReadyAt: 1_781_360_006_100,
              ttsCompleteToArtifactReadyMs: 0,
              ttsRequestToArtifactReadyMs: 3780,
              ttsFirstChunkCompleteToArtifactReadyMs: 2480,
              dominantTtsLatencyBucket: "artifact_after_completion_architecture",
              ttsLatencyWarning: "artifact_after_completion_path",
              ttsFirstAudioAvailableDuringSynthesis: false,
              asrFinalToArtifactReadyMs: 4900,
              ttsTimingStatus: "observed",
              dominantPostAsrLatencyBucket: "tts_synthesis",
              dominantPostAsrLatencyMs: 3980,
              llmProvider: "real-openai-v1",
              llmModel: "gpt-4o-mini",
              llmRoute: "primary_dialogue",
              llmMaxOutputTokens: 512,
              llmFinishReason: "length",
              llmStopReason: null,
              llmStopSequence: null,
              llmUsageInputTokens: 41,
              llmUsageOutputTokens: 512,
              llmUsageTotalTokens: 553,
              llmUsageStatus: "observed",
              llmOutputCharLength: 37,
              llmOutputPreview: "好的，我会拆开看。- 播放缓冲:",
              llmOutputEndingPreview: "- 播放缓冲:",
              llmOutputLooksTruncated: true,
              llmOutputTruncationReason: "finish_reason_length",
              assistantTextCharLength: 37,
              ttsRequestTextCharLength: 37,
              assistantTextEqualsTtsRequestText: true,
              ttsRequestTextPreview: "好的，我会拆开看。- 播放缓冲:",
              llmToTtsTextChanged: false,
              llmToTtsTextChangeReason: "none",
              memoryWriteAttempted: true,
              memoryWriteSucceeded: true,
              memoryWriteStatus: "observed",
              memoryWriteTypes: ["working"],
              memoryWriteCount: 1,
              memoryRetrieveAttempted: true,
              memoryRetrieveStartedAt: 1_781_360_001_210,
              memoryRetrieveCompletedAt: 1_781_360_001_230,
              memoryRetrieveDurationMs: 20,
              memoryRetrieveStatus: "observed",
              memoryRetrievedRecentTurnCount: 1,
              memoryRetrievedEpisodicCount: 1,
              memoryRetrievedProfileFactCount: 1,
              memoryHandoffSummaryPresent: true,
              memoryContextBuilt: true,
              memoryContextCharLength: 58,
              memoryContextRecentTurnsCount: 1,
              memoryContextEpisodicRecallsCount: 1,
              memoryContextProfileFactsCount: 1,
              memoryContextHandoffSummaryPresent: true,
              memoryTopPreview: "用户喜欢安静、慢一点的测试节奏。",
              providerReceivedMemoryContext: true,
              providerMemoryContextCharLength: 58,
              providerMemoryContextUsedInPrompt: true,
              providerMemoryInjectionStatus: "injected",
              providerMemoryInjectionReason: "memory_prompt_injection_enabled",
              memoryPromptInjectionEnabled: true,
              memoryContextProvided: true,
              memoryPromptInjectionStatus: "injected",
              memoryPromptInjectionReason: "memory_prompt_injection_enabled",
              memoryPromptSectionCount: 2,
              memoryPromptCharLength: 188,
              memoryPromptFingerprint: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
              memoryPromptSourceCounts: {
                recentTurns: 1,
                episodicRecalls: 1,
                profileFacts: 0,
                handoffSummary: 0,
              },
              memoryPromptTruncated: false,
              memoryPromptMaxChars: 1200,
              postAsrTimingCompleteness: "complete",
              longFormNarrativeHandoffEvalEnabled: true,
              longFormNarrativeHandoffPolicyStatus: "warning",
              longFormNarrativeHandoffMode: "story",
              longFormNarrativeHandoffPolicyVersion: "dec-153-v0",
              storyConversationalHandoffPresent: false,
              longFormRelationalReentryPresent: false,
              endingReturnsToUser: false,
              genericAssistantEndingDetected: false,
              articleLikeStructureDetected: false,
              taskCompletionEndingDetected: true,
              ownerUxFeelsLikeReadingRisk: true,
              ownerUxFeelsConversationalSignal: false,
              maxContinuousMonologueSentenceCount: 6,
              speakableSentenceLengthP95: 42,
              longFormNarrativeHandoffShapingEnabled: true,
              longFormNarrativeHandoffShapingCandidatePresent: true,
              longFormNarrativeHandoffShapingMode: "story",
              longFormNarrativeHandoffShapingReason: "policy_warning_candidate",
              longFormNarrativeHandoffOriginalTextHash: "b".repeat(64),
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
            },
          },
          assistantText: "好的，我会拆开看。",
          status: "completed",
        },
      });
      api.recordPlaybackReady({
        turnId: "turn-server-response-timing",
        generation: 1,
        audioUri: "/audio/tts-audio/debug/turn-server-response-timing.wav",
        assistantText: "好的，我会拆开看。",
      });
      L.mark("audio_download_ready", undefined, 6_120);
      L.mark("playback_start", undefined, 6_220);
      api.recordPlaybackEnd("natural");

      const json = L["export"]();
      const timeline = JSON.parse(json).turnTimelines[0];
      expect(timeline.llmRequestStartedAt).toBe(1_781_360_001_250);
      expect(timeline.llmFirstTokenAt).toBe(1_781_360_001_420);
      expect(timeline.llmCompletedAt).toBe(1_781_360_002_200);
      expect(timeline.llmTimingStatus).toBe("observed");
      expect(timeline.llmRequestDurationMs).toBe(950);
      expect(timeline.transcriptFinalActionReceivedAt).toBe(1_781_360_001_206);
      expect(timeline.asrFinalAcceptedAt).toBe(1_781_360_001_207);
      expect(timeline.assistantTurnDispatchQueuedAt).toBe(1_781_360_001_208);
      expect(timeline.assistantTurnDispatchStartedAt).toBe(1_781_360_001_209);
      expect(timeline.runAssistantTurnStartedAt).toBe(1_781_360_001_210);
      expect(timeline.asrFinalToLlmRequestStartMs).toBe(50);
      expect(timeline.postAsrHandoffDurationMs).toBe(43);
      expect(timeline.asrFinalToRunAssistantTurnMs).toBe(3);
      expect(timeline.runAssistantTurnToLlmRequestMs).toBe(40);
      expect(timeline.postAsrHandoffAttributionStatus).toBe("complete");
      expect(timeline.postAsrHandoffAttributionReason).toBe("all_markers_present");
      expect(timeline.asrFinalToAssistantTextReadyMs).toBe(1000);
      expect(timeline.ttsRequestStartedAt).toBe(1_781_360_002_320);
      expect(timeline.ttsProvider).toBe("cosyvoice3-opc-a2-v1");
      expect(timeline.ttsVoice).toBe("default");
      expect(timeline.ttsFormat).toBe("audio/wav");
      expect(timeline.ttsInputCharLength).toBe(84);
      expect(timeline.ttsInputPreview).toBe("好的，我会拆开看。");
      expect(timeline.ttsChunkingStartedAt).toBe(1_781_360_002_321);
      expect(timeline.ttsChunkingCompletedAt).toBe(1_781_360_002_322);
      expect(timeline.ttsChunkCharLengths).toEqual([30, 28, 26]);
      expect(timeline.ttsChunkingStrategy).toBe("punctuation_aware");
      expect(timeline.ttsFirstChunkTextPreview).toBe("第一段。");
      expect(timeline.ttsLongestChunkCharLength).toBe(30);
      expect(timeline.ttsFirstChunkStartedAt).toBe(1_781_360_006_100);
      expect(timeline.ttsFirstChunkCompletedAt).toBe(1_781_360_006_100);
      expect(timeline.ttsCompletedAt).toBe(1_781_360_006_300);
      expect(timeline.ttsRequestDurationMs).toBe(3980);
      expect(timeline.llmCompleteToTtsRequestStartMs).toBe(120);
      expect(timeline.ttsRequestToFirstChunkMs).toBe(3780);
      expect(timeline.ttsRequestToFirstChunkStartMs).toBe(20);
      expect(timeline.ttsRequestToFirstChunkCompleteMs).toBe(1320);
      expect(timeline.ttsFirstChunkDurationMs).toBe(1300);
      expect(timeline.ttsChunkCount).toBe(4);
      expect(timeline.ttsChunkDurationsMs).toEqual({ count: 4, p50: 920, max: 1300 });
      expect(timeline.ttsChunkDurationP50Ms).toBe(920);
      expect(timeline.ttsChunkDurationP95Ms).toBe(1300);
      expect(timeline.ttsChunkDurationMaxMs).toBe(1300);
      expect(timeline.ttsSlowestChunkIndex).toBe(1);
      expect(timeline.ttsSlowestChunkDurationMs).toBe(1300);
      expect(timeline.ttsSlowestChunkCharLength).toBe(30);
      expect(timeline.ttsMergeDurationMs).toBe(50);
      expect(timeline.ttsArtifactWriteStartedAt).toBe(1_781_360_006_050);
      expect(timeline.ttsArtifactWriteCompletedAt).toBe(1_781_360_006_100);
      expect(timeline.ttsArtifactWriteDurationMs).toBe(50);
      expect(timeline.serverAudioArtifactReadyAt).toBe(1_781_360_006_100);
      expect(timeline.ttsRequestToArtifactReadyMs).toBe(3780);
      expect(timeline.ttsFirstChunkCompleteToArtifactReadyMs).toBe(2480);
      expect(timeline.dominantTtsLatencyBucket).toBe("artifact_after_completion_architecture");
      expect(timeline.ttsLatencyWarning).toBe("artifact_after_completion_path");
      expect(timeline.ttsFirstAudioAvailableDuringSynthesis).toBe(false);
      expect(timeline.asrFinalToArtifactReadyMs).toBe(4900);
      expect(timeline.ttsTimingStatus).toBe("observed");
      expect(timeline.dominantPostAsrLatencyBucket).toBe("tts_synthesis");
      expect(timeline.dominantPostAsrLatencyMs).toBe(3980);
      expect(timeline.postAsrTimingCompleteness).toBe("complete");
      expect(timeline.longFormNarrativeHandoffEvalEnabled).toBe(true);
      expect(timeline.longFormNarrativeHandoffPolicyStatus).toBe("warning");
      expect(timeline.longFormNarrativeHandoffMode).toBe("story");
      expect(timeline.longFormNarrativeHandoffPolicyVersion).toBe("dec-153-v0");
      expect(timeline.taskCompletionEndingDetected).toBe(true);
      expect(timeline.ownerUxFeelsLikeReadingRisk).toBe(true);
      expect(timeline.maxContinuousMonologueSentenceCount).toBe(6);
      expect(timeline.speakableSentenceLengthP95).toBe(42);
      expect(timeline.longFormNarrativeHandoffShapingEnabled).toBe(true);
      expect(timeline.longFormNarrativeHandoffShapingCandidatePresent).toBe(true);
      expect(timeline.longFormNarrativeHandoffShapingMode).toBe("story");
      expect(timeline.longFormNarrativeHandoffShapingReason).toBe("policy_warning_candidate");
      expect(timeline.longFormNarrativeHandoffOriginalTextHash).toBe("b".repeat(64));
      expect(timeline.longFormNarrativeHandoffProposedEndingKind).toBe("narrative_pause_and_choice");
      expect(timeline.longFormNarrativeHandoffProposedAction).toBe("soften_task_completion_ending");
      expect(timeline.longFormNarrativeHandoffCandidateTone).toBe("warm");
      expect(timeline.longFormNarrativeHandoffCandidateRisk).toBe("low");
      expect(timeline.longFormNarrativeHandoffWouldRewrite).toBe(true);
      expect(timeline.longFormNarrativeHandoffRewriteApplied).toBe(false);
      expect(timeline.longFormNarrativeDebugReviewEnabled).toBe(true);
      expect(timeline.longFormNarrativeDebugReviewCandidatePresent).toBe(true);
      expect(timeline.longFormNarrativeDebugReviewPreviewOnly).toBe(true);
      expect(timeline.longFormNarrativeDebugReviewSource).toBe("debug_console_only_review_smoke");
      expect(timeline.longFormNarrativeDebugReviewOriginalHash).toBe("c".repeat(64));
      expect(timeline.longFormNarrativeDebugReviewCandidateHash).toBe("d".repeat(64));
      expect(timeline.longFormNarrativeDebugReviewCandidateTextPreview).toContain("故事停在这个画面上");
      expect(timeline.longFormNarrativeDebugReviewReason).toBe("debug_console_only_review_smoke:soften_task_completion_ending:narrative_pause_and_choice");
      expect(timeline.longFormNarrativeDebugReviewAntiRepetitionRisk).toBe("low");
      expect(timeline.longFormNarrativeDebugReviewGuardBlocked).toBe(false);
      expect(timeline.longFormNarrativeDebugReviewOwnerDecision).toBe("pending");
      expect(timeline.longFormNarrativeDebugReviewWouldApply).toBe(false);
      expect(timeline.longFormNarrativeDebugReviewApplied).toBe(false);
      expect(timeline.longFormNarrativeDebugReviewRewriteApplied).toBe(false);
      expect(timeline.longFormNarrativeDebugReviewRewriteApplyEnabled).toBe(false);
      expect(timeline.longFormNarrativeDebugReviewSpeakableRewriteEnabled).toBe(false);
      expect(timeline.longFormNarrativeDebugReviewTtsRewriteEnabled).toBe(false);
      expect(timeline.longFormNarrativeHandoffWarnings).toEqual([
        "STORY_CONVERSATIONAL_HANDOFF_MISSING",
        "LONG_FORM_RELATIONAL_REENTRY_MISSING",
        "TASK_COMPLETION_ENDING_DETECTED",
      ]);
      expect(timeline.llmProvider).toBe("real-openai-v1");
      expect(timeline.llmModel).toBe("gpt-4o-mini");
      expect(timeline.llmRoute).toBe("primary_dialogue");
      expect(timeline.llmMaxOutputTokens).toBe(512);
      expect(timeline.llmFinishReason).toBe("length");
      expect(Object.prototype.hasOwnProperty.call(timeline, "llmStopReason")).toBe(true);
      expect(timeline.llmStopReason).toBeNull();
      expect(Object.prototype.hasOwnProperty.call(timeline, "llmStopSequence")).toBe(true);
      expect(timeline.llmStopSequence).toBeNull();
      expect(timeline.llmUsageInputTokens).toBe(41);
      expect(timeline.llmUsageOutputTokens).toBe(512);
      expect(timeline.llmUsageTotalTokens).toBe(553);
      expect(timeline.llmUsageStatus).toBe("observed");
      expect(timeline.llmOutputCharLength).toBe(37);
      expect(timeline.llmOutputPreview).toBe("好的，我会拆开看。- 播放缓冲:");
      expect(timeline.llmOutputEndingPreview).toBe("- 播放缓冲:");
      expect(timeline.llmOutputLooksTruncated).toBe(true);
      expect(timeline.llmOutputTruncationReason).toBe("finish_reason_length");
      expect(timeline.assistantTextCharLength).toBe(37);
      expect(timeline.ttsRequestTextCharLength).toBe(37);
      expect(timeline.assistantTextEqualsTtsRequestText).toBe(true);
      expect(timeline.ttsRequestTextPreview).toBe("好的，我会拆开看。- 播放缓冲:");
      expect(timeline.llmToTtsTextChanged).toBe(false);
      expect(timeline.llmToTtsTextChangeReason).toBe("none");
      expect(timeline.memoryWriteAttempted).toBe(true);
      expect(timeline.memoryWriteSucceeded).toBe(true);
      expect(timeline.memoryWriteTypes).toEqual(["working"]);
      expect(timeline.memoryRetrieveStatus).toBe("observed");
      expect(timeline.memoryRetrieveDurationMs).toBe(20);
      expect(timeline.memoryContextBuilt).toBe(true);
      expect(timeline.memoryContextCharLength).toBe(58);
      expect(timeline.memoryContextRecentTurnsCount).toBe(1);
      expect(timeline.memoryTopPreview).toBe("用户喜欢安静、慢一点的测试节奏。");
      expect(timeline.providerReceivedMemoryContext).toBe(true);
      expect(timeline.providerMemoryContextUsedInPrompt).toBe(true);
      expect(timeline.providerMemoryInjectionStatus).toBe("injected");
      expect(timeline.providerMemoryInjectionReason).toBe("memory_prompt_injection_enabled");
      expect(timeline.memoryPromptInjectionEnabled).toBe(true);
      expect(timeline.memoryContextProvided).toBe(true);
      expect(timeline.memoryPromptInjectionStatus).toBe("injected");
      expect(timeline.memoryPromptInjectionReason).toBe("memory_prompt_injection_enabled");
      expect(timeline.memoryPromptSectionCount).toBe(2);
      expect(timeline.memoryPromptCharLength).toBe(188);
      expect(timeline.memoryPromptFingerprint).toBe("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
      expect(timeline.memoryPromptSourceCounts).toEqual({ recentTurns: 1, episodicRecalls: 1, profileFacts: 0, handoffSummary: 0 });
      expect(timeline.memoryPromptTruncated).toBe(false);
      expect(timeline.memoryPromptMaxChars).toBe(1200);
      expect(timeline.evidenceStatus).toBe("server_response_timing_with_client_playback");
      expect(json).not.toContain("OPENAI_API_KEY");
      expect(json).not.toContain("OPENAI_BASE_URL");
      expect(json).not.toContain("rawPrompt");
      expect(json).not.toContain("pcm16Base64");
      expect(json).not.toContain("audioBase64");
      expect(json).not.toContain("rawAudio");
      expect(json).not.toContain("rawMemory");
      expect(json).not.toContain("messages");
      expect(json).not.toContain("providerRequestBody");
      expect(json).not.toContain("audioBlob");
    });

    it("joins post-ASR artifact marks that land in the next cycle under the same generation", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-cross-cycle");
      L.bumpCycle();
      L.mark("audio_chunk_last_sent", undefined, 900);
      L.mark("asr_final_received", undefined, 1_200);
      L.mark("llm_text_received", undefined, 2_500);
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 2_600,
        payload: {
          turnId: "turn-cross-cycle",
          startedAt: 100,
          finishedAt: 2_600,
          userText: "跨 cycle 归因测试。",
          transcript: {
            text_final: "跨 cycle 归因测试。",
            asrTiming: {
              speechEndedAt: 900,
              asrRequestStartedAt: 950,
              asrRequestEndedAt: 1_200,
              asrRequestDurationMs: 250,
              speechEndToAsrRequestStartMs: 50,
              asrRequestStartToFinalMs: 250,
              asrProviderDurationMs: 50,
              asrRequestTimingStatus: "observed",
              asrProviderTimingStatus: "observed_provider_infer_ms_only",
              asrFinalReceivedAt: 1_200,
              transcriptFinalMergedAt: 1_205,
              finalMergeSource: "provider_final",
              finalMergeDurationMs: 5,
              partialCountAtFinal: 1,
            },
          },
          assistantText: "好的。",
          status: "completed",
        },
      });
      L.bumpCycle();
      L.mark("audio_chunk_first_sent", undefined, 2_650);
      L.mark("tts_audio_uri_received", undefined, 7_600);
      api.recordPlaybackReady({
        turnId: "turn-cross-cycle",
        generation: 1,
        audioUri: "/audio/tts-audio/debug/turn-cross-cycle.wav",
        assistantText: "好的。",
      });
      L.mark("audio_download_ready", undefined, 7_620);
      L.mark("playback_start", undefined, 7_900);

      const timeline = JSON.parse(L["export"]()).turnTimelines[0];
      expect(timeline.llmRequestDurationMs).toBe(1_300);
      expect(timeline.ttsRequestDurationMs).toBe(5_100);
      expect(timeline.asrFinalToArtifactReadyMs).toBe(6_400);
      expect(timeline.asrFinalToPlaybackStartMs).toBe(6_700);
      expect(timeline.dominantPostAsrLatencyBucket).toBe("tts_synthesis");
    });

    it("does not mix server wall-clock ASR timing with browser performance marks for post-ASR durations", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-mixed-clock");
      L.bumpCycle();
      L.mark("audio_chunk_last_sent", undefined, 100);
      L.mark("asr_final_received", undefined, 1_000);
      L.mark("llm_text_received", undefined, 2_400);
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 1_781_360_000_600,
        payload: {
          turnId: "turn-mixed-clock",
          startedAt: 1_781_359_999_000,
          finishedAt: 1_781_360_000_600,
          userText: "混合时间轴测试。",
          transcript: {
            text_final: "混合时间轴测试。",
            asrTiming: {
              speechEndedAt: 1_781_360_000_000,
              asrRequestStartedAt: 1_781_360_000_050,
              asrRequestEndedAt: 1_781_360_000_500,
              asrRequestDurationMs: 450,
              speechEndToAsrRequestStartMs: 50,
              asrRequestStartToFinalMs: 450,
              asrProviderDurationMs: 55,
              asrRequestTimingStatus: "observed",
              asrProviderTimingStatus: "observed_provider_infer_ms_only",
              asrFinalReceivedAt: 1_781_360_000_500,
              transcriptFinalMergedAt: 1_781_360_000_505,
              finalMergeSource: "provider_final",
              finalMergeDurationMs: 5,
              partialCountAtFinal: 1,
            },
          },
          assistantText: "好的。",
          status: "completed",
        },
      });
      L.mark("tts_audio_uri_received", undefined, 6_900);
      api.recordPlaybackReady({
        turnId: "turn-mixed-clock",
        generation: 1,
        audioUri: "/audio/tts-audio/debug/turn-mixed-clock.wav",
        assistantText: "好的。",
      });
      L.mark("playback_start", undefined, 7_100);

      const timeline = JSON.parse(L["export"]()).turnTimelines[0];
      expect(timeline.speechEndToAsrFinalMs).toBe(500);
      expect(timeline.asrFinalToAssistantTextReadyMs).toBe(1_400);
      expect(timeline.ttsRequestDurationMs).toBe(4_500);
      expect(timeline.asrFinalToArtifactReadyMs).toBe(5_900);
      expect(timeline.asrFinalToPlaybackStartMs).toBe(6_100);
      expect(timeline.ttsRequestDurationMs).toBeLessThan(60_000);
      expect(timeline.asrFinalToArtifactReadyMs).toBeLessThan(60_000);
    });

    it("prefers server ASR timing when client speech-end markers conflict", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-conflict");
      L.bumpCycle();
      L.mark("audio_chunk_first_sent", undefined, 0);
      L.mark("audio_chunk_last_sent", undefined, 100);
      L.mark("asr_final_received", undefined, 10_100);
      api.onServerMessage({
        type: "debug_snapshot",
        timestamp: 150,
        payload: {
          session: {
            turns: [{
              id: "turn-conflict",
              generation: 1,
              startedAt: 0,
              transcript: { text_partial: "我现在说一个短句。" },
              status: "listening",
            }],
          },
        },
      });
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 700,
        payload: {
          turnId: "turn-conflict",
          startedAt: 0,
          finishedAt: 700,
          userText: "我现在说一个短句。",
          transcript: {
            text_final: "我现在说一个短句。",
            text_partial: "",
            asrTiming: {
              speechEndedAt: 100,
              asrRequestStartedAt: 120,
              asrRequestEndedAt: 650,
              asrRequestDurationMs: 530,
              speechEndToAsrRequestStartMs: 20,
              asrRequestStartToFinalMs: 530,
              asrProviderDurationMs: 44,
              asrRequestTimingStatus: "observed",
              asrProviderTimingStatus: "observed_provider_infer_ms_only",
              asrFinalReceivedAt: 650,
              transcriptFinalMergedAt: 650,
              finalMergeSource: "provider_final",
              finalMergeDurationMs: 0,
              partialCountAtFinal: 1,
              finalTextPreview: "我现在说一个短句。",
            },
          },
          assistantText: "我听到了。",
          status: "completed",
        },
      });

      const parsed = JSON.parse(L["export"]());
      expect(parsed.turnTimelines).toHaveLength(1);
      const timeline = parsed.turnTimelines[0];
      expect(timeline.clientSpeechEndToAsrFinalMs).toBe(10_000);
      expect(timeline.serverSpeechEndToAsrFinalMs).toBe(550);
      expect(timeline.speechEndToAsrFinalMs).toBe(550);
      expect(timeline.speechEndToAsrFinalSource).toBe("server_asr_timing");
      expect(timeline.speechEndToAsrFinalConflictMs).toBe(9_450);
      expect(timeline.latencyAttributionWarning).toBe("client_server_speech_end_conflict");
    });

    it("records first-utterance min-content suppression reason in the turn timeline", () => {
      const api = withLatency();
      const L = api.latency;
      api.recordDebugEvent("mic_start_request", { constraints: { audio: { echoCancellation: true } } });
      api.recordDebugEvent("capture_session_start", { captureSessionId: "ptt-first" });
      api.recordDebugEvent("mic_start", { effectiveConstraints: { sampleRate: 48000 }, mode: "continuous" });
      api.registerVoiceTurn("turn-empty");
      api.onServerMessage({
        type: "event",
        timestamp: 1_100,
        payload: {
          event_name: "speech_started",
          turn_id: "turn-empty",
          timestamp_ms: 1_100,
        },
      });
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 1_900,
        payload: {
          turnId: "turn-empty",
          startedAt: 1_000,
          finishedAt: 1_900,
          transcript: {
            text_final: "",
            text_partial: "",
            asrTiming: {
              speechEndedAt: 1_880,
              asrRequestStartedAt: null,
              asrRequestEndedAt: null,
              asrRequestDurationMs: null,
              speechEndToAsrRequestStartMs: null,
              asrRequestStartToFinalMs: null,
              asrProviderDurationMs: null,
              asrRequestTimingStatus: "not_available_no_audio",
              asrProviderTimingStatus: "not_available_no_audio",
              asrFinalReceivedAt: null,
              transcriptFinalMergedAt: null,
              finalMergeSource: "not_available_no_audio",
              finalMergeDurationMs: null,
              partialCountAtFinal: 0,
              finalTextPreview: "",
            },
          },
          status: "completed",
        },
      });
      api.recordDebugEvent("min_content_suppressed", { turnId: "turn-empty", generation: 1, reason: "empty", length: 0 });

      const json = L["export"]();
      const parsed = JSON.parse(json);
      expect(parsed.turnTimelines).toHaveLength(1);
      const timeline = parsed.turnTimelines[0];
      expect(timeline.turnId).toBe("turn-empty");
      expect(timeline.minContentSuppressed).toBe(true);
      expect(timeline.minContentSuppressionReason).toBe("empty");
      expect(timeline.minContentLength).toBe(0);
      expect(timeline.asrRequestTimingStatus).toBe("not_available_no_audio");
      expect(timeline.asrProviderTimingStatus).toBe("not_available_no_audio");
      expect(timeline.asrFinalMergeSource).toBe("not_available_no_audio");
      expect(typeof timeline.micStartedAt).toBe("number");
      expect(typeof timeline.micReadyToSpeechStartMs).toBe("number");
      expect(json).not.toContain("pcm16Base64");
      expect(json).not.toContain("audioBase64");
      expect(json).not.toContain("rawAudio");
      expect(json).not.toContain("audioBlob");
    });

    it("exports bounded early TTS truth receipt and continuation handoff evidence from server response timing", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-early-truth");
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 1_781_361_010_000,
        payload: {
          turnId: "turn-early-truth",
          startedAt: 1_781_361_000_000,
          finishedAt: 1_781_361_010_000,
          transcript: {
            text_final: "早播 truth 证据测试。",
            text_partial: "",
            responseTiming: {
              version: "server-response-timing-v1",
              earlyTtsSegmentId: "turn-early-truth:early:0",
              earlyTtsServerCompleted: true,
              earlyTtsChunkEmitted: true,
              earlyTtsPlaybackTruthStatus: "playback_ended",
              earlyTtsPlaybackStartedAt: 1_781_361_002_000,
              earlyTtsPlaybackEndedAt: 1_781_361_003_000,
              earlyTtsPlaybackTruthReceived: true,
              earlyTtsPlaybackTruthMatched: true,
              earlyTtsPlaybackTruthServerReceived: true,
              earlyTtsPlaybackTruthServerMatched: true,
              earlyTtsPlaybackTruthWaitMs: 27,
              earlyTtsPlaybackTruthWaitResult: "matched",
              earlyTtsPlaybackTruthKey: "debug-session::early-tts-truth::turn-early-truth:early:0",
              finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
              finalTtsReconciliationReason: "early_tts_playback_truth_confirmed",
              finalTtsContinuationHandoffDecision: "prefix_removed_from_final_tts",
              finalTtsContinuationHandoffReason: "early_tts_playback_truth_confirmed",
              finalTtsPrefixRemovalAllowed: true,
              finalTtsPrefixRemovalApplied: true,
              finalTtsPrefixRemovalReason: "early_tts_playback_truth_confirmed",
              finalTtsDuplicateType: "exact_prefix",
              finalTtsContinuationMode: "continuation_only",
              finalTtsContinuationTextGenerated: true,
              finalTtsSkippedBecauseEarlyCoveredFullFinal: false,
              earlyTtsPlaybackEndToFinalTtsRequestStartMs: 412,
              earlyTtsPlayedTextCharLength: 8,
              earlyTtsPlayedTextLengthClass: "short",
              finalTtsPreReconciliationTextCharLength: 24,
              finalTtsPostReconciliationTextCharLength: 16,
              finalTtsRequestTextLengthClass: "short",
              finalTtsPrefixDuplicateRisk: false,
            },
          },
          assistantText: "后续继续。",
          status: "completed",
        },
      });

      const timeline = JSON.parse(L["export"]()).turnTimelines[0];
      expect(timeline).toMatchObject({
        earlyTtsSegmentId: "turn-early-truth:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_ended",
        earlyTtsPlaybackTruthServerReceived: true,
        earlyTtsPlaybackTruthServerMatched: true,
        earlyTtsPlaybackTruthWaitResult: "matched",
        earlyTtsPlaybackTruthWaitMs: 27,
        finalTtsContinuationHandoffDecision: "prefix_removed_from_final_tts",
        finalTtsContinuationMode: "continuation_only",
        finalTtsContinuationTextGenerated: true,
        finalTtsSkippedBecauseEarlyCoveredFullFinal: false,
      });
      expect(timeline.earlyTtsPlaybackTruthKey).toContain("::early-tts-truth::turn-early-truth:early:0");
      expect(JSON.stringify(timeline)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|rawPrompt|providerRequestBody/i);
    });

    it("exports absent early TTS server truth booleans as null instead of false", () => {
      const api = withLatency();
      const L = api.latency;
      api.registerVoiceTurn("turn-early-truth-absent");
      api.onServerMessage({
        type: "turn_finished",
        timestamp: 1_781_361_010_000,
        payload: {
          turnId: "turn-early-truth-absent",
          startedAt: 1_781_361_000_000,
          finishedAt: 1_781_361_010_000,
          transcript: {
            text_final: "早播 truth 缺省字段测试。",
            text_partial: "",
            responseTiming: {
              version: "server-response-timing-v1",
              earlyTtsSegmentId: "turn-early-truth-absent:early:0",
              earlyTtsServerCompleted: true,
              earlyTtsChunkEmitted: true,
              earlyTtsPlaybackTruthStatus: "playback_ended",
            },
          },
          assistantText: "后续继续。",
          status: "completed",
        },
      });

      const timeline = JSON.parse(L["export"]()).turnTimelines[0];
      expect(timeline).toMatchObject({
        earlyTtsSegmentId: "turn-early-truth-absent:early:0",
        earlyTtsServerCompleted: true,
        earlyTtsChunkEmitted: true,
        earlyTtsPlaybackTruthStatus: "playback_ended",
        earlyTtsPlaybackTruthReceived: null,
        earlyTtsPlaybackTruthMatched: null,
        earlyTtsPlaybackTruthServerReceived: null,
        earlyTtsPlaybackTruthServerMatched: null,
      });
    });

    it("reset clears marks and the cycle counter", () => {
      const api = withLatency();
      const L = api.latency;
      L.bumpCycle();
      L.mark("asr_final_received", undefined, 5);
      L.reset();
      expect(L.getCycle()).toBe(0);
      expect(L.getMarks().length).toBe(0);
    });
  });

  describe("debug.html wiring (D + latency)", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    it("starts a fresh latency cycle on the first frame of a new utterance", () => {
      expect(body).toContain("LL.bumpCycle()");
    });
    it("resets the per-turn last-sent timestamp after consuming it", () => {
      expect(body).toContain("ownerVoiceTurn.lastSentT = null;");
    });
    it("keeps natural vs interrupt playback-end reasons wired", () => {
      expect(body).toContain('onPlaybackEnd("natural")');
      expect(body).toContain('onPlaybackEnd(isAtNaturalEnd() ? "natural" : "owner_live_barge_in")');
    });
  });

  describe("governance (D): production / micro-response stay blocked", () => {
    it("does not enable production or micro-response playback", () => {
      const api = loadModule("?ownerContinuousVoiceV0=1");
      expect(api.productionPlaybackEnabled).toBe(false);
      expect((api as any).enableMicroResponsePlayback).toBeUndefined();
      expect((api as any).microResponsePlaybackEnabled).toBeUndefined();
    });
  });
});

describe("WP-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE-IMPLEMENT (Docs/194)", () => {
  const BASE_SEARCH = "?liveMicPttBaselineV0=1";
  function baselineWin() {
    return { location: { search: BASE_SEARCH }, URLSearchParams };
  }
  function streamWithRate(sampleRate = 48000) {
    const track = {
      stop: vi.fn(),
      getSettings: () => ({ echoCancellation: true, noiseSuppression: true, autoGainControl: true, sampleRate }),
    };
    return { getAudioTracks: () => [track], getTracks: () => [track], _track: track };
  }
  function loud(frames: number, fill = 0.4) {
    const a = new Float32Array(480 * frames);
    a.fill(fill);
    return a;
  }

  describe("gate (separate, default OFF)", () => {
    it("is OFF by default and ON only via ?liveMicPttBaselineV0=1|true", () => {
      expect(loadModule("").isLiveMicPttBaselineEnabled(loadModuleWin(""))).toBe(false);
      expect(loadModule(BASE_SEARCH).isLiveMicPttBaselineEnabled(baselineWin())).toBe(true);
      expect(loadModule("?liveMicPttBaselineV0=true").isLiveMicPttBaselineEnabled({ location: { search: "?liveMicPttBaselineV0=true" }, URLSearchParams })).toBe(true);
      expect(loadModule("?liveMicPttBaselineV0=0").isLiveMicPttBaselineEnabled({ location: { search: "?liveMicPttBaselineV0=0" }, URLSearchParams })).toBe(false);
    });
    function loadModuleWin(search: string) {
      return { location: { search }, URLSearchParams };
    }
  });

  it("exposes the baseline api surface", () => {
    const api = loadModule(BASE_SEARCH);
    expect(typeof api.setPttBaselineMode).toBe("function");
    expect(typeof api.recordAsrBaseline).toBe("function");
    expect(typeof api.exportCaptureReport).toBe("function");
    expect(typeof api.clearCaptureReport).toBe("function");
    expect(typeof api.getCaptureState).toBe("function");
    expect(typeof api.frameChecksum).toBe("function");
    expect(typeof api.deriveCaptureIntegrityReport).toBe("function");
    expect(typeof api.detectDegenerateText).toBe("function");
    expect(api.liveMicPttBaselineWindowGate).toBe("JOI_LIVE_MIC_PTT_BASELINE_V0");
    expect(api.productionPlaybackEnabled).toBe(false);
  });

  it("PTT baseline mode forces push-to-talk and DISABLES playback (no barge-in)", () => {
    const api = loadModule(BASE_SEARCH);
    api.setMode("continuous");
    api.setPttBaselineMode(true);
    expect(api.getState().mode).toBe("push_to_talk");
    // playback is suppressed: setPlaybackActive(true) is refused
    const result = api.setPlaybackActive(true);
    expect(result).toBe(false);
    expect(api.getState().playbackActive).toBe(false);
    const events = JSON.parse(api.exportLog()).logs.map((e: any) => e.event);
    expect(events).toContain("playback_suppressed_baseline");
  });

  it("starts a capture session (id + sample rates) and records sent-chunk metadata", async () => {
    const api = loadModule(BASE_SEARCH);
    const stream = streamWithRate(48000);
    const frames: any[] = [];
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(stream) },
      onFrame: (f: any) => frames.push(f),
    });
    api.setPttHeld(true);
    // 5 distinct loud frames at 20ms cadence
    for (let i = 0; i < 5; i++) {
      const f = loud(1, 0.3 + i * 0.05);
      api.handleSamples(f, 24000, i * 20);
    }
    const s = api.getCaptureState();
    expect(typeof s.captureSessionId).toBe("string");
    expect(s.captureSessionId.startsWith("ptt-")).toBe(true);
    expect(s.captureChunkCount ?? s.chunkCount).toBe(5);
    expect(s.micTrackSampleRate).toBe(48000);
    expect(frames.length).toBe(5);
  });

  it("computes a ~50/s chunk rate over a 20ms cadence", async () => {
    const api = loadModule(BASE_SEARCH);
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(streamWithRate()) },
      onFrame: () => {},
    });
    api.setPttHeld(true);
    for (let i = 0; i < 51; i++) {
      // vary amplitude so frames are distinct (no duplicate-suspect noise)
      const f = loud(1, 0.2 + (i % 7) * 0.02);
      api.handleSamples(f, 24000, i * 20);
    }
    const report = JSON.parse(api.exportCaptureReport());
    expect(report.chunkCount).toBe(51);
    expect(report.spanMs).toBe(1000);
    expect(report.chunksPerSec).toBeGreaterThan(45);
    expect(report.chunksPerSec).toBeLessThan(55);
  });

  it("flags duplicate (bit-identical) non-silent frames", async () => {
    const api = loadModule(BASE_SEARCH);
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(streamWithRate()) },
      onFrame: () => {},
    });
    api.setPttHeld(true);
    // identical loud frames => replay/duplicate suspicion
    for (let i = 0; i < 4; i++) {
      api.handleSamples(loud(1, 0.4), 24000, i * 20);
    }
    const report = JSON.parse(api.exportCaptureReport());
    expect(report.duplicateFrameSuspect).toBeGreaterThanOrEqual(3);
    expect(report.degenerateFlags.duplicateFrameSuspicion).toBe(true);
  });

  it("re-starting the mic closes the previous capture session (single-instance)", async () => {
    const api = loadModule(BASE_SEARCH);
    const first = streamWithRate();
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(first) },
      onFrame: () => {},
    });
    expect(api.isCapturing()).toBe(true);
    const second = streamWithRate();
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(second) },
      onFrame: () => {},
    });
    // old tracks released, new session capturing
    expect(first._track.stop).toHaveBeenCalledTimes(1);
    expect(api.isCapturing()).toBe(true);
    const events = JSON.parse(api.exportLog()).logs.map((e: any) => e.event);
    expect(events).toContain("capture_session_replaced");
  });

  it("exports a capture report with NO audio payload", async () => {
    const api = loadModule(BASE_SEARCH);
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(streamWithRate()) },
      onFrame: () => {},
    });
    api.setPttHeld(true);
    api.handleSamples(loud(1, 0.3), 24000, 0);
    const json = api.exportCaptureReport();
    expect(json).not.toContain("pcm16Base64");
    expect(json).not.toContain("base64");
    const report = JSON.parse(json);
    expect(report.captureSessionId).toBeTruthy();
    expect(report.degenerateFlags).toBeTruthy();
    expect(Array.isArray(report.asr)).toBe(true);
  });

  it("records an ASR-baseline annotation with degenerate flags", () => {
    const api = loadModule(BASE_SEARCH);
    api.recordAsrBaseline({ expectedPhrase: "你听得到我吗", asrResult: "我我我我我我", subjective: "fail" });
    const report = JSON.parse(api.exportCaptureReport());
    expect(report.asr.length).toBe(1);
    expect(report.asr[0].expectedPhrase).toBe("你听得到我吗");
    expect(report.asr[0].subjective).toBe("fail");
    expect(report.asr[0].degenerate.repeatedCharRun).toBe(true);
    expect(report.degenerateFlags.repeatedCharRun).toBe(true);
  });

  it("clearCaptureReport resets the session + counters", async () => {
    const api = loadModule(BASE_SEARCH);
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(streamWithRate()) },
      onFrame: () => {},
    });
    api.setPttHeld(true);
    api.handleSamples(loud(1, 0.3), 24000, 0);
    api.recordAsrBaseline({ expectedPhrase: "x", asrResult: "y" });
    api.clearCaptureReport();
    const report = JSON.parse(api.exportCaptureReport());
    expect(report.chunkCount).toBe(0);
    expect(report.asr.length).toBe(0);
    expect(report.captureSessionId).toBeNull();
  });

  describe("debug.html wiring (PTT baseline)", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    it("includes the dev-only baseline card hidden by default", () => {
      expect(body).toContain('id="liveMicPttBaselineCard"');
      expect(body).toContain('id="pttBaselineStartBtn"');
      expect(body).toContain('id="pttBaselineExportBtn"');
      expect(body).toContain('display: none');
    });
    it("defers baseline wiring to window load and calls exportCaptureReport", () => {
      expect(body).toContain('window.addEventListener("load", wireLiveMicPttBaseline)');
      expect(body).toContain("voice.exportCaptureReport()");
      expect(body).toContain("isLiveMicPttBaselineEnabled");
    });
    it("does NOT introduce a forbidden raw audio token in the panel", () => {
      // the capture panel exports metadata only
      expect(body).not.toContain("mic-capture-report-pcm16Base64");
    });
  });
});

describe("WP-VOICE-OWNER-LIVE-MIC-PTT-PHRASE-ATTEMPT-RECORDING-FIX", () => {
  const BASE_SEARCH = "?liveMicPttBaselineV0=1";
  function baselineWin() {
    return { location: { search: BASE_SEARCH }, URLSearchParams };
  }
  function streamWithRate(sampleRate = 48000) {
    const track = {
      stop: vi.fn(),
      getSettings: () => ({ sampleRate }),
    };
    return { getAudioTracks: () => [track], getTracks: () => [track], _track: track };
  }
  // Distinct loud frames (vary amplitude so no spurious duplicate suspicion).
  function speak(api: any, frames: number, baseT: number) {
    for (let i = 0; i < frames; i++) {
      const a = new Float32Array(480);
      a.fill(0.2 + (i % 7) * 0.02);
      api.handleSamples(a, 24000, baseT + i * 20);
    }
  }
  // One full PTT phrase attempt WITHOUT onFrame wired, so release finalizes the
  // attempt synchronously (no async silence-tail timer). Then resolve its ASR.
  function pttUtterance(api: any, opts: { expected: string; asrText?: string; baseT: number; frames?: number }) {
    api.setExpectedPhrase(opts.expected);
    api.setPttHeld(true);
    speak(api, opts.frames ?? 6, opts.baseT);
    api.setPttHeld(false); // no onFrame => synchronous finalize
    if (typeof opts.asrText === "string") api.resolvePhraseAttemptAsr({ asrText: opts.asrText });
  }
  async function startBaseline(api: any) {
    await api.start({
      win: baselineWin(),
      pttBaseline: true,
      mediaDevices: { getUserMedia: () => Promise.resolve(streamWithRate()) },
      // NOTE: intentionally no onFrame so PTT release finalizes synchronously.
    });
  }

  it("exposes the per-phrase attempt api surface", () => {
    const api = loadModule(BASE_SEARCH);
    expect(typeof api.setExpectedPhrase).toBe("function");
    expect(typeof api.beginPhraseAttempt).toBe("function");
    expect(typeof api.finalizePhraseAttempt).toBe("function");
    expect(typeof api.resolvePhraseAttemptAsr).toBe("function");
    expect(typeof api.markPendingAsrTimeout).toBe("function");
    expect(typeof api.annotatePhraseAttempt).toBe("function");
    expect(typeof api.getPhraseAttempts).toBe("function");
  });

  it("records FIVE independent phrase attempts (one per PTT) — never overwrites", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    const phrases = ["你听得到我吗", "你叫什么名字", "现在几点了", "讲个故事", "再见"];
    phrases.forEach((p, i) => pttUtterance(api, { expected: p, asrText: p, baseT: i * 1000 }));
    const report = JSON.parse(api.exportCaptureReport());
    expect(report.asr.length).toBe(5);
    report.asr.forEach((a: any, i: number) => {
      expect(a.phraseAttemptId).toBe("ptt-" + (i + 1));
      expect(a.expectedPhrase).toBe(phrases[i]);
      expect(a.asrText).toBe(phrases[i]);
      expect(a.asrStatus).toBe("received");
      expect(a.chunkCount).toBeGreaterThan(0);
      expect(typeof a.startedAt).toBe("number");
      expect(typeof a.endedAt).toBe("number");
    });
  });

  it("classifies empty / degenerate / received per attempt", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    pttUtterance(api, { expected: "你好", asrText: "你好世界", baseT: 0 });
    pttUtterance(api, { expected: "你好", asrText: "", baseT: 1000 });
    pttUtterance(api, { expected: "你好", asrText: "我我我我我我", baseT: 2000 });
    const report = JSON.parse(api.exportCaptureReport());
    expect(report.asr.map((a: any) => a.asrStatus)).toEqual(["received", "empty", "degenerate"]);
    expect(report.asr[2].degenerate.repeatedCharRun).toBe(true);
  });

  it("marks an attempt timeout when no text_final resolves it", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    pttUtterance(api, { expected: "无回应", baseT: 0 }); // no asrText -> stays awaiting
    expect(api.getPhraseAttempts()[0].asrStatus).toBe("awaiting");
    api.markPendingAsrTimeout();
    const report = JSON.parse(api.exportCaptureReport());
    expect(report.asr.length).toBe(1);
    expect(report.asr[0].asrStatus).toBe("timeout");
  });

  it("auto-records via resolvePhraseAttemptAsr without any manual Record click", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    pttUtterance(api, { expected: "自动入库", asrText: "自动入库成功", baseT: 0 });
    const attempts = api.getPhraseAttempts();
    expect(attempts.length).toBe(1);
    expect(attempts[0].autoRecorded).toBe(true);
    expect(attempts[0].asrText).toBe("自动入库成功");
  });

  it("annotate (manual) adds notes/subjective to the latest attempt without overwriting its ASR", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    pttUtterance(api, { expected: "标注", asrText: "已识别文本", baseT: 0 });
    api.annotatePhraseAttempt({ notes: "owner note", subjective: "fail" });
    const a = api.getPhraseAttempts()[0];
    expect(a.asrText).toBe("已识别文本"); // unchanged
    expect(a.notes).toBe("owner note");
    expect(a.subjective).toBe("fail");
  });

  it("recordAsrBaseline fills a still-awaiting attempt instead of creating a duplicate", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    pttUtterance(api, { expected: "补填", baseT: 0 }); // awaiting (no auto resolve)
    api.recordAsrBaseline({ asrResult: "手动补填文本", subjective: "pass", notes: "late" });
    const attempts = api.getPhraseAttempts();
    expect(attempts.length).toBe(1); // no duplicate row
    expect(attempts[0].asrText).toBe("手动补填文本");
    expect(attempts[0].asrStatus).toBe("received");
    expect(attempts[0].notes).toBe("late");
  });

  it("getCaptureState reports attempt progress for the Attempt N/5 UI", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    pttUtterance(api, { expected: "一", asrText: "一", baseT: 0 });
    pttUtterance(api, { expected: "二", asrText: "二", baseT: 1000 });
    const s = api.getCaptureState();
    expect(s.attemptCount).toBe(2);
    expect(s.targetAttempts).toBe(5);
    expect(s.lastAttempt.phraseAttemptId).toBe("ptt-2");
    expect(s.lastAttempt.asrStatus).toBe("received");
  });

  it("export still carries NO raw audio for multi-attempt reports", async () => {
    const api = loadModule(BASE_SEARCH);
    await startBaseline(api);
    pttUtterance(api, { expected: "a", asrText: "甲", baseT: 0 });
    pttUtterance(api, { expected: "b", asrText: "乙", baseT: 1000 });
    const json = api.exportCaptureReport();
    expect(json).not.toContain("pcm16Base64");
    expect(json).not.toContain("base64");
  });

  it("debug.html auto-resolves text_final and stages expected phrase on press", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain("voiceMod.resolvePhraseAttemptAsr({ asrText: userFinal })");
    expect(body).toContain("voice.setExpectedPhrase(");
    expect(body).toContain('id="ownerVoiceExportTranscriptBtn"');
    expect(body).toContain("owner-continuous-voice-transcript-");
    expect(body).toContain('id="pttBaselineAttempt"');
    expect(body).toContain('id="pttBaselineNotes"');
  });

  // ---- live-run regression (Owner 5-phrase export showed 3 timeouts):
  // finalize must happen AT release (not on the throttle-fragile silence-tail
  // drain), and server finals arriving early/late must never be dropped. ----
  describe("release-time finalize + early/late final binding", () => {
    it("finalizes the attempt AT release even when onFrame is wired (no tail-drain dependency)", async () => {
      const api = loadModule(BASE_SEARCH);
      const frames: any[] = [];
      await api.start({
        win: baselineWin(),
        pttBaseline: true,
        mediaDevices: { getUserMedia: () => Promise.resolve(streamWithRate()) },
        onFrame: (f: any) => frames.push(f),
      });
      api.setExpectedPhrase("即时收尾");
      api.setPttHeld(true);
      speak(api, 6, 0);
      api.setPttHeld(false);
      // The attempt is already in the ledger with endedAt set + pending armed —
      // even though the silence tail could not run (no timers in the sandbox).
      const attempts = api.getPhraseAttempts();
      expect(attempts.length).toBe(1);
      expect(typeof attempts[0].endedAt).toBe("number");
      expect(attempts[0].asrStatus).toBe("awaiting");
      api.resolvePhraseAttemptAsr({ asrText: "即时收尾成功" });
      expect(api.getPhraseAttempts()[0].asrStatus).toBe("received");
    });

    it("stashes a final arriving while the attempt is still ACTIVE and applies it at finalize", async () => {
      const api = loadModule(BASE_SEARCH);
      await startBaseline(api);
      api.setExpectedPhrase("提前到达");
      api.setPttHeld(true);
      speak(api, 6, 0);
      // Server final lands mid-hold (no pending attempt yet) — must be stashed.
      const stashed = api.resolvePhraseAttemptAsr({ asrText: "提前到达的转写" });
      expect(stashed).toBeNull();
      api.setPttHeld(false); // finalize applies the stash
      const a = api.getPhraseAttempts()[0];
      expect(a.asrText).toBe("提前到达的转写");
      expect(a.asrStatus).toBe("received");
    });

    it("recovers a LATE final onto the most recent timed-out attempt instead of dropping it", async () => {
      const api = loadModule(BASE_SEARCH);
      await startBaseline(api);
      pttUtterance(api, { expected: "迟到", baseT: 0 }); // awaiting
      api.markPendingAsrTimeout();
      expect(api.getPhraseAttempts()[0].asrStatus).toBe("timeout");
      const recovered = api.resolvePhraseAttemptAsr({ asrText: "迟到的转写" });
      expect(recovered).not.toBeNull();
      const a = api.getPhraseAttempts()[0];
      expect(a.asrText).toBe("迟到的转写");
      expect(a.asrStatus).toBe("received");
      expect(a.notes).toContain("late_final_after_timeout");
    });

    it("marks a still-awaiting previous attempt as timeout when the next finalize supersedes it", async () => {
      const api = loadModule(BASE_SEARCH);
      await startBaseline(api);
      pttUtterance(api, { expected: "一", baseT: 0 }); // awaiting, never resolved
      pttUtterance(api, { expected: "二", asrText: "二", baseT: 1000 });
      const attempts = api.getPhraseAttempts();
      expect(attempts[0].asrStatus).toBe("timeout");
      expect(attempts[0].notes).toContain("superseded_by_next_attempt");
      expect(attempts[1].asrStatus).toBe("received");
    });

    it("does NOT misbind an empty late final and drops it with a log", async () => {
      const api = loadModule(BASE_SEARCH);
      await startBaseline(api);
      pttUtterance(api, { expected: "空迟到", baseT: 0 });
      api.markPendingAsrTimeout();
      const result = api.resolvePhraseAttemptAsr({ asrText: "   " });
      expect(result).toBeNull();
      expect(api.getPhraseAttempts()[0].asrStatus).toBe("timeout");
    });

    it("stop-mic mid-hold still finalizes the active attempt into the ledger", async () => {
      const api = loadModule(BASE_SEARCH);
      await startBaseline(api);
      api.setExpectedPhrase("中途停麦");
      api.setPttHeld(true);
      speak(api, 4, 0);
      api.stop();
      const attempts = api.getPhraseAttempts();
      expect(attempts.length).toBe(1);
      expect(attempts[0].asrStatus).toBe("awaiting");
    });
  });
});


describe("WP-VOICE-R1-D-AUTO-EXPORT-BUNDLE-FOR-WORKER debug.html wiring", () => {
  const body = readFileSync(DEBUG_HTML_PATH, "utf8");

  it("exposes the gated Owner Continuous auto-export route and bundle builder", () => {
    expect(body).toContain("ownerContinuousAutoExportV0");
    expect(body).toContain("buildOwnerContinuousExportBundle");
    expect(body).toContain("postOwnerContinuousExportBundle");
    expect(body).toContain("/debug/owner-continuous-exports");
  });

  it("logs auto-export enabled, attempt, success, and failure events for runtime diagnosis", () => {
    expect(body).toContain("recordOwnerContinuousAutoExportEvent");
    expect(body).toContain("auto_export_enabled");
    expect(body).toContain("auto_export_attempt");
    expect(body).toContain("auto_export_success");
    expect(body).toContain("auto_export_failed");
    expect(body).toContain("window.__joiOwnerContinuousAutoExport__");
    expect(body).toContain('postOwnerContinuousExportBundle("auto_export_success"');
  });

  it("does not let the client min-content gate skip playback when server already produced assistant text", () => {
    expect(body).toContain('const assistantText = (msg.payload && typeof msg.payload.assistantText === "string")');
    expect(body).toContain('minContentSuppressed = !assistantText && voiceMod.evaluateMinContent(userFinal).suppress');
  });

  it("uses transcript partial fallback for the client min-content playback gate", () => {
    expect(body).toContain('const transcript = (msg.payload && msg.payload.transcript) ? msg.payload.transcript : {}');
    expect(body).toContain('typeof transcript.text_final === "string" && transcript.text_final');
    expect(body).toContain('typeof transcript.text_partial === "string" ? transcript.text_partial : ""');
  });

  it("schedules auto-export after turn finish, playback completion, stop mic, and page lifecycle flush", () => {
    expect(body).toContain('scheduleOwnerContinuousAutoExport("turn_finished"');
    expect(body).toContain('scheduleOwnerContinuousAutoExport(reason === "natural" ? "playback_end_natural" : reason');
    expect(body).toContain('postOwnerContinuousExportBundle("stop_mic"');
    expect(body).toContain("visibilitychange");
    expect(body).toContain("beforeunload");
    expect(body).toContain("navigator.sendBeacon");
  });

  it("builds auto-export from existing JSON export state without reading raw audio elements", () => {
    const start = body.indexOf("function buildOwnerContinuousExportBundle");
    const end = body.indexOf("function postOwnerContinuousExportBundle");
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const builder = body.slice(start, end);
    expect(builder).toContain("voice.exportTranscriptLog");
    expect(builder).toContain("voice.exportLog");
    expect(builder).toContain("window.__joiRealtimeLatency__");
    expect(builder).toContain("window.__joiDownlinkLag__");
    expect(builder).not.toContain("turnAudio");
    expect(builder).not.toContain("currentSrc");
    expect(builder).not.toContain("pcm16Base64");
  });
});
