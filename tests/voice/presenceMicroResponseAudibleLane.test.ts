import { describe, expect, it } from "vitest";
import type { MicroResponseDecision } from "../../src/voice/microResponseProvider.js";
import {
  PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE,
  createInitialPresenceMicroResponseRuntimeState,
  evaluatePresenceMicroResponseAudibleLane,
  finalizePresenceMicroResponsePlayback,
} from "../../src/voice/presenceMicroResponseAudibleLane.js";

function selectedDecision(overrides: Partial<MicroResponseDecision> = {}): MicroResponseDecision {
  const candidate = {
    asset_id: "08c_r2_presence_zh_soft_002.wav",
    registry_id: "micro_presence_zh_soft_002",
    category: "presence",
    text_label: "我听着。",
    local_audio_path: "/data/joi-voice-lab/micro-responses/08c_r2_presence_zh_soft_002.wav",
    audio_sha256: "7".repeat(64),
    duration_ms: 820,
    self_echo_risk: "low",
    vad_risk: "low",
    recommended_gain: "-9dB",
    ducking_need: "none",
    runtime_enabled: false,
    client_visible: false,
    caution: false,
    deferred: false,
    selection_reason: "selected_metadata_candidate",
  } as const;
  return {
    selected: true,
    reason: "selected",
    selection_reason: "selected_metadata_candidate",
    suppression_reason: [],
    request_id: "turn-a",
    candidate,
    candidates: [candidate],
    suppressed: [],
    asset_id: candidate.asset_id,
    registry_id: candidate.registry_id,
    category: candidate.category,
    text_label: candidate.text_label,
    local_audio_path: candidate.local_audio_path,
    audio_sha256: candidate.audio_sha256,
    duration_ms: candidate.duration_ms,
    self_echo_risk: candidate.self_echo_risk,
    vad_risk: candidate.vad_risk,
    recommended_gain: candidate.recommended_gain,
    ducking_need: candidate.ducking_need,
    runtime_enabled: false,
    client_visible: false,
    caution: false,
    deferred: false,
    validation: { ok: true, registry_valid: true, provider_ready: true, errors: [], warnings: [] },
    runtime_side_effect: "none",
    ...overrides,
  };
}

