/**
 * Provider factory tests — verifies resolveProviderMode(), resolveProviders(),
 * and resolveTtsProvider() produce correct ProviderSet for mock and real modes.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { resolveAsrProvider, resolveProviderMode, resolveProviders, resolveTtsProvider } from "../../src/providers/providerFactory.js";
import { MockASRProvider } from "../../src/providers/mockAsrProvider.js";
import { SenseVoiceAsrProvider } from "../../src/providers/senseVoiceAsrProvider.js";
import { MockLLMProvider } from "../../src/providers/mockLlmProvider.js";
import { MockTTSProvider } from "../../src/providers/mockTtsProvider.js";
import { CosyVoiceTtsProvider } from "../../src/providers/cosyVoiceTtsProvider.js";
import { OpenRouterTtsProbeProvider } from "../../src/providers/openRouterTtsProbeProvider.js";
import { RealLLMProvider } from "../../src/providers/realLlmProvider.js";

describe("resolveProviderMode", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    savedEnv.LLM_PROVIDER = process.env.LLM_PROVIDER;
    delete process.env.LLM_PROVIDER;
  });

  afterEach(() => {
    if (savedEnv.LLM_PROVIDER !== undefined) {
      process.env.LLM_PROVIDER = savedEnv.LLM_PROVIDER;
    } else {
      delete process.env.LLM_PROVIDER;
    }
  });

  it("returns 'mock' by default", () => {
    expect(resolveProviderMode()).toBe("mock");
  });

  it("returns 'mock' for unknown input", () => {
    expect(resolveProviderMode("unknown")).toBe("mock");
  });

  it("returns 'real' when input is 'real'", () => {
    expect(resolveProviderMode("real")).toBe("real");
  });

  it("returns 'real' when LLM_PROVIDER env is 'real'", () => {
    process.env.LLM_PROVIDER = "real";
    expect(resolveProviderMode()).toBe("real");
  });

  it("LLM_PROVIDER=real env takes precedence over non-real input", () => {
    process.env.LLM_PROVIDER = "real";
    expect(resolveProviderMode("mock")).toBe("real");
  });
});

describe("resolveProviders", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    savedEnv.OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    savedEnv.LLM_PROVIDER = process.env.LLM_PROVIDER;
    savedEnv.TTS_PROVIDER = process.env.TTS_PROVIDER;
    savedEnv.TTS_API_KEY = process.env.TTS_API_KEY;
    savedEnv.OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
    savedEnv.JOI_COSYVOICE_TTS_ENABLED = process.env.JOI_COSYVOICE_TTS_ENABLED;
    savedEnv.COSYVOICE_TTS_BASE_URL = process.env.COSYVOICE_TTS_BASE_URL;
    savedEnv.ASR_PROVIDER = process.env.ASR_PROVIDER;
    savedEnv.JOI_SENSEVOICE_ASR_ENABLED = process.env.JOI_SENSEVOICE_ASR_ENABLED;
    delete process.env.OPENAI_API_KEY;
    delete process.env.LLM_PROVIDER;
    delete process.env.TTS_PROVIDER;
    delete process.env.TTS_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.JOI_COSYVOICE_TTS_ENABLED;
    delete process.env.COSYVOICE_TTS_BASE_URL;
    delete process.env.ASR_PROVIDER;
    delete process.env.JOI_SENSEVOICE_ASR_ENABLED;
  });

  afterEach(() => {
    for (const [key, val] of Object.entries(savedEnv)) {
      if (val !== undefined) process.env[key] = val;
      else delete process.env[key];
    }
  });

  it("mock mode returns all mock providers", () => {
    const set = resolveProviders("mock");
    expect(set.asr).toBeInstanceOf(MockASRProvider);
    expect(set.llm).toBeInstanceOf(MockLLMProvider);
    expect(set.tts).toBeInstanceOf(MockTTSProvider);
    expect(set.escalationLlm).toBeInstanceOf(MockLLMProvider);
    expect(set.utilityLlm).toBeInstanceOf(MockLLMProvider);
  });

  it("mock mode shares single LLM instance across roles", () => {
    const set = resolveProviders("mock");
    expect(set.llm).toBe(set.escalationLlm);
    expect(set.llm).toBe(set.utilityLlm);
  });

  it("default mode (no arg) returns mock", () => {
    const set = resolveProviders();
    expect(set.llm).toBeInstanceOf(MockLLMProvider);
  });

  it("real mode throws without OPENAI_API_KEY", () => {
    expect(() => resolveProviders("real")).toThrow(
      "OPENAI_API_KEY is required"
    );
  });

  it("real mode returns RealLLMProvider + mock TTS/ASR", () => {
    process.env.OPENAI_API_KEY = "sk-test-not-real";
    const set = resolveProviders("real");
    expect(set.llm).toBeInstanceOf(RealLLMProvider);
    expect(set.escalationLlm).toBeInstanceOf(RealLLMProvider);
    expect(set.utilityLlm).toBeInstanceOf(RealLLMProvider);
    expect(set.tts).toBeInstanceOf(MockTTSProvider);
    expect(set.asr).toBeInstanceOf(MockASRProvider);
  });

  it("real mode creates separate LLM instances per role", () => {
    process.env.OPENAI_API_KEY = "sk-test-not-real";
    const set = resolveProviders("real");
    expect(set.llm).not.toBe(set.escalationLlm);
    expect(set.llm).not.toBe(set.utilityLlm);
  });
});

describe("resolveTtsProvider", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    savedEnv.TTS_PROVIDER = process.env.TTS_PROVIDER;
    savedEnv.TTS_API_KEY = process.env.TTS_API_KEY;
    savedEnv.OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
    savedEnv.JOI_COSYVOICE_TTS_ENABLED = process.env.JOI_COSYVOICE_TTS_ENABLED;
    savedEnv.COSYVOICE_TTS_BASE_URL = process.env.COSYVOICE_TTS_BASE_URL;
    delete process.env.TTS_PROVIDER;
    delete process.env.TTS_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.JOI_COSYVOICE_TTS_ENABLED;
    delete process.env.COSYVOICE_TTS_BASE_URL;
  });

  afterEach(() => {
    for (const [key, val] of Object.entries(savedEnv)) {
      if (val !== undefined) process.env[key] = val;
      else delete process.env[key];
    }
  });

  it("returns MockTTSProvider by default", () => {
    expect(resolveTtsProvider()).toBeInstanceOf(MockTTSProvider);
  });

  it("returns MockTTSProvider when TTS_PROVIDER=mock", () => {
    process.env.TTS_PROVIDER = "mock";
    expect(resolveTtsProvider()).toBeInstanceOf(MockTTSProvider);
  });

  it("returns OpenRouterTtsProbeProvider when TTS_PROVIDER=real with TTS_API_KEY", () => {
    process.env.TTS_PROVIDER = "real";
    process.env.TTS_API_KEY = "test-key-not-real";
    expect(resolveTtsProvider()).toBeInstanceOf(OpenRouterTtsProbeProvider);
  });

  it("returns OpenRouterTtsProbeProvider when TTS_PROVIDER=real with OPENROUTER_API_KEY fallback", () => {
    process.env.TTS_PROVIDER = "real";
    process.env.OPENROUTER_API_KEY = "test-key-not-real";
    expect(resolveTtsProvider()).toBeInstanceOf(OpenRouterTtsProbeProvider);
  });

  it("throws when TTS_PROVIDER=real without any API key", () => {
    process.env.TTS_PROVIDER = "real";
    expect(() => resolveTtsProvider()).toThrow(
      "TTS_API_KEY or OPENROUTER_API_KEY is required"
    );
  });

  it("TTS_API_KEY takes precedence over OPENROUTER_API_KEY", () => {
    process.env.TTS_PROVIDER = "real";
    process.env.TTS_API_KEY = "tts-specific-key";
    process.env.OPENROUTER_API_KEY = "shared-key";
    const provider = resolveTtsProvider();
    expect(provider).toBeInstanceOf(OpenRouterTtsProbeProvider);
  });

  it("falls back to MockTTSProvider when TTS_PROVIDER=cosyvoice but the dev gate is disabled", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    process.env.TTS_PROVIDER = "cosyvoice";
    const provider = resolveTtsProvider();
    expect(provider).toBeInstanceOf(MockTTSProvider);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("JOI_COSYVOICE_TTS_ENABLED=true"));
    warnSpy.mockRestore();
  });

  it("returns CosyVoiceTtsProvider when TTS_PROVIDER=cosyvoice and the dev gate is enabled", () => {
    process.env.TTS_PROVIDER = "cosyvoice";
    process.env.JOI_COSYVOICE_TTS_ENABLED = "true";
    process.env.COSYVOICE_TTS_BASE_URL = "http://127.0.0.1:18897";
    const provider = resolveTtsProvider();
    expect(provider).toBeInstanceOf(CosyVoiceTtsProvider);
  });
});

describe("resolveProviders — LLM and TTS independent control", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    savedEnv.OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    savedEnv.LLM_PROVIDER = process.env.LLM_PROVIDER;
    savedEnv.TTS_PROVIDER = process.env.TTS_PROVIDER;
    savedEnv.TTS_API_KEY = process.env.TTS_API_KEY;
    savedEnv.JOI_COSYVOICE_TTS_ENABLED = process.env.JOI_COSYVOICE_TTS_ENABLED;
    savedEnv.COSYVOICE_TTS_BASE_URL = process.env.COSYVOICE_TTS_BASE_URL;
    delete process.env.OPENAI_API_KEY;
    delete process.env.LLM_PROVIDER;
    delete process.env.TTS_PROVIDER;
    delete process.env.TTS_API_KEY;
    delete process.env.JOI_COSYVOICE_TTS_ENABLED;
    delete process.env.COSYVOICE_TTS_BASE_URL;
  });

  afterEach(() => {
    for (const [key, val] of Object.entries(savedEnv)) {
      if (val !== undefined) process.env[key] = val;
      else delete process.env[key];
    }
  });

  it("LLM_PROVIDER=real + TTS_PROVIDER=mock → RealLLM + MockTTS", () => {
    process.env.OPENAI_API_KEY = "sk-test-not-real";
    process.env.LLM_PROVIDER = "real";
    const set = resolveProviders("real");
    expect(set.llm).toBeInstanceOf(RealLLMProvider);
    expect(set.tts).toBeInstanceOf(MockTTSProvider);
  });

  it("LLM_PROVIDER=mock + TTS_PROVIDER=real → MockLLM + OpenRouterTtsProbe", () => {
    process.env.TTS_PROVIDER = "real";
    process.env.TTS_API_KEY = "test-key-not-real";
    const set = resolveProviders("mock");
    expect(set.llm).toBeInstanceOf(MockLLMProvider);
    expect(set.tts).toBeInstanceOf(OpenRouterTtsProbeProvider);
  });

  it("LLM_PROVIDER=mock + TTS_PROVIDER=cosyvoice with gate enabled → MockLLM + CosyVoiceTTS", () => {
    process.env.TTS_PROVIDER = "cosyvoice";
    process.env.JOI_COSYVOICE_TTS_ENABLED = "true";
    const set = resolveProviders("mock");
    expect(set.llm).toBeInstanceOf(MockLLMProvider);
    expect(set.tts).toBeInstanceOf(CosyVoiceTtsProvider);
  });

  it("both mock → all mock", () => {
    const set = resolveProviders("mock");
    expect(set.llm).toBeInstanceOf(MockLLMProvider);
    expect(set.tts).toBeInstanceOf(MockTTSProvider);
  });

  it("both real → RealLLM + OpenRouterTtsProbe", () => {
    process.env.OPENAI_API_KEY = "sk-test-not-real";
    process.env.LLM_PROVIDER = "real";
    process.env.TTS_PROVIDER = "real";
    process.env.TTS_API_KEY = "test-key-not-real";
    const set = resolveProviders("real");
    expect(set.llm).toBeInstanceOf(RealLLMProvider);
    expect(set.tts).toBeInstanceOf(OpenRouterTtsProbeProvider);
  });
});

describe("resolveAsrProvider (DEC-114)", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    savedEnv.ASR_PROVIDER = process.env.ASR_PROVIDER;
    savedEnv.JOI_SENSEVOICE_ASR_ENABLED = process.env.JOI_SENSEVOICE_ASR_ENABLED;
    delete process.env.ASR_PROVIDER;
    delete process.env.JOI_SENSEVOICE_ASR_ENABLED;
  });

  afterEach(() => {
    for (const [key, val] of Object.entries(savedEnv)) {
      if (val !== undefined) process.env[key] = val;
      else delete process.env[key];
    }
  });

  it("returns MockASRProvider by default", () => {
    expect(resolveAsrProvider()).toBeInstanceOf(MockASRProvider);
  });

  it("falls back to MockASRProvider when ASR_PROVIDER=sensevoice but the dev gate is disabled", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    process.env.ASR_PROVIDER = "sensevoice";
    const provider = resolveAsrProvider();
    expect(provider).toBeInstanceOf(MockASRProvider);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("JOI_SENSEVOICE_ASR_ENABLED=true"));
    warnSpy.mockRestore();
  });

  it("returns SenseVoiceAsrProvider when ASR_PROVIDER=sensevoice and the dev gate is enabled", () => {
    process.env.ASR_PROVIDER = "sensevoice";
    process.env.JOI_SENSEVOICE_ASR_ENABLED = "true";
    expect(resolveAsrProvider()).toBeInstanceOf(SenseVoiceAsrProvider);
  });

  it("mock mode set.asr becomes SenseVoiceAsrProvider when the dual switch is on", () => {
    process.env.ASR_PROVIDER = "sensevoice";
    process.env.JOI_SENSEVOICE_ASR_ENABLED = "true";
    const set = resolveProviders("mock");
    expect(set.asr).toBeInstanceOf(SenseVoiceAsrProvider);
  });
});
