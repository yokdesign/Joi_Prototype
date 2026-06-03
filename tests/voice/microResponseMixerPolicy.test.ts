import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  createDefaultMicroResponseMixPolicyConfig,
  evaluateMicroResponseMixPolicy,
  explainMicroResponseMixSuppression,
  isMicroResponseOverlapAllowed,
} from "../../src/voice/microResponseMixerPolicy.js";
import type {
  MicroResponseMixCandidateMetadata,
  MicroResponseMixContext,
} from "../../src/voice/microResponseMixerPolicy.js";

function candidate(overrides: Partial<MicroResponseMixCandidateMetadata> = {}): MicroResponseMixCandidateMetadata {
  return {
    asset_id: "08c_r2_ack_zh_soft_001.wav",
    registry_id: "micro_ack_zh_soft_001",
    category: "acknowledgement",
    text_label: "嗯。",
    duration_ms: 600,
    self_echo_risk: "low",
    vad_risk: "low",
    runtime_enabled: false,
    client_visible: false,
    caution: false,
    deferred: false,
    selection_reason: "selected_metadata_candidate",
    ...overrides,
  };
}

function context(overrides: Partial<MicroResponseMixContext> = {}): MicroResponseMixContext {
  return {
    main_voice_state: "idle",
    micro_response_candidate: candidate(),
    duplex_state: "listening",
    playback_active: false,
    user_speaking: false,
    interruption_candidate: false,
    self_echo_risk: "low",
    vad_risk: "low",
    aec_available: false,
    no_self_trigger_ready: false,
    recent_micro_response_ids: [],
    allow_overlap_experiment: false,
    ...overrides,
  };
}

