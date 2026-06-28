import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { StreamingTTSProvider } from "./interfaces.js";
import { sanitizeStageDirections } from "./stageDirectionSanitizer.js";
import {
  wrapMainVoiceAudioArtifactFailure,
  wrapMainVoiceAudioArtifactResult,
  type MainVoiceAudioArtifactObservation,
} from "../voice/mainVoiceAudioArtifactWrapper.js";
import type { MainVoiceAudioErrorCode } from "../voice/mainVoiceAudioLifecycle.js";

export interface CosyVoiceTtsProviderConfig {
  baseUrl?: string;
  endpointPath?: string;
  speed?: number;
  maxCharsPerCall?: number;
  timeoutMs?: number;
  audioRootDir?: string;
  chunkSize?: number;
  streamingVerticalSliceEnabled?: boolean;
  cosyVoice3StreamingVerticalSliceEnabled?: boolean;
  cosyVoice3StreamingUrl?: string;
  artifactLifecycleObserver?: (observation: MainVoiceAudioArtifactObservation) => void;
}

export type CosyVoiceTtsLatencyBucket =
  | "tts_queue"
  | "first_chunk_synthesis"
  | "later_chunk_synthesis"
  | "wav_merge"
  | "artifact_write"
  | "artifact_after_completion_architecture"
  | "unknown";

export type CosyVoice3StreamingProviderMode =
  | "cosyvoice3_artifact_wav"
  | "cosyvoice3_segment_artifact_wav"
  | "cosyvoice3_http_chunked_wav";

export type CosyVoice3StreamingChunkFormatClass = "wav_complete_per_chunk" | "unknown";

export interface CosyVoiceTtsSegmentArtifactDiagnostic {
  readonly chunkIndex: number;
  readonly textCharLength: number;
  readonly textPreview: string;
  readonly synthesisStartedAt: number;
  readonly synthesisCompletedAt: number;
  readonly artifactWriteStartedAt: number;
  readonly artifactReadyAt: number;
  readonly artifactWriteDurationMs: number;
  readonly audioUri: string;
  readonly byteLength: number;
  readonly audioFormat: "audio/wav";
  readonly providerMode?: CosyVoice3StreamingProviderMode;
  readonly chunkSizeClass?: string;
  readonly chunkFormatClass?: CosyVoice3StreamingChunkFormatClass;
  readonly chunkReceivedAt?: number;
  readonly chunkPlayableAt?: number;
}

export interface CosyVoiceTtsSynthesisDiagnostics {
  readonly ttsProvider: string;
  readonly ttsVoice: string;
  readonly ttsFormat: "audio/wav";
  readonly ttsRequestStartedAt: number;
  readonly ttsRequestEndedAt: number;
  readonly ttsRequestDurationMs: number;
  readonly ttsInputCharLength: number;
  readonly ttsInputPreview: string;
  readonly ttsSpeechNormalizationEnabled: boolean;
  readonly ttsSpeechNormalizationChanged: boolean;
  readonly ttsSpeechNormalizationRulesApplied: string[];
  readonly ttsOriginalRequestTextCharLength: number;
  readonly ttsSpeechTextCharLength: number;
  readonly ttsSpeechTextPreview: string;
  readonly ttsSpeechTextChangedReason: string;
  readonly ttsMarkdownLikeInputDetected: boolean;
  readonly ttsChunkingStartedAt: number;
  readonly ttsChunkingCompletedAt: number;
  readonly ttsChunkCount: number;
  readonly ttsChunkCharLengths: number[];
  readonly ttsChunkingStrategy: "punctuation_aware" | "single_call" | "unknown";
  readonly ttsFirstChunkTextPreview: string;
  readonly ttsLongestChunkCharLength: number;
  readonly ttsFirstChunkStartedAt: number | null;
  readonly ttsFirstChunkCompletedAt: number | null;
  readonly ttsRequestToFirstChunkStartMs: number | null;
  readonly ttsRequestToFirstChunkCompleteMs: number | null;
  readonly ttsFirstChunkDurationMs: number | null;
  readonly ttsChunkDurationsMs: number[];
  readonly ttsChunkDurationP50Ms: number | null;
  readonly ttsChunkDurationP95Ms: number | null;
  readonly ttsChunkDurationMaxMs: number | null;
  readonly ttsSlowestChunkIndex: number | null;
  readonly ttsSlowestChunkDurationMs: number | null;
  readonly ttsSlowestChunkCharLength: number | null;
  readonly ttsMergeStartedAt: number;
  readonly ttsMergeCompletedAt: number;
  readonly ttsMergeDurationMs: number;
  readonly ttsArtifactWriteStartedAt: number;
  readonly ttsArtifactWriteCompletedAt: number;
  readonly ttsArtifactWriteDurationMs: number;
  readonly audioArtifactReadyAt: number;
  readonly ttsCompletedAt: number;
  readonly ttsCompleteToArtifactReadyMs: number | null;
  readonly ttsFirstChunkCompleteToArtifactReadyMs: number | null;
  readonly ttsRequestToArtifactReadyMs: number;
  readonly dominantTtsLatencyBucket: CosyVoiceTtsLatencyBucket;
  readonly ttsLatencyWarning: string | null;
  readonly ttsFirstAudioAvailableDuringSynthesis: boolean;
  readonly providerMode: CosyVoice3StreamingProviderMode;
  readonly ttsProviderMode: CosyVoice3StreamingProviderMode;
  readonly cosyVoice3StreamingVerticalSliceEnabled: boolean;
  readonly cosyVoice3StreamingUrlConfigured: boolean;
  readonly ttsFirstByteAt: number | null;
  readonly ttsFirstChunkAt: number | null;
  readonly ttsFirstPlayableAt: number | null;
  readonly streamResponseCompletedAt: number | null;
  readonly ttsRequestToFirstByteMs: number | null;
  readonly ttsRequestToFirstPlayableMs: number | null;
  readonly firstPlayableBeforeFullResponse: boolean | null;
  readonly chunkFormatClass: CosyVoice3StreamingChunkFormatClass | null;
  readonly chunkSizeClasses: string[];
  readonly playbackUnderrunCount: number | null;
  readonly segmentQueueGapMs: number | null;
  readonly artifactRouteUsed: boolean;
  readonly cosyVoice3StreamingFallbackUsed: boolean;
  readonly cosyVoice3StreamingFallbackReason: string | null;
  readonly cosyVoice3StreamingErrorClass: string | null;
  readonly streamingVoiceEnabled: boolean;
  readonly llmStreamingEnabled: false;
  readonly ttsSegmentCount: number;
  readonly ttsFirstSegmentTextReadyAt: number | null;
  readonly ttsFirstSegmentSynthesisStartedAt: number | null;
  readonly ttsFirstSegmentArtifactReadyAt: number | null;
  readonly finalMergedArtifactReadyAt: number;
  readonly finalMergedArtifactStatus: "ready";
  readonly segmentArtifactCount: number;
  readonly segmentArtifacts: CosyVoiceTtsSegmentArtifactDiagnostic[];
  readonly streamingFallbackUsed: boolean;
  readonly streamingFallbackReason: string | null;
}

interface ChunkSynthesisTiming {
  readonly chunkIndex: number;
  readonly charLength: number;
  readonly startedAt: number;
  readonly completedAt: number;
  readonly durationMs: number;
}

interface TtsSpeechNormalizationResult {
  readonly originalText: string;
  readonly speechText: string;
  readonly changed: boolean;
  readonly rulesApplied: string[];
  readonly markdownLikeInputDetected: boolean;
  readonly changedReason: string;
}

const DEFAULTS = {
  // Doc 141 port reconciliation: the canonical OPC CosyVoice3 service binds 8897
  // (run script JOI_COSYVOICE3_SERVICE_PORT default), so the provider default must
  // match it. Operators reaching a tunneled/remote service should set
  // COSYVOICE_TTS_BASE_URL explicitly. The previous 18897 default pointed at a port
  // nothing listened on and silently fell back to text chunks.
  baseUrl: "http://127.0.0.1:8897",
  endpointPath: "/synthesize",
  speed: 1,
  // CosyVoice3 latency rises sharply on long Chinese replies. Keep each
  // synthesis request short enough to finish reliably, then merge WAV chunks
  // back into the existing one-artifact-per-turn route.
  maxCharsPerCall: 80,
  timeoutMs: 30_000,
  chunkSize: 8,
} as const;

const DEFAULT_AUDIO_SAMPLE_RATE = 24_000;
const DEFAULT_AUDIO_CHANNELS = 1;
const WAV_SILENCE_TRIM_THRESHOLD = 180;
const WAV_SILENCE_TRIM_MIN_MS = 300;
const WAV_SILENCE_TRIM_KEEP_MS = 120;
const WAV_SILENCE_TRIM_MIN_REMAINING_MS = 240;

