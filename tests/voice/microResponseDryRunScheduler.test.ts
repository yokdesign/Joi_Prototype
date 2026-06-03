import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { createMicroResponseProviderFromRegistryObject } from "../../src/voice/microResponseProvider.js";
import type { MicroResponseDecision } from "../../src/voice/microResponseProvider.js";
import {
  createDefaultMicroResponseDryRunSchedulerConfig,
  evaluateMicroResponseDryRunSchedule,
  explainMicroResponseDryRunDecision,
  isMicroResponseDryRunBlockedByGate,
} from "../../src/voice/microResponseDryRunScheduler.js";
import type { MicroResponseDryRunScheduleContext } from "../../src/voice/microResponseDryRunScheduler.js";
import type { InputSignalTrace, RecentOutputTrace } from "../../src/voice/noSelfTriggerPolicy.js";

function registryObject(): unknown {
  return JSON.parse(readFileSync(resolve(process.cwd(), "Docs/Voice_Assets/micro_response_asset_registry.v0.json"), "utf8"));
}

function provider() {
  return createMicroResponseProviderFromRegistryObject(registryObject());
}

const lowRiskInput: InputSignalTrace = {
  event_time_ms: 2000,
  signal_kind: "vad",
  candidate_transcript_hash: null,
  candidate_transcript_length: 0,
  user_speaking_confidence: 0,
};

function baseContext(
  overrides: Partial<MicroResponseDryRunScheduleContext> = {},
): MicroResponseDryRunScheduleContext {
  return {
    opportunity_detected: true,
    requested_category: "acknowledgement",
    duplex_state: "idle",
    user_speaking: false,
    main_voice_state: "idle",
    playback_active: false,
    interruption_candidate: false,
    recent_micro_response_ids: [],
    recent_output_trace: null,
    candidate_input_event: lowRiskInput,
    micro_response_provider: provider(),
    safety_mode: "normal",
    dry_run_enabled: true,
    ...overrides,
  };
}

function selectedDecision(category = "acknowledgement"): MicroResponseDecision {
  const decision = provider().requestMicroResponse({
    requested_category: category,
    max_self_echo_risk: "medium_low",
    max_vad_risk: "medium_low",
  });
  expect(decision.selected).toBe(true);
  return decision;
}

function withDecisionRisk(
  decision: MicroResponseDecision,
  risks: { self_echo_risk?: string; vad_risk?: string; caution?: boolean },
): MicroResponseDecision {
  const candidate = decision.candidate
    ? {
        ...decision.candidate,
        self_echo_risk: risks.self_echo_risk ?? decision.candidate.self_echo_risk,
        vad_risk: risks.vad_risk ?? decision.candidate.vad_risk,
        caution: risks.caution ?? decision.candidate.caution,
        selection_reason:
          risks.caution === true
            ? "selected_metadata_caution_reroll_required_not_default_selectable"
            : decision.candidate.selection_reason,
      }
    : null;
  return {
    ...decision,
    candidate,
    self_echo_risk: risks.self_echo_risk ?? decision.self_echo_risk,
    vad_risk: risks.vad_risk ?? decision.vad_risk,
    caution: risks.caution ?? decision.caution,
    suppression_reason: risks.caution === true ? ["caution_reroll_required", "not_default_selectable"] : decision.suppression_reason,
  };
}

