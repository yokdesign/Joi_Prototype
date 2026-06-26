/**
 * Provider factory — resolves multi-role provider set from configuration.
 *
 * Usage:
 *   resolveProviders("mock")   → all mock (default)
 *   resolveProviders("real")   → real LLM (primary + escalation) + mock ASR/TTS
 *
 * LLM_PROVIDER and TTS_PROVIDER are independently controlled.
 *
 * Environment variables:
 *   OPENAI_API_KEY          (required when LLM_PROVIDER=real)
 *   OPENAI_BASE_URL         (default: https://api.openai.com/v1)
 *   LLM_MODEL               (primary model, default: gpt-4o)
 *   LLM_TEMPERATURE         (default: 0.7)
 *   LLM_MAX_TOKENS          (default: 512)
 *   ESCALATION_MODEL        (escalation model, default: same as LLM_MODEL)
 *   ESCALATION_BASE_URL     (escalation API base, default: same as OPENAI_BASE_URL)
 *   ESCALATION_API_KEY      (escalation API key, default: same as OPENAI_API_KEY)
 *   UTILITY_MODEL           (utility model, default: gpt-4o-mini)
 *   TTS_PROVIDER            (mock | real | cosyvoice, default: mock)
 *   TTS_API_KEY             (required when TTS_PROVIDER=real, falls back to OPENROUTER_API_KEY)
 *   TTS_BASE_URL            (default: https://openrouter.ai/api/v1)
 *   TTS_ENDPOINT_PATH       (default: /audio/speech)
 *   TTS_FALLBACK_ENDPOINT_PATH (default: /tts)
 *   TTS_MODEL               (default: openai/gpt-4o-mini-tts-2025-12-15)
 *   TTS_VOICE_ID            (default: alloy)
 *   TTS_RESPONSE_FORMAT     (default: mp3)
 *   TTS_SPEED               (default: 1)
 *   TTS_MAX_CHARS           (default: 500)
 *   TTS_TIMEOUT_MS          (default: 10000)
 *   JOI_COSYVOICE_TTS_ENABLED (required: true when TTS_PROVIDER=cosyvoice)
 *   COSYVOICE_TTS_BASE_URL    (default: http://127.0.0.1:8897 — canonical OPC service port; set explicitly for tunneled/remote)
 *   COSYVOICE_TTS_ENDPOINT_PATH (default: /synthesize)
 *   COSYVOICE_TTS_SPEED       (default: 1)
 *   COSYVOICE_TTS_MAX_CHARS   (default: 80)
 *   COSYVOICE_TTS_TIMEOUT_MS  (default: 30000)
 *   COSYVOICE_TTS_AUDIO_ROOT  (default: artifacts/tts-audio)
 *   JOI_TTS_STREAMING_VERTICAL_SLICE_V0 (default: false; debug-only segment artifact prototype)
 *   JOI_COSYVOICE3_STREAMING_VERTICAL_SLICE_V0 (default: false; experimental HTTP chunked WAV vertical slice)
 *   JOI_COSYVOICE3_STREAMING_TTS_URL (default: unset; e.g. http://127.0.0.1:18898/stream_synthesize)
 */

import type { ProviderSet, StreamingASRProvider, StreamingTTSProvider } from "./interfaces.js";
import { CosyVoiceTtsProvider } from "./cosyVoiceTtsProvider.js";
import { MockASRProvider } from "./mockAsrProvider.js";
import { SenseVoiceAsrProvider } from "./senseVoiceAsrProvider.js";
import { MockLLMProvider } from "./mockLlmProvider.js";
import { MockTTSProvider } from "./mockTtsProvider.js";
import { OpenRouterTtsProbeProvider } from "./openRouterTtsProbeProvider.js";
import { RealLLMProvider } from "./realLlmProvider.js";

export type ProviderMode = "mock" | "real";

export function resolveProviderMode(input?: string): ProviderMode {
  if (input === "real") return "real";
  if (process.env.LLM_PROVIDER === "real") return "real";
  return "mock";
}

function createRealLLM(envOverrides?: {
  apiKeyEnv?: string;
  baseUrlEnv?: string;
  modelEnv?: string;
}): RealLLMProvider {
  const origKey = process.env.OPENAI_API_KEY;
  const origBase = process.env.OPENAI_BASE_URL;
  const origModel = process.env.LLM_MODEL;

  if (envOverrides?.apiKeyEnv) process.env.OPENAI_API_KEY = envOverrides.apiKeyEnv;
  if (envOverrides?.baseUrlEnv) process.env.OPENAI_BASE_URL = envOverrides.baseUrlEnv;
  if (envOverrides?.modelEnv) process.env.LLM_MODEL = envOverrides.modelEnv;

  const provider = new RealLLMProvider();

  process.env.OPENAI_API_KEY = origKey;
  process.env.OPENAI_BASE_URL = origBase;
  process.env.LLM_MODEL = origModel;

  return provider;
}

/**
 * DEC-114 (roadmap S1): resolve the ASR provider.
 * Default is MockASRProvider. The real SenseVoiceSmall-backed provider is
 * activated only with the dual switch ASR_PROVIDER=sensevoice AND
 * JOI_SENSEVOICE_ASR_ENABLED=true; otherwise it falls back to mock.
 */
