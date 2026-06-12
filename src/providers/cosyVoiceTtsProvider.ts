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
  artifactLifecycleObserver?: (observation: MainVoiceAudioArtifactObservation) => void;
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
  private readonly baseUrl: string;
  private readonly endpointPath: string;
  private readonly speed: number;
  private readonly maxCharsPerCall: number;
  private readonly timeoutMs: number;
  private readonly audioRootDir: string;
  private readonly chunkSize: number;
  private readonly artifactLifecycleObserver?: (observation: MainVoiceAudioArtifactObservation) => void;

  constructor(config: CosyVoiceTtsProviderConfig = {}) {
    this.baseUrl = trimTrailingSlash(config.baseUrl ?? DEFAULTS.baseUrl);
    this.endpointPath = ensureLeadingSlash(config.endpointPath ?? DEFAULTS.endpointPath);
    this.speed = config.speed ?? DEFAULTS.speed;
    this.maxCharsPerCall = config.maxCharsPerCall ?? DEFAULTS.maxCharsPerCall;
    this.timeoutMs = config.timeoutMs ?? DEFAULTS.timeoutMs;
    this.audioRootDir = config.audioRootDir ?? join(process.cwd(), "artifacts", "tts-audio");
    this.chunkSize = config.chunkSize ?? DEFAULTS.chunkSize;
    this.artifactLifecycleObserver = config.artifactLifecycleObserver;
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

    const sanitized = sanitizeStageDirections(text);
    const inputText = sanitized.cleanText;
    if (!inputText || inputText.trim().length === 0) {
      onChunk("", true, Date.now());
      return;
    }

    const textChunks = chunkText(inputText, this.chunkSize);
    const synthesisTexts = splitTextForSynthesis(inputText, this.maxCharsPerCall);
    const key = `${sessionId}:${turnId}`;
    const controller = new AbortController();
    this.active.set(key, controller);

    try {
      const synthesisStartedAtMs = Date.now();
      const audioChunks: Uint8Array[] = [];
      let failure: SynthesisFailure | null = null;

      for (let i = 0; i < synthesisTexts.length; i += 1) {
        if (controller.signal.aborted) return;
        const result = await this.trySynthesize(
          synthesisTexts[i],
          controller,
          sessionId,
          turnId,
          i + 1,
          synthesisTexts.length,
        );
        if (controller.signal.aborted) return;
        if (!result.ok) {
          failure = result;
          break;
        }
        audioChunks.push(result.bytes);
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

      const wavBytes = mergeWavChunks(audioChunks);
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

      const artifact = await this.dumpAudioFile(sessionId, turnId, wavBytes).catch((err: unknown) => {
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
          failedAtMs: Date.now(),
        });
        return undefined;
      });

      if (!artifact) {
        await this.emitTextChunks(textChunks, onChunk, controller);
        return;
      }

      this.observeArtifactLifecycle({
        sessionId,
        turnId,
        inputText,
        artifact,
        synthesisStartedAtMs,
        synthesisCompletedAtMs,
      });

      console.log(
        `[CosyVoiceTTS] completed: ${wavBytes.byteLength} audio bytes session=${sessionId} turn=${turnId} chunks=${synthesisTexts.length}`
      );
      await this.emitTextChunks(textChunks, onChunk, controller);
    } finally {
      this.active.delete(key);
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

  private observeArtifactLifecycle(input: {
    readonly sessionId: string;
    readonly turnId: string;
    readonly inputText: string;
    readonly artifact: DumpedAudioArtifact;
    readonly synthesisStartedAtMs: number;
    readonly synthesisCompletedAtMs: number;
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
      });
      this.artifactLifecycleObserver?.(observation);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[CosyVoiceTTS] audio lifecycle observation failed: ${msg} session=${input.sessionId} turn=${input.turnId}`);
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