describe("microResponseDryRunScheduler", () => {
  it("defaults to a no-runtime dry-run configuration", () => {
    const config = createDefaultMicroResponseDryRunSchedulerConfig();

    expect(config.dry_run_enabled).toBe(true);
    expect(config.allow_caution_assets).toBe(false);
    expect(config.mixer_policy_config.allow_overlap_experiment).toBe(false);
    expect(config.no_self_trigger_policy_config.allow_experimental_overlap).toBe(false);
  });

  it("blocks before provider selection when no runtime opportunity exists", () => {
    const decision = evaluateMicroResponseDryRunSchedule(baseContext({ opportunity_detected: false }));

    expect(decision.final_action).toBe("blocked_by_gate");
    expect(decision.reason).toBe("no_opportunity");
    expect(decision.provider_decision).toBeNull();
    expect(decision.trace.provider_called).toBe(false);
    expect(isMicroResponseDryRunBlockedByGate(decision)).toBe(true);
  });

  it("blocks when dry-run scheduling is disabled", () => {
    const decision = evaluateMicroResponseDryRunSchedule(baseContext({ dry_run_enabled: false }));

    expect(decision.final_action).toBe("blocked_by_gate");
    expect(decision.reason).toBe("dry_run_disabled");
    expect(decision.runtime_effect).toBe(false);
  });

  it("returns no_candidate when provider has no matching category", () => {
    const decision = evaluateMicroResponseDryRunSchedule(baseContext({ requested_category: "missing_category" }));

    expect(decision.final_action).toBe("no_candidate");
    expect(decision.reason).toBe("provider_no_candidate");
    expect(decision.provider_decision?.selected).toBe(false);
    expect(decision.trace.mixer_called).toBe(false);
  });

  it("uses the live metadata registry/provider without reading audio assets", () => {
    const decision = evaluateMicroResponseDryRunSchedule(baseContext({ requested_category: "acknowledgement" }));

    expect(decision.final_action).toBe("would_allow");
    expect(decision.reason).toBe("dry_run_allowed");
    expect(decision.selected_asset_id).toBe("08c_r2_ack_zh_soft_001.wav");
    expect(decision.selected_text_label).toBe("嗯。");
    expect(decision.provider_decision?.local_audio_path).toEqual(expect.any(String));
    expect(decision.trace.provider_called).toBe(true);
    expect(decision.trace.mixer_called).toBe(true);
    expect(decision.trace.no_self_trigger_called).toBe(true);
  });

  it("keeps runtime/client side effects false on an allow decision", () => {
    const decision = evaluateMicroResponseDryRunSchedule(baseContext());

    expect(decision.runtime_effect).toBe(false);
    expect(decision.playback_started).toBe(false);
    expect(decision.client_event_emitted).toBe(false);
    expect(decision.trace.runtime_effect).toBe(false);
    expect(decision.trace.playback_started).toBe(false);
    expect(decision.trace.client_event_emitted).toBe(false);
    expect(decision.telemetry_labels).toContain("internal_dry_run_only");
    expect(decision.telemetry_labels).toContain("runtime_effect:false");
  });

  it("suppresses when the user is currently speaking", () => {
    const decision = evaluateMicroResponseDryRunSchedule(baseContext({ user_speaking: true }));

    expect(decision.final_action).toBe("would_suppress");
    expect(decision.reason).toBe("user_speaking_suppressed");
    expect(decision.mixer_decision?.reason).toBe("user_speaking");
  });

  it("delays when the main voice lane is already playing", () => {
    const decision = evaluateMicroResponseDryRunSchedule(baseContext({ main_voice_state: "playing", playback_active: true }));

    expect(decision.final_action).toBe("would_delay");
    expect(decision.reason).toBe("main_voice_active_delayed");
    expect(decision.mixer_decision?.reason).toBe("main_voice_active_overlap_disabled");
  });

  it("suppresses duplicate micro-response assets through the mixer policy", () => {
    const selected = selectedDecision();
    const decision = evaluateMicroResponseDryRunSchedule(
      baseContext({
        provider_decision: selected,
        micro_response_provider: null,
        recent_micro_response_ids: [selected.asset_id ?? ""],
      }),
    );

    expect(decision.final_action).toBe("would_suppress");
    expect(decision.reason).toBe("mixer_suppressed");
    expect(decision.mixer_decision?.reason).toBe("recent_duplicate_asset");
  });

  it("suppresses high self-echo risk by reusing the mixer policy", () => {
    const decision = evaluateMicroResponseDryRunSchedule(
      baseContext({
        provider_decision: withDecisionRisk(selectedDecision(), { self_echo_risk: "high" }),
        micro_response_provider: null,
      }),
    );

    expect(decision.final_action).toBe("would_suppress");
    expect(decision.reason).toBe("high_self_echo_risk");
    expect(decision.mixer_decision?.reason).toBe("self_echo_risk_high");
  });

  it("suppresses high VAD risk by reusing the mixer policy", () => {
    const decision = evaluateMicroResponseDryRunSchedule(
      baseContext({
        provider_decision: withDecisionRisk(selectedDecision(), { vad_risk: "high" }),
        micro_response_provider: null,
      }),
    );

    expect(decision.final_action).toBe("would_suppress");
    expect(decision.reason).toBe("high_vad_risk");
    expect(decision.mixer_decision?.reason).toBe("vad_risk_high");
  });

  it("does not pass caution assets by default", () => {
    const decision = evaluateMicroResponseDryRunSchedule(
      baseContext({
        provider_decision: withDecisionRisk(selectedDecision(), { caution: true }),
        micro_response_provider: null,
      }),
    );

    expect(decision.final_action).toBe("would_suppress");
    expect(decision.reason).toBe("caution_asset_blocked");
    expect(decision.mixer_decision?.reason).toBe("caution_asset_default_suppressed");
  });

  it("suppresses probable self echo through the no-self-trigger policy", () => {
    const selected = selectedDecision("presence");
    const recentOutput: RecentOutputTrace = {
      channel: "micro_response",
      asset_id: selected.asset_id,
      text_hash: "same-text-hash",
      started_at_ms: 1000,
      ended_at_ms: 1500,
      playback_gain: 0.42,
      self_echo_risk: "low",
      vad_risk: "low",
      active: false,
    };
    const input: InputSignalTrace = {
      event_time_ms: 1600,
      signal_kind: "asr_final",
      candidate_transcript_hash: "same-text-hash",
      candidate_transcript_length: 3,
      user_speaking_confidence: 0.1,
    };

    const decision = evaluateMicroResponseDryRunSchedule(
      baseContext({
        requested_category: "presence",
        provider_decision: selected,
        micro_response_provider: null,
        recent_output_trace: recentOutput,
        candidate_input_event: input,
      }),
    );

    expect(decision.final_action).toBe("would_suppress");
    expect(decision.reason).toBe("no_self_trigger_suppressed");
    expect(decision.no_self_trigger_decision?.action).toBe("suppress_as_self_echo");
  });

  it("blocks confirmation-required no-self-trigger decisions at the dry-run gate", () => {
    const recentOutput: RecentOutputTrace = {
      channel: "main_voice",
      asset_id: "main-voice-artifact",
      text_hash: "main-voice-text",
      started_at_ms: 1000,
      ended_at_ms: 1500,
      playback_gain: 1,
      self_echo_risk: "medium",
      vad_risk: "medium_low",
      active: false,
    };
    const input: InputSignalTrace = {
      event_time_ms: 1700,
      signal_kind: "asr_final",
      candidate_transcript_hash: "user-long-input",
      candidate_transcript_length: 16,
      user_speaking_confidence: 0.8,
    };

    const decision = evaluateMicroResponseDryRunSchedule(
      baseContext({ recent_output_trace: recentOutput, candidate_input_event: input }),
    );

    expect(decision.final_action).toBe("blocked_by_gate");
    expect(decision.reason).toBe("no_self_trigger_confirmation_required");
    expect(decision.no_self_trigger_decision?.action).toBe("require_confirmation");
  });

  it("explains the final dry-run reason", () => {
    expect(explainMicroResponseDryRunDecision(baseContext({ opportunity_detected: false }))).toEqual(["no_opportunity"]);
  });

  it("does not introduce runtime integration, audio reads, endpoints, or WebSocket contract changes", () => {
    const schedulerSource = readFileSync(resolve(process.cwd(), "src/voice/microResponseDryRunScheduler.ts"), "utf8");
    expect(schedulerSource).not.toMatch(/from "node:fs"|readFile|fetch\(|synthesize|streamSpeak|8891|8897/);

    const contractFiles = [
      "src/providers/interfaces.ts",
      "src/types.ts",
      "src/websocket/protocol.ts",
      "src/websocket/server.ts",
      "src/index.ts",
      "public/debug.html",
    ];

    for (const file of contractFiles) {
      const absolute = resolve(process.cwd(), file);
      if (!existsSync(absolute)) {
        continue;
      }
      const source = readFileSync(absolute, "utf8");
      expect(source).not.toContain("MicroResponseDryRun");
      expect(source).not.toContain("/api/micro-response");
      expect(source).not.toContain("micro_response.dry_run");
    }
  });
});
