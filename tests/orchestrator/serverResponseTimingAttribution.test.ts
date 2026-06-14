import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import type { LLMReplyChunk, LLMReplyInput, StreamingLLMProvider, StreamingTTSProvider } from "../../src/providers/interfaces.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { CurrentTurnTranscript, ResponsePayload, ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function transcript(sessionId: string, turnId: string, userText: string): CurrentTurnTranscript {
  const now = Date.now();
  return {
    schema_version: "1.0",
    timestamp_ms: now,
    confidence: 0.9,
    session_id: sessionId,
    turn_id: turnId,
    text_partial: userText,
    text_final: userText,
    is_final: true,
    language: "zh-CN",
    segment_start_ms: now - 500,
    segment_end_ms: now,
    source_type: "voice",
  };
}

function chunk(input: LLMReplyInput, text: string): LLMReplyChunk {
  const responsePayload: ResponsePayload = {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.9,
    session_id: input.sessionId,
    turn_id: input.turnId,
    response_id: `${input.turnId}-resp`,
    text,
    sentence_segments: [text],
    delivery_style: "soft_uncertain",
    interruptible: true,
    is_backchannel_candidate: false,
  };
  return {
    transcript: transcript(input.sessionId, input.turnId, input.userText),
    responsePayload,
    strategyPlan: {
      schema_version: "1.0",
      timestamp_ms: Date.now(),
      confidence: 0.8,
      session_id: input.sessionId,
      turn_id: input.turnId,
      primary_goal: "empathize",
      secondary_goal: "keep_talking",
      tone: "soft_uncertain",
      intrusiveness: 0.2,
      response_pattern: "tentative_reflection",
      memory_call: "none",
    },
    avatarIntent: {
      schema_version: "1.0",
      timestamp_ms: Date.now(),
      confidence: 0.8,
      session_id: input.sessionId,
      turn_id: input.turnId,
      gaze_mode: "speaking_engage",
      expression_preset: "gentle_warmth",
      gesture_preset: "speaking_micro_motion",
      intensity: 0.2,
      safe_mode_cap: "full",
      notes: "",
    },
  };
}

class TwoChunkLlm implements StreamingLLMProvider {
  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield chunk(input, "第一段。 ");
    await sleep(5);
    yield chunk(input, "第一段。第二段。 ");
  }

  abort(): void { /* no-op */ }
}

class DiagnosticLlm implements StreamingLLMProvider {
  private readonly diagnostics = new Map<string, Record<string, unknown>>();

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield chunk(input, "下面是几个关键点：\n- 识别完成。\n- 播放缓冲:");
    this.diagnostics.set(`${input.sessionId}:${input.turnId}`, {
      provider: "real-openai-v1",
      model: "gpt-4o-mini",
      route: "primary_dialogue",
      maxOutputTokens: 512,
      timeoutMs: null,
      finishReason: "length",
      stopReason: null,
      stopSequence: null,
      usage: {
        inputTokens: 41,
        outputTokens: 512,
        totalTokens: 553,
      },
    });
  }

  getLastCompletionDiagnostics(sessionId: string, turnId: string): Record<string, unknown> | undefined {
    return this.diagnostics.get(`${sessionId}:${turnId}`);
  }

  abort(): void { /* no-op */ }
}

class DelayedTts implements StreamingTTSProvider {
  async streamSpeak(
    _sessionId: string,
    _turnId: string,
    text: string,
    onChunk?: (chunk: string, isFinal: boolean, timestamp: number) => void,
  ): Promise<void> {
    await sleep(5);
    onChunk?.(text.slice(0, 3), false, Date.now());
    await sleep(5);
    onChunk?.("", true, Date.now());
  }

  stop(): void { /* no-op */ }
}

