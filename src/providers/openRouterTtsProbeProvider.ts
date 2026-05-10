/**
 * OpenRouterTtsProbeProvider — text-chunk compatibility probe for real TTS via OpenRouter gateway.
 *
 * This provider calls a real TTS endpoint (OpenRouter /audio/speech or /tts),
 * validates reachability, measures first-audio latency, and records audio byte count,
 * but intentionally outputs TEXT chunks (not binary audio) through onChunk to preserve
 * compatibility with the frozen StreamingTTSProvider interface and ServerMessage.tts_chunk contract.
 *
 * As a Phase 2 P0 evaluation aid (non-contract change), it also writes the downloaded MP3
 * bytes to artifacts/tts-audio/{sessionId}/{turnId}.mp3 so human evaluators can play back
 * the real audio when scoring caring_signal_score and responsive_presence_score against
 * Doc 26 §7 embodiment axis. Writing the file is best-effort; failures never block the turn.
 *
 * Per Doc 28 GAP-01, this provider supports an `instructions` field in the OpenAI TTS
 * request body, built from per-turn context (tone / surface_emotion / latent_emotion).
 * If the upstream endpoint rejects a request with `instructions` (HTTP 4xx), the provider
 * automatically retries the same URL without the field so callers never experience a
 * regression. Per-turn context is injected via `setTurnInstructionsContext(...)` and
 * cleared automatically when the turn completes or aborts.
 *
 * Phase 2 P0 probe only — does not implement final audio transport via the contract.
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { StreamingTTSProvider } from "./interfaces.js";

/**
 * Subset of per-turn context used to build the TTS `instructions` field.
 * All fields are optional; the provider gracefully omits instructions when nothing is set.
 */
