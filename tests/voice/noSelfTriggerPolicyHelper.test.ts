/**
 * Tests for the DEC-117 / Doc 144 no-self-trigger policy helper (roadmap S5,
 * `WP-VOICE-S5-AEC-NO-SELF-TRIGGER-HELPER-DEC-AND-IMPLEMENT`).
 * Proves the five-value playback-window-overlap decisions AND the pure / inert /
 * metadata-only invariants (no audio processing, no runtime enable, never drops input).
 */
import { describe, it, expect } from "vitest";
import {
  NO_SELF_TRIGGER_HELPER_VERSION,
  evaluateNoSelfTriggerWindow,
  type NoSelfTriggerHelperInput,
  type SelfAudioPlaybackWindow,
  type NoSelfTriggerInputSegment,
} from "../../src/voice/noSelfTriggerPolicyHelper.js";

function input(o: Partial<NoSelfTriggerInputSegment> = {}): NoSelfTriggerInputSegment {
  return {
    kind: o.kind ?? "asr_partial",
    start_ms: o.start_ms ?? 1000,
    end_ms: o.end_ms,
    request_id: o.request_id,
    turn_id: o.turn_id,
  };
}

function win(o: Partial<SelfAudioPlaybackWindow> = {}): SelfAudioPlaybackWindow {
  return {
    channel: o.channel ?? "main_voice",
    source_kind: o.source_kind ?? "tts",
    request_id: o.request_id,
    turn_id: o.turn_id,
    asset_id: o.asset_id,
    start_ms: o.start_ms ?? 900,
    end_ms: o.end_ms === undefined ? 1500 : o.end_ms,
  };
}

function evalWin(o: Partial<NoSelfTriggerHelperInput>): ReturnType<typeof evaluateNoSelfTriggerWindow> {
  return evaluateNoSelfTriggerWindow({
    input: o.input ?? input(),
    playback_windows: o.playback_windows ?? [],
    safety_margins: o.safety_margins,
    runtime_playback_enabled: o.runtime_playback_enabled,
    aec_trusted: o.aec_trusted,
  });
}

