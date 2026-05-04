/**
 * OpenRouterTtsProbeProvider — text-chunk compatibility probe for real TTS via OpenRouter gateway.
 *
 * This provider calls a real TTS endpoint (OpenRouter /audio/speech or /tts),
 * validates reachability, measures first-audio latency, and records audio byte count,
 * but intentionally outputs TEXT chunks (not binary audio) through onChunk to preserve
 * compatibility with the frozen StreamingTTSProvider interface and ServerMessage.tts_chunk contract.
 *
 * Phase 2 P0 probe only — does not implement final audio transport.
 */

import type { StreamingTTSProvider } from "./interfaces.js";

export interface OpenRouterTtsProbeConfig {
  apiKey: string;
  baseUrl?: string;
  endpointPath?: string;
  fallbackEndpointPath?: string;
  model?: string;
  voiceId?: string;
  responseFormat?: string;
  speed?: number;
  maxCharsPerCall?: number;
  timeoutMs?: number;
}

const DEFAULTS = {
  baseUrl: "https://openrouter.ai/api/v1",
  endpointPath: "/audio/speech",
  fallbackEndpointPath: "/tts",
  model: "openai/gpt-4o-mini-tts-2025-12-15",
  voiceId: "alloy",
  responseFormat: "mp3",
  speed: 1,
  maxCharsPerCall: 500,
  timeoutMs: 10_000,
} as const;

export class OpenRouterTtsProbeProvider implements StreamingTTSProvider {
  private readonly active = new Map<string, AbortController>();
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly endpointPath: string;
  private readonly fallbackEndpointPath: string;
  private readonly model: string;
  private readonly voiceId: string;
  private readonly responseFormat: string;
  private readonly speed: number;
  private readonly maxCharsPerCall: number;
  private readonly timeoutMs: number;

  constructor(config: OpenRouterTtsProbeConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl ?? DEFAULTS.baseUrl;
    this.endpointPath = config.endpointPath ?? DEFAULTS.endpointPath;
    this.fallbackEndpointPath = config.fallbackEndpointPath ?? DEFAULTS.fallbackEndpointPath;
    this.model = config.model ?? DEFAULTS.model;
    this.voiceId = config.voiceId ?? DEFAULTS.voiceId;
    this.responseFormat = config.responseFormat ?? DEFAULTS.responseFormat;
    this.speed = config.speed ?? DEFAULTS.speed;
    this.maxCharsPerCall = config.maxCharsPerCall ?? DEFAULTS.maxCharsPerCall;
    this.timeoutMs = config.timeoutMs ?? DEFAULTS.timeoutMs;
  }