interface DumpedAudioArtifact {
  readonly artifactPath: string;
  readonly artifactUrl: string;
  readonly byteLength: number;
  readonly audioFormat: "audio/wav";
  readonly sampleRate: number;
  readonly channels: number;
}

type SynthesisSuccess = {
  readonly ok: true;
  readonly bytes: Uint8Array;
  readonly chunkIndex: number;
  readonly totalChunks: number;
};

type SynthesisFailure = {
  readonly ok: false;
  readonly errorCode: MainVoiceAudioErrorCode;
  readonly reason: string;
  readonly chunkIndex: number;
  readonly totalChunks: number;
};

type SynthesisResult = SynthesisSuccess | SynthesisFailure;

type CosyVoice3StreamingSuccess = {
  readonly ok: true;
  readonly audioChunks: Uint8Array[];
  readonly chunkTimings: ChunkSynthesisTiming[];
  readonly segmentArtifacts: CosyVoiceTtsSegmentArtifactDiagnostic[];
  readonly firstByteAt: number | null;
  readonly firstChunkAt: number | null;
  readonly firstPlayableAt: number | null;
  readonly responseCompletedAt: number;
  readonly chunkFormatClass: CosyVoice3StreamingChunkFormatClass;
  readonly chunkSizeClasses: string[];
};

type CosyVoice3StreamingFailure = {
  readonly ok: false;
  readonly reason: string;
  readonly errorClass: string;
};

type CosyVoice3StreamingSegmentCallback = (segment: {
  readonly segmentIndex: number;
  readonly artifactReadyAt: number;
}) => void;

type CosyVoice3StreamingResult = CosyVoice3StreamingSuccess | CosyVoice3StreamingFailure;

type JoiChunkFrameReadResult =
  | { readonly ok: true; readonly kind: "chunk"; readonly index: number; readonly payload: Uint8Array<ArrayBufferLike>; readonly remaining: Uint8Array<ArrayBufferLike> }
  | { readonly ok: true; readonly kind: "end"; readonly remaining: Uint8Array<ArrayBufferLike> }
  | { readonly ok: false; readonly reason: string };

interface ParsedWavChunk {
  readonly fmt: Uint8Array;
  readonly data: Uint8Array;
}

/**
 * CosyVoiceTtsProvider calls the OPC-resident CosyVoice3 HTTP service added in
 * WP-VOICE-RT-P-A1 and preserves the existing text-only StreamingTTSProvider
 * contract. Audio is written out-of-band to artifacts/tts-audio for the
 * existing GAP-04 audio route; no WebSocket schema or client-facing endpoint is
 * added here.
 */
export class CosyVoiceTtsProvider implements StreamingTTSProvider {
  readonly providerVersion = "cosyvoice3-opc-a2-v1";

  private readonly active = new Map<string, AbortController>();
  private readonly synthesisDiagnostics = new Map<string, CosyVoiceTtsSynthesisDiagnostics>();
  private readonly streamingSegmentArtifacts = new Map<string, CosyVoiceTtsSegmentArtifactDiagnostic[]>();
  private readonly completedArtifactKeys = new Set<string>();
  private readonly baseUrl: string;
  private readonly endpointPath: string;
  private readonly speed: number;
  private readonly maxCharsPerCall: number;
  private readonly timeoutMs: number;
  private readonly audioRootDir: string;
  private readonly chunkSize: number;
  private readonly streamingVerticalSliceEnabled: boolean;
  private readonly cosyVoice3StreamingVerticalSliceEnabled: boolean;
  private readonly cosyVoice3StreamingUrl: string | null;
  private readonly artifactLifecycleObserver?: (observation: MainVoiceAudioArtifactObservation) => void;

  constructor(config: CosyVoiceTtsProviderConfig = {}) {
    this.baseUrl = trimTrailingSlash(config.baseUrl ?? DEFAULTS.baseUrl);
    this.endpointPath = ensureLeadingSlash(config.endpointPath ?? DEFAULTS.endpointPath);
    this.speed = config.speed ?? DEFAULTS.speed;
    this.maxCharsPerCall = config.maxCharsPerCall ?? DEFAULTS.maxCharsPerCall;
    this.timeoutMs = config.timeoutMs ?? DEFAULTS.timeoutMs;
    this.audioRootDir = config.audioRootDir ?? join(process.cwd(), "artifacts", "tts-audio");
    this.chunkSize = config.chunkSize ?? DEFAULTS.chunkSize;
    this.streamingVerticalSliceEnabled = config.streamingVerticalSliceEnabled === true;
    this.cosyVoice3StreamingVerticalSliceEnabled = config.cosyVoice3StreamingVerticalSliceEnabled === true;
    this.cosyVoice3StreamingUrl = config.cosyVoice3StreamingUrl ? config.cosyVoice3StreamingUrl.trim() : null;
    this.artifactLifecycleObserver = config.artifactLifecycleObserver;
  }

  getLastSynthesisDiagnostics(sessionId: string, turnId: string): CosyVoiceTtsSynthesisDiagnostics | undefined {
    const diagnostics = this.synthesisDiagnostics.get(diagnosticsKey(sessionId, turnId));
    return diagnostics ? cloneSynthesisDiagnostics(diagnostics) : undefined;
  }

  getStreamingSegmentArtifact(
    sessionId: string,
    turnId: string,
    segmentIndex: number,
  ): CosyVoiceTtsSegmentArtifactDiagnostic | undefined {
    const index = Number.isFinite(segmentIndex) ? Math.max(0, Math.floor(segmentIndex)) : 0;
    const key = diagnosticsKey(sessionId, turnId);
    const liveArtifacts = this.streamingSegmentArtifacts.get(key);
    const diagnosticsArtifacts = this.synthesisDiagnostics.get(key)?.segmentArtifacts;
    const artifact = liveArtifacts?.[index]
      ?? diagnosticsArtifacts?.[index]
      ?? liveArtifacts?.find((item) => item.chunkIndex === index)
      ?? diagnosticsArtifacts?.find((item) => item.chunkIndex === index);
    return artifact ? cloneSegmentArtifactDiagnostic(artifact) : undefined;
  }

