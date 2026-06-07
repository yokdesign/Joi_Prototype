import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { StreamingTTSProvider } from "./interfaces.js";
import { sanitizeStageDirections } from "./stageDirectionSanitizer.js";
import {
  wrapMainVoiceAudioArtifactResult,
  type MainVoiceAudioArtifactObservation,
} from "../voice/mainVoiceAudioArtifactWrapper.js";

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
  maxCharsPerCall: 240,
  timeoutMs: 15_000,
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
    let inputText = sanitized.cleanText;
    if (!inputText || inputText.trim().length === 0) {
      onChunk("", true, Date.now());
      return;
    }

    if (inputText.length > this.maxCharsPerCall) {
      console.warn(
        `[CosyVoiceTTS] text truncated from ${inputText.length} to ${this.maxCharsPerCall} chars ` +
        `session=${sessionId} turn=${turnId}`
      );
      inputText = inputText.slice(0, this.maxCharsPerCall);
    }

    const textChunks = chunkText(inputText, this.chunkSize);
    const key = `${sessionId}:${turnId}`;
    const controller = new AbortController();
    this.active.set(key, controller);

    try {
      const synthesisStartedAtMs = Date.now();
      const wavBytes = await this.trySynthesize(inputText, controller, sessionId, turnId);
      const synthesisCompletedAtMs = Date.now();
      if (controller.signal.aborted) return;

      if (!wavBytes || wavBytes.byteLength === 0) {
        await this.emitTextChunks(textChunks, onChunk, controller);
        return;
      }

      const artifact = await this.dumpAudioFile(sessionId, turnId, wavBytes).catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[CosyVoiceTTS] audio dump failed: ${msg} session=${sessionId} turn=${turnId}`);
        return undefined;
      });

      if (artifact) {
        this.observeArtifactLifecycle({
          sessionId,
          turnId,
          inputText,
          artifact,
          synthesisStartedAtMs,
          synthesisCompletedAtMs,
        });
      }

      console.log(
        `[CosyVoiceTTS] completed: ${wavBytes.byteLength} audio bytes session=${sessionId} turn=${turnId}`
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
  ): Promise<Uint8Array | null> {
    const url = `${this.baseUrl}${this.endpointPath}`;
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          request_id: safeRequestId(sessionId, turnId),
          speed: this.speed,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        console.warn(
          `[CosyVoiceTTS] OPC synth HTTP ${response.status}; falling back to text chunks ` +
          `session=${sessionId} turn=${turnId}`
        );
        return null;
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("audio/wav") && !contentType.includes("audio/x-wav")) {
        console.warn(
          `[CosyVoiceTTS] unexpected content-type '${contentType || "unknown"}'; accepting bytes ` +
          `session=${sessionId} turn=${turnId}`
        );
      }

      return new Uint8Array(await response.arrayBuffer());
    } catch (err: unknown) {
      if (controller.signal.aborted) return null;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(
        `[CosyVoiceTTS] OPC synth unavailable; falling back to text chunks ` +
        `session=${sessionId} turn=${turnId} reason=${msg}`
      );
      return null;
    } finally {
      clearTimeout(timeout);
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