describe("server LLM/TTS response timing attribution", () => {
  let prevEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    const keys = ["FALLBACK_DELAY_MS", "MOCK_OUTPUT_MODE"];
    prevEnv = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
    process.env.FALLBACK_DELAY_MS = "5000";
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(prevEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    prevEnv = {};
  });

  it("attaches bounded responseTiming to turn_finished transcript without changing the envelope", async () => {
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(
      new EventBus(),
      new SessionManager(),
      (message) => sent.push(message),
      undefined,
      { llm: new TwoChunkLlm(), tts: new DelayedTts() },
    );

    orchestrator.startSession("timing-session", "dev");
    orchestrator.injectTextTurn("timing-session", "测试服务端计时");
    await sleep(900);

    const finished = sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    expect(finished).toBeDefined();
    expect(Object.prototype.hasOwnProperty.call(finished!.payload, "responseTiming")).toBe(false);
    const timing = (finished!.payload.transcript as CurrentTurnTranscript & { responseTiming?: Record<string, unknown> }).responseTiming;
    expect(timing).toMatchObject({
      version: "server-response-timing-v1",
      llmTimingStatus: "observed",
      ttsTimingStatus: "observed",
      postAsrTimingCompleteness: "complete",
    });
    expect(timing?.llmRequestStartedAt).toEqual(expect.any(Number));
    expect(timing?.llmFirstTokenAt).toEqual(expect.any(Number));
    expect(timing?.llmRequestEndedAt).toEqual(expect.any(Number));
    expect(timing?.ttsRequestStartedAt).toEqual(expect.any(Number));
    expect(timing?.ttsFirstChunkStartedAt).toEqual(expect.any(Number));
    expect(timing?.ttsRequestEndedAt).toEqual(expect.any(Number));
    expect(timing?.assistantTextPreview).toBe("第一段。第二段。 ");
    expect(timing?.assistantTextLength).toBe("第一段。第二段。 ".length);
    expect(timing?.ttsChunkCount).toBe(2);
    expect(JSON.stringify(timing)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|OPENAI_API_KEY|Bearer|rawPrompt/i);
  });

  it("exports bounded LLM finish, usage, truncation, and TTS handoff diagnostics", async () => {
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(
      new EventBus(),
      new SessionManager(),
      (message) => sent.push(message),
      undefined,
      { llm: new DiagnosticLlm(), tts: new DelayedTts() },
    );

    orchestrator.startSession("llm-diagnostics-session", "dev");
    orchestrator.injectTextTurn("llm-diagnostics-session", "测试 LLM 输出完整性诊断");
    await sleep(900);

    const finished = sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    expect(finished).toBeDefined();
    const timing = (finished!.payload.transcript as CurrentTurnTranscript & { responseTiming?: Record<string, unknown> }).responseTiming;
    const text = "下面是几个关键点：\n- 识别完成。\n- 播放缓冲:";
    expect(timing).toMatchObject({
      llmProvider: "real-openai-v1",
      llmModel: "gpt-4o-mini",
      llmRoute: "primary_dialogue",
      llmMaxOutputTokens: 512,
      llmFinishReason: "length",
      llmUsageInputTokens: 41,
      llmUsageOutputTokens: 512,
      llmUsageTotalTokens: 553,
      llmUsageStatus: "observed",
      llmOutputCharLength: text.length,
      llmOutputLooksTruncated: true,
      llmOutputTruncationReason: "finish_reason_length",
      assistantTextCharLength: text.length,
      ttsRequestTextCharLength: text.length,
      assistantTextEqualsTtsRequestText: true,
      llmToTtsTextChanged: false,
      llmToTtsTextChangeReason: "none",
    });
    expect(timing?.llmOutputPreview).toContain("下面是几个关键点");
    expect(timing?.llmOutputEndingPreview).toContain("播放缓冲:");
    expect(timing?.ttsRequestTextPreview).toContain("播放缓冲:");
    expect(JSON.stringify(timing)).not.toMatch(/OPENAI_API_KEY|Bearer|sk-|rawPrompt|messages|rawAudio|audioBase64|pcm16Base64|audioBlob/i);
  });
});
