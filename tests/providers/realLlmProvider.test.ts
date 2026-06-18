import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RealLLMProvider } from "../../src/providers/realLlmProvider.js";
import type { LLMReplyInput } from "../../src/providers/interfaces.js";

type DiagnosticReadableRealLlmProvider = RealLLMProvider & {
  getLastCompletionDiagnostics(sessionId: string, turnId: string): Record<string, unknown> | undefined;
};

function sseResponse(events: readonly unknown[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const event of events) {
        if (event === "[DONE]") {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } else {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        }
      }
      controller.close();
    },
  });
  return new Response(stream, { status: 200 });
}

function input(): LLMReplyInput {
  return {
    sessionId: "session-llm-finish",
    turnId: "turn-llm-finish",
    userText: "请用结构化列表说明低延迟链路。",
  };
}

describe("RealLLMProvider completion diagnostics", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of [
      "OPENAI_API_KEY",
      "OPENAI_BASE_URL",
      "LLM_MODEL",
      "LLM_MAX_TOKENS",
      "LLM_TEMPERATURE",
      "JOI_REALTIME_MEMORY_PROMPT_INJECTION_V0",
    ]) {
      savedEnv[key] = process.env[key];
    }
    process.env.OPENAI_API_KEY = "sk-test-not-real";
    process.env.OPENAI_BASE_URL = "http://127.0.0.1:9999/v1";
    process.env.LLM_MODEL = "gpt-4o-mini";
    process.env.LLM_MAX_TOKENS = "512";
    process.env.LLM_TEMPERATURE = "0.2";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("captures streaming finish reason and usage without exporting request secrets", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(sseResponse([
      { choices: [{ delta: { content: "低延迟需要拆开看。" }, finish_reason: null }] },
      { choices: [{ delta: { content: "- 播放缓冲:" }, finish_reason: null }] },
      {
        choices: [{ delta: {}, finish_reason: "length" }],
        usage: { prompt_tokens: 37, completion_tokens: 512, total_tokens: 549 },
      },
      "[DONE]",
    ]));
    const provider = new RealLLMProvider() as DiagnosticReadableRealLlmProvider;
    const chunks: string[] = [];
    for await (const reply of provider.streamReply(input())) {
      chunks.push(reply.responsePayload.text);
    }

    expect(chunks.at(-1)).toBe("低延迟需要拆开看。- 播放缓冲:");
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(body.stream_options).toEqual({ include_usage: true });
    expect(body.max_tokens).toBe(512);

    const diagnostics = provider.getLastCompletionDiagnostics("session-llm-finish", "turn-llm-finish");
    expect(diagnostics).toMatchObject({
      provider: "real-openai-v1",
      model: "gpt-4o-mini",
      maxOutputTokens: 512,
      finishReason: "length",
      usage: { inputTokens: 37, outputTokens: 512, totalTokens: 549 },
    });
    expect(JSON.stringify(diagnostics)).not.toMatch(/sk-test-not-real|OPENAI_API_KEY|Authorization|messages|rawPrompt/i);
  });

  it("records memory context handoff as not injected without adding memory to the prompt", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(sseResponse([
      { choices: [{ delta: { content: "我记下这个测试节奏。" }, finish_reason: null }] },
      {
        choices: [{ delta: {}, finish_reason: "stop" }],
        usage: { prompt_tokens: 29, completion_tokens: 11, total_tokens: 40 },
      },
      "[DONE]",
    ]));
    const provider = new RealLLMProvider() as DiagnosticReadableRealLlmProvider;
    const memorySensitiveText = "用户喜欢安静、慢一点的测试节奏。";

    for await (const _reply of provider.streamReply({
      ...input(),
      turnId: "turn-memory-handoff",
      memoryContext: {
        recentTurns: [memorySensitiveText],
        episodicRecalls: ["上次测试时用户要求不要拆轮。"],
        profileFacts: ["用户偏好中文交流。"],
        handoffSummary: "当前阶段只做证据，不做记忆注入。",
      },
    })) {
      // drain stream
    }

    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(JSON.stringify(body.messages)).not.toContain(memorySensitiveText);
    expect(JSON.stringify(body.messages)).not.toContain("上次测试时用户要求不要拆轮。");

    const diagnostics = provider.getLastCompletionDiagnostics("session-llm-finish", "turn-memory-handoff");
    expect(diagnostics).toMatchObject({
      providerReceivedMemoryContext: true,
      providerMemoryContextUsedInPrompt: false,
      providerMemoryInjectionStatus: "not_injected_current_provider",
      providerMemoryInjectionReason: "real_llm_provider_ignores_memory_context",
      memoryPromptInjectionEnabled: false,
      memoryContextProvided: true,
      memoryPromptInjectionStatus: "disabled",
      memoryPromptInjectionReason: "flag_disabled",
      memoryPromptSectionCount: 0,
      memoryPromptCharLength: 0,
      memoryPromptFingerprint: null,
      memoryPromptTruncated: false,
      memoryContextRecentTurnsCount: 1,
      memoryContextEpisodicRecallsCount: 1,
      memoryContextProfileFactsCount: 1,
      memoryContextHandoffSummaryPresent: true,
    });
    expect(diagnostics?.providerMemoryContextCharLength).toBeGreaterThan(0);
    expect(JSON.stringify(diagnostics)).not.toMatch(/sk-test-not-real|OPENAI_API_KEY|Authorization|messages|rawPrompt|OPENAI_BASE_URL/i);
  });

  it("injects bounded memory context into provider messages only when the flag is enabled", async () => {
    process.env.JOI_REALTIME_MEMORY_PROMPT_INJECTION_V0 = "true";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(sseResponse([
      { choices: [{ delta: { content: "我会按你喜欢的节奏慢一点说。" }, finish_reason: null }] },
      "[DONE]",
    ]));
    const provider = new RealLLMProvider() as DiagnosticReadableRealLlmProvider;
    const memoryText = "用户喜欢安静、慢一点的测试节奏。";

    for await (const _reply of provider.streamReply({
      ...input(),
      turnId: "turn-memory-injected",
      memoryContext: {
        recentTurns: [memoryText],
        episodicRecalls: ["上次用户要求不要拆轮。"],
        profileFacts: ["用户偏好中文交流。"],
        handoffSummary: "本轮保持温柔、低打扰。",
      },
    })) {
      // drain stream
    }

    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    const serializedMessages = JSON.stringify(body.messages);
    expect(serializedMessages).toContain("Relevant JOI Memory Context");
    expect(serializedMessages).toContain(memoryText);
    expect(serializedMessages).toContain("Use these memory hints only when relevant.");
    expect(serializedMessages).not.toMatch(/rawPrompt|OPENAI_API_KEY|Authorization|sk-test-not-real/i);

    const diagnostics = provider.getLastCompletionDiagnostics("session-llm-finish", "turn-memory-injected");
    expect(diagnostics).toMatchObject({
      providerReceivedMemoryContext: true,
      providerMemoryContextUsedInPrompt: true,
      providerMemoryInjectionStatus: "injected",
      providerMemoryInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptInjectionEnabled: true,
      memoryContextProvided: true,
      memoryPromptInjectionStatus: "injected",
      memoryPromptInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptSectionCount: 4,
      memoryPromptTruncated: false,
      memoryPromptSourceCounts: {
        recentTurns: 1,
        episodicRecalls: 1,
        profileFacts: 1,
        handoffSummary: 1,
      },
    });
    expect(diagnostics?.memoryPromptCharLength).toEqual(expect.any(Number));
    expect(Number(diagnostics?.memoryPromptCharLength)).toBeGreaterThan(0);
    expect(Number(diagnostics?.memoryPromptCharLength)).toBeLessThanOrEqual(Number(diagnostics?.memoryPromptMaxChars));
    expect(String(diagnostics?.memoryPromptFingerprint)).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(diagnostics)).not.toContain(memoryText);
    expect(JSON.stringify(diagnostics)).not.toMatch(/messages|rawPrompt|OPENAI_API_KEY|Authorization|sk-test-not-real/i);
  });

  it("does not inject an empty memory section when the flag is enabled but no memory is available", async () => {
    process.env.JOI_REALTIME_MEMORY_PROMPT_INJECTION_V0 = "true";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(sseResponse([
      { choices: [{ delta: { content: "我在。" }, finish_reason: null }] },
      "[DONE]",
    ]));
    const provider = new RealLLMProvider() as DiagnosticReadableRealLlmProvider;

    for await (const _reply of provider.streamReply({
      ...input(),
      turnId: "turn-memory-empty",
    })) {
      // drain stream
    }

    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(JSON.stringify(body.messages)).not.toContain("Relevant JOI Memory Context");

    const diagnostics = provider.getLastCompletionDiagnostics("session-llm-finish", "turn-memory-empty");
    expect(diagnostics).toMatchObject({
      providerReceivedMemoryContext: false,
      providerMemoryContextUsedInPrompt: false,
      providerMemoryInjectionStatus: "enabled_no_usable_memory",
      providerMemoryInjectionReason: "memory_context_not_provided",
      memoryPromptInjectionEnabled: true,
      memoryContextProvided: false,
      memoryPromptInjectionStatus: "enabled_no_usable_memory",
      memoryPromptInjectionReason: "memory_context_not_provided",
      memoryPromptSectionCount: 0,
      memoryPromptCharLength: 0,
      memoryPromptFingerprint: null,
      memoryPromptTruncated: false,
    });
  });

  it("bounds, fingerprints, and redacts long memory context before injection", async () => {
    process.env.JOI_REALTIME_MEMORY_PROMPT_INJECTION_V0 = "true";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(sseResponse([
      { choices: [{ delta: { content: "我会记得放慢一点。" }, finish_reason: null }] },
      "[DONE]",
    ]));
    const provider = new RealLLMProvider() as DiagnosticReadableRealLlmProvider;
    const longMemory = `${"用户希望回答安静、柔和、慢一点。".repeat(140)} tail-should-not-appear`;
    const redactedKey = `sk-${"test-secret"}-123456789`;
    const redactedAuthHeader = `Authori${"zation"}: ${"Bear"}er abcdefghijk`;
    const secretLikeMemory = `不要注入这个密钥 ${redactedKey}，也不要暴露 ${redactedAuthHeader}。`;

    for await (const _reply of provider.streamReply({
      ...input(),
      turnId: "turn-memory-truncated",
      memoryContext: {
        recentTurns: [longMemory],
        episodicRecalls: [secretLikeMemory],
        profileFacts: [],
      },
    })) {
      // drain stream
    }

    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    const memoryMessage = body.messages.find((message: { content?: string }) =>
      typeof message.content === "string" && message.content.includes("Relevant JOI Memory Context")
    );
    expect(memoryMessage).toBeDefined();
    expect(memoryMessage.content.length).toBeLessThanOrEqual(1200);
    expect(memoryMessage.content).not.toContain("tail-should-not-appear");
    expect(memoryMessage.content).not.toContain(redactedKey);
    expect(memoryMessage.content).not.toContain(redactedAuthHeader);

    const diagnostics = provider.getLastCompletionDiagnostics("session-llm-finish", "turn-memory-truncated");
    expect(diagnostics).toMatchObject({
      providerMemoryContextUsedInPrompt: true,
      memoryPromptInjectionEnabled: true,
      memoryPromptInjectionStatus: "injected",
      memoryPromptTruncated: true,
      memoryPromptMaxChars: 1200,
    });
    expect(Number(diagnostics?.memoryPromptCharLength)).toBeLessThanOrEqual(1200);
    expect(String(diagnostics?.memoryPromptFingerprint)).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(diagnostics)).not.toContain(longMemory);
    expect(JSON.stringify(diagnostics)).not.toContain(redactedKey);
    expect(JSON.stringify(diagnostics)).not.toContain(redactedAuthHeader);
    expect(JSON.stringify(diagnostics)).not.toMatch(/tail-should-not-appear|messages|rawPrompt/i);
  });

});
