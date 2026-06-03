import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  createDefaultNoSelfTriggerPolicyConfig,
  evaluateNoSelfTriggerPolicy,
  explainNoSelfTriggerDecision,
  isWithinSelfEchoWindow,
} from "../../src/voice/noSelfTriggerPolicy.js";
import type { NoSelfTriggerContext, RecentOutputTrace } from "../../src/voice/noSelfTriggerPolicy.js";

function context(overrides: Partial<NoSelfTriggerContext> = {}): NoSelfTriggerContext {
  return {
    input_event_time_ms: 10_800,
    input_signal_kind: "vad",
    output_active: false,
    last_output_channel: "none",
    last_output_asset_id: null,
    last_output_text_hash: null,
    last_output_started_at_ms: null,
    last_output_ended_at_ms: null,
    playback_gain: null,
    self_echo_risk: "low",
    vad_risk: "low",
    aec_available: true,
    client_aec_status: "active",
    candidate_transcript_hash: null,
    candidate_transcript_length: 2,
    micro_response_recently_played: false,
    main_voice_recently_played: false,
    user_speaking_confidence: 0.1,
    allow_experimental_overlap: false,
    ...overrides,
  };
}

function recentMicroResponse(overrides: Partial<NoSelfTriggerContext> = {}): NoSelfTriggerContext {
  return context({
    output_active: false,
    last_output_channel: "micro_response",
    last_output_asset_id: "08c_r2_ack_zh_soft_001.wav",
    last_output_text_hash: "hash-ack",
    last_output_started_at_ms: 10_000,
    last_output_ended_at_ms: 10_500,
    micro_response_recently_played: true,
    ...overrides,
  });
}

function activeMainVoice(overrides: Partial<NoSelfTriggerContext> = {}): NoSelfTriggerContext {
  return context({
    output_active: true,
    last_output_channel: "main_voice",
    last_output_asset_id: "main_voice_request_001",
    last_output_text_hash: "hash-main",
    last_output_started_at_ms: 10_000,
    last_output_ended_at_ms: null,
    main_voice_recently_played: true,
    ...overrides,
  });
}