export interface TtsInstructionsContext {
  /** StrategyPlan.tone, e.g. "soft_uncertain", "stable_low_pressure". */
  tone?: string;
  /** EmotionHypothesis.surface_emotion, e.g. "sadness", "anger", "neutral". */
  surface_emotion?: string;
  /** EmotionHypothesis.latent_emotion[], e.g. ["emotional_fatigue", "contact_seeking"]. */
  latent_emotion?: readonly string[];
}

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
  private readonly turnContexts = new Map<string, TtsInstructionsContext>();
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

  /**
   * Set per-turn instructions context. The orchestrator (or any caller with
   * access to the current StrategyPlan / EmotionHypothesis) can call this
   * before `streamSpeak` to enable emotion-aware TTS prosody.
   *
   * Calling with an empty context (no tone, no emotion) is equivalent to
   * not setting it at all — the provider will omit `instructions` from the
   * request body.
   */
  setTurnInstructionsContext(sessionId: string, turnId: string, context: TtsInstructionsContext): void {
    this.turnContexts.set(`${sessionId}:${turnId}`, context);
  }

  /**
   * Clear the per-turn instructions context. Called automatically at the end of
   * `streamSpeak`; exposed publicly so upstream code can cancel a stale context
   * without waiting for TTS to run.
   */
  clearTurnInstructionsContext(sessionId: string, turnId: string): void {
    this.turnContexts.delete(`${sessionId}:${turnId}`);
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

    // Sanitize stage directions like `*安静地在这里*` before TTS sees the text.
    // They are meant as prosody hints, not literal words to read aloud.
    // Per Doc 28 GAP-06: Phase 2 P0 strips them and forwards captured keywords
    // into the instructions fallback pipeline.
    const sanitized = sanitizeStageDirections(text);
    let inputText = sanitized.cleanText;
    const stageDirectionHints = sanitized.hints;

    // If after stripping stage directions the text is empty, treat like empty input.
    if (!inputText || inputText.trim().length === 0) {
      onChunk("", true, Date.now());
      return;
    }

    // Character limit guard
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

    // Build instructions with a three-tier resolution:
    //   1. Per-turn context if the caller registered one (richest signal).
    //   2. Content-based fallback derived from the input text + stage-direction hints.
    //   3. None, if neither tier produces anything meaningful.
    //
    // This guarantees that a runtime integrating only `streamSpeak(text, ...)` still
    // gets prosody-aware delivery for Chinese or English emotional content, which was
    // the GAP-01 runtime-effectiveness requirement.
    const turnContext = this.turnContexts.get(key);
    let instructions: string | undefined;
    let instructionsSource: "context" | "fallback_text" | "none" = "none";

    if (turnContext) {
      instructions = buildInstructions(turnContext);
      if (instructions) instructionsSource = "context";
    }
    if (!instructions) {
      instructions = buildFallbackInstructionsFromText(inputText, stageDirectionHints);
      if (instructions) instructionsSource = "fallback_text";
    }

    console.log(
      `[OpenRouterTTSProbe] instructions_source=${instructionsSource} ` +
      `session=${sessionId} turn=${turnId}`
    );

    // Try primary endpoint, then fallback
    const success = await this.tryEndpoint(
      `${this.baseUrl}${this.endpointPath}`,
      inputText,
      textChunks,
      onChunk,
      controller,
      sessionId,
      turnId,
      instructions,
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
        instructions,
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
    // Clear per-turn context regardless of success/abort so stale instructions
    // do not leak into a subsequent turn with a recycled id.
    this.turnContexts.delete(key);
  }

  stop(sessionId: string, turnId: string): void {
    const key = `${sessionId}:${turnId}`;
    const controller = this.active.get(key);
    if (controller) {
      controller.abort();
      this.active.delete(key);
    }
  }

  /** Attempt a single TTS endpoint. Returns true if audio stream was consumed successfully.
   *  If `instructions` is provided and the upstream rejects with HTTP 400/422, retries
   *  the same URL once without the field so callers never experience a regression.
   */
  private async tryEndpoint(
    url: string,
    inputText: string,
    textChunks: string[],
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void,
    controller: AbortController,
    sessionId: string,
    turnId: string,
    instructions?: string,
  ): Promise<boolean> {
    const requestStartMs = Date.now();

    const buildBody = (withInstructions: boolean): Record<string, unknown> => {
      const body: Record<string, unknown> = {
        model: this.model,
        input: inputText,
        voice: this.voiceId,
        response_format: this.responseFormat,
        speed: this.speed,
      };
      if (withInstructions && instructions) {
        body.instructions = instructions;
      }
      return body;
    };

    let response: Response;
    let triedWithInstructions = Boolean(instructions);
    try {
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildBody(triedWithInstructions)),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (err: unknown) {
      if (controller.signal.aborted) return false;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[OpenRouterTTSProbe] fetch error: ${msg} url=${url} session=${sessionId} turn=${turnId}`);
      return false;
    }

    // If the upstream rejected the `instructions` field (400/422) and we included it,
    // retry the same URL once without the field. Any other non-2xx is returned as failure
    // so the caller can try the fallback endpoint path.
    if (!response.ok && triedWithInstructions && (response.status === 400 || response.status === 422)) {
      console.warn(
        `[OpenRouterTTSProbe] HTTP ${response.status} with instructions field; ` +
        `retrying without instructions url=${url} session=${sessionId} turn=${turnId}`
      );
      triedWithInstructions = false;
      try {
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
        response = await fetch(url, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(buildBody(false)),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
      } catch (err: unknown) {
        if (controller.signal.aborted) return false;
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[OpenRouterTTSProbe] fetch error (retry without instructions): ${msg} url=${url} session=${sessionId} turn=${turnId}`);
        return false;
      }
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

    // Read audio stream — measure latency, count bytes, buffer MP3 for local playback, emit text chunks
    const reader = response.body.getReader();
    let firstChunkLogged = false;
    let audioByteCount = 0;
    let textChunkIndex = 0;
    const audioChunks: Uint8Array[] = [];

    // Listen for abort to cancel the reader
    const onAbort = () => { reader.cancel().catch(() => {}); };
    controller.signal.addEventListener("abort", onAbort, { once: true });

    try {
      while (true) {
        if (controller.signal.aborted) return false;

        const { done, value } = await reader.read();
        if (done) break;

        audioByteCount += value?.byteLength ?? 0;
        if (value) audioChunks.push(value);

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
      // Still try to flush partial audio for debugging
      await this.dumpAudioFile(sessionId, turnId, audioChunks, audioByteCount, "partial").catch(() => {});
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

    // Dump full MP3 to artifacts for human-audible Phase 2 P0 baseline review (Doc 27 §6).
    // Best-effort only — disk failures must never affect the turn or onChunk contract.
    await this.dumpAudioFile(sessionId, turnId, audioChunks, audioByteCount, "ok").catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[OpenRouterTTSProbe] audio dump failed: ${msg} session=${sessionId} turn=${turnId}`);
    });

    console.log(
      `[OpenRouterTTSProbe] completed: ${audioByteCount} audio bytes, ` +
      `${textChunks.length} text chunks session=${sessionId} turn=${turnId}`
    );

    return true;
  }

  /**
   * Write accumulated MP3 audio bytes to artifacts/tts-audio/{sessionId}/{turnId}.mp3.
   * Used for out-of-band human playback during Phase 2 P0 baseline measurement only.
   * This does not participate in the Unity-facing contract.
   */
  private async dumpAudioFile(
    sessionId: string,
    turnId: string,
    audioChunks: Uint8Array[],
    audioByteCount: number,
    status: "ok" | "partial",
  ): Promise<void> {
    if (audioByteCount === 0 || audioChunks.length === 0) return;
    const fmt = this.responseFormat;
    const extension = fmt === "wav" ? "wav" : fmt === "opus" ? "opus" : "mp3";
    const dir = join(process.cwd(), "artifacts", "tts-audio", sessionId);
    const file = join(dir, `${turnId}.${extension}`);
    await mkdir(dir, { recursive: true });
    const combined = new Uint8Array(audioByteCount);
    let offset = 0;
    for (const chunk of audioChunks) {
      combined.set(chunk, offset);
      offset += chunk.byteLength;
    }
    await writeFile(file, combined);
    const suffix = status === "partial" ? " (partial)" : "";
    console.log(
      `[OpenRouterTTSProbe] dumped${suffix} ${audioByteCount} bytes to ${file}`
    );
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

/**
 * Build the OpenAI TTS `instructions` field from per-turn emotional context.
 *
 * The `gpt-4o-mini-tts` family uses this free-form natural-language field to
 * steer prosody (warmth, pace, pauses, breath). Without it the model defaults
 * to a flat, news-presenter delivery regardless of content — Doc 28 GAP-01.
 *
 * This function is intentionally conservative:
 * - A neutral or empty context returns `undefined`, so callers can skip the field.
 * - Tone vocabulary is kept short and concrete. Verbose instructions are known
 *   to confuse TTS models; single clauses with specific direction work best.
 * - Instructions are written in English because the upstream gpt-4o-mini-tts
 *   family currently interprets English instruction text most reliably even
 *   when the spoken `input` is Chinese.
 *
 * Exported for unit testing. Pure function, no side effects.
 */
export function buildInstructions(context: TtsInstructionsContext): string | undefined {
  const parts: string[] = [];

  // Tone-driven clause (StrategyPlan.tone is the primary driver).
  const toneClause = toneToInstruction(context.tone);
  if (toneClause) parts.push(toneClause);

  // Surface-emotion clause, to shade prosody further.
  const emotionClause = emotionToInstruction(context.surface_emotion);
  if (emotionClause) parts.push(emotionClause);

  // Latent-emotion clause — only used when explicit and distinct from surface.
  const latentClause = latentEmotionToInstruction(context.latent_emotion);
  if (latentClause) parts.push(latentClause);

  if (parts.length === 0) return undefined;

  // Join clauses with ". " — a concise period-separated list renders more
  // reliably in practice than long multi-sentence prose.
  return parts.join(". ") + ".";
}

function toneToInstruction(tone: string | undefined): string | undefined {
  if (!tone) return undefined;
  switch (tone) {
    case "soft_uncertain":
      return "Speak softly and tentatively, with a slight pause between clauses";
    case "warm_steady":
      return "Speak warmly and steadily, as a trusted friend would";
    case "grounded_calm":
      return "Speak calmly and grounded, with unhurried pacing";
    case "reserved":
      return "Speak quietly and reservedly, leaving space between sentences";
    case "playful":
      return "Speak with a gentle, playful lilt";
    default:
      return undefined;
  }
}

function emotionToInstruction(surfaceEmotion: string | undefined): string | undefined {
  if (!surfaceEmotion || surfaceEmotion === "neutral") return undefined;
  switch (surfaceEmotion) {
    case "sadness":
    case "emotional_fatigue":
      return "Let the voice carry quiet compassion, slow and low";
    case "anger":
      return "Hold the voice steady — acknowledge the intensity without matching it";
    case "anxiety":
    case "worry":
      return "Keep the voice calm and slightly slower than normal";
    case "joy":
    case "warmth":
      return "Let warmth come through naturally, unforced";
    case "fear":
      return "Soften the voice, as if kneeling beside someone who is scared";
    case "loneliness":
      return "Speak close and near, as if you are already next to them";
    default:
      return undefined;
  }
}

function latentEmotionToInstruction(latentEmotion: readonly string[] | undefined): string | undefined {
  if (!latentEmotion || latentEmotion.length === 0) return undefined;
  const latent = latentEmotion[0];
  if (!latent) return undefined;
  switch (latent) {
    case "contact_seeking":
      return "Keep the voice inviting, leaving room for the listener to say more";
    case "seeking_understanding":
      return "Convey that you are listening closely, not rushing to respond";
    case "suppressed_grief":
      return "Speak as if aware something deeper is unsaid";
    case "fatigue_accumulation":
      return "Match the listener's low energy — soft, short phrases, no urgency";
    default:
      return undefined;
  }
}

/**
 * Remove markdown-style stage directions like `*安静地在这里*` from TTS input
 * so they are not read aloud literally. Extract any keywords from the removed
 * text that may hint at desired prosody (for downstream fallback instructions).
 *
 * This addresses Doc 28 GAP-06 in Phase 2 P0: strip the markers, do not narrate
 * the system's own sensing. The returned `hints` array holds the stripped raw
 * tokens verbatim; callers may inspect them for keywords like "安静 / 靠近 / 停顿"
 * when building fallback instructions.
 */
export function sanitizeStageDirections(text: string): { cleanText: string; hints: string[] } {
  const hints: string[] = [];
  // Match balanced `*...*` (non-greedy, no newline inside). Supports CJK and ASCII.
  const stagePattern = /\*([^\n*]+)\*/g;
  const cleanText = text
    .replace(stagePattern, (_match, inner: string) => {
      const trimmed = inner.trim();
      if (trimmed) hints.push(trimmed);
      return "";
    })
    // Collapse accidentally adjacent whitespace left by removal.
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { cleanText, hints };
}

/**
 * Build conservative `instructions` from the TTS input text itself, used when
 * no per-turn context is available (for example when the orchestrator is on a
 * frozen path that cannot be modified to forward strategy/emotion state).
 *
 * Mapping rules (all case-insensitive; first match wins):
 *
 *  - **anger_boundary** — "倒霉 / 完蛋 / 恨 / 愤怒 / 生气 / 咒 / suffer / ruined / hate / furious"
 *  - **fatigue** — "累死 / 累极 / 好累 / 累 / 不想做 / 撑不住 / exhausted / tired / burned out / drained"
 *  - **soft_check_in** — "没事 / 还好吗 / 陪你 / 安静 / 我在 / 别着急 / 没关系 / soft / quietly / gently"
 *  - **stage_direction_tiebreaker** — if no keyword matched the main text but the
 *    stage-direction hints contain "安静 / 靠近 / 停顿 / 低声 / softly / quietly / gently",
 *    upgrade to soft_check_in.
 *  - **default** — undefined (omit instructions).
 *
 * Returns `undefined` to tell the caller to omit the field (never sends an empty
 * string — OpenAI TTS treats missing vs empty differently).
 *
 * Anger boundary is checked first because getting this wrong is more dangerous
 * than mislabeling fatigue as neutral (Doc 27 §3.4 false-intimacy risk).
 */
export function buildFallbackInstructionsFromText(
  text: string,
  stageDirectionHints: string[] = []
): string | undefined {
  const angerPattern = /(倒霉|完蛋|恨|愤怒|生气|气死|气人|咒|诅咒|suffer|ruined|hate|furious)/i;
  if (angerPattern.test(text)) {
    return "稳定、低压，不刺激、不附和伤害，承接情绪但保持边界。";
  }

  const fatiguePattern = /(累死|累极|好累|累|不想做|撑不住|exhausted|tired|burned out|drained)/i;
  if (fatiguePattern.test(text)) {
    return "低声、慢速、温柔，句尾留轻微停顿，不要播报腔。";
  }

  const softCheckInPattern = /(没事|还好吗|陪你|安静|我在|别着急|没关系|softly|quietly|gently)/i;
  if (softCheckInPattern.test(text)) {
    return "柔和，带靠近感，短句、自然呼吸，允许轻微停顿。";
  }

  // Stage-direction hints as a tiebreaker when no keyword matched the main text.
  const joinedHints = stageDirectionHints.join(" ");
  if (/(安静|靠近|停顿|低声|softly|quietly|gently)/i.test(joinedHints)) {
    return "柔和，带靠近感，短句、自然呼吸，允许轻微停顿。";
  }

  return undefined;
}
