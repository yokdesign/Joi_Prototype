import { describe, expect, it } from "vitest";

import {
  REALTIME_LATENCY_MARKERS,
  REALTIME_LATENCY_REPORT_VERSION,
  REALTIME_PLAYBACK_END_REASONS,
  type RealtimeLatencyMark,
  deriveRealtimeLatencyReport,
  deriveRealtimeLatencyReportByCycle,
  isRealtimePlaybackEndReason,
  marksForCycle,
  realtimeLatencyMarksAreMonotonic,
  summariseLatencySamples,
} from "../../src/voice/realtimeLatencyReport";

function mark(name: string, t: number): RealtimeLatencyMark {
  return { name, t, wall: 1_000 + t };
}

describe("realtimeLatencyReport (Sub-WP 2 dev-only latency derivation)", () => {
  it("exposes a stable version and the full marker set", () => {
    expect(REALTIME_LATENCY_REPORT_VERSION).toBe("realtime-latency-report-v1");
    expect(REALTIME_LATENCY_MARKERS).toContain("owner_mic_start");
    expect(REALTIME_LATENCY_MARKERS).toContain("audio_chunk_last_sent");
    expect(REALTIME_LATENCY_MARKERS).toContain("playback_start");
    expect(REALTIME_LATENCY_MARKERS).toContain("barge_in_commit");
    expect(REALTIME_LATENCY_MARKERS.length).toBe(15);
  });

  it("exposes the canonical playback-end reasons (B+C observability)", () => {
    expect(REALTIME_PLAYBACK_END_REASONS).toEqual([
      "playback_end_natural",
      "owner_live_barge_in",
      "newer_turn_superseded",
      "stale_turn_discarded",
    ]);
    for (const reason of REALTIME_PLAYBACK_END_REASONS) {
      expect(isRealtimePlaybackEndReason(reason)).toBe(true);
    }
    expect(isRealtimePlaybackEndReason("nope")).toBe(false);
    expect(isRealtimePlaybackEndReason(undefined)).toBe(false);
  });

  it("derives all duration segments from an ordered set of marks", () => {
    const marks: RealtimeLatencyMark[] = [
      mark("owner_mic_start", 0),
      mark("audio_chunk_first_sent", 100),
      mark("audio_chunk_last_sent", 1_000),
      mark("asr_final_received", 1_600),
      mark("llm_text_received", 2_900),
      mark("tts_audio_uri_received", 5_900),
      mark("audio_download_start", 5_900),
      mark("audio_download_ready", 6_050),
      mark("playback_start", 6_100),
      mark("playback_end", 9_100),
    ];
    const r = deriveRealtimeLatencyReport(marks);
    expect(r.speechEndToAsrFinalMs).toBe(600);
    expect(r.asrFinalToLlmMs).toBe(1_300);
    expect(r.llmToTtsReadyMs).toBe(3_000);
    expect(r.ttsReadyToPlaybackStartMs).toBe(200);
    expect(r.audioDownloadMs).toBe(150);
    expect(r.totalSpeechEndToPlaybackStartMs).toBe(5_100);
    expect(r.playbackDurationMs).toBe(3_000);
  });

  it("returns null for segments whose marks are missing (no guessing)", () => {
    const r = deriveRealtimeLatencyReport([
      mark("owner_mic_start", 0),
      mark("audio_chunk_last_sent", 1_000),
    ]);
    expect(r.speechEndToAsrFinalMs).toBeNull();
    expect(r.asrFinalToLlmMs).toBeNull();
    expect(r.totalSpeechEndToPlaybackStartMs).toBeNull();
    expect(r.playbackDurationMs).toBeNull();
  });

  it("falls back to owner_speech_candidate_end when no last-sent frame exists", () => {
    const r = deriveRealtimeLatencyReport([
      mark("owner_speech_candidate_end", 500),
      mark("asr_final_received", 1_200),
      mark("playback_start", 4_000),
    ]);
    expect(r.speechEndToAsrFinalMs).toBe(700);
    expect(r.totalSpeechEndToPlaybackStartMs).toBe(3_500);
  });

  it("uses the LAST occurrence of a repeated marker", () => {
    const r = deriveRealtimeLatencyReport([
      mark("audio_chunk_last_sent", 100),
      mark("audio_chunk_last_sent", 1_000),
      mark("playback_start", 6_100),
    ]);
    expect(r.totalSpeechEndToPlaybackStartMs).toBe(5_100);
  });

  it("validates monotonic (non-decreasing) timestamps", () => {
    expect(
      realtimeLatencyMarksAreMonotonic([
        mark("a", 0),
        mark("b", 0),
        mark("c", 10),
      ]),
    ).toBe(true);
    expect(
      realtimeLatencyMarksAreMonotonic([mark("a", 10), mark("b", 5)]),
    ).toBe(false);
  });

  it("summarises repeated probe samples (median / p95 / min / max)", () => {
    const s = summariseLatencySamples([100, 200, 300, 400, 500]);
    expect(s.count).toBe(5);
    expect(s.minMs).toBe(100);
    expect(s.maxMs).toBe(500);
    expect(s.medianMs).toBe(300);
    expect(s.meanMs).toBe(300);
    expect(s.p95Ms).toBe(500);
  });

  it("handles an empty sample set without throwing", () => {
    const s = summariseLatencySamples([]);
    expect(s.count).toBe(0);
    expect(s.medianMs).toBeNull();
    expect(s.p95Ms).toBeNull();
  });
});