  async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void
  ): Promise<void> {
    if (!text || text.trim().length === 0) {
      onChunk("", true, Date.now());
      return;
    }

    const displayText = sanitizeStageDirectionsPreservingMarkdown(text);
    if (!displayText || displayText.trim().length === 0) {
      onChunk("", true, Date.now());
      return;
    }
    const speechNormalization = normalizeTtsSpeechText(displayText);
    const inputText = speechNormalization.speechText;
    if (!inputText || inputText.trim().length === 0) {
      onChunk("", true, Date.now());
      return;
    }

    const key = `${sessionId}:${turnId}`;
    if (this.active.has(key) || this.completedArtifactKeys.has(key)) {
      console.warn(`[CosyVoiceTTS] duplicate synthesis ignored session=${sessionId} turn=${turnId}`);
      return;
    }

    const ttsRequestStartedAt = Date.now();
    const ttsChunkingStartedAt = Date.now();
    const textChunks = chunkText(text, this.chunkSize);
    const synthesisTexts = splitTextForSynthesis(inputText, this.maxCharsPerCall);
    const ttsChunkingCompletedAt = Date.now();
    const controller = new AbortController();
    this.streamingSegmentArtifacts.delete(key);
    this.active.set(key, controller);

    try {
      const synthesisStartedAtMs = ttsRequestStartedAt;
      const audioChunks: Uint8Array[] = [];
      const chunkTimings: ChunkSynthesisTiming[] = [];
      const segmentArtifacts: CosyVoiceTtsSegmentArtifactDiagnostic[] = [];
      let failure: SynthesisFailure | null = null;
      let providerMode: CosyVoice3StreamingProviderMode = this.streamingVerticalSliceEnabled
        ? "cosyvoice3_segment_artifact_wav"
        : "cosyvoice3_artifact_wav";
      let artifactRouteUsed = true;
      let cosyVoice3StreamingFallbackUsed = false;
      let cosyVoice3StreamingFallbackReason: string | null = null;
      let cosyVoice3StreamingErrorClass: string | null = null;
      let ttsFirstByteAt: number | null = null;
      let ttsFirstChunkAt: number | null = null;
      let ttsFirstPlayableAt: number | null = null;
      let streamResponseCompletedAt: number | null = null;
      let chunkFormatClass: CosyVoice3StreamingChunkFormatClass | null = null;
      let chunkSizeClasses: string[] = [];

      if (this.cosyVoice3StreamingVerticalSliceEnabled) {
        let streamingCallbackEmitted = false;
        const streamingResult = await this.tryCosyVoice3StreamingSynthesize(
          inputText,
          controller,
          sessionId,
          turnId,
          (segment) => {
            if (controller.signal.aborted) return;
            const callbackText = streamingCallbackEmitted ? "" : displayText;
            streamingCallbackEmitted = true;
            onChunk(callbackText, false, segment.artifactReadyAt);
          },
        );
        if (controller.signal.aborted) return;
        if (streamingResult.ok) {
          providerMode = "cosyvoice3_http_chunked_wav";
          artifactRouteUsed = false;
          ttsFirstByteAt = streamingResult.firstByteAt;
          ttsFirstChunkAt = streamingResult.firstChunkAt;
          ttsFirstPlayableAt = streamingResult.firstPlayableAt;
          streamResponseCompletedAt = streamingResult.responseCompletedAt;
          chunkFormatClass = streamingResult.chunkFormatClass;
          chunkSizeClasses = streamingResult.chunkSizeClasses.slice();
          audioChunks.push(...streamingResult.audioChunks);
          chunkTimings.push(...streamingResult.chunkTimings);
          segmentArtifacts.push(...streamingResult.segmentArtifacts);
          this.rememberStreamingSegmentArtifacts(sessionId, turnId, segmentArtifacts);
          if (streamingCallbackEmitted) {
            onChunk("", true, streamingResult.responseCompletedAt);
          } else {
            const callbackChunks = splitTextForCallbackChunks(displayText, streamingResult.audioChunks.length);
            for (let i = 0; i < callbackChunks.length; i += 1) {
              onChunk(callbackChunks[i] ?? "", i === callbackChunks.length - 1, streamingResult.segmentArtifacts[i]?.artifactReadyAt ?? Date.now());
            }
          }
        } else {
          cosyVoice3StreamingFallbackUsed = true;
          cosyVoice3StreamingFallbackReason = streamingResult.reason;
          cosyVoice3StreamingErrorClass = streamingResult.errorClass;
          console.warn(
            `[CosyVoiceTTS] CosyVoice3 streaming unavailable; falling back to artifact route ` +
            `session=${sessionId} turn=${turnId} reason=${sanitizeLogReason(streamingResult.reason)}`
          );
        }
      }

      if (audioChunks.length === 0) {
        for (let i = 0; i < synthesisTexts.length; i += 1) {
        if (controller.signal.aborted) return;
        const chunkStartedAt = Date.now();
        const result = await this.trySynthesize(
          synthesisTexts[i],
          controller,
          sessionId,
          turnId,
          i + 1,
          synthesisTexts.length,
        );
        const chunkCompletedAt = Date.now();
        chunkTimings.push({
          chunkIndex: i + 1,
          charLength: synthesisTexts[i].length,
          startedAt: chunkStartedAt,
          completedAt: chunkCompletedAt,
          durationMs: Math.max(0, chunkCompletedAt - chunkStartedAt),
        });
        if (controller.signal.aborted) return;
        if (!result.ok) {
          failure = result;
          break;
        }
        const normalizedAudioBytes = trimPcm16WavSilence(result.bytes);
        audioChunks.push(normalizedAudioBytes);
        if (this.streamingVerticalSliceEnabled) {
          const segmentWriteStartedAt = Date.now();
          try {
            const segmentArtifact = await this.dumpSegmentAudioFile(sessionId, turnId, i, normalizedAudioBytes);
            const segmentWriteCompletedAt = Date.now();
            segmentArtifacts.push({
              chunkIndex: i,
              textCharLength: synthesisTexts[i].length,
              textPreview: boundedPreview(synthesisTexts[i]),
              synthesisStartedAt: chunkStartedAt,
              synthesisCompletedAt: chunkCompletedAt,
              artifactWriteStartedAt: segmentWriteStartedAt,
              artifactReadyAt: segmentWriteCompletedAt,
              artifactWriteDurationMs: Math.max(0, segmentWriteCompletedAt - segmentWriteStartedAt),
              audioUri: segmentArtifact.artifactUrl,
              byteLength: segmentArtifact.byteLength,
              audioFormat: segmentArtifact.audioFormat,
              providerMode: "cosyvoice3_segment_artifact_wav",
              chunkSizeClass: classifyAudioChunkSize(segmentArtifact.byteLength),
              chunkFormatClass: "wav_complete_per_chunk",
              chunkReceivedAt: chunkCompletedAt,
              chunkPlayableAt: segmentWriteCompletedAt,
            });
            this.rememberStreamingSegmentArtifacts(sessionId, turnId, segmentArtifacts);
            onChunk(synthesisTexts[i], i === synthesisTexts.length - 1, segmentWriteCompletedAt);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.warn(`[CosyVoiceTTS] streaming segment artifact unavailable: ${msg}`);
          }
        }
      }

      }

      const synthesisCompletedAtMs = Date.now();
      if (failure) {
        this.reportSynthesisFailure({
          sessionId,
          turnId,
          inputText,
          failure,
          synthesisStartedAtMs,
          failedAtMs: synthesisCompletedAtMs,
        });
        await this.emitTextChunks(textChunks, onChunk, controller);
        return;
      }

      const mergeStartedAtMs = Date.now();
      const wavBytes = mergeWavChunks(audioChunks);
      const mergeCompletedAtMs = Date.now();
      if (!wavBytes || wavBytes.byteLength === 0) {
        this.reportSynthesisFailure({
          sessionId,
          turnId,
          inputText,
          failure: {
            ok: false,
            errorCode: "invalid_audio",
            reason: "empty_or_invalid_merged_wav",
            chunkIndex: audioChunks.length || 1,
            totalChunks: synthesisTexts.length || 1,
          },
          synthesisStartedAtMs,
          failedAtMs: Date.now(),
        });
        await this.emitTextChunks(textChunks, onChunk, controller);
        return;
      }

      const artifactWriteStartedAtMs = Date.now();
      let artifactWriteCompletedAtMs = artifactWriteStartedAtMs;
      const artifact = await this.dumpAudioFile(sessionId, turnId, wavBytes)
        .then((result) => {
          artifactWriteCompletedAtMs = Date.now();
          return result;
        })
        .catch((err: unknown) => {
          artifactWriteCompletedAtMs = Date.now();
          const msg = err instanceof Error ? err.message : String(err);
          this.reportSynthesisFailure({
            sessionId,
            turnId,
            inputText,
            failure: {
              ok: false,
              errorCode: "artifact_write_failed",
              reason: msg,
              chunkIndex: audioChunks.length || 1,
              totalChunks: synthesisTexts.length || 1,
            },
            synthesisStartedAtMs,
            failedAtMs: artifactWriteCompletedAtMs,
          });
          return undefined;
        });

      if (!artifact) {
        await this.emitTextChunks(textChunks, onChunk, controller);
        return;
      }

      const diagnostics = buildSynthesisDiagnostics({
        providerVersion: this.providerVersion,
        inputText,
        originalRequestText: text,
        speechNormalization,
        synthesisTexts,
        ttsRequestStartedAt,
        ttsChunkingStartedAt,
        ttsChunkingCompletedAt,
        chunkTimings,
        synthesisCompletedAtMs,
        mergeStartedAtMs,
        mergeCompletedAtMs,
        artifactWriteStartedAtMs,
        artifactWriteCompletedAtMs,
        providerMode,
        cosyVoice3StreamingVerticalSliceEnabled: this.cosyVoice3StreamingVerticalSliceEnabled,
        cosyVoice3StreamingUrlConfigured: Boolean(this.cosyVoice3StreamingUrl),
        ttsFirstByteAt,
        ttsFirstChunkAt,
        ttsFirstPlayableAt,
        streamResponseCompletedAt,
        chunkFormatClass,
        chunkSizeClasses,
        playbackUnderrunCount: 0,
        segmentQueueGapMs: null,
        artifactRouteUsed,
        cosyVoice3StreamingFallbackUsed,
        cosyVoice3StreamingFallbackReason,
        cosyVoice3StreamingErrorClass,
        streamingVoiceEnabled: this.streamingVerticalSliceEnabled || providerMode === "cosyvoice3_http_chunked_wav",
        segmentArtifacts,
      });
      this.rememberSynthesisDiagnostics(sessionId, turnId, diagnostics);

      this.observeArtifactLifecycle({
        sessionId,
        turnId,
        inputText,
        artifact,
        synthesisStartedAtMs,
        synthesisCompletedAtMs,
        diagnostics,
      });
      this.rememberCompletedArtifactKey(key);

      console.log(
        `[CosyVoiceTTS] completed: ${wavBytes.byteLength} audio bytes session=${sessionId} turn=${turnId} chunks=${synthesisTexts.length}`
      );
      if (segmentArtifacts.length === 0) {
        await this.emitTextChunks(textChunks, onChunk, controller);
      }
    } finally {
      if (this.active.get(key) === controller) this.active.delete(key);
    }
  }

  stop(sessionId: string, turnId: string): void {
    const key = `${sessionId}:${turnId}`;
    const controller = this.active.get(key);
    if (controller) {
      controller.abort();
      this.active.delete(key);
    }
  }

  private async tryCosyVoice3StreamingSynthesize(
    inputText: string,
    controller: AbortController,
    sessionId: string,
    turnId: string,
    onSegmentPlayable?: CosyVoice3StreamingSegmentCallback,
  ): Promise<CosyVoice3StreamingResult> {
    if (!this.cosyVoice3StreamingUrl) {
      return { ok: false, reason: "streaming_url_missing", errorClass: "configuration" };
    }

    const requestController = new AbortController();
    const abortRequest = () => requestController.abort();
    controller.signal.addEventListener("abort", abortRequest, { once: true });
    const timeout = setTimeout(() => requestController.abort(), this.timeoutMs);

    try {
      const response = await fetch(this.cosyVoice3StreamingUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          request_id: safeRequestId(sessionId, turnId),
          speed: this.speed,
        }),
        signal: requestController.signal,
      });

      if (!response.ok) {
        return { ok: false, reason: `http_${response.status}`, errorClass: "http" };
      }
      if (!response.body) {
        return { ok: false, reason: "streaming_response_body_missing", errorClass: "protocol" };
      }

      const reader = response.body.getReader();
      let buffer: Uint8Array<ArrayBufferLike> = new Uint8Array();
      const audioChunks: Uint8Array[] = [];
      const chunkTimings: ChunkSynthesisTiming[] = [];
      const segmentArtifacts: CosyVoiceTtsSegmentArtifactDiagnostic[] = [];
      const chunkSizeClasses: string[] = [];
      let firstByteAt: number | null = null;
      let firstChunkAt: number | null = null;
      let firstPlayableAt: number | null = null;

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        if (firstByteAt === null) firstByteAt = Date.now();
        buffer = concatBytes(buffer, value);
        for (;;) {
          const frame = takeNextJoiWavFrame(buffer);
          if (frame === null) break;
          if (!frame.ok) return { ok: false, reason: frame.reason, errorClass: "protocol" };
          buffer = frame.remaining;
          if (frame.kind === "end") continue;
          const payload = copyBytes(frame.payload);
          if (!isCompleteWav(payload)) {
            return { ok: false, reason: "streaming_chunk_format_unknown", errorClass: "invalid_audio" };
          }
          const normalizedPayload = trimPcm16WavSilence(payload);
          const receivedAt = Date.now();
          if (firstChunkAt === null) firstChunkAt = receivedAt;
          const writeStartedAt = Date.now();
          const segmentArtifact = await this.dumpSegmentAudioFile(sessionId, turnId, frame.index, normalizedPayload);
          const playableAt = Date.now();
          if (firstPlayableAt === null) firstPlayableAt = playableAt;
          audioChunks.push(normalizedPayload);
          const chunkSizeClass = classifyAudioChunkSize(normalizedPayload.byteLength);
          chunkSizeClasses.push(chunkSizeClass);
          chunkTimings.push({
            chunkIndex: frame.index + 1,
            charLength: audioChunks.length === 1 ? inputText.length : 0,
            startedAt: firstByteAt ?? receivedAt,
            completedAt: receivedAt,
            durationMs: Math.max(0, receivedAt - (firstByteAt ?? receivedAt)),
          });
          segmentArtifacts.push({
            chunkIndex: frame.index,
            textCharLength: audioChunks.length === 1 ? inputText.length : 0,
            textPreview: audioChunks.length === 1 ? boundedPreview(inputText) : "",
            synthesisStartedAt: firstByteAt ?? receivedAt,
            synthesisCompletedAt: receivedAt,
            artifactWriteStartedAt: writeStartedAt,
            artifactReadyAt: playableAt,
            artifactWriteDurationMs: Math.max(0, playableAt - writeStartedAt),
            audioUri: segmentArtifact.artifactUrl,
            byteLength: segmentArtifact.byteLength,
            audioFormat: segmentArtifact.audioFormat,
            providerMode: "cosyvoice3_http_chunked_wav",
            chunkSizeClass,
            chunkFormatClass: "wav_complete_per_chunk",
            chunkReceivedAt: receivedAt,
            chunkPlayableAt: playableAt,
          });
          this.rememberStreamingSegmentArtifacts(sessionId, turnId, segmentArtifacts);
          onSegmentPlayable?.({
            segmentIndex: segmentArtifacts.length - 1,
            artifactReadyAt: playableAt,
          });
        }
      }

      if (buffer.byteLength > 0) {
        return { ok: false, reason: "streaming_frame_incomplete", errorClass: "protocol" };
      }
      if (audioChunks.length === 0) {
        return { ok: false, reason: "streaming_no_audio_chunks", errorClass: "protocol" };
      }

      const responseCompletedAt = Math.max(Date.now(), (firstPlayableAt ?? Date.now()) + 1);
      return {
        ok: true,
        audioChunks,
        chunkTimings,
        segmentArtifacts,
        firstByteAt,
        firstChunkAt,
        firstPlayableAt,
        responseCompletedAt,
        chunkFormatClass: "wav_complete_per_chunk",
        chunkSizeClasses,
      };
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        return { ok: false, reason: "caller_aborted", errorClass: "cancelled" };
      }
      if (requestController.signal.aborted) {
        return { ok: false, reason: `timeout_${this.timeoutMs}ms`, errorClass: "timeout" };
      }
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, reason: msg, errorClass: "provider_unreachable" };
    } finally {
      clearTimeout(timeout);
      controller.signal.removeEventListener("abort", abortRequest);
    }
  }

  private async trySynthesize(
    inputText: string,
    controller: AbortController,
    sessionId: string,
    turnId: string,
    chunkIndex: number,
    totalChunks: number,
  ): Promise<SynthesisResult> {
    const url = `${this.baseUrl}${this.endpointPath}`;
    const requestController = new AbortController();
    const abortRequest = () => requestController.abort();
    controller.signal.addEventListener("abort", abortRequest, { once: true });
    const timeout = setTimeout(() => requestController.abort(), this.timeoutMs);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          request_id: safeRequestId(sessionId, totalChunks > 1 ? `${turnId}-${chunkIndex}` : turnId),
          speed: this.speed,
        }),
        signal: requestController.signal,
      });

      if (!response.ok) {
        return {
          ok: false,
          errorCode: "synthesis_failed",
          reason: `http_${response.status}`,
          chunkIndex,
          totalChunks,
        };
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("audio/wav") && !contentType.includes("audio/x-wav")) {
        console.warn(
          `[CosyVoiceTTS] unexpected content-type '${contentType || "unknown"}'; accepting bytes ` +
          `session=${sessionId} turn=${turnId} chunk=${chunkIndex}/${totalChunks}`
        );
      }

      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength === 0) {
        return { ok: false, errorCode: "invalid_audio", reason: "empty_audio_bytes", chunkIndex, totalChunks };
      }
      return { ok: true, bytes, chunkIndex, totalChunks };
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        return { ok: false, errorCode: "cancelled", reason: "caller_aborted", chunkIndex, totalChunks };
      }
      if (requestController.signal.aborted) {
        return { ok: false, errorCode: "provider_timeout", reason: `timeout_${this.timeoutMs}ms`, chunkIndex, totalChunks };
      }
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, errorCode: "provider_unreachable", reason: msg, chunkIndex, totalChunks };
    } finally {
      clearTimeout(timeout);
      controller.signal.removeEventListener("abort", abortRequest);
    }
  }

  private async dumpAudioFile(sessionId: string, turnId: string, audioBytes: Uint8Array): Promise<DumpedAudioArtifact> {
    const safeSessionId = safePathSegment(sessionId, "session");
    const safeTurnId = safePathSegment(turnId, "turn");
    const dir = join(this.audioRootDir, safeSessionId);
    const file = join(dir, `${safeTurnId}.wav`);
    await mkdir(dir, { recursive: true });
    await writeFile(file, audioBytes);
    return {
      artifactPath: file,
      artifactUrl: audioArtifactUrl(safeSessionId, safeTurnId),
      byteLength: audioBytes.byteLength,
      audioFormat: "audio/wav",
      sampleRate: DEFAULT_AUDIO_SAMPLE_RATE,
      channels: DEFAULT_AUDIO_CHANNELS,
    };
  }

  private async dumpSegmentAudioFile(sessionId: string, turnId: string, segmentIndex: number, audioBytes: Uint8Array): Promise<DumpedAudioArtifact> {
    const safeSessionId = safePathSegment(sessionId, "session");
    const safeTurnId = safePathSegment(turnId, "turn");
    const segmentStem = `${safeTurnId}-seg-${String(segmentIndex).padStart(3, "0")}`;
    const dir = join(this.audioRootDir, safeSessionId);
    const file = join(dir, `${segmentStem}.wav`);
    await mkdir(dir, { recursive: true });
    await writeFile(file, audioBytes);
    return {
      artifactPath: file,
      artifactUrl: audioArtifactUrl(safeSessionId, segmentStem),
      byteLength: audioBytes.byteLength,
      audioFormat: "audio/wav",
      sampleRate: DEFAULT_AUDIO_SAMPLE_RATE,
      channels: DEFAULT_AUDIO_CHANNELS,
    };
  }

  private observeArtifactLifecycle(input: {
    readonly sessionId: string;
    readonly turnId: string;
    readonly inputText: string;
    readonly artifact: DumpedAudioArtifact;
    readonly synthesisStartedAtMs: number;
    readonly synthesisCompletedAtMs: number;
    readonly diagnostics?: CosyVoiceTtsSynthesisDiagnostics;
  }): void {
    try {
      const observation = wrapMainVoiceAudioArtifactResult({
        request_id: safeRequestId(input.sessionId, input.turnId),
        session_id: input.sessionId,
        turn_id: input.turnId,
        provider: this.providerVersion,
        text: input.inputText,
        requested_at_ms: input.synthesisStartedAtMs,
        provider_started_at_ms: input.synthesisStartedAtMs,
        completed_at_ms: input.synthesisCompletedAtMs,
        playable_at_ms: input.synthesisCompletedAtMs,
        artifact_path: input.artifact.artifactPath,
        artifact_url: input.artifact.artifactUrl,
        audio_format: input.artifact.audioFormat,
        sample_rate: input.artifact.sampleRate,
        channels: input.artifact.channels,
        byte_length: input.artifact.byteLength,
        synthesis_time_ms: input.synthesisCompletedAtMs - input.synthesisStartedAtMs,
        tts_diagnostics: input.diagnostics
          ? redactSynthesisDiagnosticsForObservation(input.diagnostics) as unknown as Record<string, unknown>
          : undefined,
      });
      this.artifactLifecycleObserver?.(observation);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[CosyVoiceTTS] audio lifecycle observation failed: ${msg} session=${input.sessionId} turn=${input.turnId}`);
    }
  }

  private rememberSynthesisDiagnostics(sessionId: string, turnId: string, diagnostics: CosyVoiceTtsSynthesisDiagnostics): void {
    this.synthesisDiagnostics.set(diagnosticsKey(sessionId, turnId), diagnostics);
    this.rememberStreamingSegmentArtifacts(sessionId, turnId, diagnostics.segmentArtifacts);
    while (this.synthesisDiagnostics.size > 128) {
      const first = this.synthesisDiagnostics.keys().next().value;
      if (!first) break;
      this.synthesisDiagnostics.delete(first);
    }
  }

  private rememberStreamingSegmentArtifacts(
    sessionId: string,
    turnId: string,
    artifacts: readonly CosyVoiceTtsSegmentArtifactDiagnostic[],
  ): void {
    const key = diagnosticsKey(sessionId, turnId);
    if (!artifacts.length) {
      this.streamingSegmentArtifacts.delete(key);
      return;
    }
    this.streamingSegmentArtifacts.set(key, artifacts.map(cloneSegmentArtifactDiagnostic));
    while (this.streamingSegmentArtifacts.size > 128) {
      const first = this.streamingSegmentArtifacts.keys().next().value;
      if (!first) break;
      this.streamingSegmentArtifacts.delete(first);
    }
  }

  private rememberCompletedArtifactKey(key: string): void {
    this.completedArtifactKeys.add(key);
    while (this.completedArtifactKeys.size > 256) {
      const first = this.completedArtifactKeys.keys().next().value;
      if (!first) break;
      this.completedArtifactKeys.delete(first);
    }
  }

  private reportSynthesisFailure(input: {
    readonly sessionId: string;
    readonly turnId: string;
    readonly inputText: string;
    readonly failure: SynthesisFailure;
    readonly synthesisStartedAtMs: number;
    readonly failedAtMs: number;
  }): void {
    const reason = sanitizeLogReason(input.failure.reason);
    console.warn(
      `[CosyVoiceTTS] audio artifact unavailable; falling back to text chunks ` +
      `session=${input.sessionId} turn=${input.turnId} chunk=${input.failure.chunkIndex}/${input.failure.totalChunks} ` +
      `error=${input.failure.errorCode} reason=${reason}`
    );
    try {
      const observation = wrapMainVoiceAudioArtifactFailure({
        request_id: safeRequestId(input.sessionId, input.turnId),
        session_id: input.sessionId,
        turn_id: input.turnId,
        provider: this.providerVersion,
        text: input.inputText,
        requested_at_ms: input.synthesisStartedAtMs,
        provider_started_at_ms: input.synthesisStartedAtMs,
        failed_at_ms: input.failedAtMs,
        error_code: input.failure.errorCode,
        phase: input.failure.errorCode === "provider_timeout" ? "timed_out" : "provider_starting",
        synthesis_time_ms: input.failedAtMs - input.synthesisStartedAtMs,
      });
      this.artifactLifecycleObserver?.(observation);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[CosyVoiceTTS] audio failure observation failed: ${msg} session=${input.sessionId} turn=${input.turnId}`);
    }
  }

  private async emitTextChunks(
    textChunks: string[],
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void,
    controller: AbortController,
  ): Promise<void> {
    for (let i = 0; i < textChunks.length; i += 1) {
      if (controller.signal.aborted) return;
      const isFinal = i === textChunks.length - 1;
      onChunk(textChunks[i], isFinal, Date.now());
      if (!isFinal) await sleep(45);
    }
  }
}

