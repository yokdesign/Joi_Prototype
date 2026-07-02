import type { AddressInfo } from "node:net";
import WebSocket from "ws";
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
import { startWebSocketServer, type RunningServer } from "../../src/websocket/server.js";
import { FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE } from "../../src/voice/firstSpeakableChunk.js";
import {
  LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_ENV_GATE,
  LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE,
  LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_ENV_GATE,
  LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE,
} from "../../src/voice/longFormNarrativeHandoff.js";

const ENV_KEYS = [FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE, LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE, LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE, LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_ENV_GATE, LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_ENV_GATE, "FALLBACK_DELAY_MS", "MOCK_LLM_DELAY_MS"] as const;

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


class LongContinuationLlm implements StreamingLLMProvider {
  public finalPayloadCompleted = false;

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield replyChunk(input, "我在，你慢慢说。");
    await sleep(30);
    this.finalPayloadCompleted = true;
    yield replyChunk(input, "我在，你慢慢说。我们先确认第一件事。然后再看第二件事。");
  }

  abort(): void { /* no-op */ }
}

class SameEarlyAndFinalLlm implements StreamingLLMProvider {
  public finalPayloadCompleted = false;

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    yield replyChunk(input, "我在，你慢慢说。");
    await sleep(30);
    this.finalPayloadCompleted = true;
    yield replyChunk(input, "我在，你慢慢说。");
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


class LongFormStoryWithoutHandoffLlm implements StreamingLLMProvider {
  public finalPayloadCompleted = false;
  public readonly finalText = "好，我给你讲一个小故事。小船沿着夜色慢慢往前走。它看见岸边有一盏灯。故事结束。";

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await sleep(5);
    this.finalPayloadCompleted = true;
    yield replyChunk(input, this.finalText);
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

async function waitForListening(server: RunningServer["server"]): Promise<void> {
  if ((server.address() as AddressInfo | null)?.port) return;
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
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


  it("keeps long-form narrative handoff runtime evidence disabled by default without changing spoken text", async () => {
    setEnv({ [FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE]: "false" });
    const llm = new LongFormStoryWithoutHandoffLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("long-form-runtime-eval-default-off-session", "dev");
    orchestrator.injectTextTurn("long-form-runtime-eval-default-off-session", "给我讲个故事");
    await waitForCondition(() => sent.some((message) => message.type === "turn_finished"), 1200);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls.at(-1)?.text).toBe(llm.finalText);
    expect(finished?.payload.assistantText).toBe(llm.finalText);
    expect(timing).toMatchObject({
      longFormNarrativeHandoffEvalEnabled: false,
      longFormNarrativeHandoffPolicyStatus: "disabled",
      longFormNarrativeHandoffWarnings: [],
    });
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("records long-form narrative handoff warning evidence when gated on without changing spoken text", async () => {
    setEnv({
      [FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE]: "false",
      [LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE]: "true",
    });
    const llm = new LongFormStoryWithoutHandoffLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("long-form-runtime-eval-enabled-session", "dev");
    orchestrator.injectTextTurn("long-form-runtime-eval-enabled-session", "给我讲个故事");
    await waitForCondition(() => sent.some((message) => message.type === "turn_finished"), 1200);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls.at(-1)?.text).toBe(llm.finalText);
    expect(finished?.payload.assistantText).toBe(llm.finalText);
    expect(timing).toMatchObject({
      longFormNarrativeHandoffEvalEnabled: true,
      longFormNarrativeHandoffPolicyStatus: "warning",
      longFormNarrativeHandoffMode: "story",
      longFormNarrativeHandoffPolicyVersion: "dec-153-v0",
      taskCompletionEndingDetected: true,
      longFormRelationalReentryPresent: false,
      ownerUxFeelsLikeReadingRisk: true,
    });
    expect(timing?.longFormNarrativeHandoffWarnings).toEqual(expect.arrayContaining([
      "STORY_CONVERSATIONAL_HANDOFF_MISSING",
      "LONG_FORM_RELATIONAL_REENTRY_MISSING",
      "TASK_COMPLETION_ENDING_DETECTED",
      "OWNER_UX_FEELS_LIKE_READING_RISK",
    ]));
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("records shaping candidates when both long-form gates are on without changing assistant or TTS text", async () => {
    setEnv({
      [FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE]: "false",
      [LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE]: "true",
      [LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE]: "true",
    });
    const llm = new LongFormStoryWithoutHandoffLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("long-form-shaping-candidate-session", "dev");
    orchestrator.injectTextTurn("long-form-shaping-candidate-session", "给我讲个故事");
    await waitForCondition(() => sent.some((message) => message.type === "turn_finished"), 1200);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls.at(-1)?.text).toBe(llm.finalText);
    expect(finished?.payload.assistantText).toBe(llm.finalText);
    expect(timing).toMatchObject({
      longFormNarrativeHandoffEvalEnabled: true,
      longFormNarrativeHandoffPolicyStatus: "warning",
      longFormNarrativeHandoffShapingEnabled: true,
      longFormNarrativeHandoffShapingCandidatePresent: true,
      longFormNarrativeHandoffShapingMode: "story",
      longFormNarrativeHandoffShapingReason: "policy_warning_candidate",
      longFormNarrativeHandoffProposedEndingKind: "narrative_pause_and_choice",
      longFormNarrativeHandoffProposedAction: "soften_task_completion_ending",
      longFormNarrativeHandoffCandidateTone: "warm",
      longFormNarrativeHandoffCandidateRisk: "low",
      longFormNarrativeHandoffWouldRewrite: true,
      longFormNarrativeHandoffRewriteApplied: false,
    });
    expect(timing?.longFormNarrativeHandoffOriginalTextHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(timing?.assistantTextPreview).toContain("故事结束");
    expect(timing?.ttsRequestTextPreview).toContain("故事结束");
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("records debug-review rewrite evidence only when all review gates are on without changing assistant, speakable, or TTS text", async () => {
    setEnv({
      [FIRST_SPEAKABLE_CHUNK_EARLY_TTS_ENV_GATE]: "false",
      [LONG_FORM_NARRATIVE_HANDOFF_ENV_GATE]: "true",
      [LONG_FORM_NARRATIVE_HANDOFF_SHAPING_ENV_GATE]: "true",
      [LONG_FORM_NARRATIVE_HANDOFF_REWRITE_SMOKE_ENV_GATE]: "true",
      [LONG_FORM_NARRATIVE_HANDOFF_DEBUG_REVIEW_ENV_GATE]: "true",
    });
    const llm = new LongFormStoryWithoutHandoffLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("long-form-debug-review-session", "dev");
    orchestrator.injectTextTurn("long-form-debug-review-session", "给我讲个故事");
    await waitForCondition(() => sent.some((message) => message.type === "turn_finished"), 1200);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls.at(-1)?.text).toBe(llm.finalText);
    expect(finished?.payload.assistantText).toBe(llm.finalText);
    expect(timing?.assistantTextPreview).toContain("故事结束");
    expect(timing?.ttsRequestTextPreview).toContain("故事结束");
    expect(timing).toMatchObject({
      longFormNarrativeDebugReviewEnabled: true,
      longFormNarrativeDebugReviewCandidatePresent: true,
      longFormNarrativeDebugReviewPreviewOnly: true,
      longFormNarrativeDebugReviewReason: expect.stringMatching(/debug_console_only_review_smoke/u),
      longFormNarrativeDebugReviewAntiRepetitionRisk: "low",
      longFormNarrativeDebugReviewGuardBlocked: false,
      longFormNarrativeDebugReviewOwnerDecision: "pending",
      longFormNarrativeDebugReviewWouldApply: false,
      longFormNarrativeDebugReviewApplied: false,
      longFormNarrativeDebugReviewRewriteApplied: false,
      longFormNarrativeDebugReviewRewriteApplyEnabled: false,
      longFormNarrativeDebugReviewSpeakableRewriteEnabled: false,
      longFormNarrativeDebugReviewTtsRewriteEnabled: false,
    });
    expect(timing?.longFormNarrativeDebugReviewOriginalHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(timing?.longFormNarrativeDebugReviewCandidateHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(timing?.longFormNarrativeDebugReviewCandidateTextPreview).toContain("故事");
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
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
    await waitForCondition(() => tts.calls.length === 2, 2800);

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
      earlyTtsPlaybackTruthWaitResult: "timeout",
      earlyTtsPlaybackTruthMatched: false,
      finalTtsPrefixRemovalApplied: false,
      finalTtsPrefixDuplicateRisk: true,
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


  it("uses early playback ready truth to prevent replay while browser playback is still queued", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-ready-truth-session", "dev");
    orchestrator.injectTextTurn("first-speakable-ready-truth-session", "我有点乱");
    await waitForCondition(() => tts.calls.some((call) => call.turnId.includes(":early:")));

    const earlyCall = tts.calls.find((call) => call.turnId.includes(":early:"));
    expect(earlyCall).toBeTruthy();
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-ready-truth-session", {
      parentTurnId: earlyCall?.turnId.split(":early:")[0] ?? "",
      segmentId: earlyCall?.turnId ?? "",
      lane: "early_tts",
      playbackState: "playback_ready",
      eventAt: Date.now(),
    });

    await sleep(400);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;
    const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));

    expect(tts.calls).toHaveLength(2);
    expect(finalTtsCall).toMatchObject({
      text: "我们先把今天最重要的一件事说清楚。",
      startedBeforeFinalPayload: false,
    });
    expect(finished?.payload.assistantText).toBe("我在，你慢慢说。我们先把今天最重要的一件事说清楚。");
    expect(timing).toMatchObject({
      earlyTtsPlaybackTruthStatus: "playback_ready",
      earlyTtsPlaybackStartedAt: null,
      earlyTtsReconciliationStatus: "prefix_removed_from_final_tts",
      finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      finalTtsReconciliationReason: "early_tts_playback_truth_confirmed",
      finalTtsPrefixRemovalAllowed: true,
      earlyTtsPlaybackTruthServerReceived: true,
      earlyTtsPlaybackTruthServerMatched: true,
    });
    expect(JSON.stringify(timing)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|audioBase64|pcm16|blob/i);
  });

  it("plays a continuation first segment before the remaining main continuation after confirmed early truth", async () => {
    const llm = new LongContinuationLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-continuation-first-segment-session", "dev");
    orchestrator.injectTextTurn("first-speakable-continuation-first-segment-session", "我有点乱");
    await waitForCondition(() => tts.calls.some((call) => call.turnId.includes(":early:")));

    const earlyCall = tts.calls.find((call) => call.turnId.includes(":early:"));
    expect(earlyCall).toBeTruthy();
    const parentTurnId = earlyCall?.turnId.split(":early:")[0] ?? "";
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-continuation-first-segment-session", {
      parentTurnId,
      segmentId: earlyCall?.turnId ?? "",
      lane: "early_tts",
      playbackState: "playback_ended",
      eventAt: Date.now(),
    });

    await waitForCondition(() => tts.calls.length === 3, 2200);

    const continuationCall = tts.calls.find((call) => call.turnId.endsWith(":continuation:0"));
    const remainderCall = tts.calls.find((call) => call.turnId === parentTurnId);
    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls.map((call) => call.turnId)).toEqual([
      `${parentTurnId}:early:0`,
      `${parentTurnId}:continuation:0`,
      parentTurnId,
    ]);
    expect(continuationCall).toMatchObject({
      text: "我们先确认第一件事。",
      startedBeforeFinalPayload: false,
    });
    expect(remainderCall).toMatchObject({
      text: "然后再看第二件事。",
      startedBeforeFinalPayload: false,
    });
    expect(remainderCall?.text).not.toContain(continuationCall?.text ?? "");
    expect(finished?.payload.assistantText).toBe("我在，你慢慢说。我们先确认第一件事。然后再看第二件事。");
    expect(timing).toMatchObject({
      finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      finalTtsContinuationMode: "continuation_only",
      continuationFirstSegmentRequested: true,
      continuationFirstSegmentId: `${parentTurnId}:continuation:0`,
      continuationFirstSegmentTextLengthClass: "short",
      continuationRemainderTextLengthClass: "short",
      continuationGapReductionDecision: "continuation_first_segment_requested",
      continuationGapReductionReason: "safe_sentence_boundary",
      continuationMainRemainderSkippedOrNoop: false,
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

  it("consumes matching early playback truth sent through the WebSocket protocol before final TTS", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const running = startWebSocketServer({ port: 0, providers: { llm, tts } });
    await waitForListening(running.server);
    const addr = running.server.address() as AddressInfo;
    const ws = new WebSocket(`ws://127.0.0.1:${addr.port}`);
    const sessionId = "first-speakable-ws-truth-session";
    const messages: ServerMessage[] = [];
    let seq = 0;

    try {
      await new Promise<void>((resolve) => ws.once("open", () => resolve()));
      ws.on("message", (raw) => {
        const message = JSON.parse(raw.toString()) as ServerMessage;
        messages.push(message);
        if (message.type !== "tts_chunk" || !message.payload.turnId.includes(":early:")) return;
        ws.send(JSON.stringify({
          type: "early_tts_playback_truth",
          sessionId,
          seq: seq++,
          timestamp: Date.now(),
          payload: {
            parentTurnId: message.payload.turnId.split(":early:")[0],
            segmentId: message.payload.turnId,
            lane: "early_tts",
            playbackState: "playback_started",
            eventAt: Date.now(),
          },
        }));
      });
      ws.send(JSON.stringify({
        type: "start_session",
        sessionId,
        seq: seq++,
        timestamp: Date.now(),
        payload: { mode: "dev" },
      }));
      ws.send(JSON.stringify({
        type: "inject_text_turn",
        sessionId,
        seq: seq++,
        timestamp: Date.now(),
        payload: { text: "我有点乱" },
      }));

      await waitForCondition(() => messages.some((message) => message.type === "turn_finished"), 2200);

      const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));
      const finished = findTurnFinished(messages);
      const timing = finished?.payload.transcript.responseTiming;

      expect(finalTtsCall).toMatchObject({
        text: "我们先把今天最重要的一件事说清楚。",
        startedBeforeFinalPayload: false,
      });
      expect(timing).toMatchObject({
        earlyTtsPlaybackTruthStatus: "playback_started",
        finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
        finalTtsPrefixRemovalAllowed: true,
        finalTtsDuplicateType: "exact_prefix",
        finalTtsContinuationMode: "continuation_only",
        finalTtsContinuationTextGenerated: true,
        finalTtsSkippedBecauseEarlyCoveredFullFinal: false,
        earlyTtsPlaybackTruthServerReceived: true,
        earlyTtsPlaybackTruthServerMatched: true,
        finalTtsContinuationHandoffDecision: "prefix_removed_from_final_tts",
        finalTtsContinuationHandoffReason: "early_tts_playback_truth_confirmed",
        earlyTtsPlaybackTruthKey: expect.stringContaining("::early-tts-truth::"),
      });
    } finally {
      ws.close();
      await running.close();
    }
  });

  it("waits long enough for observed browser playback start lag before final TTS", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-observed-playback-lag-session", "dev");
    orchestrator.injectTextTurn("first-speakable-observed-playback-lag-session", "我有点乱");
    await waitForCondition(() => tts.calls.some((call) => call.turnId.includes(":early:")));

    const earlyCall = tts.calls.find((call) => call.turnId.includes(":early:"));
    expect(earlyCall).toBeTruthy();
    setTimeout(() => {
      orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-observed-playback-lag-session", {
        parentTurnId: earlyCall?.turnId.split(":early:")[0] ?? "",
        segmentId: earlyCall?.turnId ?? "",
        lane: "early_tts",
        playbackState: "playback_started",
        eventAt: Date.now(),
      });
    }, 1750);

