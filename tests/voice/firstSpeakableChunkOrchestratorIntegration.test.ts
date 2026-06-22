import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import type {
  LLMReplyChunk,
  LLMReplyInput,
  StreamingLLMProvider,
  StreamingTTSProvider,
} from "../../src/providers/interfaces.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { CurrentTurnTranscript, ResponsePayload, ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";
import { FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE } from "../../src/voice/firstSpeakableChunk.js";

const ENV_KEYS = [FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE, "FALLBACK_DELAY_MS", "MOCK_LLM_DELAY_MS"] as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForCondition(predicate: () => boolean, timeoutMs = 200): Promise<void> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (predicate()) return;
    await sleep(5);
  }
  if (!predicate()) {
    throw new Error("condition was not met before timeout");
  }
}

function transcript(input: LLMReplyInput): CurrentTurnTranscript {
  const now = Date.now();
  return {
    schema_version: "1.0",
    timestamp_ms: now,
    confidence: 0.91,
    session_id: input.sessionId,
    turn_id: input.turnId,
    text_partial: input.userText,
    text_final: input.userText,
    is_final: true,
    language: "zh-CN",
    segment_start_ms: now - 400,
    segment_end_ms: now,
    source_type: "voice",
  };
}

function replyChunk(input: LLMReplyInput, text: string): LLMReplyChunk {
  const responsePayload: ResponsePayload = {
    schema_version: "1.0",
    timestamp_ms: Date.now(),
    confidence: 0.91,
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
    transcript: transcript(input),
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

class SafeTwoStageLlm implements StreamingLLMProvider {
  public finalPayloadCompleted = false;

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield replyChunk(input, "我在，你慢慢说。");
    await sleep(30);
    this.finalPayloadCompleted = true;
    yield replyChunk(input, "我在，你慢慢说。我们先把今天最重要的一件事说清楚。");
  }

  abort(): void { /* no-op */ }
}

class UnsafeThenSafeLlm implements StreamingLLMProvider {
  public finalPayloadCompleted = false;

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield replyChunk(input, "你刚刚说的是：我有点累。");
    await sleep(30);
    this.finalPayloadCompleted = true;
    yield replyChunk(input, "你刚刚说的是：我有点累。我们换成自然一点的回应。");
  }

  abort(): void { /* no-op */ }
}

class NaturalOpeningLlm implements StreamingLLMProvider {
  public finalPayloadCompleted = false;

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield replyChunk(input, "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。");
    await sleep(30);
    this.finalPayloadCompleted = true;
    yield replyChunk(input, "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。但你刚才说的\"度过一天\"，我好像懂你的意思。");
  }

  abort(): void { /* no-op */ }
}

type TtsCall = {
  readonly sessionId: string;
  readonly turnId: string;
  readonly text: string;
  readonly startedBeforeFinalPayload: boolean;
};

class RecordingTts implements StreamingTTSProvider {
  public readonly calls: TtsCall[] = [];

  constructor(protected readonly isFinalPayloadComplete: () => boolean) {}

  async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk?: (chunk: string, isFinal: boolean, timestamp: number) => void,
  ): Promise<void> {
    this.calls.push({
      sessionId,
      turnId,
      text,
      startedBeforeFinalPayload: !this.isFinalPayloadComplete(),
    });
    onChunk?.(text, true, Date.now());
  }

  stop(): void { /* no-op */ }
}

class EarlySilentRecordingTts extends RecordingTts {
  async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk?: (chunk: string, isFinal: boolean, timestamp: number) => void,
  ): Promise<void> {
    this.calls.push({
      sessionId,
      turnId,
      text,
      startedBeforeFinalPayload: !this.isFinalPayloadComplete(),
    });
    if (turnId.includes(":early:")) return;
    onChunk?.(text, true, Date.now());
  }
}

