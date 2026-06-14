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
    for (const key of ["OPENAI_API_KEY", "OPENAI_BASE_URL", "LLM_MODEL", "LLM_MAX_TOKENS", "LLM_TEMPERATURE"]) {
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
      memoryContextRecentTurnsCount: 1,
      memoryContextEpisodicRecallsCount: 1,
      memoryContextProfileFactsCount: 1,
      memoryContextHandoffSummaryPresent: true,
    });
    expect(diagnostics?.providerMemoryContextCharLength).toBeGreaterThan(0);
    expect(JSON.stringify(diagnostics)).not.toMatch(/sk-test-not-real|OPENAI_API_KEY|Authorization|messages|rawPrompt|OPENAI_BASE_URL/i);
  });
});
