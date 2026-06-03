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
  summarizeMicroResponseDryRunTrace,
} from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import type { MicroResponseDryRunEvidenceTrace } from "../../src/voice/microResponseDryRunEvidenceTrace.js";
import {
  createMicroResponseTraceMetricsCollector,
  formatMicroResponseTraceMetricsForDebug,
  recordMicroResponseDryRunTrace,
  resetMicroResponseTraceMetricsCollector,
  summarizeMicroResponseDryRunMetrics,
  validateMicroResponseTraceMetricsSnapshot,
} from "../../src/voice/microResponseTraceMetricsCollector.js";
import type { MicroResponseTraceMetricsSummary } from "../../src/voice/microResponseTraceMetricsCollector.js";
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

function decisionFor(overrides: Partial<MicroResponseDryRunScheduleContext> = {}): MicroResponseDryRunScheduleDecision {
  return evaluateMicroResponseDryRunSchedule(baseContext(overrides));
}

function traceFor(overrides: Partial<MicroResponseDryRunScheduleContext> = {}): MicroResponseDryRunEvidenceTrace {
  const context = baseContext(overrides);
  return buildMicroResponseDryRunEvidenceTrace(evaluateMicroResponseDryRunSchedule(context), context);
}

function noSelfSuppressedTrace(): MicroResponseDryRunEvidenceTrace {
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
  return buildMicroResponseDryRunEvidenceTrace(evaluateMicroResponseDryRunSchedule(context), context);
}

function expectNoRuntimeClientAudio(summary: MicroResponseTraceMetricsSummary) {
  expect(summary.dry_run_only).toBe(true);
  expect(summary.runtime_effect).toBe(false);
  expect(summary.playback_started).toBe(false);
  expect(summary.client_event_emitted).toBe(false);
  expect(summary.counters.runtime_effect_count).toBe(0);
  expect(summary.counters.playback_started_count).toBe(0);
  expect(summary.counters.client_event_emitted_count).toBe(0);
}

