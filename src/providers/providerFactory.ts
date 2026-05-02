/**
 * Provider factory — resolves multi-role provider set from configuration.
 *
 * Usage:
 *   resolveProviders("mock")   → all mock (default)
 *   resolveProviders("real")   → real LLM (primary + escalation) + mock ASR/TTS
 *
 * Environment variables:
 *   OPENAI_API_KEY          (required for real mode)
 *   OPENAI_BASE_URL         (default: https://api.openai.com/v1)
 *   LLM_MODEL               (primary model, default: gpt-4o)
 *   LLM_TEMPERATURE         (default: 0.7)
 *   LLM_MAX_TOKENS          (default: 512)
 *   ESCALATION_MODEL        (escalation model, default: same as LLM_MODEL)
 *   ESCALATION_BASE_URL     (escalation API base, default: same as OPENAI_BASE_URL)
 *   ESCALATION_API_KEY      (escalation API key, default: same as OPENAI_API_KEY)
 *   UTILITY_MODEL           (utility model, default: gpt-4o-mini)
 */

import type { ProviderSet } from "./interfaces.js";
import { MockASRProvider } from "./mockAsrProvider.js";
import { MockLLMProvider } from "./mockLlmProvider.js";
import { MockTTSProvider } from "./mockTtsProvider.js";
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

export function resolveProviders(mode: ProviderMode = "mock"): ProviderSet {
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
      asr: new MockASRProvider(),
      llm: primaryLlm,
      escalationLlm,
      utilityLlm,
      tts: new MockTTSProvider(),
    };
  }

  const mockLlm = new MockLLMProvider();
  return {
    asr: new MockASRProvider(),
    llm: mockLlm,
    escalationLlm: mockLlm,
    utilityLlm: mockLlm,
    tts: new MockTTSProvider(),
  };
}