describe("noSelfTriggerPolicyHelper", () => {
  // ── inert default: runtime playback off ──────────────────────────────
  it("returns blocked_runtime_playback by default (playback not enabled)", () => {
    const d = evalWin({ input: input({ start_ms: 1000 }), playback_windows: [win()] });
    expect(d.decision).toBe("blocked_runtime_playback");
    expect(d.reason).toBe("runtime_playback_not_enabled");
    expect(d.runtime_enabled_remains_false).toBe(true);
    expect(d.processes_audio).toBe(false);
    expect(d.should_drop_input).toBe(false);
  });

  it("blocked_runtime_playback even when input overlaps a window", () => {
    const d = evalWin({
      input: input({ start_ms: 1000 }),
      playback_windows: [win({ start_ms: 900, end_ms: 1500 })],
      runtime_playback_enabled: false,
    });
    expect(d.decision).toBe("blocked_runtime_playback");
  });

  // ── uncertain: missing/invalid metadata ──────────────────────────────
  it("returns uncertain when the input timestamp is missing/invalid", () => {
    const d = evalWin({
      input: { kind: "vad", start_ms: Number.NaN },
      playback_windows: [win()],
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("uncertain");
    expect(d.reason).toBe("insufficient_input_metadata");
  });

  it("returns uncertain when all supplied windows have invalid metadata", () => {
    const d = evalWin({
      input: input({ start_ms: 1000 }),
      playback_windows: [{ channel: "main_voice", source_kind: "tts", start_ms: Number.NaN, end_ms: 1500 }],
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("uncertain");
    expect(d.reason).toBe("insufficient_window_metadata");
  });

  // ── allow ────────────────────────────────────────────────────────────
  it("allows when no playback windows exist (playback enabled)", () => {
    const d = evalWin({ input: input({ start_ms: 1000 }), playback_windows: [], runtime_playback_enabled: true });
    expect(d.decision).toBe("allow");
    expect(d.reason).toBe("no_overlapping_self_audio_window");
    expect(d.matched_window).toBeNull();
  });

  it("allows when the input is fully outside every window (+margins)", () => {
    const d = evalWin({
      input: input({ start_ms: 5000, end_ms: 5100 }),
      playback_windows: [win({ start_ms: 900, end_ms: 1500 })],
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("allow");
    expect(d.reason).toBe("no_overlapping_self_audio_window");
  });

  it("allows on overlap when a trusted AEC is available", () => {
    const d = evalWin({
      input: input({ start_ms: 1000 }),
      playback_windows: [win({ start_ms: 900, end_ms: 1500 })],
      runtime_playback_enabled: true,
      aec_trusted: true,
    });
    expect(d.decision).toBe("allow");
    expect(d.reason).toBe("overlap_but_aec_trusted");
    expect(d.matched_window).not.toBeNull();
  });

  // ── suppress_self_audio_window ───────────────────────────────────────
  it("suppresses when the input is within an active (open) window", () => {
    const d = evalWin({
      input: input({ start_ms: 1200 }),
      playback_windows: [win({ start_ms: 900, end_ms: null })],
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("suppress_self_audio_window");
    expect(d.reason).toBe("input_within_active_self_audio_window");
    expect(d.matched_window?.end_ms).toBeNull();
  });

  it("suppresses when the input is within a closed window", () => {
    const d = evalWin({
      input: input({ start_ms: 1100, end_ms: 1200 }),
      playback_windows: [win({ start_ms: 900, end_ms: 1500 })],
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("suppress_self_audio_window");
    expect(d.reason).toBe("input_within_closed_self_audio_window");
  });

  it("suppresses (highest priority) when the input shares the window request/turn id", () => {
    const d = evalWin({
      input: input({ start_ms: 1200, request_id: "req-7" }),
      playback_windows: [win({ start_ms: 900, end_ms: 1500, request_id: "req-7" })],
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("suppress_self_audio_window");
    expect(d.reason).toBe("same_request_or_turn_as_active_playback");
  });

  // ── requires_aec ─────────────────────────────────────────────────────
  it("requires_aec when overlap is only in the post-roll guard band", () => {
    const d = evalWin({
      input: input({ start_ms: 1600, end_ms: 1650 }), // after core end 1500, inside +200 post-roll
      playback_windows: [win({ start_ms: 900, end_ms: 1500 })],
      safety_margins: { post_roll_ms: 200 },
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("requires_aec");
    expect(d.reason).toBe("margin_band_overlap_requires_aec");
    expect(d.matched_window?.overlaps_core).toBe(false);
  });

  it("requires_aec when overlap is only in the pre-roll guard band", () => {
    const d = evalWin({
      input: input({ start_ms: 800, end_ms: 850 }), // before core start 900, inside -100 pre-roll
      playback_windows: [win({ start_ms: 900, end_ms: 1500 })],
      safety_margins: { pre_roll_ms: 150 },
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("requires_aec");
    expect(d.reason).toBe("margin_band_overlap_requires_aec");
  });

  // ── deterministic window selection ───────────────────────────────────
  it("prefers a core-overlapping window over a guard-band-only window", () => {
    const d = evalWin({
      input: input({ start_ms: 1450, end_ms: 1480 }), // core of win B, guard-band only of win A
      playback_windows: [
        win({ channel: "micro_response", source_kind: "mr", start_ms: 1600, end_ms: 1800 }), // guard via pre-roll only
        win({ channel: "main_voice", source_kind: "tts", start_ms: 900, end_ms: 1500 }), // core overlap
      ],
      safety_margins: { pre_roll_ms: 200 },
      runtime_playback_enabled: true,
    });
    expect(d.decision).toBe("suppress_self_audio_window");
    expect(d.matched_window?.channel).toBe("main_voice");
    expect(d.matched_window?.overlaps_core).toBe(true);
  });

  // ── invariants ───────────────────────────────────────────────────────
  it("every decision is inert and never drops input", () => {
    const cases: NoSelfTriggerHelperInput[] = [
      { input: input(), playback_windows: [win()] },
      { input: input({ start_ms: 1200 }), playback_windows: [win({ end_ms: null })], runtime_playback_enabled: true },
      { input: input({ start_ms: 5000 }), playback_windows: [win()], runtime_playback_enabled: true },
      { input: { kind: "vad", start_ms: Number.NaN }, playback_windows: [], runtime_playback_enabled: true },
    ];
    for (const c of cases) {
      const d = evaluateNoSelfTriggerWindow(c);
      expect(d.should_drop_input).toBe(false);
      expect(d.runtime_enabled_remains_false).toBe(true);
      expect(d.processes_audio).toBe(false);
      expect(d.side_effect).toBe("none");
      expect(d.telemetry_labels).toContain(NO_SELF_TRIGGER_HELPER_VERSION);
      expect(d.telemetry_labels).toContain("no_audio_processing");
    }
  });

  it("is a pure function: does not mutate its input arguments", () => {
    const w = win({ start_ms: 900, end_ms: 1500 });
    const args: NoSelfTriggerHelperInput = {
      input: input({ start_ms: 1200 }),
      playback_windows: [w],
      runtime_playback_enabled: true,
    };
    const snapshot = JSON.stringify(args);
    evaluateNoSelfTriggerWindow(args);
    evaluateNoSelfTriggerWindow(args);
    expect(JSON.stringify(args)).toBe(snapshot);
  });

  it("is deterministic across repeated calls", () => {
    const args: NoSelfTriggerHelperInput = {
      input: input({ start_ms: 1200 }),
      playback_windows: [win({ start_ms: 900, end_ms: 1500 })],
      runtime_playback_enabled: true,
    };
    const a = evaluateNoSelfTriggerWindow(args);
    const b = evaluateNoSelfTriggerWindow(args);
    expect(a).toEqual(b);
  });
});
