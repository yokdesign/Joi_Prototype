/**
 * SenseVoiceAsrProvider — DEC-114 (roadmap S1) + DEC-118 (non-blocking flushFinal).
 *
 * Dev-only, env-gated real ASR provider that recognizes whole utterances via an
 * OPC-resident SenseVoiceSmall HTTP service. It implements the existing
 * (permanently frozen) `StreamingASRProvider` interface WITHOUT changing it.
 *
 * Non-blocking design (DEC-118 Direction 1):
 *  - `interfaces.ts` `StreamingASRProvider` is permanently frozen, so `flushFinal`
 *    must keep its synchronous `() => CurrentTurnTranscript` signature. The async
 *    solution therefore lives entirely OUTSIDE the interface, inside this provider.
 *  - The DEFAULT recognizer is now an async, non-blocking `fetch` (it replaces the
 *    old `execFileSync` curl that froze the single Node event loop for the whole
 *    recognition, ~0.6s, stalling every session / VAD / barge-in timer / TTS/LLM
 *    stream — see Doc 140 / Doc 145).
 *  - `flushFinal` NEVER blocks the event loop:
 *      • a SYNCHRONOUS recognizer (used by unit tests / deterministic callers) is
 *        resolved inline and returned as the final transcript (legacy behavior,
 *        byte-for-byte preserved — sync recognizers do no I/O so they never block);
 *      • an ASYNCHRONOUS recognizer (the real default) returns a non-blocking
 *        best-effort "pending" transcript immediately and resolves the true final
 *        in the background into a per-turn holder.
 *  - The true async final is exposed through the NON-interface `awaitFinal()`
 *    bridge (for tests and a future Direction-2 turnController seam). `turnController`
 *    keeps consuming `flushFinal`'s synchronous return unchanged; wiring the async
 *    final into the turn requires a separate DEC + frozen-exception (DEC-118
 *    Direction 2) and is intentionally NOT done here.
 *
 * The recognizer is injectable so unit tests touch no network/process.
 */
import type { AudioFrame, CurrentTurnTranscript } from "../types.js";

export type SenseVoiceAsrErrorClass = "abort" | "timeout" | "failed";

export interface SenseVoiceAsrRecognizeResult {
  readonly text: string;
  readonly raw?: string;
  readonly inferMs?: number;
  readonly errorClass?: SenseVoiceAsrErrorClass;
}

export interface SenseVoiceAsrTiming {
  readonly version: "server-asr-timing-v1";
  readonly asrAttempted: boolean;
  readonly asrRequestCompleted: boolean;
  readonly asrErrorClass: SenseVoiceAsrErrorClass | null;
  readonly asrAbortDetected: boolean;
  readonly asrTimeoutDetected: boolean;
  readonly asrEmptyAfterFailure: boolean;
  readonly speechEndedAt: number;
  readonly asrRequestStartedAt: number | null;
  readonly asrRequestEndedAt: number | null;
  readonly asrRequestDurationMs: number | null;
  readonly speechEndToAsrRequestStartMs: number | null;
  readonly asrRequestStartToFinalMs: number | null;
  readonly asrRequestTimingStatus: "observed" | "request_pending" | "not_available_no_audio";
  readonly asrProviderQueuedAt: number | null;
  readonly asrProviderStartedAt: number | null;
  readonly asrProviderEndedAt: number | null;
  readonly asrProviderDurationMs: number | null;
  readonly asrProviderTimingStatus:
    | "observed_provider_infer_ms_only"
    | "not_observed_provider_black_box"
    | "not_available_no_audio";
  readonly asrFinalReceivedAt: number | null;
  readonly transcriptFinalMergedAt: number | null;
  readonly finalMergeSource:
    | "provider_final"
    | "provider_accumulated_merge"
    | "provider_accumulated_fallback"
    | "provider_empty_fallback"
    | "pending"
    | "not_available_no_audio";
  readonly finalMergeDurationMs: number | null;
  readonly partialCountAtFinal: number;
  readonly finalTextPreview: string;
}