    await sleep(2600);

    const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));
    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(finalTtsCall).toMatchObject({
      text: "我们先把今天最重要的一件事说清楚。",
      startedBeforeFinalPayload: false,
    });
    expect(timing).toMatchObject({
      earlyTtsPlaybackTruthStatus: "playback_started",
      finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      finalTtsPrefixRemovalAllowed: true,
    });
  });

  it("skips final TTS when confirmed early playback already covers the full final text", async () => {
    const llm = new SameEarlyAndFinalLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-final-noop-session", "dev");
    orchestrator.injectTextTurn("first-speakable-final-noop-session", "我有点乱");
    await waitForCondition(() => tts.calls.length === 1, 600);
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-final-noop-session", {
      parentTurnId: tts.calls[0].turnId.replace(/:early:0$/u, ""),
      segmentId: tts.calls[0].turnId,
      lane: "early_tts",
      playbackState: "playback_ended",
      eventAt: Date.now(),
    });
    await waitForCondition(() => sent.some((message) => message.type === "turn_finished"), 1200);

    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(tts.calls).toHaveLength(1);
    expect(tts.calls[0].turnId).toMatch(/:early:0$/u);
    expect(timing).toMatchObject({
      earlyTtsPlaybackTruthStatus: "playback_ended",
      finalTtsReconciliationDecision: "final_tts_suppressed_empty_after_prefix",
      finalTtsDuplicateType: "whole_turn_replay",
      finalTtsContinuationMode: "skipped_noop",
      finalTtsContinuationTextGenerated: false,
      finalTtsSkippedBecauseEarlyCoveredFullFinal: true,
    });
  });

  it("ignores early playback truth with the wrong turn, segment, or lane and keeps full final TTS", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-wrong-truth-session", "dev");
    orchestrator.injectTextTurn("first-speakable-wrong-truth-session", "我有点乱");
    await waitForCondition(() => tts.calls.length === 1, 600);
    const parentTurnId = tts.calls[0].turnId.replace(/:early:0$/u, "");
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-wrong-truth-session", {
      parentTurnId: `${parentTurnId}-wrong`,
      segmentId: tts.calls[0].turnId,
      lane: "early_tts",
      playbackState: "playback_started",
      eventAt: Date.now(),
    });
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-wrong-truth-session", {
      parentTurnId,
      segmentId: `${tts.calls[0].turnId}-wrong`,
      lane: "early_tts",
      playbackState: "playback_started",
      eventAt: Date.now(),
    });
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-wrong-truth-session", {
      parentTurnId,
      segmentId: tts.calls[0].turnId,
      lane: "main_tts" as "early_tts",
      playbackState: "playback_started",
      eventAt: Date.now(),
    });
    await waitForCondition(() => tts.calls.length === 2, 2800);

    const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));
    const finished = findTurnFinished(sent);
    const timing = finished?.payload.transcript.responseTiming;

    expect(finalTtsCall?.text).toBe("我在，你慢慢说。我们先把今天最重要的一件事说清楚。");
    expect(timing).toMatchObject({
      earlyTtsPlaybackTruthStatus: "playback_truth_missing",
      earlyTtsPlaybackTruthMatched: false,
      earlyTtsPlaybackTruthWaitResult: "timeout",
      finalTtsReconciliationDecision: "final_tts_unchanged",
      finalTtsContinuationMode: "full_final",
      finalTtsContinuationTextGenerated: true,
    });
  });

  it("normalizes shorthand early playback truth segment ids before final reconciliation", async () => {
    const llm = new SafeTwoStageLlm();
    const tts = new RecordingTts(() => llm.finalPayloadCompleted);
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(new EventBus(), new SessionManager(), (message) => sent.push(message), undefined, {
      llm,
      tts,
    });

    orchestrator.startSession("first-speakable-normalized-truth-session", "dev");
    orchestrator.injectTextTurn("first-speakable-normalized-truth-session", "我有点乱");
    await waitForCondition(() => tts.calls.length === 1, 600);
    const parentTurnId = tts.calls[0].turnId.replace(/:early:0$/u, "");
    orchestrator.recordEarlyTtsPlaybackTruth("first-speakable-normalized-truth-session", {
      parentTurnId,
      segmentId: "early:0",
      lane: "early_tts",
      playbackState: "playback_started",
      eventAt: Date.now(),
    });
    await waitForCondition(() => sent.some((message) => message.type === "turn_finished"), 1200);

    const finalTtsCall = tts.calls.find((call) => !call.turnId.includes(":early:"));
    const timing = findTurnFinished(sent)?.payload.transcript.responseTiming;

    expect(finalTtsCall?.text).toBe("我们先把今天最重要的一件事说清楚。");
    expect(timing).toMatchObject({
      earlyTtsPlaybackTruthStatus: "playback_started",
      earlyTtsPlaybackTruthServerReceived: true,
      earlyTtsPlaybackTruthServerMatched: true,
      finalTtsReconciliationDecision: "prefix_removed_from_final_tts",
      finalTtsContinuationMode: "continuation_only",
      earlyTtsPlaybackTruthKey: expect.stringContaining(`${parentTurnId}:early:0`),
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