describe("presenceMicroResponseAudibleLane", () => {
  it("stays disabled unless the DEC-144 runtime gate is explicitly true", () => {
    const result = evaluatePresenceMicroResponseAudibleLane({
      env: {},
      sessionId: "session-a",
      turnId: "turn-a",
      nowMs: 1_000,
      providerDecision: selectedDecision(),
      runtimeState: createInitialPresenceMicroResponseRuntimeState(),
    });

    expect(PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_ENV_GATE).toBe("JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0");
    expect(result.decision.presenceMicroResponseDecision).toBe("suppressed");
    expect(result.decision.presenceMicroResponseDecisionReason).toBe("feature_disabled");
    expect(result.decision.presenceMicroResponsePlaybackUri).toBeNull();
    expect(result.nextState).toEqual(createInitialPresenceMicroResponseRuntimeState());
  });

  it("selects one approved cached asset and returns bounded client-visible playback metadata", () => {
    const result = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-a",
      nowMs: 2_000,
      providerDecision: selectedDecision(),
      runtimeState: createInitialPresenceMicroResponseRuntimeState(),
    });

    expect(result.decision).toMatchObject({
      presenceMicroResponseDecision: "playback_requested",
      presenceMicroResponseDecisionReason: "approved_cached_asset_selected",
      presenceMicroResponseAssetId: "micro_presence_zh_soft_002",
      presenceMicroResponseAssetHash: "7".repeat(64),
      presenceMicroResponseAssetDurationMs: 820,
      presenceMicroResponsePlaybackQueuedAt: 2_000,
      presenceMicroResponseTruthStatus: "playback_requested_not_yet_observed",
      presenceMicroResponseNoSelfTriggerStatus: "passed",
      presenceMicroResponseCooldownStatus: "passed",
      presenceMicroResponseRiskGateStatus: "passed",
      presenceMicroResponseLinkedTurnId: "turn-a",
      presenceMicroResponseMainResponsePolicy: "main_response_continues",
    });
    expect(result.decision.presenceMicroResponsePlaybackUri).toBe("/audio/tts-audio/presence-micro-response/micro_presence_zh_soft_002.wav");
    expect(JSON.stringify(result.decision)).not.toContain("/data/joi-voice-lab");
    expect(JSON.stringify(result.decision)).not.toMatch(/rawAudio|audioBase64|pcm16|audioBlob|audioData|audioBuffer/i);
    expect(result.eventPayload).toMatchObject({
      kind: "presence_micro_response_playback_request",
      assetId: "micro_presence_zh_soft_002",
      linkedTurnId: "turn-a",
      playbackUri: "/audio/tts-audio/presence-micro-response/micro_presence_zh_soft_002.wav",
    });
  });

  it("suppresses duplicate presence assets inside the cooldown window", () => {
    const first = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-a",
      nowMs: 2_000,
      providerDecision: selectedDecision(),
      runtimeState: createInitialPresenceMicroResponseRuntimeState(),
    });
    const second = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-b",
      nowMs: 2_900,
      providerDecision: selectedDecision(),
      runtimeState: first.nextState,
    });

    expect(second.decision.presenceMicroResponseDecision).toBe("suppressed");
    expect(second.decision.presenceMicroResponseDecisionReason).toBe("cooldown_active");
    expect(second.decision.presenceMicroResponseCooldownStatus).toBe("suppressed");
    expect(second.eventPayload).toBeNull();
  });

  it("suppresses repeated acknowledgement Presence assets inside the DEC-147 cadence window after cooldown", () => {
    const first = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-a",
      nowMs: 2_000,
      providerDecision: selectedDecision(),
      runtimeState: createInitialPresenceMicroResponseRuntimeState(),
    });
    const second = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-b",
      nowMs: 10_000,
      providerDecision: selectedDecision(),
      runtimeState: first.nextState,
      cooldownMs: 1_500,
    });

    expect(second.decision.presenceMicroResponseDecision).toBe("suppressed");
    expect(second.decision.presenceMicroResponseDecisionReason).toBe("cadence_repeat_asset_suppressed");
    expect(second.decision.presenceMicroResponseCooldownStatus).toBe("passed");
    expect(second.decision.presenceMicroResponseCadenceDecision).toBe("suppressed");
    expect(second.decision.presenceMicroResponseCadenceReason).toBe("repeat_asset_within_cadence_window");
    expect(second.decision.presenceMicroResponseSuppressedRepeatAssetId).toBe("micro_presence_zh_soft_002");
    expect(second.nextState).toEqual(first.nextState);
    expect(second.eventPayload).toBeNull();
  });

  it("suppresses when no-self-trigger or interruption guards are not ready", () => {
    const noSelf = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-a",
      nowMs: 2_000,
      providerDecision: selectedDecision(),
      runtimeState: createInitialPresenceMicroResponseRuntimeState(),
      noSelfTriggerReady: false,
    });
    const interruption = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-b",
      nowMs: 2_000,
      providerDecision: selectedDecision(),
      runtimeState: createInitialPresenceMicroResponseRuntimeState(),
      interruptionCandidate: true,
    });

    expect(noSelf.decision.presenceMicroResponseDecisionReason).toBe("no_self_trigger_unready");
    expect(noSelf.decision.presenceMicroResponseNoSelfTriggerStatus).toBe("suppressed");
    expect(interruption.decision.presenceMicroResponseDecisionReason).toBe("barge_in_or_interruption_active");
    expect(interruption.decision.presenceMicroResponseCancelReason).toBe("interruption_candidate");
  });

  it("records truthful playback completion without changing the main-response policy", () => {
    const queued = evaluatePresenceMicroResponseAudibleLane({
      env: { JOI_PRESENCE_MICRO_RESPONSE_AUDIBLE_LANE_V0: "true" },
      sessionId: "session-a",
      turnId: "turn-a",
      nowMs: 2_000,
      providerDecision: selectedDecision(),
      runtimeState: createInitialPresenceMicroResponseRuntimeState(),
    });
    const finished = finalizePresenceMicroResponsePlayback(queued.decision, {
      attemptedAt: 2_020,
      startedAt: 2_050,
      endedAt: 2_830,
    });

    expect(finished).toMatchObject({
      presenceMicroResponsePlaybackAttemptedAt: 2_020,
      presenceMicroResponsePlaybackStartedAt: 2_050,
      presenceMicroResponsePlaybackEndedAt: 2_830,
      presenceMicroResponseTruthStatus: "played_truthful",
      presenceMicroResponseMainResponsePolicy: "main_response_continues",
    });
  });
});
