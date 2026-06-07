/**
 * SenseVoiceAsrProvider — DEC-114 (roadmap S1).
 *
 * Dev-only, env-gated real ASR provider that recognizes whole utterances via an
 * OPC-resident SenseVoiceSmall HTTP service. It implements the existing
 * (permanently frozen) `StreamingASRProvider` interface without changing it.
 *
 * Constraint: `StreamingASRProvider.flushFinal` is synchronous (called
 * synchronously from `turnController.ingestAudio`), and `interfaces.ts` cannot
 * become async. So this provider buffers PCM during `pushFrame` and performs a
 * *synchronous, blocking* HTTP call inside `flushFinal`. Blocking the event loop
 * is acceptable only for dev-only single-session smoke; production streaming/async
 * ASR is deferred to a later roadmap stage (Docs/138 S2+).
 *
 * The recognizer is injectable so unit tests touch no network/process.
 */
import { execFileSync } from "node:child_process";
import type { AudioFrame, CurrentTurnTranscript } from "../types.js";

export interface SenseVoiceAsrRecognizeResult {
  readonly text: string;
  readonly raw?: string;
  readonly inferMs?: number;
}

export type SenseVoiceAsrRecognizer = (
  pcm16: Int16Array,
  sampleRate: number,
) => SenseVoiceAsrRecognizeResult;

export interface SenseVoiceAsrProviderConfig {
  readonly baseUrl?: string;
  readonly endpointPath?: string;
  readonly sampleRate?: number;
  readonly timeoutMs?: number;
  readonly stripTags?: boolean;
  /** Injectable recognizer; defaults to a synchronous curl call to the OPC service. */
  readonly recognizer?: SenseVoiceAsrRecognizer;
}

export const SENSEVOICE_ASR_PROVIDER_VERSION = "sensevoice-asr-provider-v1" as const;

const DEFAULT_BASE_URL = "http://127.0.0.1:18900";
const DEFAULT_ENDPOINT_PATH = "/recognize";
const DEFAULT_SAMPLE_RATE = 24000;
const DEFAULT_TIMEOUT_MS = 15000;

/** Remove SenseVoice rich tags (`<|...|>`) and emotion/event emoji, then trim. */
export function stripSenseVoiceTags(text: string): string {
  return text
    .replace(/<\|[^|]*\|>/g, "")
    .replace(
      /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\uFE0F]/gu,
      "",
    )
    .trim();
}

function pcm16ToBase64(pcm16: Int16Array): string {
  // Platform is little-endian on all supported runtimes; PCM16LE bytes.
  return Buffer.from(pcm16.buffer, pcm16.byteOffset, pcm16.byteLength).toString("base64");
}

function concatInt16(chunks: readonly Int16Array[]): Int16Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Int16Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function defaultCurlRecognizer(
  baseUrl: string,
  endpointPath: string,
  timeoutMs: number,
): SenseVoiceAsrRecognizer {
  const url = `${baseUrl.replace(/\/$/, "")}${endpointPath}`;
  return (pcm16: Int16Array, sampleRate: number): SenseVoiceAsrRecognizeResult => {
    const payload = JSON.stringify({
      audio_b64: pcm16ToBase64(pcm16),
      sample_rate: sampleRate,
    });
    try {
      const stdout = execFileSync(
        "curl",
        [
          "-s",
          "--max-time",
          String(Math.max(1, Math.round(timeoutMs / 1000))),
          "-X",
          "POST",
          "-H",
          "Content-Type: application/json",
          "--data-binary",
          "@-",
          url,
        ],
        { input: payload, timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 },
      ).toString("utf-8");
      const parsed = JSON.parse(stdout) as { text?: string; raw?: string; infer_ms?: number };
      return { text: parsed.text ?? "", raw: parsed.raw, inferMs: parsed.infer_ms };
    } catch (error) {
      console.warn(
        `[asr] SenseVoice recognition failed (${url}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return { text: "", raw: "" };
    }
  };
}

export class SenseVoiceAsrProvider {
  readonly providerVersion = SENSEVOICE_ASR_PROVIDER_VERSION;
  private readonly buf = new Map<string, Int16Array[]>();
  private readonly startTs = new Map<string, number>();
  private readonly sampleRate: number;
  private readonly stripTags: boolean;
  private readonly recognizer: SenseVoiceAsrRecognizer;

  constructor(config: SenseVoiceAsrProviderConfig = {}) {
    this.sampleRate = config.sampleRate ?? DEFAULT_SAMPLE_RATE;
    this.stripTags = config.stripTags ?? true;
    this.recognizer =
      config.recognizer ??
      defaultCurlRecognizer(
        config.baseUrl ?? DEFAULT_BASE_URL,
        config.endpointPath ?? DEFAULT_ENDPOINT_PATH,
        config.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      );
  }

  pushFrame(sessionId: string, turnId: string, frame: AudioFrame): CurrentTurnTranscript {
    const key = `${sessionId}:${turnId}`;
    const chunks = this.buf.get(key) ?? [];
    chunks.push(Int16Array.from(frame.pcm16));
    this.buf.set(key, chunks);
    if (!this.startTs.has(key)) this.startTs.set(key, frame.timestamp);
    // Whole-utterance ASR produces no partials; emit an empty, non-final partial.
    return {
      schema_version: "1.0",
      timestamp_ms: Date.now(),
      confidence: 0,
      session_id: sessionId,
      turn_id: turnId,
      text_partial: "",
      text_final: "",
      is_final: false,
      language: "zh-CN",
      segment_start_ms: this.startTs.get(key) ?? frame.timestamp,
      segment_end_ms: Date.now(),
      source_type: "voice",
    };
  }

  flushFinal(sessionId: string, turnId: string, timestamp: number): CurrentTurnTranscript {
    const key = `${sessionId}:${turnId}`;
    const chunks = this.buf.get(key) ?? [];
    const start = this.startTs.get(key) ?? Math.max(0, timestamp - 1000);
    this.buf.delete(key);
    this.startTs.delete(key);

    let text = "";
    if (chunks.length > 0) {
      const pcm16 = concatInt16(chunks);
      if (pcm16.length > 0) {
        const result = this.recognizer(pcm16, this.sampleRate);
        text = this.stripTags ? stripSenseVoiceTags(result.text) : result.text.trim();
      }
    }

    return {
      schema_version: "1.0",
      timestamp_ms: timestamp,
      confidence: text.length > 0 ? 0.9 : 0,
      session_id: sessionId,
      turn_id: turnId,
      text_partial: text,
      text_final: text,
      is_final: true,
      language: "zh-CN",
      segment_start_ms: start,
      segment_end_ms: timestamp,
      source_type: "voice",
    };
  }

  reset(sessionId: string, turnId: string): void {
    const key = `${sessionId}:${turnId}`;
    this.buf.delete(key);
    this.startTs.delete(key);
  }
}

export function createSenseVoiceAsrProvider(
  config: SenseVoiceAsrProviderConfig = {},
): SenseVoiceAsrProvider {
  return new SenseVoiceAsrProvider(config);
}
