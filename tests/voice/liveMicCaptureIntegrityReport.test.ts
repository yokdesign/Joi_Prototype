import { describe, expect, it } from "vitest";
import {
  LIVE_MIC_CAPTURE_INTEGRITY_REPORT_VERSION,
  LIVE_MIC_CLIPPING_PCM16_THRESHOLD,
  LIVE_MIC_DUPLICATE_MIN_ENERGY,
  LIVE_MIC_SILENCE_ENERGY_THRESHOLD,
  type LiveMicChunkMeta,
  classifyAsrAttemptStatus,
  deriveLiveMicCaptureIntegrityReport,
  detectDegenerateText,
  frameChecksum,
} from "../../src/voice/liveMicCaptureIntegrityReport";

function meta(
  seq: number,
  tMs: number,
  checksum: number,
  energy: number,
  peak?: number,
): LiveMicChunkMeta {
  return { seq, tMs, checksum, energy, peak };
}

describe("WP-VOICE-OWNER-LIVE-MIC-CAPTURE-INTEGRITY-PTT-BASELINE pure report (Docs/194)", () => {
  it("exposes a stable version constant", () => {
    expect(LIVE_MIC_CAPTURE_INTEGRITY_REPORT_VERSION).toBe(
      "live-mic-capture-integrity-report-v1",
    );
  });

  describe("frameChecksum", () => {
    it("is deterministic and order-sensitive", () => {
      const a = new Int16Array([1, 2, 3, 4]);
      const b = new Int16Array([1, 2, 3, 4]);
      const c = new Int16Array([4, 3, 2, 1]);
      expect(frameChecksum(a)).toBe(frameChecksum(b));
      expect(frameChecksum(a)).not.toBe(frameChecksum(c));
    });

    it("differs for different amplitudes", () => {
      expect(frameChecksum(new Int16Array([0, 0, 0]))).not.toBe(
        frameChecksum(new Int16Array([0, 1, 0])),
      );
    });

    it("returns an unsigned 32-bit integer", () => {
      const h = frameChecksum(new Int16Array([100, -200, 300]));
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(0xffffffff);
      expect(Number.isInteger(h)).toBe(true);
    });
  });

  describe("deriveLiveMicCaptureIntegrityReport", () => {
    it("handles an empty capture", () => {
      const r = deriveLiveMicCaptureIntegrityReport([]);
      expect(r.chunkCount).toBe(0);
      expect(r.chunksPerSec).toBeNull();
      expect(r.silenceRatio).toBeNull();
      expect(r.spanMs).toBeNull();
      expect(r.seqMonotonic).toBe(true);
      expect(r.duplicateFrameSuspect).toBe(0);
    });

    it("computes chunk rate from the time span (≈50/s for 20ms frames)", () => {
      const chunks: LiveMicChunkMeta[] = [];
      for (let i = 0; i < 51; i++) {
        chunks.push(meta(i, i * 20, 1000 + i, 500));
      }
      const r = deriveLiveMicCaptureIntegrityReport(chunks);
      expect(r.chunkCount).toBe(51);
      expect(r.spanMs).toBe(1000);
      // 50 intervals over 1000ms = 50/s
      expect(r.chunksPerSec).toBeCloseTo(50, 5);
    });

    it("flags non-monotonic sequence numbers", () => {
      const ok = deriveLiveMicCaptureIntegrityReport([
        meta(0, 0, 1, 500),
        meta(1, 20, 2, 500),
        meta(2, 40, 3, 500),
      ]);
      expect(ok.seqMonotonic).toBe(true);
      const bad = deriveLiveMicCaptureIntegrityReport([
        meta(0, 0, 1, 500),
        meta(2, 20, 2, 500),
        meta(1, 40, 3, 500),
      ]);
      expect(bad.seqMonotonic).toBe(false);
    });

    it("counts duplicate non-silent frames but not legitimate silence", () => {
      const dupNonSilent = deriveLiveMicCaptureIntegrityReport([
        meta(0, 0, 777, 500),
        meta(1, 20, 777, 500),
        meta(2, 40, 777, 500),
      ]);
      // 2 consecutive repeats of the same non-silent checksum
      expect(dupNonSilent.duplicateFrameSuspect).toBe(2);

      const silentRepeat = deriveLiveMicCaptureIntegrityReport([
        meta(0, 0, 42, 0),
        meta(1, 20, 42, 0),
        meta(2, 40, 42, 0),
      ]);
      // identical silence (energy below LIVE_MIC_DUPLICATE_MIN_ENERGY) is NOT a suspect
      expect(LIVE_MIC_DUPLICATE_MIN_ENERGY).toBeGreaterThan(0);
      expect(silentRepeat.duplicateFrameSuspect).toBe(0);
    });

    it("computes energy min/max/mean and silence ratio", () => {
      const r = deriveLiveMicCaptureIntegrityReport([
        meta(0, 0, 1, 0), // silent
        meta(1, 20, 2, 100),
        meta(2, 40, 3, 200),
        meta(3, 60, 4, 300),
      ]);
      expect(r.energy.min).toBe(0);
      expect(r.energy.max).toBe(300);
      expect(r.energy.mean).toBe((0 + 100 + 200 + 300) / 4);
      // one of four below the silence threshold
      expect(LIVE_MIC_SILENCE_ENERGY_THRESHOLD).toBeGreaterThan(0);
      expect(r.silenceRatio).toBeCloseTo(0.25, 5);
    });

    it("counts clipping by peak amplitude", () => {
      const r = deriveLiveMicCaptureIntegrityReport([
        meta(0, 0, 1, 500, LIVE_MIC_CLIPPING_PCM16_THRESHOLD + 1),
        meta(1, 20, 2, 500, 1000),
        meta(2, 40, 3, 500, LIVE_MIC_CLIPPING_PCM16_THRESHOLD),
      ]);
      expect(r.clippingCount).toBe(2);
    });
  });

  describe("detectDegenerateText", () => {
    it("flags an empty final", () => {
      const f = detectDegenerateText("   ");
      expect(f.emptyFinal).toBe(true);
      expect(f.repeatedCharRun).toBe(false);
    });

    it("flags a repeated-character run (我我我我)", () => {
      const f = detectDegenerateText("我我我我我我");
      expect(f.repeatedCharRun).toBe(true);
      expect(f.repeatedTokenRun).toBe(true);
      expect(f.emptyFinal).toBe(false);
    });

    it("flags a repeated single token (在在在在)", () => {
      const f = detectDegenerateText("在在在在在");
      expect(f.repeatedCharRun).toBe(true);
    });

    it("flags mostly-punctuation output", () => {
      const f = detectDegenerateText("。。。，！");
      expect(f.mostlyPunctuation).toBe(true);
    });

    it("does NOT flag a normal short phrase", () => {
      const f = detectDegenerateText("你听得到我吗");
      expect(f.repeatedCharRun).toBe(false);
      expect(f.repeatedTokenRun).toBe(false);
      expect(f.mostlyPunctuation).toBe(false);
      expect(f.emptyFinal).toBe(false);
    });
  });

  describe("classifyAsrAttemptStatus", () => {
    it("classifies a normal transcript as received", () => {
      expect(classifyAsrAttemptStatus("你听得到我吗")).toBe("received");
    });
    it("classifies an empty transcript as empty", () => {
      expect(classifyAsrAttemptStatus("   ")).toBe("empty");
    });
    it("classifies repeated-char output as degenerate", () => {
      expect(classifyAsrAttemptStatus("我我我我我我")).toBe("degenerate");
    });
    it("classifies mostly-punctuation output as degenerate", () => {
      expect(classifyAsrAttemptStatus("。。。，！")).toBe("degenerate");
    });
    it("honours pre-computed flags when provided", () => {
      expect(
        classifyAsrAttemptStatus("ignored", {
          repeatedCharRun: false,
          repeatedTokenRun: false,
          mostlyPunctuation: false,
          emptyFinal: true,
        }),
      ).toBe("empty");
    });
  });
});