function chunkText(input: string, size: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < input.length; i += size) out.push(input.slice(i, i + size));
  return out.length ? out : [""];
}

function splitTextForCallbackChunks(input: string, count: number): string[] {
  const safeCount = Math.max(1, Math.floor(count));
  if (safeCount <= 1) return [input];
  const chunks: string[] = [];
  let start = 0;
  for (let i = 0; i < safeCount; i += 1) {
    const end = i === safeCount - 1 ? input.length : Math.round((input.length * (i + 1)) / safeCount);
    chunks.push(input.slice(start, end));
    start = end;
  }
  return chunks;
}

function splitTextForSynthesis(input: string, maxChars: number): string[] {
  const limit = Math.max(1, Math.floor(maxChars));
  if (input.length <= limit) return [input];
  const chunks: string[] = [];
  let start = 0;
  while (start < input.length) {
    let end = Math.min(start + limit, input.length);
    if (end < input.length) {
      const minBoundary = start + Math.max(1, Math.floor((end - start) * 0.45));
      end = findBoundary(input, start, end, minBoundary, "。！？；")
        ?? findBoundary(input, start, end, minBoundary, "，、")
        ?? findWhitespaceBoundary(input, start, end, minBoundary)
        ?? end;
    }
    const chunk = input.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    start = end;
    while (start < input.length && /\s/u.test(input[start])) start += 1;
  }
  return chunks.length ? chunks : [input.slice(0, limit)];
}