describe("microResponseTraceMetricsCollector", () => {
  it("counts a single would_allow trace", () => {
    const collector = createMicroResponseTraceMetricsCollector();
    const summary = recordMicroResponseDryRunTrace(collector, traceFor());

    expect(summary.counters.dry_run_total).toBe(1);
    expect(summary.counters.would_allow_count).toBe(1);
    expect(summary.final_action_breakdown.would_allow).toBe(1);
    expect(summary.reason_breakdown.dry_run_allowed).toBe(1);
    expect(summary.selected_category_breakdown.acknowledgement).toBe(1);
    expect(summary.selected_asset_id_breakdown["08c_r2_ack_zh_soft_001.wav"]).toBe(1);
    expect(summary.telemetry_label_breakdown["runtime_effect:false"]).toBeGreaterThan(0);
    expectNoRuntimeClientAudio(summary);
  });

  it("counts a single would_suppress trace", () => {
    const summary = recordMicroResponseDryRunTrace(traceFor({ user_speaking: true }));

    expect(summary.counters.would_suppress_count).toBe(1);
    expect(summary.counters.suppress_by_user_speaking_count).toBe(1);
    expect(summary.counters.mixer_suppressed_count).toBe(1);
    expect(summary.suppression_reason_breakdown.user_speaking_suppressed).toBe(1);
    expectNoRuntimeClientAudio(summary);
  });

  it("counts a single would_delay trace", () => {
    const summary = recordMicroResponseDryRunTrace(traceFor({ main_voice_state: "playing", playback_active: true }));

    expect(summary.counters.would_delay_count).toBe(1);
    expect(summary.counters.suppress_by_main_voice_active_count).toBe(1);
    expect(summary.reason_breakdown.main_voice_active_delayed).toBe(1);
    expectNoRuntimeClientAudio(summary);
  });

  it("counts a blocked_by_gate trace", () => {
    const summary = recordMicroResponseDryRunTrace(traceFor({ opportunity_detected: false }));

    expect(summary.counters.blocked_by_gate_count).toBe(1);
    expect(summary.reason_breakdown.no_opportunity).toBe(1);
    expectNoRuntimeClientAudio(summary);
  });

  it("counts a no_candidate trace and provider_no_candidate", () => {
    const summary = recordMicroResponseDryRunTrace(traceFor({ requested_category: "missing_category" }));

    expect(summary.counters.no_candidate_count).toBe(1);
    expect(summary.counters.provider_no_candidate_count).toBe(1);
    expect(summary.reason_breakdown.provider_no_candidate).toBe(1);
    expectNoRuntimeClientAudio(summary);
  });

  it("aggregates multiple traces and reason / telemetry / selected-category breakdowns", () => {
    const collector = createMicroResponseTraceMetricsCollector();
    recordMicroResponseDryRunTrace(collector, traceFor());
    recordMicroResponseDryRunTrace(collector, traceFor({ user_speaking: true }));
    recordMicroResponseDryRunTrace(collector, traceFor({ main_voice_state: "playing", playback_active: true }));
    recordMicroResponseDryRunTrace(collector, traceFor({ opportunity_detected: false }));
    const summary = recordMicroResponseDryRunTrace(collector, traceFor({ requested_category: "missing_category" }));

    expect(summary.counters).toMatchObject({
      dry_run_total: 5,
      would_allow_count: 1,
      would_suppress_count: 1,
      would_delay_count: 1,
      blocked_by_gate_count: 1,
      no_candidate_count: 1,
    });
    expect(summary.final_action_breakdown).toMatchObject({
      would_allow: 1,
      would_suppress: 1,
      would_delay: 1,
      blocked_by_gate: 1,
      no_candidate: 1,
    });
    expect(summary.reason_breakdown.dry_run_allowed).toBe(1);
    expect(summary.reason_breakdown.user_speaking_suppressed).toBe(1);
    expect(summary.telemetry_label_breakdown["internal_evidence_only"]).toBe(5);
    expect(summary.selected_category_breakdown.acknowledgement).toBe(3);
    expect(summary.selected_asset_id_breakdown["08c_r2_ack_zh_soft_001.wav"]).toBe(3);
    expectNoRuntimeClientAudio(summary);
  });

  it("counts high self-echo, high VAD, caution, and no-self-trigger suppression reasons", () => {
    const collector = createMicroResponseTraceMetricsCollector();
    recordMicroResponseDryRunTrace(
      collector,
      buildMicroResponseDryRunEvidenceTrace(
        evaluateMicroResponseDryRunSchedule(baseContext({
          provider_decision: withDecisionRisk(selectedDecision(), { self_echo_risk: "high" }),
          micro_response_provider: null,
        })),
        baseContext(),
      ),
    );
    recordMicroResponseDryRunTrace(
      collector,
      buildMicroResponseDryRunEvidenceTrace(
        evaluateMicroResponseDryRunSchedule(baseContext({
          provider_decision: withDecisionRisk(selectedDecision(), { vad_risk: "high" }),
          micro_response_provider: null,
        })),
        baseContext(),
      ),
    );
    recordMicroResponseDryRunTrace(
      collector,
      buildMicroResponseDryRunEvidenceTrace(
        evaluateMicroResponseDryRunSchedule(baseContext({
          provider_decision: withDecisionRisk(selectedDecision(), { caution: true }),
          micro_response_provider: null,
        })),
        baseContext(),
      ),
    );
    const summary = recordMicroResponseDryRunTrace(collector, noSelfSuppressedTrace());

    expect(summary.counters.suppress_by_self_echo_risk_count).toBeGreaterThanOrEqual(2);
    expect(summary.counters.suppress_by_vad_risk_count).toBe(1);
    expect(summary.counters.caution_asset_suppressed_count).toBe(1);
    expect(summary.counters.no_self_trigger_suppressed_count).toBe(1);
    expect(summary.reason_breakdown.high_self_echo_risk).toBe(1);
    expect(summary.reason_breakdown.high_vad_risk).toBe(1);
    expect(summary.reason_breakdown.caution_asset_blocked).toBe(1);
    expect(summary.reason_breakdown.no_self_trigger_suppressed).toBe(1);
  });

  it("counts validation error traces", () => {
    const trace = traceFor();
    const invalid = { ...trace, steps: trace.steps.filter((step) => !step.step_kind.startsWith("final_")) };

    const summary = recordMicroResponseDryRunTrace(invalid as MicroResponseDryRunEvidenceTrace);

    expect(summary.counters.trace_validation_error_count).toBe(1);
    expect(summary.validation.ok).toBe(false);
    expect(summary.validation.errors.map((error) => error.code)).toContain("E_FINAL_STEP_MISSING");
  });

  it("validator detects runtime_effect=true", () => {
    const invalid = { ...traceFor(), runtime_effect: true, outcome: { ...traceFor().outcome, runtime_effect: true } };
    const summary = recordMicroResponseDryRunTrace(invalid as unknown as MicroResponseDryRunEvidenceTrace);
    const validation = validateMicroResponseTraceMetricsSnapshot(summary);

    expect(summary.counters.runtime_effect_count).toBe(1);
    expect(validation.ok).toBe(false);
    expect(validation.errors.map((error) => error.code)).toContain("E_RUNTIME_SIDE_EFFECT_COUNTER_NOT_ZERO");
  });

  it("validator detects playback_started=true", () => {
    const trace = traceFor();
    const summary = recordMicroResponseDryRunTrace({
      ...trace,
      playback_started: true,
      outcome: { ...trace.outcome, playback_started: true },
    } as unknown as MicroResponseDryRunEvidenceTrace);

    expect(summary.counters.playback_started_count).toBe(1);
    expect(validateMicroResponseTraceMetricsSnapshot(summary).ok).toBe(false);
  });

  it("validator detects client_event_emitted=true", () => {
    const trace = traceFor();
    const summary = recordMicroResponseDryRunTrace({
      ...trace,
      client_event_emitted: true,
      outcome: { ...trace.outcome, client_event_emitted: true },
    } as unknown as MicroResponseDryRunEvidenceTrace);

    expect(summary.counters.client_event_emitted_count).toBe(1);
    expect(validateMicroResponseTraceMetricsSnapshot(summary).ok).toBe(false);
  });

  it("debug formatter is safe for read-only future console display", () => {
    const trace = traceFor();
    const unsafeTrace = {
      ...trace,
      context_summary: {
        ...trace.context_summary,
        raw_user_text: "这是一段很长很长的用户输入，不能出现在 metrics debug summary。",
        local_audio_path: "/data/joi-voice-lab/assets/micro-response/unsafe.wav",
        audio_base64: "abc123",
      },
      steps: trace.steps.map((step, index) =>
        index === 0
          ? {
              ...step,
              input_summary: {
                ...step.input_summary,
                raw_transcript: "这是一段 raw transcript。",
                raw_audio: "bytes",
              },
            }
          : step,
      ),
    } as unknown as MicroResponseDryRunEvidenceTrace;
    const metrics = recordMicroResponseDryRunTrace(unsafeTrace);
    const debug = formatMicroResponseTraceMetricsForDebug(metrics);
    const serialized = JSON.stringify(debug);

    expect(debug.dry_run_only).toBe(true);
    expect(debug.runtime_effect).toBe(false);
    expect(debug.playback_started).toBe(false);
    expect(debug.client_event_emitted).toBe(false);
    expect(serialized).not.toContain("raw_transcript");
    expect(serialized).not.toContain("raw_audio");
    expect(serialized).not.toContain("audio_base64");
    expect(serialized).not.toContain("/data/joi-voice-lab/");
    expect(serialized).not.toContain("已经播放");
  });

  it("reset collector clears counts", () => {
    const collector = createMicroResponseTraceMetricsCollector();
    recordMicroResponseDryRunTrace(collector, traceFor());

    const reset = resetMicroResponseTraceMetricsCollector(collector);

    expect(collector.records).toHaveLength(0);
    expect(reset.counters.dry_run_total).toBe(0);
    expect(reset.final_action_breakdown).toEqual({});
    expect(validateMicroResponseTraceMetricsSnapshot(reset).ok).toBe(true);
  });

  it("empty collector summary is valid", () => {
    const collector = createMicroResponseTraceMetricsCollector();
    const summary = summarizeMicroResponseDryRunMetrics(collector);

    expect(summary.counters.dry_run_total).toBe(0);
    expect(summary.trace_count).toBe(0);
    expect(validateMicroResponseTraceMetricsSnapshot(summary).ok).toBe(true);
    expectNoRuntimeClientAudio(summary);
  });

  it("runs the live registry -> provider -> mixer -> no-self-trigger -> scheduler -> evidence trace -> metrics chain", () => {
    const context = baseContext({ requested_category: "acknowledgement" });
    const decision = evaluateMicroResponseDryRunSchedule(context);
    const trace = buildMicroResponseDryRunEvidenceTrace(decision, context);
    const collector = createMicroResponseTraceMetricsCollector();
    const metrics = recordMicroResponseDryRunTrace(collector, trace);
    const debug = formatMicroResponseTraceMetricsForDebug(metrics);

    expect(decision.final_action).toBe("would_allow");
    expect(trace.outcome.final_action).toBe("would_allow");
    expect(metrics.counters.dry_run_total).toBe(1);
    expect(metrics.counters.would_allow_count).toBe(1);
    expect(metrics.selected_category_breakdown.acknowledgement).toBe(1);
    expect(debug.dry_run_only).toBe(true);
    expect(debug.counters.runtime_effect_count).toBe(0);
    expect(debug.counters.playback_started_count).toBe(0);
    expect(debug.counters.client_event_emitted_count).toBe(0);
    expect(JSON.stringify(debug)).not.toContain(decision.provider_decision?.local_audio_path ?? "missing");
  });

  it("does not access audio, OPC, endpoint, schema, or provider-interface surfaces", () => {
    const decision = decisionFor();
    expect(decision.provider_decision?.local_audio_path).toContain("/data/joi-voice-lab/");

    const source = readFileSync(resolve(process.cwd(), "src/voice/microResponseTraceMetricsCollector.ts"), "utf8");
    expect(source).not.toMatch(/from "node:fs"|readFile|writeFile|fetch\(|streamSpeak|synthesize|CosyVoiceTtsProvider|111\\.47\\.157\\.18|8891|8897/);
    expect(source).not.toContain("/data/joi-voice-lab/");

    const contractFiles = [
      "src/providers/interfaces.ts",
      "src/types.ts",
      "src/websocket/protocol.ts",
      "src/websocket/server.ts",
      "src/providers/cosyVoiceTtsProvider.ts",
      "public/debug.html",
    ];
    for (const file of contractFiles) {
      const absolute = resolve(process.cwd(), file);
      if (!existsSync(absolute)) {
        continue;
      }
      const contractSource = readFileSync(absolute, "utf8");
      expect(contractSource).not.toContain("MicroResponseTraceMetricsCollector");
      expect(contractSource).not.toContain("micro_response_trace_metrics");
      expect(contractSource).not.toContain("/api/micro-response");
    }
  });
});