function setEnv(overrides: Readonly<Record<string, string | undefined>> = {}): void {
  for (const key of ENV_KEYS) delete process.env[key];
  process.env.FALLBACK_DELAY_MS = "5000";
  process.env.MOCK_LLM_DELAY_MS = "1";
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function restoreEnv(snapshot: Readonly<Record<string, string | undefined>>): void {
  for (const key of ENV_KEYS) {
    const value = snapshot[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function findTurnFinished(sent: readonly ServerMessage[]): Extract<ServerMessage, { type: "turn_finished" }> | undefined {
  return sent.find(
    (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
  );
}

describe("first speakable chunk early TTS orchestrator integration (DEC-150)", () => {
  let previousEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    previousEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
    setEnv({ [FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE]: "true" });
  });

  afterEach(() => {
    restoreEnv(previousEnv);
    previousEnv = {};
  });

  it("preserves final opening when early TTS produced server chunks but no browser playback truth exists", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-safe-session", "dev");
    orchestrator.injectTextTurn("first-speakable-safe-session", "我有点乱");
    await sleep(1900);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls).toHaveLength(2);
    expect(tts.calls[0]).toMatchObject({
      text: "我在，你慢慢说。",
      startedBeforeFinalPayload: true,
    });
    expect(tts.calls[0].turnId).toMatch(/:early:0$/u);
    expect(tts.calls[1]).toMatchObject({
      text: "我在，你慢慢说。我们先把今天最重要的一件事说清楚。",
      startedBeforeFinalPayload: false,
    });
    expect(tts.calls[1].turnId).not.toBe(tts.calls[0].turnId);
    expect(finished?.payload.assistantText).toBe("我在，你慢慢说。我们先把今天最重要的一件事说清楚。");
    expect(timing).toMatchObject({
      firstSpeakableChunkDecision: "early_tts_requested",
      firstSpeakableChunkReason: "safe_complete_sentence",
      firstSpeakableChunkPolicyVersion: "dec-150-v1",
      firstSpeakableChunkTextCharLength: "我在，你慢慢说。".length,
      earlyTtsBeforeFinalPayload: true,
      earlyTtsSegmentId: expect.stringMatching(/:early:0$/u),
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: true,
      earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      earlyTtsPlaybackStartedAt: null,
      earlyTtsPlaybackEndedAt: null,
      earlyTtsReconciliationStatus: "final_tts_unchanged",
      finalTtsReconciliationDecision: "final_tts_unchanged",
      finalTtsReconciliationReason: "early_tts_playback_truth_missing",
      finalTtsPrefixRemovalAllowed: false,
    });
    expect(Number(timing?.earlyTtsRequestStartedAt)).toBeLessThan(Number(timing?.llmRequestEndedAt));
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("removes an already-played early prefix from final TTS after browser playback truth", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-prefix-reconciliation-session", "dev");
    orchestrator.injectTextTurn("first-speakable-prefix-reconciliation-session", "我有点乱");
    await waitForCondition(() => tts.calls.some((call) => call.turnId.includes(":early:")));

    const earlyCall = tts.calls.find((call) => call.turnId.includes(":early:"));
    expect(earlyCall).toBeTruthy();
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-prefix-reconciliation-session", {
      parentTurnId: earlyCall?.turnId.split(":early:")[0] ?? "",
      segmentId: earlyCall?.turnId ?? "",
      lane: "early_tts",
      playbackState: "playback_started",
      eventAt: Date.now(),
    });

    await sleep(400);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;
    const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));

    expect(tts.calls).toHaveLength(2);
    expect(tts.calls[0]).toMatchObject({
      text: "我在，你慢慢说。",
      startedBeforeFinalPayload: true,
    });
    expect(finalTtsCall).toMatchObject({
      text: "我们先把今天最重要的一件事说清楚。",
      startedBeforeFinalPayload: false,
    });
    expect(finished?.payload.assistantText).toBe("我在，你慢慢说。我们先把今天最重要的一件事说清楚。");
    expect(timing).toMatchObject({
      earlyTtsPlaybackTruthStatus: "playback_started",
      earlyTtsPlaybackStartedAt: expect.any(Number),
      earlyTtsReconciliationStatus: "prefix_removed_from_final_tts",
      finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      finalTtsReconciliationReason: "early_tts_playback_truth_confirmed",
      finalTtsPrefixRemovalAllowed: true,
    });
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("waits a bounded window for delayed browser playback truth before final TTS", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-delayed-prefix-truth-session", "dev");
    orchestrator.injectTextTurn("first-speakable-delayed-prefix-truth-session", "我有点乱");
    await waitForCondition(() => tts.calls.some((call) => call.turnId.includes(":early:")));

    const earlyCall = tts.calls.find((call) => call.turnId.includes(":early:"));
    expect(earlyCall).toBeTruthy();
    setTimeout(() => {
      orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-delayed-prefix-truth-session", {
        parentTurnId: earlyCall?.turnId.split(":early:")[0] ?? "",
        segmentId: earlyCall?.turnId ?? "",
        lane: "early_tts",
        playbackState: "playback_started",
        eventAt: Date.now(),
      });
    }, 250);

    await sleep(1900);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;
    const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));

    expect(finalTtsCall).toMatchObject({
      text: "我们先把今天最重要的一件事说清楚。",
      startedBeforeFinalPayload: false,
    });
    expect(timing).toMatchObject({
      earlyTtsPlaybackTruthStatus: "playback_started",
      earlyTtsReconciliationStatus: "prefix_removed_from_final_tts",
      finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      finalTtsReconciliationReason: "early_tts_playback_truth_confirmed",
      finalTtsPrefixRemovalAllowed: true,
    });
  });

  it("does not send unsafe streamed first chunks to early TTS before DEC-148/149-compatible gates", async () => {
    const llm = new UnsafeThenSafeLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-unsafe-session", "dev");
    orchestrator.injectTextTurn("first-speakable-unsafe-session", "我有点累");
    await sleep(400);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls).toHaveLength(1);
    expect(tts.calls[0].turnId).not.toMatch(/:early:/u);
    expect(tts.calls[0].startedBeforeFinalPayload).toBe(false);
    expect(tts.calls[0].text).toBe("我在，你可以慢慢说。");
    expect(timing).toMatchObject({
      firstSpeakableChunkDecision: "rejected_unsafe",
      firstSpeakableChunkReason: "transcript_echo_scaffold_rejected",
      firstSpeakableChunkRejectedClass: "transcript_echo_scaffold",
      earlyTtsSuppressedReason: "transcript_echo_scaffold_rejected",
      earlyTtsBeforeFinalPayload: false,
    });
    expect(timing?.earlyTtsSegmentId).toBeNull();
    expect(timing?.assistantTextPreview).toBe("我在，你可以慢慢说。");
    expect(timing?.ttsRequestTextPreview).toBe("我在，你可以慢慢说。");
    expect(timing?.llmOutputPreview).not.toContain("你刚刚说的是");
    expect(timing?.llmOutputPreviewRedactionClass).toBe("main_tts_echo_scaffold");
    expect(JSON.stringify(timing)).not.toContain("你刚刚说的是");
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("keeps a natural opening in final TTS when the early segment produced no chunks", async () => {
    const llm = new NaturalOpeningLlm();
    const tts = new EarlySilentRecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-natural-opening-session", "dev");
    orchestrator.injectTextTurn("first-speakable-natural-opening-session", "你也会度过一天吗");
    await sleep(400);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;
    const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));

    expect(tts.calls[0]).toMatchObject({
      text: "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。",
      startedBeforeFinalPayload: true,
    });
    expect(finalTtsCall?.text).toContain("嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。");
    expect(finalTtsCall?.text).toContain("但你刚才说的\"度过一天\"，我好像懂你的意思。");
    expect(timing).toMatchObject({
      firstSpeakableChunkDecision: "early_tts_requested",
      earlyTtsServerCompleted: true,
      earlyTtsChunkEmitted: false,
      earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      earlyTtsReconciliationStatus: "final_tts_unchanged",
      finalTtsReconciliationReason: "early_tts_no_chunk_emitted",
      finalTtsPrefixRemovalAllowed: false,
    });
    expect(timing?.ttsRequestTextPreview).toContain("嗯...我确实不像你那样");
    expect(timing?.llmOutputPreviewRedactionClass).toBeNull();
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });
});
