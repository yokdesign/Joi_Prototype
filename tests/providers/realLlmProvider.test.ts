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
    expect(JSON.stringify(diagnostics)).not.toMatch(/sk-test-not-real|OPENAI_API_KEY|Authorization|messages|prompt/i);
  });
});