describe("no-self-trigger policy primitive", () => {
  it("allows low-risk input when there is no recent Joi output", () => {
    const decision = evaluateNoSelfTriggerPolicy(context());

    expect(decision.action).toBe("allow_user_input");
    expect(decision.reason).toBe("no_recent_output_low_risk");
    expect(decision.should_drop_input).toBe(false);
    expect(decision.runtime_enabled_remains_false).toBe(true);
    expect(decision.matched_output_channel).toBe("none");
    expect(decision.telemetry_labels).toEqual(
      expect.arrayContaining(["internal_policy_only", "metadata_only", "no_audio_processing", "no_runtime_wiring"]),
    );
    expect(explainNoSelfTriggerDecision(context())).toEqual([]);
  });

  it("suppresses a very short input right after a micro-response", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        input_event_time_ms: 10_650,
        candidate_transcript_length: 1,
        candidate_transcript_hash: "hash-user-short",
      }),
    );

    expect(decision.action).toBe("suppress_as_self_echo");
    expect(decision.reason).toBe("micro_response_short_input_self_echo_window");
    expect(decision.matched_output_asset_id).toBe("08c_r2_ack_zh_soft_001.wav");
    expect(decision.should_drop_input).toBe(false);
  });

  it("requires confirmation for a short final input while Main Voice is playing with trusted AEC", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      activeMainVoice({
        input_signal_kind: "asr_final",
        candidate_transcript_length: 2,
        aec_available: true,
        client_aec_status: "active",
      }),
    );

    expect(decision.action).toBe("require_confirmation");
    expect(decision.reason).toBe("main_voice_active_short_input");
    expect(decision.should_drop_input).toBe(false);
  });

  it("delays partial ASR decisions while output is active", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      activeMainVoice({
        input_signal_kind: "asr_partial",
        candidate_transcript_length: 6,
      }),
    );

    expect(decision.action).toBe("delay_decision");
    expect(decision.reason).toBe("asr_partial_output_active_delay");
  });

  it("suppresses when the candidate transcript hash matches the last output hash", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        candidate_transcript_hash: "hash-ack",
        candidate_transcript_length: 1,
      }),
    );

    expect(decision.action).toBe("suppress_as_self_echo");
    expect(decision.reason).toBe("same_transcript_hash_as_last_output");
    expect(decision.telemetry_labels).toEqual(expect.arrayContaining(["text_hash_match"]));
  });

  it("suppresses short recent-output input with high self-echo risk", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        self_echo_risk: "high",
        candidate_transcript_length: 3,
      }),
    );

    expect(decision.action).toBe("suppress_as_self_echo");
    expect(decision.reason).toBe("self_echo_risk_high");
  });

  it("requires confirmation for high VAD risk", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        vad_risk: "high",
        candidate_transcript_length: 3,
      }),
    );

    expect(decision.action).toBe("require_confirmation");
    expect(decision.reason).toBe("vad_risk_high");
  });

  it("is more conservative when AEC is unavailable and output is active", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      activeMainVoice({
        aec_available: false,
        client_aec_status: "unavailable",
        candidate_transcript_length: 2,
      }),
    );

    expect(decision.action).toBe("suppress_as_self_echo");
    expect(decision.reason).toBe("output_active_aec_unavailable_short_input");
    expect(decision.telemetry_labels).toEqual(expect.arrayContaining(["aec_untrusted", "client_aec_status:unavailable"]));
  });

  it("is more conservative when client AEC status is disabled or unknown", () => {
    const disabled = evaluateNoSelfTriggerPolicy(
      activeMainVoice({
        aec_available: true,
        client_aec_status: "disabled",
        candidate_transcript_length: 2,
      }),
    );
    const unknown = evaluateNoSelfTriggerPolicy(
      activeMainVoice({
        aec_available: true,
        client_aec_status: "unknown",
        candidate_transcript_length: 2,
      }),
    );

    expect(disabled.action).toBe("suppress_as_self_echo");
    expect(disabled.reason).toBe("client_aec_untrusted_output_active");
    expect(unknown.action).toBe("suppress_as_self_echo");
    expect(unknown.reason).toBe("client_aec_untrusted_output_active");
  });

  it("does not directly suppress long input or high user confidence after recent output", () => {
    const longDecision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        candidate_transcript_length: 24,
        user_speaking_confidence: 0.2,
        self_echo_risk: "high",
      }),
    );
    const confidentDecision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        candidate_transcript_length: 3,
        user_speaking_confidence: 0.92,
      }),
    );

    expect(longDecision.action).toBe("require_confirmation");
    expect(longDecision.reason).toBe("long_input_or_high_user_confidence_requires_confirmation");
    expect(confidentDecision.action).toBe("require_confirmation");
    expect(confidentDecision.reason).toBe("long_input_or_high_user_confidence_requires_confirmation");
  });

  it("allows low-risk input after the self-echo and recent-output windows expire", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        input_event_time_ms: 15_000,
        candidate_transcript_length: 3,
        micro_response_recently_played: false,
      }),
    );

    expect(decision.action).toBe("allow_user_input");
    expect(decision.reason).toBe("self_echo_window_expired_low_risk");
  });

  it("can require confirmation after self-echo window expiry when medium evidence remains", () => {
    const decision = evaluateNoSelfTriggerPolicy(
      recentMicroResponse({
        input_event_time_ms: 12_300,
        candidate_transcript_length: 5,
        self_echo_risk: "medium",
      }),
    );

    expect(decision.action).toBe("require_confirmation");
    expect(decision.reason).toBe("recent_output_window_expired_requires_confirmation");
  });

  it("reports whether an input timestamp is inside the self-echo window", () => {
    const output: RecentOutputTrace = {
      channel: "micro_response",
      asset_id: "08c_r2_presence_zh_soft_004.wav",
      text_hash: "hash-you-say",
      started_at_ms: 5_000,
      ended_at_ms: 5_500,
      playback_gain: 0.55,
      self_echo_risk: "medium_low",
      vad_risk: "low",
      active: false,
    };
    const config = createDefaultNoSelfTriggerPolicyConfig();

    expect(isWithinSelfEchoWindow(5_900, output, config)).toBe(true);
    expect(isWithinSelfEchoWindow(7_200, output, config)).toBe(false);
    expect(isWithinSelfEchoWindow(4_900, output, config)).toBe(false);
  });

  it("always keeps should_drop_input false and runtime_enabled_remains_false true", () => {
    const scenarios = [
      context(),
      recentMicroResponse({ candidate_transcript_hash: "hash-ack" }),
      recentMicroResponse({ self_echo_risk: "high" }),
      activeMainVoice({ aec_available: false, client_aec_status: "unavailable" }),
      activeMainVoice({ input_signal_kind: "asr_partial", candidate_transcript_length: 5 }),
    ];

    for (const scenario of scenarios) {
      const decision = evaluateNoSelfTriggerPolicy(scenario);
      expect(decision.should_drop_input).toBe(false);
      expect(decision.runtime_enabled_remains_false).toBe(true);
    }
  });

  it("keeps the primitive internal and avoids audio, OPC, endpoint, schema, provider-interface, and runtime wiring", async () => {
    const moduleSource = await readFile(new URL("../../src/voice/noSelfTriggerPolicy.ts", import.meta.url), "utf8");
    const providerInterface = await readFile(new URL("../../src/providers/interfaces.ts", import.meta.url), "utf8");
    const serverTypes = await readFile(new URL("../../src/types.ts", import.meta.url), "utf8");
    const websocketServer = await readFile(new URL("../../src/websocket/server.ts", import.meta.url), "utf8");
    const debugConsole = await readFile(new URL("../../public/debug.html", import.meta.url), "utf8");

    expect(moduleSource).not.toContain("node:fs");
    expect(moduleSource).not.toContain("readFile");
    expect(moduleSource).not.toContain("fetch(");
    expect(moduleSource).not.toContain("/data/joi-voice-lab");
    expect(moduleSource).not.toContain("8897");
    expect(moduleSource).not.toContain("8891");
    expect(moduleSource).not.toContain("synthesize");
    expect(moduleSource).not.toContain("streamSpeak");
    expect(providerInterface).not.toContain("NoSelfTrigger");
    expect(providerInterface).not.toContain("no_self_trigger");
    expect(serverTypes).not.toContain("NoSelfTrigger");
    expect(serverTypes).not.toContain("no_self_trigger");
    expect(websocketServer).not.toContain("/api/no-self-trigger");
    expect(websocketServer).not.toContain("NoSelfTrigger");
    expect(debugConsole).not.toContain("/api/no-self-trigger");
  });
});
