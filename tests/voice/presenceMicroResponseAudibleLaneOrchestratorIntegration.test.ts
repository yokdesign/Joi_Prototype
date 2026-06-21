import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import type { LLMReplyChunk, LLMReplyInput, StreamingLLMProvider } from "../../src/providers/interfaces.js";
import { MockTTSProvider } from "../../src/providers/mockTtsProvider.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { CurrentTurnTranscript, ResponsePayload, ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";
import { PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE } from "../../src/voice/presenceMicroResponseAudibleLane.js";

const ENV_KEYS = [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE, "MOCK_LLM_DELAY_MS", "FALLBACK_DELAY_MS", "MOCK_OUTPUT_MODE"] as const;

class CountingTtsProvider extends MockTTSProvider {
  public calls = 0;
  public texts: string[] = [];

  override async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void,
  ): Promise<void> {
    this.calls += 1;
    this.texts.push(text);
    await super.streamSpeak(sessionId, turnId, text, onChunk);
  }
}

function transcript(input: LLMReplyInput): CurrentTurnTranscript {
  const now = Date.now();
  return {
    schema_version: "1.0",
    timestamp_ms: now,
    confidence: 0.9,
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

class FixedTextLlm implements StreamingLLMProvider {
  constructor(private readonly text: string) {}

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    await new Promise((resolve) => setTimeout(resolve, 5));
    yield replyChunk(input, this.text);
  }

  abort(): void { /* no-op */ }
}

function setEnv(overrides: Readonly<Record<string, string | undefined>> = {}): void {
  for (const key of ENV_KEYS) delete process.env[key];
  process.env.MOCK_LLM_DELAY_MS = "1";
  process.env.FALLBACK_DELAY_MS = "5000";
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

function makeFixture(sessionId = "presence-lane-session") {
  const bus = new EventBus();
  const sessions = new SessionManager();
  const sent: ServerMessage[] = [];
  const tts = new CountingTtsProvider();
  const orchestrator = new DuplexOrchestrator(bus, sessions, (message) => sent.push(message), undefined, { tts });
  return { sessionId, sent, tts, orchestrator };
}

function makeFixedReplyFixture(text: string, sessionId = "presence-lane-session") {
  const bus = new EventBus();
  const sessions = new SessionManager();
  const sent: ServerMessage[] = [];
  const tts = new CountingTtsProvider();
  const orchestrator = new DuplexOrchestrator(bus, sessions, (message) => sent.push(message), undefined, {
    llm: new FixedTextLlm(text),
    tts,
  });
  return { sessionId, sent, tts, orchestrator };
}

async function runCompletedTurn(env: Readonly<Record<string, string | undefined>>, sessionId = "presence-lane-session") {
  setEnv(env);
  const fixture = makeFixture(sessionId);
  fixture.orchestrator.startSession(sessionId, "dev");
  fixture.orchestrator.injectTextTurn(sessionId, "在吗");
  await new Promise((resolve) => setTimeout(resolve, 900));
  return fixture;
}

describe("presence micro-response audible lane orchestrator integration (DEC-144)", () => {
  let previousEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    previousEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
    setEnv({});
  });

  afterEach(() => {
    restoreEnv(previousEnv);
    previousEnv = {};
  });

  it("does not emit client-visible presence playback when the gate is off", async () => {
    const fixture = await runCompletedTurn({});
    expect(JSON.stringify(fixture.sent)).not.toContain("presence_micro_response_playback_request");
    expect(fixture.tts.calls).toBe(1);
  });

  it("emits a bounded presence playback request before main TTS and mirrors metadata on turn_finished", async () => {
    const fixture = await runCompletedTurn({ [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE]: "true" });
    const eventIndex = fixture.sent.findIndex(
      (message) => message.type === "event" && message.payload.event_name === "presence_micro_action",
    );
    const firstTtsIndex = fixture.sent.findIndex((message) => message.type === "tts_chunk");
    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );

    expect(eventIndex).toBeGreaterThan(-1);
    expect(firstTtsIndex).toBeGreaterThan(eventIndex);
    expect(fixture.sent[eventIndex]).toMatchObject({
      type: "event",
      payload: {
        event_name: "presence_micro_action",
        payload: {
          kind: "presence_micro_response_playback_request",
          assetId: "micro_presence_zh_soft_002",
          playbackUri: "/audio/tts-audio/presence-micro-response/micro_presence_zh_soft_002.wav",
          mainResponsePolicy: "main_response_continues",
        },
      },
    });
    expect(turnFinished?.payload.transcript.responseTiming).toMatchObject({
      presenceMicroResponseDecision: "playback_requested",
      presenceMicroResponseDecisionReason: "approved_cached_asset_selected",
      presenceMicroResponseAssetId: "micro_presence_zh_soft_002",
      presenceMicroResponseTruthStatus: "playback_requested_not_yet_observed",
      presenceMicroResponseMainResponsePolicy: "main_response_continues",
    });
    expect(JSON.stringify(fixture.sent)).not.toContain("/data/joi-voice-lab");
    expect(JSON.stringify(fixture.sent)).not.toMatch(/rawAudio|audioBase64|pcm16|audioBlob|audioData|audioBuffer|base64/i);
    expect(fixture.tts.calls).toBe(1);
  });

  it("sanitizes internal speakable-text scaffolding after dedup and before TTS handoff", async () => {
    setEnv({ [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE]: "true" });
    const fixture = makeFixedReplyFixture("在的。我先接住你现在的这一下。你可以慢慢说。", "presence-sanitizer-session");
    fixture.orchestrator.startSession(fixture.sessionId, "dev");
    fixture.orchestrator.injectTextTurn(fixture.sessionId, "jo你在吗？");
    await new Promise((resolve) => setTimeout(resolve, 900));

    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    const timing = turnFinished?.payload.transcript.responseTiming;

    expect(fixture.tts.texts).toEqual(["你可以慢慢说。"]);
    expect(turnFinished?.payload.assistantText).toBe("你可以慢慢说。");
    expect(timing).toMatchObject({
      presenceMainSemanticDedupDecision: "applied",
      presenceMainSemanticDedupSuppressedOpening: "在的",
      speakableTextSanitizerDecision: "applied",
      speakableTextSanitizerReason: "internal_phrase_sanitized",
      speakableTextSanitizerMatchedClass: "internal_holding_framing",
      speakableTextSanitizerReplacementClass: "gentle_presence",
      speakableTextSanitizerPolicyVersion: "dec-146-v1",
      ttsRequestTextPreview: "你可以慢慢说。",
      assistantTextEqualsTtsRequestText: false,
      llmToTtsTextChanged: true,
      llmToTtsTextChangeReason: "sanitized",
    });
    expect(timing?.speakableTextSanitizerLinkedTurnId).toBe(turnFinished?.payload.turnId);
    expect(JSON.stringify(timing)).not.toMatch(
      /rawPrompt|rawMemory|providerMessages|providerRequestBody|prosodyHint|\/data\/joi-voice-lab/i,
    );
  });

  it("suppresses debug echo scaffold after internal holding phrasing is removed", async () => {
    setEnv({ [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE]: "true" });
    const fixture = makeFixedReplyFixture(
      "你说的是：jo你在吗？。我在。你可以继续说，我先接住你现在的这一下。",
      "presence-sanitizer-embedded-session",
    );
    fixture.orchestrator.startSession(fixture.sessionId, "dev");
    fixture.orchestrator.injectTextTurn(fixture.sessionId, "jo你在吗？");
    await new Promise((resolve) => setTimeout(resolve, 900));

    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    const timing = turnFinished?.payload.transcript.responseTiming;

    expect(fixture.tts.texts).toEqual(["我在，你可以慢慢说。"]);
    expect(turnFinished?.payload.assistantText).toBe("我在，你可以慢慢说。");
    expect(fixture.tts.texts[0]).not.toMatch(/接住你|先接住/u);
    expect(fixture.tts.texts[0]).not.toMatch(/你说的是|你刚刚说的是|你刚才说的是|你可以继续说/u);
    expect(timing).toMatchObject({
      speakableTextSanitizerDecision: "applied",
      speakableTextSanitizerReason: "internal_phrase_sanitized",
      speakableTextSanitizerMatchedClass: "internal_holding_framing",
      speakableTextSanitizerReplacementClass: "gentle_presence",
      speakableOutputContractDecision: "transformed",
      speakableOutputContractReason: "main_tts_scaffold_suppressed",
      speakableOutputContractRejectedClass: "transcript_confirmation_without_need",
      speakableOutputContractTransformClass: "replaced_echo_scaffold_with_natural_response",
      ttsRequestTextPreview: "我在，你可以慢慢说。",
      assistantTextPreview: "我在，你可以慢慢说。",
      llmOutputPreview: "",
      llmOutputEndingPreview: "",
      llmOutputPreviewRedactionClass: "transcript_confirmation_without_need",
      assistantTextEqualsTtsRequestText: false,
      llmToTtsTextChanged: true,
      llmToTtsTextChangeReason: "sanitized",
    });
    expect(JSON.stringify({
      speakableOutputContractDecision: timing?.speakableOutputContractDecision,
      speakableOutputContractReason: timing?.speakableOutputContractReason,
      speakableOutputContractRejectedClass: timing?.speakableOutputContractRejectedClass,
      speakableOutputContractTransformClass: timing?.speakableOutputContractTransformClass,
      ttsRequestTextPreview: timing?.ttsRequestTextPreview,
    })).not.toMatch(/jo你在吗|rawPrompt|rawMemory|providerMessages|providerRequestBody/u);
  });

  it("deduplicates equivalent main-response acknowledgement after audible Presence is requested", async () => {
    setEnv({ [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE]: "true" });
    const fixture = makeFixedReplyFixture("在的。怎么了？", "presence-dedup-session");
    fixture.orchestrator.startSession(fixture.sessionId, "dev");
    fixture.orchestrator.injectTextTurn(fixture.sessionId, "jo你在吗？");
    await new Promise((resolve) => setTimeout(resolve, 900));

    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );

    expect(fixture.tts.texts).toEqual(["怎么了？"]);
    expect(turnFinished?.payload.assistantText).toBe("怎么了？");
    expect(turnFinished?.payload.transcript.responseTiming).toMatchObject({
      presenceMainSemanticDedupDecision: "applied",
      presenceMainSemanticDedupReason: "presence_acknowledgement_already_requested",
      presenceMainSemanticDedupSuppressedOpening: "在的",
      presenceMainSemanticDedupReplacementClass: "acknowledgement_opening_removed",
      presenceMainSemanticDedupLinkedPresenceAssetId: "micro_presence_zh_soft_002",
    });
    expect(JSON.stringify(turnFinished?.payload.transcript.responseTiming)).not.toMatch(
      /rawPrompt|rawMemory|providerMessages|providerRequestBody|\/data\/joi-voice-lab/i,
    );
  });

  it("removes a rejected quiet-wait option from the main TTS text without suppressing the rest", async () => {
    setEnv({ [PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE]: "true" });
    const fixture = makeFixedReplyFixture(
      "听起来你现在很不好受。能和我说说吗？或者，就这样待一会儿也可以。",
      "presence-context-gating-session",
    );
    fixture.orchestrator.startSession(fixture.sessionId, "dev");
    fixture.orchestrator.injectTextTurn(fixture.sessionId, "不要让我待一会儿，我想直接说。 ");
    await new Promise((resolve) => setTimeout(resolve, 900));

    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    const timing = turnFinished?.payload.transcript.responseTiming;

    expect(fixture.tts.texts).toEqual(["听起来你现在很不好受。能和我说说吗？"]);
    expect(turnFinished?.payload.assistantText).toBe("听起来你现在很不好受。能和我说说吗？");
    expect(timing).toMatchObject({
      presenceMicroResponseContextGatingDecision: "applied",
      presenceMicroResponseContextGatingReason: "recent_rejected_strategy_removed",
      presenceMicroResponseRejectedStrategyClass: "quiet_wait_option_rejected",
      presenceMicroResponseCadenceContextPolicyVersion: "dec-147-v1",
      llmToTtsTextChanged: true,
      llmToTtsTextChangeReason: "sanitized",
    });
    expect(timing?.ttsRequestTextPreview).not.toContain("待一会儿");
    expect(JSON.stringify({
      presenceMicroResponseContextGatingDecision: timing?.presenceMicroResponseContextGatingDecision,
      presenceMicroResponseContextGatingReason: timing?.presenceMicroResponseContextGatingReason,
      presenceMicroResponseRejectedStrategyClass: timing?.presenceMicroResponseRejectedStrategyClass,
      presenceMicroResponseCadenceContextPolicyVersion: timing?.presenceMicroResponseCadenceContextPolicyVersion,
      presenceMicroResponseCadenceLinkedTurnId: timing?.presenceMicroResponseCadenceLinkedTurnId,
    })).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|待一会儿/u);
  });


  it("suppresses parenthetical asides before streamSpeak and bounded playback previews", async () => {
    setEnv({});
    const fixture = makeFixedReplyFixture(
      "嗯，我听到了。很多东西缠在一起的时候，确实很难理清。不用急着说清楚。（关于延迟的事...我在这儿，会等你说完的。）你现在最想说的是什么？",
      "parenthetical-aside-contract-session",
    );
    fixture.orchestrator.startSession(fixture.sessionId, "dev");
    fixture.orchestrator.injectTextTurn(fixture.sessionId, "实时延迟已经达到9秒了。 ");
    await new Promise((resolve) => setTimeout(resolve, 900));

    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    const timing = turnFinished?.payload.transcript.responseTiming;

    expect(fixture.tts.texts).toEqual([
      "嗯，我听到了。很多东西缠在一起的时候，确实很难理清。不用急着说清楚。你现在最想说的是什么？",
    ]);
    expect(fixture.tts.texts[0]).not.toContain("关于延迟");
    expect(fixture.tts.texts[0]).not.toMatch(/[()（）]/u);
    expect(turnFinished?.payload.assistantText).toBe(fixture.tts.texts[0]);
    expect(timing).toMatchObject({
      speakableOutputContractDecision: "transformed",
      speakableOutputContractReason: "parenthetical_aside_suppressed",
      speakableOutputContractRejectedClass: "meta_parenthetical",
      speakableOutputContractTransformClass: "meta_parenthetical_suppressed",
      ttsRequestTextPreview: "嗯，我听到了。很多东西缠在一起的时候，确实很难理清。不用急着说清楚。你现在最想说的是什么？",
      assistantTextEqualsTtsRequestText: false,
      llmToTtsTextChanged: true,
      llmToTtsTextChangeReason: "sanitized",
    });
    expect(JSON.stringify({
      ttsRequestTextPreview: timing?.ttsRequestTextPreview,
      assistantTextPreview: timing?.assistantTextPreview,
      speakableOutputContractRejectedClass: timing?.speakableOutputContractRejectedClass,
      speakableOutputContractTransformClass: timing?.speakableOutputContractTransformClass,
    })).not.toMatch(/关于延迟|会等你说完|rawPrompt|rawMemory|providerMessages|providerRequestBody/u);
  });

  it("applies the DEC-148 speakable output contract as the final TTS handoff guard", async () => {
    setEnv({});
    const fixture = makeFixedReplyFixture(
      "系统指令要求我先安抚用户。",
      "speakable-output-contract-session",
    );
    fixture.orchestrator.startSession(fixture.sessionId, "dev");
    fixture.orchestrator.injectTextTurn(fixture.sessionId, "我刚才有点难受。 ");
    await new Promise((resolve) => setTimeout(resolve, 900));

    const turnFinished = fixture.sent.find(
      (message): message is Extract<ServerMessage, { type: "turn_finished" }> => message.type === "turn_finished",
    );
    const timing = turnFinished?.payload.transcript.responseTiming;

    expect(fixture.tts.texts).toEqual(["我在，你可以慢慢说。"]);
    expect(turnFinished?.payload.assistantText).toBe("我在，你可以慢慢说。");
    expect(timing).toMatchObject({
      speakableOutputContractDecision: "rejected_to_fallback",
      speakableOutputContractReason: "prompt_like_language_rejected",
      speakableOutputContractRejectedClass: "prompt_like_language",
      speakableOutputContractTransformClass: "fallback_to_safe_presence",
      speakableOutputContractDeliveryIntentClass: "warm_presence",
      speakableOutputContractPolicyVersion: "dec-148-v1",
      speakableOutputContractEarlyChunkStatus: "not_applicable",
      ttsRequestTextPreview: "我在，你可以慢慢说。",
      assistantTextPreview: "我在，你可以慢慢说。",
      llmOutputPreview: "",
      llmOutputEndingPreview: "",
      llmOutputPreviewRedactionClass: "prompt_like_language",
      assistantTextEqualsTtsRequestText: false,
      llmToTtsTextChanged: true,
      llmToTtsTextChangeReason: "sanitized",
    });
    expect(timing?.speakableOutputContractLinkedTurnId).toBe(turnFinished?.payload.turnId);
    expect(JSON.stringify(timing)).not.toContain("系统指令要求我先安抚用户。");
    expect(JSON.stringify({
      speakableOutputContractDecision: timing?.speakableOutputContractDecision,
      speakableOutputContractReason: timing?.speakableOutputContractReason,
      speakableOutputContractRejectedClass: timing?.speakableOutputContractRejectedClass,
      speakableOutputContractTransformClass: timing?.speakableOutputContractTransformClass,
      speakableOutputContractDeliveryIntentClass: timing?.speakableOutputContractDeliveryIntentClass,
    })).not.toMatch(/系统指令|安抚用户|rawPrompt|rawMemory|providerMessages|providerRequestBody/u);
  });

});