describe("micro-response mixer policy primitive", () => {
  it("allows an idle low-risk metadata candidate without enabling runtime playback", () => {
    const decision = evaluateMicroResponseMixPolicy(context());

    expect(decision.action).toBe("allow");
    expect(decision.reason).toBe("idle_low_risk_allowed");
    expect(decision.selected_asset_id).toBe("08c_r2_ack_zh_soft_001.wav");
    expect(decision.safe_to_play_now).toBe(true);
    expect(decision.runtime_enabled_remains_false).toBe(true);
    expect(decision.target_gain).toBeNull();
    expect(decision.telemetry_labels).toEqual(expect.arrayContaining(["internal_policy_only", "runtime_enabled_remains_false"]));
  });

  it("delays while Main Voice is playing when overlap experiments are disabled", () => {
    const decision = evaluateMicroResponseMixPolicy(context({ main_voice_state: "playing", playback_active: true }));

    expect(decision.action).toBe("delay");
    expect(decision.reason).toBe("main_voice_active_overlap_disabled");
    expect(decision.safe_to_play_now).toBe(false);
    expect(explainMicroResponseMixSuppression(context({ main_voice_state: "playing", playback_active: true }))).toEqual([
      "main_voice_active_overlap_disabled",
    ]);
  });

  it("suppresses when the user is speaking", () => {
    const decision = evaluateMicroResponseMixPolicy(context({ user_speaking: true }));

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("user_speaking");
    expect(decision.safe_to_play_now).toBe(false);
  });

  it("suppresses interruption candidates", () => {
    const decision = evaluateMicroResponseMixPolicy(context({ interruption_candidate: true }));

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("interruption_candidate");
  });

  it("suppresses high self-echo risk", () => {
    const decision = evaluateMicroResponseMixPolicy(context({ self_echo_risk: "high" }));

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("self_echo_risk_high");
  });

  it("suppresses high VAD risk", () => {
    const decision = evaluateMicroResponseMixPolicy(context({ vad_risk: "high" }));

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("vad_risk_high");
  });

  it("blocks overlap when AEC is unavailable", () => {
    const decision = evaluateMicroResponseMixPolicy(
      context({
        main_voice_state: "playing",
        playback_active: true,
        allow_overlap_experiment: true,
        aec_available: false,
        no_self_trigger_ready: true,
      }),
    );

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("aec_unavailable_overlap_blocked");
    expect(decision.required_aec_state).toBe("aec_available");
    expect(isMicroResponseOverlapAllowed(context({ main_voice_state: "playing", playback_active: true, allow_overlap_experiment: true }))).toBe(false);
  });

  it("blocks overlap when no-self-trigger is not ready", () => {
    const decision = evaluateMicroResponseMixPolicy(
      context({
        main_voice_state: "playing",
        playback_active: true,
        allow_overlap_experiment: true,
        aec_available: true,
        no_self_trigger_ready: false,
      }),
    );

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("no_self_trigger_unready_overlap_blocked");
    expect(decision.required_aec_state).toBe("no_self_trigger_ready");
  });

  it("returns duck_main only as an internal policy decision when overlap gates are explicitly ready", () => {
    const decision = evaluateMicroResponseMixPolicy(
      context({
        main_voice_state: "playing",
        playback_active: true,
        allow_overlap_experiment: true,
        aec_available: true,
        no_self_trigger_ready: true,
      }),
    );

    expect(decision.action).toBe("duck_main");
    expect(decision.reason).toBe("overlap_allowed_requires_duck_main");
    expect(decision.ducking_plan).toEqual(createDefaultMicroResponseMixPolicyConfig().ducking_plan);
    expect(decision.target_gain).toBe(0.35);
    expect(decision.runtime_enabled_remains_false).toBe(true);
    expect(isMicroResponseOverlapAllowed(context({ main_voice_state: "playing", playback_active: true, allow_overlap_experiment: true, aec_available: true, no_self_trigger_ready: true }))).toBe(true);
  });

  it("suppresses caution assets by default", () => {
    const decision = evaluateMicroResponseMixPolicy(
      context({
        micro_response_candidate: candidate({
          asset_id: "08c_r2_presence_zh_soft_001.wav",
          registry_id: "micro_presence_zh_soft_001",
          text_label: "我在。",
          caution: true,
          selection_reason: "selected_metadata_caution_reroll_required_not_default_selectable",
        }),
      }),
    );

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("caution_asset_default_suppressed");
    expect(decision.telemetry_labels).toEqual(expect.arrayContaining(["caution_asset", "caution_default_suppressed"]));
  });

  it("allows explicit caution experiments but keeps caution telemetry and runtime false", () => {
    const decision = evaluateMicroResponseMixPolicy(
      context({
        allow_caution_experiment: true,
        micro_response_candidate: candidate({
          asset_id: "08c_r2_presence_zh_soft_001.wav",
          registry_id: "micro_presence_zh_soft_001",
          text_label: "我在。",
          caution: true,
          selection_reason: "selected_metadata_caution_reroll_required_not_default_selectable",
        }),
      }),
    );

    expect(decision.action).toBe("allow");
    expect(decision.reason).toBe("idle_low_risk_allowed");
    expect(decision.telemetry_labels).toEqual(expect.arrayContaining(["caution_asset", "caution_experiment"]));
    expect(decision.runtime_enabled_remains_false).toBe(true);
  });

  it("suppresses deferred and rejected assets", () => {
    expect(
      evaluateMicroResponseMixPolicy(
        context({ micro_response_candidate: candidate({ deferred: true, selection_reason: "selected_metadata_deferred_candidate" }) }),
      ).reason,
    ).toBe("asset_deferred");

    expect(
      evaluateMicroResponseMixPolicy(
        context({ micro_response_candidate: candidate({ selection_reason: "rejected_owner_listening_problematic" }) }),
      ).reason,
    ).toBe("asset_rejected_or_excluded");
  });

  it("suppresses recent duplicate assets", () => {
    const decision = evaluateMicroResponseMixPolicy(
      context({ recent_micro_response_ids: ["micro_ack_zh_soft_001", "something_else"] }),
    );

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("recent_duplicate_asset");
  });

  it("can cancel pending micro-response in an interrupted duplex state without touching playback", () => {
    const decision = evaluateMicroResponseMixPolicy(context({ duplex_state: "interrupted" }));

    expect(decision.action).toBe("cancel_micro_response");
    expect(decision.reason).toBe("duplex_interrupted_cancel");
    expect(decision.safe_to_play_now).toBe(false);
    expect(decision.runtime_enabled_remains_false).toBe(true);
  });

  it("treats provider no-candidate decisions as suppressions", () => {
    const decision = evaluateMicroResponseMixPolicy(
      context({
        micro_response_candidate: {
          selected: false,
          reason: "no_candidate",
          selection_reason: "no matching candidate",
          suppression_reason: ["no_candidate"],
          request_id: "r1",
          candidate: null,
          candidates: [],
          suppressed: [],
          asset_id: null,
          registry_id: null,
          category: null,
          text_label: null,
          local_audio_path: null,
          audio_sha256: null,
          duration_ms: null,
          self_echo_risk: null,
          vad_risk: null,
          recommended_gain: null,
          ducking_need: null,
          runtime_enabled: false,
          client_visible: false,
          caution: false,
          deferred: false,
          validation: { ok: true, registry_valid: true, provider_ready: true, errors: [], warnings: [] },
          runtime_side_effect: "none",
        },
      }),
    );

    expect(decision.action).toBe("suppress");
    expect(decision.reason).toBe("provider_no_candidate");
  });

  it("keeps the policy primitive internal and avoids audio, OPC, endpoint, schema, provider-interface, and runtime wiring", async () => {
    const moduleSource = await readFile(new URL("../../src/voice/microResponseMixerPolicy.ts", import.meta.url), "utf8");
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
    expect(providerInterface).not.toContain("MicroResponse");
    expect(providerInterface).not.toContain("micro_response");
    expect(serverTypes).not.toContain("micro_response");
    expect(serverTypes).not.toContain("MicroResponse");
    expect(websocketServer).not.toContain("/api/micro-response");
    expect(debugConsole).not.toContain("/api/micro-response");
  });
});