function findBoundary(input: string, start: number, end: number, minBoundary: number, chars: string): number | null {
  for (let i = end - 1; i >= minBoundary; i -= 1) {
    if (chars.includes(input[i])) return i + 1;
  }
  return null;
}

function findWhitespaceBoundary(input: string, start: number, end: number, minBoundary: number): number | null {
  for (let i = end - 1; i >= minBoundary; i -= 1) {
    if (/\s/u.test(input[i])) return i;
  }
  return null;
}

function isPcm16EdgeSilenceTrimEnabled(): boolean {
  const value = process.env.JOI_COSYVOICE_PCM16_EDGE_SILENCE_TRIM_V0;
  return value === "true" || value === "1";
}

function trimPcm16WavSilence(bytes: Uint8Array): Uint8Array {
  if (!isPcm16EdgeSilenceTrimEnabled()) return bytes;
  const parsed = parseWavChunk(bytes);
  if (!parsed) return bytes;
  const fmt = parsePcm16WavFormat(parsed.fmt);
  if (!fmt) return bytes;
  const frameCount = Math.floor(parsed.data.byteLength / fmt.blockAlign);
  if (frameCount <= 0) return bytes;
  const firstActive = findFirstActivePcm16Frame(parsed.data, fmt);
  if (firstActive === null) return bytes;
  const lastActive = findLastActivePcm16Frame(parsed.data, fmt);
  if (lastActive === null || lastActive < firstActive) return bytes;

  const minTrimFrames = Math.max(1, Math.floor((fmt.sampleRate * WAV_SILENCE_TRIM_MIN_MS) / 1000));
  const keepFrames = Math.max(1, Math.floor((fmt.sampleRate * WAV_SILENCE_TRIM_KEEP_MS) / 1000));
  const leadingSilentFrames = firstActive;
  const trailingSilentFrames = frameCount - lastActive - 1;
  const startFrame = leadingSilentFrames >= minTrimFrames ? Math.max(0, firstActive - keepFrames) : 0;
  const endFrame = trailingSilentFrames >= minTrimFrames ? Math.min(frameCount, lastActive + 1 + keepFrames) : frameCount;
  if (startFrame === 0 && endFrame === frameCount) return bytes;
  if (endFrame <= startFrame) return bytes;
  const minRemainingFrames = Math.max(1, Math.floor((fmt.sampleRate * WAV_SILENCE_TRIM_MIN_REMAINING_MS) / 1000));
  if (endFrame - startFrame < minRemainingFrames) return bytes;

  const dataStart = startFrame * fmt.blockAlign;
  const dataEnd = endFrame * fmt.blockAlign;
  return buildPcmWavChunk(parsed.fmt, parsed.data.slice(dataStart, dataEnd));
}