type TimedCurrentTurnTranscript = CurrentTurnTranscript & {
  readonly asrTiming?: SenseVoiceAsrTiming;
};

/**
 * A recognizer may be synchronous (deterministic, no I/O — e.g. tests) or
 * asynchronous (the real default `fetch` path). Both are supported so that the
 * blocking event-loop hazard is confined to synchronous I/O callers (the default
 * is async and therefore non-blocking).
 */
export type SenseVoiceAsrRecognizer = (
  pcm16: Int16Array,
  sampleRate: number,
) => SenseVoiceAsrRecognizeResult | Promise<SenseVoiceAsrRecognizeResult>;

export interface SenseVoiceAsrProviderConfig {
  readonly baseUrl?: string;
  readonly endpointPath?: string;
  readonly sampleRate?: number;
  readonly timeoutMs?: number;
  readonly stripTags?: boolean;
  /** Injectable recognizer; defaults to a non-blocking async `fetch` to the OPC service. */
  readonly recognizer?: SenseVoiceAsrRecognizer;
}

export const SENSEVOICE_ASR_PROVIDER_VERSION = "sensevoice-asr-provider-v2-nonblocking" as const;

const DEFAULT_BASE_URL = "http://127.0.0.1:18900";
const DEFAULT_ENDPOINT_PATH = "/recognize";
const DEFAULT_SAMPLE_RATE = 24000;
const DEFAULT_TIMEOUT_MS = 15000;
/** Cap on retained per-turn async holders so a long-running session cannot leak. */
const MAX_PENDING_ENTRIES = 64;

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