  async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void
  ): Promise<void> {
    // Empty text — no API call
    if (!text || text.trim().length === 0) {
      onChunk("", true, Date.now());
      return;
    }

    // Character limit guard
    let inputText = text;
    if (inputText.length > this.maxCharsPerCall) {
      console.warn(
        `[OpenRouterTTSProbe] text truncated from ${inputText.length} to ${this.maxCharsPerCall} chars ` +
        `session=${sessionId} turn=${turnId}`
      );
      inputText = inputText.slice(0, this.maxCharsPerCall);
    }

    const key = `${sessionId}:${turnId}`;
    const controller = new AbortController();
    this.active.set(key, controller);

    // Prepare text chunks (same strategy as MockTTSProvider)
    const textChunks = chunkText(inputText, 8);

    // Try primary endpoint, then fallback
    const success = await this.tryEndpoint(
      `${this.baseUrl}${this.endpointPath}`,
      inputText,
      textChunks,
      onChunk,
      controller,
      sessionId,
      turnId,
    );

    if (!success && !controller.signal.aborted) {
      const fallbackSuccess = await this.tryEndpoint(
        `${this.baseUrl}${this.fallbackEndpointPath}`,
        inputText,
        textChunks,
        onChunk,
        controller,
        sessionId,
        turnId,
      );

      if (!fallbackSuccess && !controller.signal.aborted) {
        // Both endpoints failed — mock-like fallback
        console.error(
          `[OpenRouterTTSProbe] both endpoints failed, falling back to mock text chunks ` +
          `session=${sessionId} turn=${turnId}`
        );
        await this.emitMockTextChunks(textChunks, onChunk, controller);
      }
    }

    this.active.delete(key);
  }

  stop(sessionId: string, turnId: string): void {
    const key = `${sessionId}:${turnId}`;
    const controller = this.active.get(key);
    if (controller) {
      controller.abort();
      this.active.delete(key);
    }
  }

  /** Attempt a single TTS endpoint. Returns true if audio stream was consumed successfully. */
  private async tryEndpoint(
    url: string,
    inputText: string,
    textChunks: string[],
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void,
    controller: AbortController,
    sessionId: string,
    turnId: string,
  ): Promise<boolean> {
    const requestStartMs = Date.now();

    let response: Response;
    try {
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          input: inputText,
          voice: this.voiceId,
          response_format: this.responseFormat,
          speed: this.speed,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (err: unknown) {
      if (controller.signal.aborted) return false;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[OpenRouterTTSProbe] fetch error: ${msg} url=${url} session=${sessionId} turn=${turnId}`);
      return false;
    }

    if (!response.ok) {
      console.error(
        `[OpenRouterTTSProbe] HTTP ${response.status} from ${url} session=${sessionId} turn=${turnId}`
      );
      return false;
    }

    if (!response.body) {
      console.error(
        `[OpenRouterTTSProbe] no response body from ${url} session=${sessionId} turn=${turnId}`
      );
      return false;
    }

    // Read audio stream — measure latency, count bytes, but emit text chunks
    const reader = response.body.getReader();
    let firstChunkLogged = false;
    let audioByteCount = 0;
    let textChunkIndex = 0;

    // Listen for abort to cancel the reader
    const onAbort = () => { reader.cancel().catch(() => {}); };
    controller.signal.addEventListener("abort", onAbort, { once: true });

    try {
      while (true) {
        if (controller.signal.aborted) return false;

        const { done, value } = await reader.read();
        if (done) break;

        audioByteCount += value?.byteLength ?? 0;

        // Log first-audio latency on first chunk
        if (!firstChunkLogged) {
          const latencyMs = Date.now() - requestStartMs;
          console.log(
            `[OpenRouterTTSProbe] first-audio latency: ${latencyMs}ms session=${sessionId} turn=${turnId}`
          );
          firstChunkLogged = true;
        }

        // Emit one text chunk per audio stream chunk (pacing text output to real TTS rhythm)
        if (textChunkIndex < textChunks.length) {
          const isFinal = textChunkIndex === textChunks.length - 1;
          onChunk(textChunks[textChunkIndex], isFinal, Date.now());
          textChunkIndex++;
        }
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) return false;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[OpenRouterTTSProbe] stream read error: ${msg} session=${sessionId} turn=${turnId}`);
      return false;
    } finally {
      controller.signal.removeEventListener("abort", onAbort);
      reader.releaseLock();
    }

    // Emit remaining text chunks if audio stream had fewer chunks than text
    while (textChunkIndex < textChunks.length) {
      if (controller.signal.aborted) return false;
      const isFinal = textChunkIndex === textChunks.length - 1;
      onChunk(textChunks[textChunkIndex], isFinal, Date.now());
      textChunkIndex++;
    }

    console.log(
      `[OpenRouterTTSProbe] completed: ${audioByteCount} audio bytes, ` +
      `${textChunks.length} text chunks session=${sessionId} turn=${turnId}`
    );

    return true;
  }

  /** Emit text chunks with mock-like 45ms pacing (fallback when real TTS fails). */
  private async emitMockTextChunks(
    textChunks: string[],
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void,
    controller: AbortController,
  ): Promise<void> {
    for (let i = 0; i < textChunks.length; i++) {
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