interface Pcm16WavFormat {
  readonly channels: number;
  readonly sampleRate: number;
  readonly blockAlign: number;
}

function parsePcm16WavFormat(fmt: Uint8Array): Pcm16WavFormat | null {
  if (fmt.byteLength < 16) return null;
  const view = new DataView(fmt.buffer, fmt.byteOffset, fmt.byteLength);
  const audioFormat = view.getUint16(0, true);
  const channels = view.getUint16(2, true);
  const sampleRate = view.getUint32(4, true);
  const blockAlign = view.getUint16(12, true);
  const bitsPerSample = view.getUint16(14, true);
  if (audioFormat !== 1 || bitsPerSample !== 16 || (channels !== 1 && channels !== 2) || blockAlign !== channels * 2 || sampleRate !== DEFAULT_AUDIO_SAMPLE_RATE) return null;
  return { channels, sampleRate, blockAlign };
}

function pcm16FramePeak(data: Uint8Array, frameIndex: number, fmt: Pcm16WavFormat): number {
  const offset = frameIndex * fmt.blockAlign;
  if (offset + fmt.blockAlign > data.byteLength) return 0;
  const view = new DataView(data.buffer, data.byteOffset + offset, fmt.blockAlign);
  let peak = 0;
  for (let channel = 0; channel < fmt.channels; channel += 1) {
    peak = Math.max(peak, Math.abs(view.getInt16(channel * 2, true)));
  }
  return peak;
}

function findFirstActivePcm16Frame(data: Uint8Array, fmt: Pcm16WavFormat): number | null {
  const frameCount = Math.floor(data.byteLength / fmt.blockAlign);
  for (let frame = 0; frame < frameCount; frame += 1) {
    if (pcm16FramePeak(data, frame, fmt) > WAV_SILENCE_TRIM_THRESHOLD) return frame;
  }
  return null;
}

function findLastActivePcm16Frame(data: Uint8Array, fmt: Pcm16WavFormat): number | null {
  const frameCount = Math.floor(data.byteLength / fmt.blockAlign);
  for (let frame = frameCount - 1; frame >= 0; frame -= 1) {
    if (pcm16FramePeak(data, frame, fmt) > WAV_SILENCE_TRIM_THRESHOLD) return frame;
  }
  return null;
}

function buildPcmWavChunk(fmt: Uint8Array, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + 8 + fmt.byteLength + 8 + data.byteLength);
  const view = new DataView(out.buffer);
  writeAscii(out, 0, "RIFF");
  view.setUint32(4, out.byteLength - 8, true);
  writeAscii(out, 8, "WAVE");
  writeAscii(out, 12, "fmt ");
  view.setUint32(16, fmt.byteLength, true);
  out.set(fmt, 20);
  const dataHeader = 20 + fmt.byteLength;
  writeAscii(out, dataHeader, "data");
  view.setUint32(dataHeader + 4, data.byteLength, true);
  out.set(data, dataHeader + 8);
  return out;
}

function mergeWavChunks(chunks: Uint8Array[]): Uint8Array | null {
  if (chunks.length === 0) return null;
  if (chunks.length === 1) return chunks[0];
  const parsed = chunks.map(parseWavChunk);
  if (parsed.some((item) => item === null)) return null;
  const first = parsed[0];
  if (!first) return null;
  for (const item of parsed) {
    if (!item || !bytesEqual(item.fmt, first.fmt)) return null;
  }
  const dataLength = parsed.reduce((sum, item) => sum + (item?.data.byteLength ?? 0), 0);
  const fmtLength = first.fmt.byteLength;
  const out = new Uint8Array(12 + 8 + fmtLength + 8 + dataLength);
  const view = new DataView(out.buffer);
  writeAscii(out, 0, "RIFF");
  view.setUint32(4, out.byteLength - 8, true);
  writeAscii(out, 8, "WAVE");
  writeAscii(out, 12, "fmt ");
  view.setUint32(16, fmtLength, true);
  out.set(first.fmt, 20);
  const dataHeader = 20 + fmtLength;
  writeAscii(out, dataHeader, "data");
  view.setUint32(dataHeader + 4, dataLength, true);
  let cursor = dataHeader + 8;
  for (const item of parsed) {
    if (!item) continue;
    out.set(item.data, cursor);
    cursor += item.data.byteLength;
  }
  return out;
}

function isCompleteWav(bytes: Uint8Array): boolean {
  return parseWavChunk(bytes) !== null;
}

function parseWavChunk(bytes: Uint8Array): ParsedWavChunk | null {
  if (bytes.byteLength < 44) return null;
  if (readAscii(bytes, 0, 4) !== "RIFF" || readAscii(bytes, 8, 4) !== "WAVE") return null;
  let offset = 12;
  let fmt: Uint8Array | null = null;
  let data: Uint8Array | null = null;
  while (offset + 8 <= bytes.byteLength) {
    const id = readAscii(bytes, offset, 4);
    const size = new DataView(bytes.buffer, bytes.byteOffset + offset + 4, 4).getUint32(0, true);
    const start = offset + 8;
    const stop = start + size;
    if (stop > bytes.byteLength) return null;
    if (id === "fmt ") fmt = bytes.slice(start, stop);
    if (id === "data") data = bytes.slice(start, stop);
    offset = stop + (size % 2);
  }
  return fmt && data ? { fmt, data } : null;
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) out += String.fromCharCode(bytes[offset + i] ?? 0);
  return out;
}