function finiteDuration(start: number | null, end: number | null): number | null {
  if (typeof start !== "number" || typeof end !== "number") return null;
  const value = end - start;
  return Number.isFinite(value) ? value : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function previewText(text: string, maxChars = 120): string {
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

function classifyAsrRecognitionError(error: unknown, timedOut = false): SenseVoiceAsrErrorClass {
  if (timedOut) return "timeout";
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (name === "AbortError" || /abort|aborted|signal/i.test(message)) return "abort";
  return "failed";
}

function buildUnavailableAsrTiming(speechEndedAt: number): SenseVoiceAsrTiming {
  return {
    version: "server-asr-timing-v1",
    asrAttempted: false,
    asrRequestCompleted: false,
    asrErrorClass: null,
    asrAbortDetected: false,
    asrTimeoutDetected: false,
    asrEmptyAfterFailure: false,
    speechEndedAt,
    asrRequestStartedAt: null,
    asrRequestEndedAt: null,
    asrRequestDurationMs: null,
    speechEndToAsrRequestStartMs: null,
    asrRequestStartToFinalMs: null,
    asrRequestTimingStatus: "not_available_no_audio",
    asrProviderQueuedAt: null,
    asrProviderStartedAt: null,
    asrProviderEndedAt: null,
    asrProviderDurationMs: null,
    asrProviderTimingStatus: "not_available_no_audio",
    asrFinalReceivedAt: null,
    transcriptFinalMergedAt: null,
    finalMergeSource: "not_available_no_audio",
    finalMergeDurationMs: null,
    partialCountAtFinal: 0,
    finalTextPreview: "",
  };
}

function buildPendingAsrTiming(speechEndedAt: number, asrRequestStartedAt: number): SenseVoiceAsrTiming {
  return {
    version: "server-asr-timing-v1",
    asrAttempted: true,
    asrRequestCompleted: false,
    asrErrorClass: null,
    asrAbortDetected: false,
    asrTimeoutDetected: false,
    asrEmptyAfterFailure: false,
    speechEndedAt,
    asrRequestStartedAt,
    asrRequestEndedAt: null,
    asrRequestDurationMs: null,
    speechEndToAsrRequestStartMs: finiteDuration(speechEndedAt, asrRequestStartedAt),
    asrRequestStartToFinalMs: null,
    asrRequestTimingStatus: "request_pending",
    asrProviderQueuedAt: null,
    asrProviderStartedAt: null,
    asrProviderEndedAt: null,
    asrProviderDurationMs: null,
    asrProviderTimingStatus: "not_observed_provider_black_box",
    asrFinalReceivedAt: null,
    transcriptFinalMergedAt: null,
    finalMergeSource: "pending",
    finalMergeDurationMs: null,
    partialCountAtFinal: 0,
    finalTextPreview: "",
  };
}

function completeAsrTiming(params: {
  pending: SenseVoiceAsrTiming;
  result?: SenseVoiceAsrRecognizeResult;
  finalText: string;
  requestEndedAt: number;
  finalMergeSource: SenseVoiceAsrTiming["finalMergeSource"];
  finalMergeDurationMs?: number;
}): SenseVoiceAsrTiming {
  const { pending, result, finalText, requestEndedAt, finalMergeSource } = params;
  const inferMs = finiteNumber(result?.inferMs);
  const errorClass = result?.errorClass ?? null;
  const asrEmptyAfterFailure = errorClass !== null && finalText.trim().length === 0;
  return {
    ...pending,
    asrRequestCompleted: true,
    asrErrorClass: errorClass,
    asrAbortDetected: errorClass === "abort" || errorClass === "timeout",
    asrTimeoutDetected: errorClass === "timeout",
    asrEmptyAfterFailure,
    asrRequestEndedAt: requestEndedAt,
    asrRequestDurationMs: finiteDuration(pending.asrRequestStartedAt, requestEndedAt),
    asrRequestStartToFinalMs: finiteDuration(pending.asrRequestStartedAt, requestEndedAt),
    asrRequestTimingStatus: "observed",
    asrProviderDurationMs: inferMs,
    asrProviderTimingStatus: inferMs !== null
      ? "observed_provider_infer_ms_only"
      : "not_observed_provider_black_box",
    asrFinalReceivedAt: errorClass === null ? requestEndedAt : null,
    transcriptFinalMergedAt: requestEndedAt,
    finalMergeSource,
    finalMergeDurationMs: params.finalMergeDurationMs ?? 0,
    partialCountAtFinal: 0,
    finalTextPreview: previewText(finalText),
  };
}

/**
 * Default recognizer: a non-blocking async `fetch` to the OPC SenseVoiceSmall
 * HTTP service. Uses an `AbortController` timeout and resolves to empty text on
 * any error/timeout (safe fallback). It NEVER blocks the event loop.
 */
function defaultFetchRecognizer(
  baseUrl: string,
  endpointPath: string,
  timeoutMs: number,
): SenseVoiceAsrRecognizer {
  const url = `${baseUrl.replace(/\/$/, "")}${endpointPath}`;
  return async (pcm16: Int16Array, sampleRate: number): Promise<SenseVoiceAsrRecognizeResult> => {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio_b64: pcm16ToBase64(pcm16), sample_rate: sampleRate }),
        signal: controller.signal,
      });
      if (!res.ok) {
        console.warn(`[asr] SenseVoice recognition HTTP ${res.status} (${url})`);
        return { text: "", raw: "", errorClass: "failed" };
      }
      const parsed = (await res.json()) as { text?: string; raw?: string; infer_ms?: number };
      return { text: parsed.text ?? "", raw: parsed.raw, inferMs: parsed.infer_ms };
    } catch (error) {
      console.warn(
        `[asr] SenseVoice recognition failed (${url}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return { text: "", raw: "", errorClass: classifyAsrRecognitionError(error, timedOut) };
    } finally {
      clearTimeout(timer);
    }
  };
}

/** Per-turn async recognition holder (the non-interface async bridge). */
interface PendingRecognition {
  aborted: boolean;
  done: boolean;
  /** Resolves to the final transcript once the async recognition settles. */
  readonly settled: Promise<CurrentTurnTranscript>;
  readonly pendingTranscript: TimedCurrentTurnTranscript;
  final?: CurrentTurnTranscript;
}

export class SenseVoiceAsrProvider {
  readonly providerVersion = SENSEVOICE_ASR_PROVIDER_VERSION;
  private readonly buf = new Map<string, Int16Array[]>();
  private readonly startTs = new Map<string, number>();
  /** Per-turn async holder; only populated when the recognizer is asynchronous. */
  private readonly pending = new Map<string, PendingRecognition>();
  /**
   * Same-turn recognized text accumulator for async interim flushes. SenseVoice
   * may return only the newest segment after a natural long pause even when the
   * audio buffer still contains the full turn; merging resolved interim text
   * keeps the exported/LLM transcript from collapsing to the tail phrase.
   */
  private readonly accumulatedText = new Map<string, string>();
  private readonly sampleRate: number;
  private readonly stripTags: boolean;
  private readonly timeoutMs: number;
  private readonly recognizer: SenseVoiceAsrRecognizer;

  constructor(config: SenseVoiceAsrProviderConfig = {}) {
    this.sampleRate = config.sampleRate ?? DEFAULT_SAMPLE_RATE;
    this.stripTags = config.stripTags ?? true;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.recognizer =
      config.recognizer ??
      defaultFetchRecognizer(
        config.baseUrl ?? DEFAULT_BASE_URL,
        config.endpointPath ?? DEFAULT_ENDPOINT_PATH,
        this.timeoutMs,
      );
  }

  pushFrame(sessionId: string, turnId: string, frame: AudioFrame): CurrentTurnTranscript {
    const key = `${sessionId}:${turnId}`;
    const chunks = this.buf.get(key) ?? [];
    chunks.push(Int16Array.from(frame.pcm16));
    this.buf.set(key, chunks);
    if (!this.startTs.has(key)) this.startTs.set(key, frame.timestamp);
    // Whole-utterance ASR produces no partials; emit an empty, non-final partial.
    return this.buildTranscript({
      sessionId,
      turnId,
      text: "",
      isFinal: false,
      timestamp: Date.now(),
      start: this.startTs.get(key) ?? frame.timestamp,
      end: Date.now(),
    });
  }

  /**
   * Synchronous, NON-BLOCKING. Returns the final transcript inline for a
   * synchronous recognizer, or a best-effort "pending" transcript for an
   * asynchronous recognizer (the true final resolves in the background and is
   * retrievable via `awaitFinal`). Never blocks the event loop.
   */
  flushFinal(sessionId: string, turnId: string, timestamp: number): CurrentTurnTranscript {
    const key = `${sessionId}:${turnId}`;
    const chunks = this.buf.get(key) ?? [];
    const start = this.startTs.get(key) ?? Math.max(0, timestamp - 1000);

    // No audio captured: deterministic empty final, recognizer untouched.
    if (chunks.length === 0) {
      this.buf.delete(key);
      this.startTs.delete(key);
      return this.recordPendingFinal(
        key,
        this.buildFinal(sessionId, turnId, "", start, timestamp, buildUnavailableAsrTiming(timestamp)),
      );
    }
    const pcm16 = concatInt16(chunks);
    if (pcm16.length === 0) {
      this.buf.delete(key);
      this.startTs.delete(key);
      return this.recordPendingFinal(
        key,
        this.buildFinal(sessionId, turnId, "", start, timestamp, buildUnavailableAsrTiming(timestamp)),
      );
    }

    const requestStartedAt = Date.now();
    const pendingTiming = buildPendingAsrTiming(timestamp, requestStartedAt);
    const result = this.recognizer(pcm16, this.sampleRate);

    // Synchronous recognizer: resolve inline (legacy behavior, no event-loop block).
    if (!isPromise(result)) {
      const requestEndedAt = Date.now();
      this.buf.delete(key);
      this.startTs.delete(key);
      const text = this.normalize(result.text);
      const timing = completeAsrTiming({
        pending: pendingTiming,
        result,
        finalText: text,
        requestEndedAt,
        finalMergeSource: "provider_final",
      });
      return this.recordPendingFinal(key, this.buildFinal(sessionId, turnId, text, start, timestamp, timing));
    }

    // Asynchronous recognizer: never block. Keep the same-turn audio buffer until
    // TurnController accepts a real final and calls reset(). A mid-utterance
    // speech_end may be abandoned when the Owner resumes speaking; retaining the
    // buffer lets the next flush recognize the full utterance instead of only the
    // resumed tail segment.
    const pendingTranscript = this.buildTranscript({
      sessionId,
      turnId,
      text: "",
      isFinal: false,
      timestamp,
      start,
      end: timestamp,
      asrTiming: pendingTiming,
    }) as TimedCurrentTurnTranscript;
    const record: PendingRecognition = {
      aborted: false,
      done: false,
      settled: undefined as unknown as Promise<CurrentTurnTranscript>,
      pendingTranscript,
    };
    (record as { settled: Promise<CurrentTurnTranscript> }).settled = result
      .then((res) => {
        const requestEndedAt = Date.now();
        const normalizedText = this.normalize(res.text);
        const previousText = this.accumulatedText.get(key) ?? "";
        const finalText = this.mergeAccumulatedText(key, normalizedText);
        const timing = completeAsrTiming({
          pending: pendingTiming,
          result: res,
          finalText,
          requestEndedAt,
          finalMergeSource: previousText && finalText !== normalizedText
            ? "provider_accumulated_merge"
            : "provider_final",
        });
        const finalT = this.buildFinal(sessionId, turnId, finalText, start, timestamp, timing);
        if (!record.aborted) {
          record.final = finalT;
          record.done = true;
        }
        return finalT;
      })
      .catch((error) => {
        const requestEndedAt = Date.now();
        const fallbackText = this.accumulatedText.get(key) ?? "";
        const timing = completeAsrTiming({
          pending: pendingTiming,
          result: { text: fallbackText, errorClass: classifyAsrRecognitionError(error) },
          finalText: fallbackText,
          requestEndedAt,
          finalMergeSource: fallbackText ? "provider_accumulated_fallback" : "provider_empty_fallback",
        });
        const empty = this.buildFinal(sessionId, turnId, fallbackText, start, timestamp, timing);
        if (!record.aborted) {
          record.final = empty;
          record.done = true;
        }
        return empty;
      });
    this.setPending(key, record);

    // Best-effort, non-final transcript returned synchronously (recognition in flight).
    return pendingTranscript;
  }

  /**
   * Non-interface async bridge: await the true final transcript for a turn.
   * Returns the resolved final when available; on timeout returns a best-effort
   * non-final transcript (it never hangs). For a synchronous recognizer the final
   * is already available and returned immediately. Not consumed by `turnController`
   * today; intended for tests and a future Direction-2 seam (DEC-118).
   */
  async awaitFinal(
    sessionId: string,
    turnId: string,
    timeoutMs?: number,
  ): Promise<CurrentTurnTranscript> {
    const key = `${sessionId}:${turnId}`;
    const record = this.pending.get(key);
    if (!record) {
      // Nothing in flight / already consumed: deterministic empty final.
      return this.buildFinal(sessionId, turnId, "", Math.max(0, Date.now() - 1000), Date.now());
    }
    if (record.done && record.final) return record.final;

    const budget = timeoutMs ?? this.timeoutMs + 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<CurrentTurnTranscript>((resolve) => {
      timer = setTimeout(() => {
        const now = Date.now();
        const fallbackText = record.final?.text_final ?? this.accumulatedText.get(key) ?? "";
        const pendingAsrTiming = record.pendingTranscript.asrTiming;
        const asrTiming = pendingAsrTiming
          ? completeAsrTiming({
            pending: pendingAsrTiming,
            result: { text: fallbackText, errorClass: "timeout" },
            finalText: fallbackText,
            requestEndedAt: now,
            finalMergeSource: fallbackText ? "provider_accumulated_fallback" : "provider_empty_fallback",
          })
          : undefined;
        resolve(
          this.buildTranscript({
            sessionId,
            turnId,
            text: fallbackText,
            isFinal: false,
            timestamp: now,
            start: record.pendingTranscript.segment_start_ms,
            end: now,
            asrTiming,
          }),
        );
      }, budget);
    });
    try {
      return await Promise.race([record.settled, timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  reset(sessionId: string, turnId: string): void {
    const key = `${sessionId}:${turnId}`;
    this.buf.delete(key);
    this.startTs.delete(key);
    this.accumulatedText.delete(key);
    const record = this.pending.get(key);
    if (record) {
      // Invalidate any in-flight async recognition so a late resolution is ignored.
      record.aborted = true;
      this.pending.delete(key);
    }
  }

  private normalize(text: string): string {
    return this.stripTags ? stripSenseVoiceTags(text) : text.trim();
  }

  private mergeAccumulatedText(key: string, nextText: string): string {
    const previousText = this.accumulatedText.get(key) ?? "";
    const merged = mergeRecognizedText(previousText, nextText);
    if (merged) this.accumulatedText.set(key, merged);
    return merged;
  }

  private setPending(key: string, record: PendingRecognition): void {
    this.pending.set(key, record);
    // Bound retained holders (FIFO) so a long session cannot leak memory.
    while (this.pending.size > MAX_PENDING_ENTRIES) {
      const oldest = this.pending.keys().next().value as string | undefined;
      if (oldest === undefined || oldest === key) break;
      this.pending.delete(oldest);
    }
  }

  /** Store a synchronously-resolved final in the holder (so `awaitFinal` is symmetric). */
  private recordPendingFinal(key: string, final: CurrentTurnTranscript): CurrentTurnTranscript {
    this.setPending(key, {
      aborted: false,
      done: true,
      settled: Promise.resolve(final),
      pendingTranscript: final as TimedCurrentTurnTranscript,
      final,
    });
    return final;
  }

  private buildFinal(
    sessionId: string,
    turnId: string,
    text: string,
    start: number,
    timestamp: number,
    asrTiming?: SenseVoiceAsrTiming,
  ): CurrentTurnTranscript {
    return this.buildTranscript({
      sessionId,
      turnId,
      text,
      isFinal: true,
      timestamp,
      start,
      end: timestamp,
      asrTiming,
    });
  }

  private buildTranscript(params: {
    sessionId: string;
    turnId: string;
    text: string;
    isFinal: boolean;
    timestamp: number;
    start: number;
    end: number;
    asrTiming?: SenseVoiceAsrTiming;
  }): CurrentTurnTranscript {
    const { sessionId, turnId, text, isFinal, timestamp, start, end, asrTiming } = params;
    const transcript: TimedCurrentTurnTranscript = {
      schema_version: "1.0",
      timestamp_ms: timestamp,
      confidence: text.length > 0 ? 0.9 : 0,
      session_id: sessionId,
      turn_id: turnId,
      text_partial: text,
      text_final: isFinal ? text : "",
      is_final: isFinal,
      language: "zh-CN",
      segment_start_ms: start,
      segment_end_ms: end,
      source_type: "voice",
      ...(asrTiming ? { asrTiming } : {}),
    };
    return transcript;
  }
}

function mergeRecognizedText(previous: string, next: string): string {
  const prev = previous.trim();
  const cur = next.trim();
  if (!prev) return cur;
  if (!cur) return prev;
  if (cur.includes(prev)) return cur;
  if (prev.includes(cur)) return prev;

  const prevBoundary = stripTrailingBoundaryPunctuation(prev);
  const curBoundary = stripTrailingBoundaryPunctuation(cur);
  if (prevBoundary && cur.startsWith(prevBoundary)) return cur;
  if (curBoundary && prev.startsWith(curBoundary)) return prev;

  const overlap = longestSuffixPrefixOverlap(prev, cur);
  if (overlap > 0) return `${prev}${cur.slice(overlap)}`;
  return `${prev}${cur}`;
}

function stripTrailingBoundaryPunctuation(text: string): string {
  return text.replace(/[\s。！？!?，,、；;：:]+$/u, "").trim();
}

function longestSuffixPrefixOverlap(left: string, right: string): number {
  const max = Math.min(left.length, right.length);
  for (let size = max; size >= 4; size -= 1) {
    if (left.slice(-size) === right.slice(0, size)) return size;
  }
  return 0;
}

function isPromise<T>(value: T | Promise<T>): value is Promise<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

export function createSenseVoiceAsrProvider(
  config: SenseVoiceAsrProviderConfig = {},
): SenseVoiceAsrProvider {
  return new SenseVoiceAsrProvider(config);
}
