import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  createMicroResponseRuntimeDryRunOpportunityContext,
  createMicroResponseRuntimeDryRunOpportunityNoop,
  evaluateMicroResponseRuntimeDryRunOpportunity,
  explainMicroResponseRuntimeDryRunOpportunity,
  isMicroResponseRuntimeDryRunOpportunityEnabled,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
  MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION,
  resolveMicroResponseRuntimeDryRunOpportunityGate,
  validateMicroResponseRuntimeDryRunOpportunityContext,
  validateMicroResponseRuntimeDryRunOpportunityInput,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";
import type {
  MicroResponseRuntimeDryRunOpportunityContext,
  MicroResponseRuntimeDryRunOpportunityInput,
} from "../../src/voice/microResponseRuntimeDryRunOpportunity.js";

const NOW = 1780591200000;
const ENABLED_ENV = {
  [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: "true",
};

function safeInput(
  overrides: Partial<MicroResponseRuntimeDryRunOpportunityInput> = {},
): MicroResponseRuntimeDryRunOpportunityInput {
  return {
    sessionId: "session-09i",
    turnId: "turn-09i",
    source: "manual_explicit",
    source_event: "manual_explicit",
    main_voice_state: "idle",
    playback_active: false,
    user_speaking: false,
    user_speaking_confidence: 0,
    interruption_candidate: false,
    recent_micro_response_ids: [],
    recent_output_trace_summary: {
      channel: "none",
      active: false,
      text_hash: null,
    },
    requested_category: "acknowledgement",
    safety_mode: "normal",
    risk_flag: "none",
    created_at_ms: NOW,
    ...overrides,
  };
}

function validContext(
  overrides: Partial<MicroResponseRuntimeDryRunOpportunityContext> = {},
): MicroResponseRuntimeDryRunOpportunityContext {
  return {
    ...createMicroResponseRuntimeDryRunOpportunityContext(safeInput(), { now: () => NOW }),
    ...overrides,
  };
}

function unsafeOpcPath(): string {
  return ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
}

describe("microResponseRuntimeDryRunOpportunity", () => {
  it("keeps the opportunity gate disabled by default and enabled only by literal true", () => {
    expect(MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_VERSION).toBe(
      "micro-response-runtime-dry-run-opportunity-v1",
    );
    expect(MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE).toBe(
      "JOI_MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENABLED",
    );
    expect(isMicroResponseRuntimeDryRunOpportunityEnabled({})).toBe(false);
    expect(isMicroResponseRuntimeDryRunOpportunityEnabled(ENABLED_ENV)).toBe(true);
    for (const value of ["TRUE", "True", "1", "yes", "false", ""]) {
      expect(isMicroResponseRuntimeDryRunOpportunityEnabled({
        [MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE]: value,
      })).toBe(false);
    }
    expect(resolveMicroResponseRuntimeDryRunOpportunityGate(ENABLED_ENV)).toEqual({
      env_var: MICRO_RESPONSE_RUNTIME_DRY_RUN_OPPORTUNITY_ENV_GATE,
      enabled: true,
    });
  });

  it("returns an explicit dry-run no-op without implying playback or client events", () => {
    const noop = createMicroResponseRuntimeDryRunOpportunityNoop("blocked_by_gate");

    expect(noop).toMatchObject({
      decision_type: "micro_response_runtime_dry_run_opportunity_decision",
      dry_run_only: true,
      metadata_only: true,
      observer_safe: true,
      no_scheduler_call: true,
      no_provider_call: true,
      no_mixer_call: true,
      no_no_self_trigger_call: true,
      no_metrics_write: true,
      no_playback: true,
      no_client_event: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      action: "blocked_by_gate",
      would_create_opportunity: false,
      context: null,
    });
  });

  it("blocks by gate before constructing opportunity metadata", () => {
    const decision = evaluateMicroResponseRuntimeDryRunOpportunity(safeInput(), { envLike: {} });

    expect(decision.action).toBe("blocked_by_gate");
    expect(decision.context).toBeNull();
    expect(decision.no_scheduler_call).toBe(true);
    expect(decision.no_metrics_write).toBe(true);
  });

  it("blocks invalid input without creating a context", () => {
    const decision = evaluateMicroResponseRuntimeDryRunOpportunity(
      { ...safeInput(), sessionId: "" },
      { envLike: ENABLED_ENV },
    );

    expect(decision.action).toBe("blocked_invalid_input");
    expect(decision.context).toBeNull();
    expect(decision.validation.ok).toBe(false);
    expect(decision.validation.errors.map((item) => item.code)).toContain("E_SESSION_ID_REQUIRED");
  });

  it("blocks while the user is speaking", () => {
    const decision = evaluateMicroResponseRuntimeDryRunOpportunity(
      safeInput({ user_speaking: true }),
      { envLike: ENABLED_ENV },
    );

    expect(decision.action).toBe("blocked_user_speaking");
    expect(decision.context).toBeNull();
  });

  it("blocks during an interruption candidate", () => {
    const decision = evaluateMicroResponseRuntimeDryRunOpportunity(
      safeInput({ interruption_candidate: true }),
      { envLike: ENABLED_ENV },
    );

    expect(decision.action).toBe("blocked_interruption_candidate");
    expect(decision.context).toBeNull();
  });

  it("blocks while playback is active even when Main Voice state is otherwise idle", () => {
    const decision = evaluateMicroResponseRuntimeDryRunOpportunity(
      safeInput({ playback_active: true, main_voice_state: "idle" }),
      { envLike: ENABLED_ENV },
    );

    expect(decision.action).toBe("blocked_playback_active");
    expect(decision.context).toBeNull();
  });

  it("blocks when Main Voice is starting or playing", () => {
    for (const state of ["starting", "playing"] as const) {
      const decision = evaluateMicroResponseRuntimeDryRunOpportunity(
        safeInput({ main_voice_state: state, playback_active: false }),
        { envLike: ENABLED_ENV },
      );

      expect(decision.action).toBe("blocked_main_voice_active");
      expect(decision.context).toBeNull();
    }
  });

  it("blocks safety-risk states without calling any scheduler path", () => {
    const decision = evaluateMicroResponseRuntimeDryRunOpportunity(
      safeInput({ risk_flag: "self_harm" }),
      { envLike: ENABLED_ENV },
    );

    expect(decision.action).toBe("blocked_safety_risk");
    expect(decision.context).toBeNull();
    expect(decision.runtime_effect).toBe(false);
  });

  it("creates metadata-only opportunity context for idle safe runtime state", () => {
    const decision = evaluateMicroResponseRuntimeDryRunOpportunity(
      safeInput({
        source: "runtime_state",
        source_event: "short_pause",
        recent_micro_response_ids: ["08c_r2_ack_zh_soft_001.wav"],
      }),
      { envLike: ENABLED_ENV, now: () => NOW },
    );

    expect(decision.action).toBe("would_create_opportunity");
    expect(decision.would_create_opportunity).toBe(true);
    expect(decision.context).toMatchObject({
      context_type: "micro_response_runtime_dry_run_opportunity_context",
      source: "runtime_state",
      source_event: "short_pause",
      sessionId: "session-09i",
      turnId: "turn-09i",
      created_at_ms: NOW,
      requested_category: "acknowledgement",
      dry_run_only: true,
      metadata_only: true,
      no_scheduler_call: true,
      no_metrics_write: true,
      no_playback: true,
      no_client_event: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
    expect(decision.context?.state.recent_micro_response_ids).toEqual(["08c_r2_ack_zh_soft_001.wav"]);
    expect(decision.validation.ok).toBe(true);
  });

  it("validates a safe context and explains it as observation-only", () => {
    const context = validContext();
    const validation = validateMicroResponseRuntimeDryRunOpportunityContext(context);

    expect(validation.ok).toBe(true);
    expect(explainMicroResponseRuntimeDryRunOpportunity(context)).toEqual(expect.arrayContaining([
      "action:would_create_opportunity",
      "dry_run_only:true",
      "metadata_only:true",
      "no_scheduler_call:true",
      "no_metrics_write:true",
      "no_playback:true",
      "no_client_event:true",
    ]));
  });

  it("rejects a context missing sessionId", () => {
    const validation = validateMicroResponseRuntimeDryRunOpportunityContext({
      ...validContext(),
      sessionId: "",
    });

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((item) => item.code)).toContain("E_SESSION_ID_REQUIRED");
  });

  it("rejects forbidden raw transcript and assistant text fields", () => {
    const transcript = validateMicroResponseRuntimeDryRunOpportunityContext({
      ...validContext(),
      raw_transcript: "用户原文",
    });
    const assistant = validateMicroResponseRuntimeDryRunOpportunityContext({
      ...validContext(),
      raw_assistant_text: "assistant raw reply",
    });

    expect(transcript.ok).toBe(false);
    expect(transcript.errors.map((item) => item.code)).toContain("E_FORBIDDEN_FIELD_PRESENT");
    expect(assistant.ok).toBe(false);
    expect(assistant.errors.map((item) => item.code)).toContain("E_FORBIDDEN_FIELD_PRESENT");
  });

  it("rejects audio payloads, OPC paths, prompt_wav, and reference audio", () => {
    for (const bad of [
      { audio_bytes: new Uint8Array([1, 2, 3]) },
      { local_audio_path: unsafeOpcPath() },
      { prompt_wav: "seed.wav" },
      { reference_audio: "reference.wav" },
    ]) {
      const validation = validateMicroResponseRuntimeDryRunOpportunityContext({
        ...validContext(),
        ...bad,
      });

      expect(validation.ok).toBe(false);
    }
  });

  it("rejects playback/client/runtime side-effect claims", () => {
    for (const bad of [
      { runtime_effect: true },
      { playback_started: true },
      { client_event_emitted: true },
      { scheduler_called: true },
      { provider_called: true },
      { metrics_written: true },
      { debug_snapshot_attached: true },
    ]) {
      const validation = validateMicroResponseRuntimeDryRunOpportunityContext({
        ...validContext(),
        ...bad,
      });

      expect(validation.ok).toBe(false);
    }
  });

  it("validates unsafe input before opportunity construction", () => {
    const validation = validateMicroResponseRuntimeDryRunOpportunityInput({
      ...safeInput(),
      provider_raw_request: { text: "raw text" },
    });

    expect(validation.ok).toBe(false);
    expect(validation.errors.map((item) => item.code)).toContain("E_FORBIDDEN_FIELD_PRESENT");
  });

  it("contains no scheduler/provider/mixer/no-self-trigger/metrics/debug/audio/network/OPC behavior", () => {
    const source = readFileSync("src/voice/microResponseRuntimeDryRunOpportunity.ts", "utf8");

    expect(source).not.toMatch(/from "\.\/microResponseDryRunScheduler|evaluateMicroResponseDryRunSchedule/);
    expect(source).not.toMatch(/MicroResponseProvider|createMicroResponseProvider|microResponseProvider/);
    expect(source).not.toMatch(/evaluateMicroResponseMixPolicy|microResponseMixerPolicy/);
    expect(source).not.toMatch(/evaluateNoSelfTriggerPolicy|noSelfTriggerPolicy/);
    expect(source).not.toMatch(/recordExistingMicroResponseDryRunTraceForSession|recordMicroResponseTraceSummaryForSession/);
    expect(source).not.toMatch(/createMicroResponseRuntimeMetricsLifecycle|microResponseRuntimeMetricsInstrumentation/);
    expect(source).not.toMatch(/debug_snapshot|debugSnapshot|diagnostics/);
    expect(source).not.toMatch(/from "node:fs"|readFile|writeFile|fetch\(|new Audio|Audio\(|streamSpeak|synthesize|CosyVoiceTtsProvider|111\.47\.157\.18|8891|8897/);
    expect(source).not.toContain(unsafeOpcPath().slice(0, "/data/joi-voice-lab".length));
  });
});