function writeAscii(bytes: Uint8Array, offset: number, value: string): void {
  for (let i = 0; i < value.length; i += 1) bytes[offset + i] = value.charCodeAt(i);
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function concatBytes(a: Uint8Array<ArrayBufferLike>, b: Uint8Array<ArrayBufferLike>): Uint8Array {
  if (a.byteLength === 0) return b;
  if (b.byteLength === 0) return a;
  const out = new Uint8Array(a.byteLength + b.byteLength);
  out.set(a, 0);
  out.set(b, a.byteLength);
  return out;
}

function takeNextJoiWavFrame(buffer: Uint8Array<ArrayBufferLike>): JoiChunkFrameReadResult | null {
  const newline = indexOfByte(buffer, 10);
  if (newline < 0) return null;
  const header = new TextDecoder().decode(buffer.slice(0, newline)).trim();
  if (/^JOI-END\s+\d+$/u.test(header)) {
    return { ok: true, kind: "end", remaining: buffer.slice(newline + 1) };
  }
  if (/^JOI-ERROR\s+/u.test(header)) {
    return { ok: false, reason: "streaming_sidecar_error" };
  }
  const match = /^JOI-CHUNK\s+(\d+)\s+(\d+)\s+wav$/u.exec(header);
  if (!match) return { ok: false, reason: "streaming_chunk_header_invalid" };
  const index = Number(match[1]);
  const byteLength = Number(match[2]);
  if (!Number.isInteger(index) || index < 0 || !Number.isInteger(byteLength) || byteLength < 0) {
    return { ok: false, reason: "streaming_chunk_header_invalid" };
  }
  const payloadStart = newline + 1;
  const payloadEnd = payloadStart + byteLength;
  if (buffer.byteLength < payloadEnd) return null;
  return {
    ok: true,
    kind: "chunk",
    index,
    payload: buffer.slice(payloadStart, payloadEnd),
    remaining: buffer.slice(payloadEnd),
  };
}

function copyBytes(bytes: Uint8Array<ArrayBufferLike>): Uint8Array {
  const out = new Uint8Array(bytes.byteLength);
  out.set(bytes);
  return out;
}

function indexOfByte(buffer: Uint8Array<ArrayBufferLike>, value: number): number {
  for (let i = 0; i < buffer.byteLength; i += 1) {
    if (buffer[i] === value) return i;
  }
  return -1;
}

function classifyAudioChunkSize(byteLength: number): string {
  if (byteLength <= 0) return "empty";
  if (byteLength < 16_384) return "tiny";
  if (byteLength < 128_000) return "small";
  if (byteLength < 512_000) return "medium";
  return "large";
}

function diagnosticsKey(sessionId: string, turnId: string): string {
  return `${sessionId}:${turnId}`;
}

function boundedPreview(value: string, maxChars = 80): string {
  return value.length > maxChars ? value.slice(0, maxChars) : value;
}

const MARKDOWN_BOLD_PLACEHOLDER = "\u0000JOI_MARKDOWN_BOLD\u0000";

const STAGE_DIRECTION_PARENTHESES_PATTERN = /[（(]([^（）()]{1,40})[）)]/g;
const STAGE_DIRECTION_HINT_PATTERN = /停顿|暂停|沉默|静默|呼吸|换气|叹气|轻声|低声|语气|语调|稍等|pause|breath|silence|sigh/i;
const STAGE_DIRECTION_PHRASE_PATTERN = /(^|[。！？!?\n])\s*(?:此处|这里|现在)?\s*(?:停顿|暂停|沉默|静默)(?:一下|片刻|一会儿)?\s*[。.!！]?/gm;

function stripStageDirectionParentheticalsForSpeech(text: string): string {
  return text.replace(STAGE_DIRECTION_PARENTHESES_PATTERN, (match, inner: string) => (
    STAGE_DIRECTION_HINT_PATTERN.test(inner) ? "" : match
  ));
}

function stripStageDirectionPhrasesForSpeech(text: string): string {
  return text.replace(STAGE_DIRECTION_PHRASE_PATTERN, (_match, prefix: string) => prefix || "");
}

function sanitizeStageDirectionsPreservingMarkdown(text: string): string {
  const protectedText = text.replace(/\*\*/g, MARKDOWN_BOLD_PLACEHOLDER);
  const sanitized = sanitizeStageDirections(protectedText).cleanText;
  return sanitized.replace(new RegExp(MARKDOWN_BOLD_PLACEHOLDER, "g"), "**");
}

function normalizeTtsSpeechText(text: string): TtsSpeechNormalizationResult {
  const originalText = text;
  const rulesApplied: string[] = [];
  const markdownLikeInputDetected = /\*\*|```|^\s*(?:[-*•]|\d+[.、)])\s+|^\s*(?:-{3,}|\*{3,}|_{3,})\s*$|[`|→⇒➡]|->|=>/m.test(text);
  let speechText = text;

  const applyRule = (rule: string, next: string) => {
    if (next !== speechText) {
      rulesApplied.push(rule);
      speechText = next;
    }
  };

  applyRule("code_fence", speechText.replace(/^\s*```.*$/gm, ""));
  applyRule("markdown_horizontal_rule", speechText.replace(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/gm, ""));
  applyRule("stage_direction_parenthetical", stripStageDirectionParentheticalsForSpeech(speechText));
  applyRule("stage_direction_phrase", stripStageDirectionPhrasesForSpeech(speechText));
  applyRule("markdown_bold_marker", speechText.replace(/\*\*/g, ""));
  applyRule("inline_code_marker", speechText.replace(/`([^`]+)`/g, "$1").replace(/`/g, ""));
  applyRule("symbol_arrow", speechText.replace(/→|⇒|➡|->|=>/g, "，然后"));
  applyRule("table_pipe", speechText.replace(/\s*\|\s*/g, "，"));
  applyRule("heading_marker", speechText.replace(/^\s{0,3}#{1,6}\s+/gm, ""));
  applyRule("list_marker", speechText
    .replace(/^\s*(\d+)[.、)]\s*/gm, (_match, index: string) => `第${index}点，`)
    .replace(/^\s*[-*•]\s*/gm, "另外，"));
  applyRule("whitespace_collapse", speechText
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{2,}/g, "\n")
    .replace(/\s*\n\s*/g, "。")
    .replace(/。{2,}/g, "。")
    .replace(/，。/g, "。")
    .trim());

  if (speechText.length === 0 && originalText.trim().length > 0) {
    speechText = originalText.trim();
  }

  const changed = speechText !== originalText;
  return {
    originalText,
    speechText,
    changed,
    rulesApplied: Array.from(new Set(rulesApplied)),
    markdownLikeInputDetected,
    changedReason: changed
      ? (rulesApplied.some((rule) => rule.startsWith("stage_direction")) ? "markdown_or_stage_direction_text" : (markdownLikeInputDetected ? "markdown_or_structured_text" : "text_whitespace_normalized"))
      : "none",
  };
}

function cloneSegmentArtifactDiagnostic(input: CosyVoiceTtsSegmentArtifactDiagnostic): CosyVoiceTtsSegmentArtifactDiagnostic {
  return { ...input };
}

function cloneSynthesisDiagnostics(input: CosyVoiceTtsSynthesisDiagnostics): CosyVoiceTtsSynthesisDiagnostics {
  return {
    ...input,
    ttsChunkCharLengths: input.ttsChunkCharLengths.slice(),
    ttsChunkDurationsMs: input.ttsChunkDurationsMs.slice(),
    ttsSpeechNormalizationRulesApplied: input.ttsSpeechNormalizationRulesApplied.slice(),
    segmentArtifacts: input.segmentArtifacts.map(cloneSegmentArtifactDiagnostic),
    chunkSizeClasses: input.chunkSizeClasses.slice(),
  };
}

function redactSynthesisDiagnosticsForObservation(input: CosyVoiceTtsSynthesisDiagnostics): CosyVoiceTtsSynthesisDiagnostics {
  return {
    ...cloneSynthesisDiagnostics(input),
    ttsInputPreview: "",
    ttsSpeechTextPreview: "",
    ttsFirstChunkTextPreview: "",
  };
}

function percentile(sorted: number[], ratio: number): number | null {
  if (!sorted.length) return null;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * ratio) - 1));
  return sorted[index] ?? null;
}

function dominantTtsLatencyBucket(input: {
  readonly requestToFirstChunkStartMs: number | null;
  readonly firstChunkDurationMs: number | null;
  readonly laterChunkDurationMs: number | null;
  readonly mergeDurationMs: number;
  readonly artifactWriteDurationMs: number;
  readonly firstChunkCompleteToArtifactReadyMs: number | null;
}): CosyVoiceTtsLatencyBucket {
  const candidates: Array<[CosyVoiceTtsLatencyBucket, number | null]> = [
    ["tts_queue", input.requestToFirstChunkStartMs],
    ["first_chunk_synthesis", input.firstChunkDurationMs],
    ["later_chunk_synthesis", input.laterChunkDurationMs],
    ["wav_merge", input.mergeDurationMs],
    ["artifact_write", input.artifactWriteDurationMs],
    ["artifact_after_completion_architecture", input.firstChunkCompleteToArtifactReadyMs],
  ];
  let best: [CosyVoiceTtsLatencyBucket, number] | null = null;
  for (const [bucket, value] of candidates) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) continue;
    if (!best || value > best[1]) best = [bucket, value];
  }
  return best?.[0] ?? "unknown";
}

function buildSynthesisDiagnostics(input: {
  readonly providerVersion: string;
  readonly inputText: string;
  readonly originalRequestText: string;
  readonly speechNormalization: TtsSpeechNormalizationResult;
  readonly synthesisTexts: readonly string[];
  readonly ttsRequestStartedAt: number;
  readonly ttsChunkingStartedAt: number;
  readonly ttsChunkingCompletedAt: number;
  readonly chunkTimings: readonly ChunkSynthesisTiming[];
  readonly synthesisCompletedAtMs: number;
  readonly mergeStartedAtMs: number;
  readonly mergeCompletedAtMs: number;
  readonly artifactWriteStartedAtMs: number;
  readonly artifactWriteCompletedAtMs: number;
  readonly providerMode: CosyVoice3StreamingProviderMode;
  readonly cosyVoice3StreamingVerticalSliceEnabled: boolean;
  readonly cosyVoice3StreamingUrlConfigured: boolean;
  readonly ttsFirstByteAt: number | null;
  readonly ttsFirstChunkAt: number | null;
  readonly ttsFirstPlayableAt: number | null;
  readonly streamResponseCompletedAt: number | null;
  readonly chunkFormatClass: CosyVoice3StreamingChunkFormatClass | null;
  readonly chunkSizeClasses: readonly string[];
  readonly playbackUnderrunCount: number | null;
  readonly segmentQueueGapMs: number | null;
  readonly artifactRouteUsed: boolean;
  readonly cosyVoice3StreamingFallbackUsed: boolean;
  readonly cosyVoice3StreamingFallbackReason: string | null;
  readonly cosyVoice3StreamingErrorClass: string | null;
  readonly streamingVoiceEnabled: boolean;
  readonly segmentArtifacts: readonly CosyVoiceTtsSegmentArtifactDiagnostic[];
}): CosyVoiceTtsSynthesisDiagnostics {
  const firstChunk = input.chunkTimings[0];
  const chunkDurations = input.chunkTimings.map((item) => item.durationMs).filter((value) => Number.isFinite(value) && value >= 0);
  const sortedDurations = chunkDurations.slice().sort((a, b) => a - b);
  const slowest = input.chunkTimings.reduce<ChunkSynthesisTiming | null>((best, item) => {
    if (!best || item.durationMs > best.durationMs) return item;
    return best;
  }, null);
  const requestToFirstChunkStartMs = firstChunk ? Math.max(0, firstChunk.startedAt - input.ttsRequestStartedAt) : null;
  const requestToFirstChunkCompleteMs = firstChunk ? Math.max(0, firstChunk.completedAt - input.ttsRequestStartedAt) : null;
  const firstChunkDurationMs = firstChunk ? firstChunk.durationMs : null;
  const laterChunkDurationMs = input.chunkTimings.length > 1
    ? input.chunkTimings.slice(1).reduce((sum, item) => sum + item.durationMs, 0)
    : null;
  const mergeDurationMs = Math.max(0, input.mergeCompletedAtMs - input.mergeStartedAtMs);
  const artifactWriteDurationMs = Math.max(0, input.artifactWriteCompletedAtMs - input.artifactWriteStartedAtMs);
  const firstChunkCompleteToArtifactReadyMs = firstChunk
    ? Math.max(0, input.artifactWriteCompletedAtMs - firstChunk.completedAt)
    : null;
  const requestToArtifactReadyMs = Math.max(0, input.artifactWriteCompletedAtMs - input.ttsRequestStartedAt);
  const bucket = dominantTtsLatencyBucket({
    requestToFirstChunkStartMs,
    firstChunkDurationMs,
    laterChunkDurationMs,
    mergeDurationMs,
    artifactWriteDurationMs,
    firstChunkCompleteToArtifactReadyMs,
  });
  const ttsChunkCount = input.chunkTimings.length || input.synthesisTexts.length;
  const ttsRequestToFirstByteMs = input.ttsFirstByteAt !== null ? Math.max(0, input.ttsFirstByteAt - input.ttsRequestStartedAt) : null;
  const ttsRequestToFirstPlayableMs = input.ttsFirstPlayableAt !== null ? Math.max(0, input.ttsFirstPlayableAt - input.ttsRequestStartedAt) : null;
  const firstPlayableBeforeFullResponse = input.ttsFirstPlayableAt !== null && input.streamResponseCompletedAt !== null
    ? input.ttsFirstPlayableAt < input.streamResponseCompletedAt
    : null;
  const legacySegmentFallback = input.streamingVoiceEnabled && input.segmentArtifacts.length === 0;
  return {
    ttsProvider: input.providerVersion,
    ttsVoice: "default",
    ttsFormat: "audio/wav",
    ttsRequestStartedAt: input.ttsRequestStartedAt,
    ttsRequestEndedAt: input.artifactWriteCompletedAtMs,
    ttsRequestDurationMs: requestToArtifactReadyMs,
    ttsInputCharLength: input.inputText.length,
    ttsInputPreview: boundedPreview(input.inputText),
    ttsSpeechNormalizationEnabled: true,
    ttsSpeechNormalizationChanged: input.speechNormalization.changed,
    ttsSpeechNormalizationRulesApplied: input.speechNormalization.rulesApplied.slice(),
    ttsOriginalRequestTextCharLength: input.originalRequestText.length,
    ttsSpeechTextCharLength: input.inputText.length,
    ttsSpeechTextPreview: boundedPreview(input.inputText),
    ttsSpeechTextChangedReason: input.speechNormalization.changedReason,
    ttsMarkdownLikeInputDetected: input.speechNormalization.markdownLikeInputDetected,
    ttsChunkingStartedAt: input.ttsChunkingStartedAt,
    ttsChunkingCompletedAt: input.ttsChunkingCompletedAt,
    ttsChunkCount,
    ttsChunkCharLengths: input.chunkTimings.length
      ? input.chunkTimings.map((chunk) => chunk.charLength)
      : input.synthesisTexts.map((chunk) => chunk.length),
    ttsChunkingStrategy: input.synthesisTexts.length > 1 ? "punctuation_aware" : "single_call",
    ttsFirstChunkTextPreview: boundedPreview(input.synthesisTexts[0] ?? ""),
    ttsLongestChunkCharLength: input.synthesisTexts.reduce((max, chunk) => Math.max(max, chunk.length), 0),
    ttsFirstChunkStartedAt: firstChunk?.startedAt ?? null,
    ttsFirstChunkCompletedAt: firstChunk?.completedAt ?? null,
    ttsRequestToFirstChunkStartMs: requestToFirstChunkStartMs,
    ttsRequestToFirstChunkCompleteMs: requestToFirstChunkCompleteMs,
    ttsFirstChunkDurationMs: firstChunkDurationMs,
    ttsChunkDurationsMs: chunkDurations.slice(0, 16),
    ttsChunkDurationP50Ms: percentile(sortedDurations, 0.5),
    ttsChunkDurationP95Ms: percentile(sortedDurations, 0.95),
    ttsChunkDurationMaxMs: sortedDurations.length ? sortedDurations[sortedDurations.length - 1] : null,
    ttsSlowestChunkIndex: slowest?.chunkIndex ?? null,
    ttsSlowestChunkDurationMs: slowest?.durationMs ?? null,
    ttsSlowestChunkCharLength: slowest?.charLength ?? null,
    ttsMergeStartedAt: input.mergeStartedAtMs,
    ttsMergeCompletedAt: input.mergeCompletedAtMs,
    ttsMergeDurationMs: mergeDurationMs,
    ttsArtifactWriteStartedAt: input.artifactWriteStartedAtMs,
    ttsArtifactWriteCompletedAt: input.artifactWriteCompletedAtMs,
    ttsArtifactWriteDurationMs: artifactWriteDurationMs,
    audioArtifactReadyAt: input.artifactWriteCompletedAtMs,
    ttsCompletedAt: input.artifactWriteCompletedAtMs,
    ttsCompleteToArtifactReadyMs: Math.max(0, input.artifactWriteCompletedAtMs - input.synthesisCompletedAtMs),
    ttsFirstChunkCompleteToArtifactReadyMs: firstChunkCompleteToArtifactReadyMs,
    ttsRequestToArtifactReadyMs: requestToArtifactReadyMs,
    dominantTtsLatencyBucket: bucket,
    ttsLatencyWarning: bucket === "artifact_after_completion_architecture" ? "first_chunk_ready_before_final_artifact" : "artifact_after_completion_path",
    ttsFirstAudioAvailableDuringSynthesis: input.streamingVoiceEnabled && input.segmentArtifacts.length > 0,
    providerMode: input.providerMode,
    ttsProviderMode: input.providerMode,
    cosyVoice3StreamingVerticalSliceEnabled: input.cosyVoice3StreamingVerticalSliceEnabled,
    cosyVoice3StreamingUrlConfigured: input.cosyVoice3StreamingUrlConfigured,
    ttsFirstByteAt: input.ttsFirstByteAt,
    ttsFirstChunkAt: input.ttsFirstChunkAt,
    ttsFirstPlayableAt: input.ttsFirstPlayableAt,
    streamResponseCompletedAt: input.streamResponseCompletedAt,
    ttsRequestToFirstByteMs,
    ttsRequestToFirstPlayableMs,
    firstPlayableBeforeFullResponse,
    chunkFormatClass: input.chunkFormatClass,
    chunkSizeClasses: input.chunkSizeClasses.slice(0, 16),
    playbackUnderrunCount: input.playbackUnderrunCount,
    segmentQueueGapMs: input.segmentQueueGapMs,
    artifactRouteUsed: input.artifactRouteUsed,
    cosyVoice3StreamingFallbackUsed: input.cosyVoice3StreamingFallbackUsed,
    cosyVoice3StreamingFallbackReason: input.cosyVoice3StreamingFallbackReason,
    cosyVoice3StreamingErrorClass: input.cosyVoice3StreamingErrorClass,
    streamingVoiceEnabled: input.streamingVoiceEnabled,
    llmStreamingEnabled: false,
    ttsSegmentCount: input.segmentArtifacts.length,
    ttsFirstSegmentTextReadyAt: input.segmentArtifacts[0]?.artifactReadyAt ?? null,
    ttsFirstSegmentSynthesisStartedAt: input.segmentArtifacts[0]?.synthesisStartedAt ?? null,
    ttsFirstSegmentArtifactReadyAt: input.segmentArtifacts[0]?.artifactReadyAt ?? null,
    finalMergedArtifactReadyAt: input.artifactWriteCompletedAtMs,
    finalMergedArtifactStatus: "ready",
    segmentArtifactCount: input.segmentArtifacts.length,
    segmentArtifacts: input.segmentArtifacts.map((item) => ({ ...item })),
    streamingFallbackUsed: input.cosyVoice3StreamingFallbackUsed || legacySegmentFallback,
    streamingFallbackReason: input.cosyVoice3StreamingFallbackUsed
      ? input.cosyVoice3StreamingFallbackReason
      : (legacySegmentFallback ? "no_segment_artifact_written" : null),
  };
}

function sanitizeLogReason(value: string): string {
  return value.replace(/[\r\n]+/g, " ").slice(0, 160);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function ensureLeadingSlash(value: string): string {
  return value.startsWith("/") ? value : `/${value}`;
}

function safeRequestId(sessionId: string, turnId: string): string {
  return `${safePathSegment(sessionId, "session")}-${safePathSegment(turnId, "turn")}`.slice(0, 120);
}

function audioArtifactUrl(sessionId: string, turnId: string): string {
  return `/audio/tts-audio/${encodeURIComponent(sessionId)}/${encodeURIComponent(`${turnId}.wav`)}`;
}

function safePathSegment(value: string, fallback: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 120);
  return cleaned || fallback;
}
