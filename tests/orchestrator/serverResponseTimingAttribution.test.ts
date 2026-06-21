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
      providerReceivedMemoryContext: true,
      providerMemoryContextCharLength: 86,
      providerMemoryContextUsedInPrompt: true,
      providerMemoryInjectionStatus: "injected",
      providerMemoryInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptInjectionEnabled: true,
      memoryContextProvided: true,
      memoryPromptInjectionStatus: "injected",
      memoryPromptInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptSectionCount: 2,
      memoryPromptCharLength: 188,
      memoryPromptFingerprint: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
      memoryPromptSourceCounts: {
        recentTurns: 1,
        episodicRecalls: 1,
        profileFacts: 0,
        handoffSummary: 0,
      },
      memoryPromptTruncated: false,
      memoryPromptMaxChars: 1200,
      memoryContextRecentTurnsCount: 1,
      memoryContextEpisodicRecallsCount: 1,
      memoryContextProfileFactsCount: 0,
      memoryContextHandoffSummaryPresent: false,
    });
  }

  getLastCompletionDiagnostics(sessionId: string, turnId: string): Record<string, unknown> | undefined {
    return this.diagnostics.get(`${sessionId}:${turnId}`);
  }

  abort(): void { /* no-op */ }
}

class InternalScaffoldLlm implements StreamingLLMProvider {
  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield chunk(input, "我先接住你现在的这一下。你可以慢慢说。");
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

class DiagnosticTts extends DelayedTts {
  getLastSynthesisDiagnostics(_sessionId: string, _turnId: string): Record<string, unknown> {
    return {
      ttsProvider: "cosyvoice3-opc-a2-v1",
      ttsVoice: "default",
      ttsFormat: "audio/wav",
      ttsInputCharLength: 96,
      ttsInputPreview: "这是一段较长的回答，用来诊断 TTS。",
      ttsSpeechNormalizationEnabled: true,
      ttsSpeechNormalizationChanged: true,
      ttsSpeechNormalizationRulesApplied: ["markdown_bold_marker", "stage_direction_parenthetical"],
      ttsOriginalRequestTextCharLength: 116,
      ttsSpeechTextCharLength: 96,
      ttsSpeechTextPreview: "这是一段较长的回答，用来诊断 TTS。",
      ttsSpeechTextChangedReason: "markdown_or_stage_direction_text",
      ttsMarkdownLikeInputDetected: true,
      ttsChunkingStartedAt: 1_781_420_010_000,
      ttsChunkingCompletedAt: 1_781_420_010_002,
      ttsChunkCount: 3,
      ttsChunkCharLengths: [34, 32, 30],
      ttsChunkingStrategy: "punctuation_aware",
      ttsFirstChunkTextPreview: "第一段。",
      ttsLongestChunkCharLength: 34,
      ttsFirstChunkStartedAt: 1_781_420_010_010,
      ttsFirstChunkCompletedAt: 1_781_420_012_010,
      ttsRequestToFirstChunkStartMs: 10,
      ttsRequestToFirstChunkCompleteMs: 2010,
      ttsFirstChunkDurationMs: 2000,
      ttsChunkDurationsMs: [2000, 7000, 5000],
      ttsChunkDurationP50Ms: 5000,
      ttsChunkDurationP95Ms: 7000,
      ttsChunkDurationMaxMs: 7000,
      ttsSlowestChunkIndex: 2,
      ttsSlowestChunkDurationMs: 7000,
      ttsSlowestChunkCharLength: 32,
      ttsMergeStartedAt: 1_781_420_024_020,
      ttsMergeCompletedAt: 1_781_420_024_120,
      ttsMergeDurationMs: 100,
      ttsArtifactWriteStartedAt: 1_781_420_024_120,
      ttsArtifactWriteCompletedAt: 1_781_420_024_170,
      ttsArtifactWriteDurationMs: 50,
      audioArtifactReadyAt: 1_781_420_024_170,
      ttsCompleteToArtifactReadyMs: 150,
      ttsFirstChunkCompleteToArtifactReadyMs: 12160,
      ttsRequestToArtifactReadyMs: 14170,
      dominantTtsLatencyBucket: "artifact_after_completion_architecture",
      ttsLatencyWarning: "artifact_after_completion_path",
      ttsFirstAudioAvailableDuringSynthesis: false,
    };
  }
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
      earlyTtsServerCompleted: false,
      earlyTtsChunkEmitted: false,
      earlyTtsPlaybackTruthStatus: "not_applicable",
      earlyTtsPlaybackStartedAt: null,
      earlyTtsPlaybackEndedAt: null,
      finalTtsReconciliationDecision: "not_applicable",
      finalTtsReconciliationReason: "no_early_tts_text",
      finalTtsPrefixRemovalAllowed: false,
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
    expect(timing?.transcriptFinalActionReceivedAt).toEqual(expect.any(Number));
    expect(timing?.asrFinalAcceptedAt).toEqual(expect.any(Number));
    expect(timing?.assistantTurnDispatchQueuedAt).toEqual(expect.any(Number));
    expect(timing?.assistantTurnDispatchStartedAt).toEqual(expect.any(Number));
    expect(timing?.runAssistantTurnStartedAt).toEqual(expect.any(Number));
    expect(timing?.postAsrHandoffDurationMs).toEqual(expect.any(Number));
    expect(timing?.asrFinalToRunAssistantTurnMs).toEqual(expect.any(Number));
    expect(timing?.runAssistantTurnToLlmRequestMs).toEqual(expect.any(Number));
    expect(timing?.postAsrHandoffAttributionStatus).toBe("complete");
    expect(timing?.postAsrHandoffAttributionReason).toBe("all_markers_present");
    expect(Number(timing?.asrFinalAcceptedAt)).toBeGreaterThanOrEqual(
      Number(timing?.transcriptFinalActionReceivedAt),
    );
    expect(Number(timing?.runAssistantTurnStartedAt)).toBeGreaterThanOrEqual(
      Number(timing?.assistantTurnDispatchStartedAt),
    );
    expect(JSON.stringify(timing)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|OPENAI_API_KEY|Bearer|rawPrompt/i);
  });

  it("redacts raw internal scaffold diagnostics and reports verified speakable preview", async () => {
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(
      new EventBus(),
      new SessionManager(),
      (message) => sent.push(message),
      undefined,
      { llm: new InternalScaffoldLlm(), tts: new DelayedTts() },
    );

    orchestrator.startSession("internal-scaffold-redaction-session", "dev");
    orchestrator.injectTextTurn("internal-scaffold-redaction-session", "我有点乱");
    await sleep(900);

    const finished = sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    expect(finished).toBeDefined();
    const timing = (finished!.payload.transcript as CurrentTurnTranscript & { responseTiming?: Record<string, unknown> }).responseTiming;
    const serializedTiming = JSON.stringify(timing);

    expect(finished!.payload.assistantText).toBe("你可以慢慢说。");
    expect(timing?.assistantTextPreview).toBe("你可以慢慢说。");
    expect(timing?.ttsRequestTextPreview).toBe("你可以慢慢说。");
    expect(timing?.llmOutputPreview).not.toContain("我先接住");
    expect(timing?.llmOutputEndingPreview).not.toContain("我先接住");
    expect(timing?.llmOutputPreviewRedactionClass).toBe("internal_strategy_language");
    expect(timing?.speakableTextSanitizerMatchedClass).toBe("internal_holding_framing");
    expect(serializedTiming).not.toContain("我先接住");
    expect(serializedTiming).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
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
      providerReceivedMemoryContext: true,
      providerMemoryContextUsedInPrompt: true,
      providerMemoryInjectionStatus: "injected",
      providerMemoryInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptInjectionEnabled: true,
      memoryContextProvided: true,
      memoryPromptInjectionStatus: "injected",
      memoryPromptInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptSectionCount: 2,
      memoryPromptCharLength: 188,
      memoryPromptFingerprint: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
      memoryPromptSourceCounts: { recentTurns: 1, episodicRecalls: 1, profileFacts: 0, handoffSummary: 0 },
      memoryPromptTruncated: false,
      memoryPromptMaxChars: 1200,
    });
    expect(timing?.llmOutputPreview).toContain("下面是几个关键点");
    expect(timing?.llmOutputEndingPreview).toContain("播放缓冲:");
    expect(timing?.ttsRequestTextPreview).toContain("播放缓冲:");
    expect(JSON.stringify(timing)).not.toMatch(/OPENAI_API_KEY|Bearer|sk-|rawPrompt|messages|rawMemory|rawAudio|audioBase64|pcm16Base64|audioBlob/i);
  });

  it("attaches bounded TTS first-audio, chunk, merge, and artifact diagnostics", async () => {
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(
      new EventBus(),
      new SessionManager(),
      (message) => sent.push(message),
      undefined,
      { llm: new TwoChunkLlm(), tts: new DiagnosticTts() },
    );

    orchestrator.startSession("tts-diagnostics-session", "dev");
    orchestrator.injectTextTurn("tts-diagnostics-session", "测试 TTS 首音频诊断");
    await sleep(900);

    const finished = sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    expect(finished).toBeDefined();
    const timing = (finished!.payload.transcript as CurrentTurnTranscript & { responseTiming?: Record<string, unknown> }).responseTiming;
    expect(timing).toMatchObject({
      ttsProvider: "cosyvoice3-opc-a2-v1",
      ttsVoice: "default",
      ttsFormat: "audio/wav",
      ttsInputCharLength: 96,
      ttsSpeechNormalizationEnabled: true,
      ttsSpeechNormalizationChanged: true,
      ttsSpeechNormalizationRulesApplied: ["markdown_bold_marker", "stage_direction_parenthetical"],
      ttsOriginalRequestTextCharLength: 116,
      ttsSpeechTextCharLength: 96,
      ttsSpeechTextPreview: "这是一段较长的回答，用来诊断 TTS。",
      ttsSpeechTextChangedReason: "markdown_or_stage_direction_text",
      ttsMarkdownLikeInputDetected: true,
      ttsChunkCount: 3,
      ttsChunkCharLengths: [34, 32, 30],
      ttsChunkingStrategy: "punctuation_aware",
      ttsFirstChunkTextPreview: "第一段。",
      ttsLongestChunkCharLength: 34,
      ttsFirstChunkStartedAt: 1_781_420_010_010,
      ttsFirstChunkCompletedAt: 1_781_420_012_010,
      ttsRequestToFirstChunkStartMs: 10,
      ttsRequestToFirstChunkCompleteMs: 2010,
      ttsFirstChunkDurationMs: 2000,
      ttsChunkDurationP50Ms: 5000,
      ttsChunkDurationP95Ms: 7000,
      ttsChunkDurationMaxMs: 7000,
      ttsSlowestChunkIndex: 2,
      ttsSlowestChunkDurationMs: 7000,
      ttsSlowestChunkCharLength: 32,
      ttsMergeDurationMs: 100,
      ttsArtifactWriteDurationMs: 50,
      ttsFirstChunkCompleteToArtifactReadyMs: 12160,
      ttsRequestToArtifactReadyMs: 14170,
      dominantTtsLatencyBucket: "artifact_after_completion_architecture",
      ttsLatencyWarning: "artifact_after_completion_path",
      ttsFirstAudioAvailableDuringSynthesis: false,
    });
    expect(JSON.stringify(timing)).not.toMatch(/pcm16Base64|audioBase64|rawAudio|audioBlob|rawPrompt|OPENAI_API_KEY|Bearer/i);
  });
});
