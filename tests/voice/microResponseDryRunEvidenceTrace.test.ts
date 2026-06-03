import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { createMicroResponseProviderFromRegistryObject } from "../../src/voice/microResponseProvider.js";
import type { MicroResponseDecision } from "../../src/voice/microResponseProvider.js";
import {
  evaluateMicroResponseDryRunSchedule,
} from "../../src/voice/microResponseDryRunScheduler.js";
import type {
  MicroResponseDryRunScheduleContext,
  MicroResponseDryRunScheduleDecision,
} from "../../src/voice/microResponseDryRunScheduler.js";
import {
  buildMicroResponseDryRunEvidenceTrace,
  redactMicroResponseDryRunTrace,
  summarizeMicroResponseDryRunTrace,
  validateMicroResponseDryRunEvidenceTrace,
} from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import type {
  MicroResponseDryRunEvidenceTrace,
  MicroResponseDryRunTraceStepKind,
} from "../../src/voice/microResponseDryRunEvidenceTrace.js";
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

function baseContext(overrides: Partial<MicroResponseDryRunScheduleContext> = {}): MicroResponseDryRunScheduleContext {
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

function decisionFor(overrides: Partial<MicroResponseDryRunScheduleContext> = {}): MicroResponseDryRunScheduleDecision {
  return evaluateMicroResponseDryRunSchedule(baseContext(overrides));
}

function traceFor(overrides: Partial<MicroResponseDryRunScheduleContext> = {}): MicroResponseDryRunEvidenceTrace {
  const context = baseContext(overrides);
  return buildMicroResponseDryRunEvidenceTrace(evaluateMicroResponseDryRunSchedule(context), context);
}

function stepKinds(trace: MicroResponseDryRunEvidenceTrace): readonly MicroResponseDryRunTraceStepKind[] {
  return trace.steps.map((step) => step.step_kind);
}

function expectValidSafeTrace(trace: MicroResponseDryRunEvidenceTrace) {
  const validation = validateMicroResponseDryRunEvidenceTrace(trace);
  expect(validation).toMatchObject({ ok: true, errors: [] });
  expect(trace.runtime_effect).toBe(false);
  expect(trace.playback_started).toBe(false);
  expect(trace.client_event_emitted).toBe(false);
  expect(trace.outcome.runtime_effect).toBe(false);
  expect(trace.outcome.playback_started).toBe(false);
  expect(trace.outcome.client_event_emitted).toBe(false);
  expect(JSON.stringify(trace)).not.toContain("/data/joi-voice-lab/");
  expect(JSON.stringify(trace)).not.toContain("audio_base64");
  expect(JSON.stringify(trace)).not.toContain("raw_audio");
  expect(JSON.stringify(trace)).not.toContain("audio_bytes");
}

describe("microResponseDryRunEvidenceTrace", () => {
  it("builds a complete would_allow trace from the full internal registry/provider/mixer/no-self/scheduler chain", () => {
    const context = baseContext({ requested_category: "acknowledgement" });
    const decision = evaluateMicroResponseDryRunSchedule(context);
    const trace = buildMicroResponseDryRunEvidenceTrace(decision, context);

    expect(decision.final_action).toBe("would_allow");
    expect(trace.outcome.final_action).toBe("would_allow");
    expect(trace.outcome.selected_asset_id).toBe("08c_r2_ack_zh_soft_001.wav");
    expect(trace.outcome.selected_text_label).toBe("嗯。");
    expect(stepKinds(trace)).toEqual([
      "opportunity_detected",
      "provider_candidate_selected",
      "mixer_allowed",
      "no_self_trigger_allowed",
      "final_would_allow",
    ]);
    expectValidSafeTrace(trace);
  });

  it("builds a would_suppress trace when mixer suppresses user-speaking context", () => {
    const trace = traceFor({ user_speaking: true });

    expect(trace.outcome.final_action).toBe("would_suppress");
    expect(trace.outcome.reason).toBe("user_speaking_suppressed");
    expect(stepKinds(trace)).toContain("mixer_suppressed");
    expect(stepKinds(trace)).toContain("final_would_suppress");
    expectValidSafeTrace(trace);
  });

  it("builds a would_delay trace when Main Voice is active", () => {
    const trace = traceFor({ main_voice_state: "playing", playback_active: true });

    expect(trace.outcome.final_action).toBe("would_delay");
    expect(trace.outcome.reason).toBe("main_voice_active_delayed");
    expect(stepKinds(trace)).toContain("mixer_delayed");
    expect(stepKinds(trace)).toContain("final_would_delay");
    expectValidSafeTrace(trace);
  });

  it("builds a blocked_by_gate trace for no opportunity", () => {
    const trace = traceFor({ opportunity_detected: false });

    expect(trace.outcome.final_action).toBe("blocked_by_gate");
    expect(trace.outcome.reason).toBe("no_opportunity");
    expect(stepKinds(trace)).toEqual([
      "opportunity_blocked",
      "provider_skipped",
      "mixer_skipped",
      "no_self_trigger_skipped",
      "final_blocked_by_gate",
    ]);
    expectValidSafeTrace(trace);
  });

  it("builds a no_candidate trace when provider cannot select a candidate", () => {
    const trace = traceFor({ requested_category: "missing_category" });

    expect(trace.outcome.final_action).toBe("no_candidate");
    expect(trace.outcome.reason).toBe("provider_no_candidate");
    expect(stepKinds(trace)).toContain("provider_no_candidate");
    expect(stepKinds(trace)).toContain("final_no_candidate");
    expectValidSafeTrace(trace);
  });

  it("captures no-self-trigger suppression as evidence without changing the scheduler final action", () => {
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
    const context = baseContext({
      requested_category: "presence",
      provider_decision: selected,
      micro_response_provider: null,
      recent_output_trace: recentOutput,
      candidate_input_event: input,
    });
    const decision = evaluateMicroResponseDryRunSchedule(context);
    const trace = buildMicroResponseDryRunEvidenceTrace(decision, context);

    expect(decision.final_action).toBe("would_suppress");
    expect(trace.outcome.final_action).toBe(decision.final_action);
    expect(trace.outcome.reason).toBe(decision.reason);
    expect(stepKinds(trace)).toContain("no_self_trigger_suppressed");
    expectValidSafeTrace(trace);
  });

  it("summarizes traces for Debug Console / MTR without sensitive long text", () => {
    const trace = traceFor({ main_voice_state: "playing", playback_active: true });
    const summary = summarizeMicroResponseDryRunTrace(trace);

    expect(summary).toMatchObject({
      final_action: "would_delay",
      main_blocking_reason: "main_voice_active_delayed",
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      redacted: true,
    });
    expect(summary.key_telemetry_labels.length).toBeGreaterThan(0);
    expect(JSON.stringify(summary)).not.toContain("这是一段");
  });

  it("redacts long text, audio payload fields, and OPC-local paths", () => {
    const trace = traceFor();
    const unsafeTrace = {
      ...trace,
      context_summary: {
        ...trace.context_summary,
        raw_user_text: "这是一段很长很长的用户输入，里面可能包含隐私内容，不能进入 evidence trace 的明文字段。",
        local_audio_path: "/data/joi-voice-lab/assets/micro-response/unsafe.wav",
        audio_base64: "abc123",
      },
      steps: trace.steps.map((step, index) =>
        index === 0
          ? {
              ...step,
              input_summary: {
                ...step.input_summary,
                prompt_text: "这也是一段可能敏感的长提示文本，redactor 应该摘要化。",
                raw_audio: "bytes",
              },
            }
          : step,
      ),
    } as MicroResponseDryRunEvidenceTrace;

    const redacted = redactMicroResponseDryRunTrace(unsafeTrace);
    const serialized = JSON.stringify(redacted);

    expect(serialized).not.toContain("这是一段很长很长");
    expect(serialized).not.toContain('\"audio_base64\":');
    expect(serialized).not.toContain('\"raw_audio\":');
    expect(serialized).not.toContain("/data/joi-voice-lab/");
    expect(redacted.redaction.removed_fields).toEqual(expect.arrayContaining(["audio_base64", "local_audio_path", "raw_audio"]));
    expect(redacted.redaction.audio_payload_omitted).toBe(true);
    expect(redacted.redaction.opc_local_paths_omitted).toBe(true);
  });

  it("validation detects missing final action step", () => {
    const trace = traceFor();
    const invalid = { ...trace, steps: trace.steps.filter((step) => !step.step_kind.startsWith("final_")) };

    const result = validateMicroResponseDryRunEvidenceTrace(invalid);

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("E_FINAL_STEP_MISSING");
  });

  it("validation detects runtime_effect=true", () => {
    const result = validateMicroResponseDryRunEvidenceTrace({ ...traceFor(), runtime_effect: true });

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("E_RUNTIME_EFFECT_NOT_FALSE");
  });

  it("validation detects playback_started=true", () => {
    const result = validateMicroResponseDryRunEvidenceTrace({ ...traceFor(), playback_started: true });

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("E_PLAYBACK_STARTED_NOT_FALSE");
  });

  it("validation detects client_event_emitted=true", () => {
    const result = validateMicroResponseDryRunEvidenceTrace({ ...traceFor(), client_event_emitted: true });

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("E_CLIENT_EVENT_EMITTED_NOT_FALSE");
  });

  it("validation detects duplicate step ids", () => {
    const trace = traceFor();
    const invalid = { ...trace, steps: [trace.steps[0], trace.steps[0], ...trace.steps.slice(1)] };

    const result = validateMicroResponseDryRunEvidenceTrace(invalid);

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("E_DUPLICATE_STEP_ID");
  });

  it("validation detects audio payload fields and OPC-local paths", () => {
    const trace = traceFor();
    const invalid = {
      ...trace,
      steps: [
        {
          ...trace.steps[0],
          output_summary: {
            ...trace.steps[0].output_summary,
            audio_bytes: "not allowed",
            local_audio_path: "/data/joi-voice-lab/assets/micro-response/unsafe.wav",
          },
        },
        ...trace.steps.slice(1),
      ],
    };

    const result = validateMicroResponseDryRunEvidenceTrace(invalid);

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("E_AUDIO_PAYLOAD_FIELD_PRESENT");
    expect(result.errors.map((error) => error.code)).toContain("E_LOCAL_AUDIO_PATH_FIELD_PRESENT");
    expect(result.errors.map((error) => error.code)).toContain("E_OPC_LOCAL_PATH_PRESENT");
  });

  it("does not read audio paths from the live registry decision", () => {
    const decision = decisionFor();
    expect(decision.provider_decision?.local_audio_path).toContain("/data/joi-voice-lab/");

    const trace = buildMicroResponseDryRunEvidenceTrace(decision, baseContext());

    expect(JSON.stringify(trace)).not.toContain(decision.provider_decision?.local_audio_path ?? "missing");
    expect(validateMicroResponseDryRunEvidenceTrace(trace).ok).toBe(true);
  });

  it("does not introduce runtime integration, endpoints, schema, provider-interface, or audio access", () => {
    const source = readFileSync(resolve(process.cwd(), "src/voice/microResponseDryRunEvidenceTrace.ts"), "utf8");
    expect(source).not.toMatch(/from "node:fs"|readFile|writeFile|fetch\(|synthesize|streamSpeak|8891|8897|CosyVoiceTtsProvider/);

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
      const contractSource = readFileSync(absolute, "utf8");
      expect(contractSource).not.toContain("MicroResponseDryRunEvidence");
      expect(contractSource).not.toContain("/api/micro-response");
      expect(contractSource).not.toContain("micro_response.dry_run");
    }
  });
});
