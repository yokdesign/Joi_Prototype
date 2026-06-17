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
  private readonly completedArtifactKeys = new Set<string>();
  private readonly baseUrl: string;
  private readonly endpointPath: string;
  private readonly speed: number;
  private readonly maxCharsPerCall: number;
  private readonly timeoutMs: number;
  private readonly audioRootDir: string;
  private readonly chunkSize: number;
  private readonly streamingVerticalSliceEnabled: boolean;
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
    this.artifactLifecycleObserver = config.artifactLifecycleObserver;
  }

  getLastSynthesisDiagnostics(sessionId: string, turnId: string): CosyVoiceTtsSynthesisDiagnostics | undefined {
    const diagnostics = this.synthesisDiagnostics.get(diagnosticsKey(sessionId, turnId));
    return diagnostics ? cloneSynthesisDiagnostics(diagnostics) : undefined;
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
    this.active.set(key, controller);

    try {
      const synthesisStartedAtMs = ttsRequestStartedAt;
      const audioChunks: Uint8Array[] = [];
      const chunkTimings: ChunkSynthesisTiming[] = [];
      const segmentArtifacts: CosyVoiceTtsSegmentArtifactDiagnostic[] = [];
      let failure: SynthesisFailure | null = null;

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
        audioChunks.push(result.bytes);
        if (this.streamingVerticalSliceEnabled) {
          const segmentWriteStartedAt = Date.now();
          try {
            const segmentArtifact = await this.dumpSegmentAudioFile(sessionId, turnId, i, result.bytes);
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
            });
            onChunk(synthesisTexts[i], i === synthesisTexts.length - 1, segmentWriteCompletedAt);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.warn(`[CosyVoiceTTS] streaming segment artifact unavailable: ${msg}`);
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
        streamingVoiceEnabled: this.streamingVerticalSliceEnabled,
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
      if (!this.streamingVerticalSliceEnabled || segmentArtifacts.length === 0) {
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
    while (this.synthesisDiagnostics.size > 128) {
      const first = this.synthesisDiagnostics.keys().next().value;
      if (!first) break;
      this.synthesisDiagnostics.delete(first);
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

function cloneSynthesisDiagnostics(input: CosyVoiceTtsSynthesisDiagnostics): CosyVoiceTtsSynthesisDiagnostics {
  return {
    ...input,
    ttsChunkCharLengths: input.ttsChunkCharLengths.slice(),
    ttsChunkDurationsMs: input.ttsChunkDurationsMs.slice(),
    ttsSpeechNormalizationRulesApplied: input.ttsSpeechNormalizationRulesApplied.slice(),
    segmentArtifacts: input.segmentArtifacts.map((item) => ({ ...item })),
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
    ttsChunkCount: input.synthesisTexts.length,
    ttsChunkCharLengths: input.synthesisTexts.map((chunk) => chunk.length),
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
    streamingFallbackUsed: input.streamingVoiceEnabled && input.segmentArtifacts.length === 0,
    streamingFallbackReason: input.streamingVoiceEnabled && input.segmentArtifacts.length === 0 ? "no_segment_artifact_written" : null,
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