describe("per-cycle latency derivation (WP false-barge-in-and-latency-marker-fix)", () => {
  function cmark(name: string, t: number, cycle: number): RealtimeLatencyMark {
    return { name, t, wall: 1_000 + t, cycle };
  }

  it("groups marks by cycle and selects them with marksForCycle", () => {
    const marks: RealtimeLatencyMark[] = [
      cmark("audio_chunk_last_sent", 100, 1),
      cmark("asr_final_received", 300, 1),
      cmark("audio_chunk_last_sent", 1_000, 2),
      cmark("asr_final_received", 1_400, 2),
    ];
    expect(marksForCycle(marks, 1)).toHaveLength(2);
    expect(marksForCycle(marks, 2)).toHaveLength(2);
    expect(marksForCycle(marks, 3)).toHaveLength(0);
  });

  it("derives a SEPARATE report per cycle (no cross-turn last_sent reuse)", () => {
    const marks: RealtimeLatencyMark[] = [
      cmark("audio_chunk_last_sent", 100, 1),
      cmark("asr_final_received", 300, 1),
      // cycle 2 sends NO fresh frames → no audio_chunk_last_sent of its own
      cmark("asr_final_received", 1_000, 2),
    ];
    const byCycle = deriveRealtimeLatencyReportByCycle(marks);
    const c1 = byCycle.find((c) => c.cycle === 1);
    const c2 = byCycle.find((c) => c.cycle === 2);
    expect(c1?.derived.speechEndToAsrFinalMs).toBe(200);
    // The bug was: the global derive reuses cycle 1's last_sent (100) for cycle
    // 2 → 900. Per-cycle, cycle 2 honestly reports null.
    expect(c2?.derived.speechEndToAsrFinalMs).toBeNull();
    // ...whereas the (legacy) global derive is the polluted cross-cycle value:
    expect(deriveRealtimeLatencyReport(marks).speechEndToAsrFinalMs).toBe(900);
  });

  it("carries a per-cycle generation cross-reference when present", () => {
    const marks: RealtimeLatencyMark[] = [
      { name: "audio_chunk_last_sent", t: 100, cycle: 5, generation: 3 },
      { name: "asr_final_received", t: 250, cycle: 5, generation: 3 },
    ];
    const byCycle = deriveRealtimeLatencyReportByCycle(marks);
    expect(byCycle[0].cycle).toBe(5);
    expect(byCycle[0].generation).toBe(3);
    expect(byCycle[0].derived.speechEndToAsrFinalMs).toBe(150);
  });

  it("buckets untagged marks under a null cycle", () => {
    const byCycle = deriveRealtimeLatencyReportByCycle([
      mark("owner_mic_start", 0),
      mark("asr_final_received", 100),
    ]);
    expect(byCycle).toHaveLength(1);
    expect(byCycle[0].cycle).toBeNull();
  });
});