export function resolveAsrProvider(): StreamingASRProvider {
  if (process.env.ASR_PROVIDER === "sensevoice") {
    if (process.env.JOI_SENSEVOICE_ASR_ENABLED !== "true") {
      console.warn(
        "[provider] ASR_PROVIDER=sensevoice requires JOI_SENSEVOICE_ASR_ENABLED=true; falling back to mock ASR"
      );
      return new MockASRProvider();
    }
    return new SenseVoiceAsrProvider({
      baseUrl: process.env.SENSEVOICE_ASR_BASE_URL,
      endpointPath: process.env.SENSEVOICE_ASR_ENDPOINT_PATH,
      sampleRate: process.env.SENSEVOICE_ASR_SAMPLE_RATE
        ? Number(process.env.SENSEVOICE_ASR_SAMPLE_RATE)
        : undefined,
      timeoutMs: process.env.SENSEVOICE_ASR_TIMEOUT_MS
        ? Number(process.env.SENSEVOICE_ASR_TIMEOUT_MS)
        : undefined,
    });
  }
  return new MockASRProvider();
}

export function resolveTtsProvider(): StreamingTTSProvider {
  if (process.env.TTS_PROVIDER === "cosyvoice") {
    if (process.env.JOI_COSYVOICE_TTS_ENABLED !== "true") {
      console.warn(
        "[provider] TTS_PROVIDER=cosyvoice requires JOI_COSYVOICE_TTS_ENABLED=true; falling back to mock TTS"
      );
      return new MockTTSProvider();
    }
    // Doc 141 port reconciliation: default to the canonical OPC service port (8897);
    // log the resolved target at construction so a misconfigured/unreachable URL is
    // visible at boot rather than only as a per-call fallback warning.
    const cosyBaseUrl = process.env.COSYVOICE_TTS_BASE_URL ?? "http://127.0.0.1:8897";
    const cosyEndpointPath = process.env.COSYVOICE_TTS_ENDPOINT_PATH ?? "/synthesize";
    console.log(`[provider] TTS=cosyvoice target=${cosyBaseUrl}${cosyEndpointPath}`);
    return new CosyVoiceTtsProvider({
      baseUrl: cosyBaseUrl,
      endpointPath: cosyEndpointPath,
      speed: process.env.COSYVOICE_TTS_SPEED ? Number(process.env.COSYVOICE_TTS_SPEED) : undefined,
      maxCharsPerCall: process.env.COSYVOICE_TTS_MAX_CHARS ? Number(process.env.COSYVOICE_TTS_MAX_CHARS) : undefined,
      timeoutMs: process.env.COSYVOICE_TTS_TIMEOUT_MS ? Number(process.env.COSYVOICE_TTS_TIMEOUT_MS) : undefined,
      audioRootDir: process.env.COSYVOICE_TTS_AUDIO_ROOT,
      streamingVerticalSliceEnabled: process.env.JOI_TTS_STREAMING_VERTICAL_SLICE_V0 === "true" || process.env.JOI_TTS_STREAMING_VERTICAL_SLICE_V0 === "1",
      cosyVoice3StreamingVerticalSliceEnabled: process.env.JOI_COSYVOICE3_STREAMING_VERTICAL_SLICE_V0 === "true" || process.env.JOI_COSYVOICE3_STREAMING_VERTICAL_SLICE_V0 === "1",
      cosyVoice3StreamingUrl: process.env.JOI_COSYVOICE3_STREAMING_TTS_URL,
    });
  }

  if (process.env.TTS_PROVIDER === "real") {
    const apiKey = process.env.TTS_API_KEY || process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error(
        "TTS_API_KEY or OPENROUTER_API_KEY is required when TTS_PROVIDER=real"
      );
    }
    return new OpenRouterTtsProbeProvider({
      apiKey,
      baseUrl: process.env.TTS_BASE_URL,
      endpointPath: process.env.TTS_ENDPOINT_PATH,
      fallbackEndpointPath: process.env.TTS_FALLBACK_ENDPOINT_PATH,
      model: process.env.TTS_MODEL,
      voiceId: process.env.TTS_VOICE_ID,
      responseFormat: process.env.TTS_RESPONSE_FORMAT,
      speed: process.env.TTS_SPEED ? Number(process.env.TTS_SPEED) : undefined,
      maxCharsPerCall: process.env.TTS_MAX_CHARS ? Number(process.env.TTS_MAX_CHARS) : undefined,
      timeoutMs: process.env.TTS_TIMEOUT_MS ? Number(process.env.TTS_TIMEOUT_MS) : undefined,
    });
  }
  return new MockTTSProvider();
}

export function resolveProviders(mode: ProviderMode = "mock"): ProviderSet {
  const tts = resolveTtsProvider();

  if (mode === "real") {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error(
        "OPENAI_API_KEY is required when using --provider=real or LLM_PROVIDER=real"
      );
    }

    const primaryModel = process.env.LLM_MODEL ?? "gpt-4o";
    const escalationModel = process.env.ESCALATION_MODEL ?? primaryModel;
    const utilityModel = process.env.UTILITY_MODEL ?? "gpt-4o-mini";

    console.log(
      `[provider] real multi-model mode:\n` +
      `  primary   = ${primaryModel} @ ${process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"}\n` +
      `  escalation = ${escalationModel}\n` +
      `  utility    = ${utilityModel}`
    );

    const primaryLlm = new RealLLMProvider();

    const escalationLlm = createRealLLM({
      apiKeyEnv: process.env.ESCALATION_API_KEY ?? process.env.OPENAI_API_KEY,
      baseUrlEnv: process.env.ESCALATION_BASE_URL ?? process.env.OPENAI_BASE_URL,
      modelEnv: escalationModel,
    });

    const utilityLlm = createRealLLM({
      modelEnv: utilityModel,
    });

    return {
      asr: resolveAsrProvider(),
      llm: primaryLlm,
      escalationLlm,
      utilityLlm,
      tts,
    };
  }

  const mockLlm = new MockLLMProvider();
  return {
    asr: resolveAsrProvider(),
    llm: mockLlm,
    escalationLlm: mockLlm,
    utilityLlm: mockLlm,
    tts,
  };
}
