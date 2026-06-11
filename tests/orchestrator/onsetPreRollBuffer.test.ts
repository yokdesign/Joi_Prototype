/**
 * DEC-133 / Doc 211 — pure onset pre-roll buffer helpers.
 */
import { describe, it, expect } from "vitest";
import type { AudioFrame } from "../../src/types.js";
import {
  ONSET_PRE_ROLL_DEFAULT_MS,
  ONSET_PRE_ROLL_MAX_MS,
  appendOnsetPreRollFrame,
  clampOnsetPreRollMs,
  resolveOnsetPreRollMs,
} from "../../src/orchestrator/onsetPreRollBuffer.js";

function frame(seq: number, frameMs = 20): AudioFrame {
  return {
    sessionId: "s",
    seq,
    timestamp: 0,
    pcm16: new Int16Array(8),
    sampleRate: 16000,
    channels: 1,
    frameMs,
  };
}

describe("onsetPreRollBuffer (pure)", () => {
  describe("clampOnsetPreRollMs", () => {
    it("clamps to [0, max] and disables on non-positive / non-finite", () => {
      expect(clampOnsetPreRollMs(400)).toBe(400);
      expect(clampOnsetPreRollMs(800)).toBe(ONSET_PRE_ROLL_MAX_MS);
      expect(clampOnsetPreRollMs(300)).toBe(300);
      expect(clampOnsetPreRollMs(0)).toBe(0);
      expect(clampOnsetPreRollMs(-50)).toBe(0);
      expect(clampOnsetPreRollMs(Number.NaN)).toBe(0);
      expect(clampOnsetPreRollMs(450.9)).toBe(450);
    });
  });

  describe("resolveOnsetPreRollMs", () => {
    it("defaults when unset/empty/non-numeric, else clamps", () => {
      expect(resolveOnsetPreRollMs({})).toBe(ONSET_PRE_ROLL_DEFAULT_MS);
      expect(resolveOnsetPreRollMs({ JOI_ONSET_PREROLL_MS: "" })).toBe(ONSET_PRE_ROLL_DEFAULT_MS);
      expect(resolveOnsetPreRollMs({ JOI_ONSET_PREROLL_MS: "abc" })).toBe(ONSET_PRE_ROLL_DEFAULT_MS);
      expect(resolveOnsetPreRollMs({ JOI_ONSET_PREROLL_MS: "0" })).toBe(0);
      expect(resolveOnsetPreRollMs({ JOI_ONSET_PREROLL_MS: "300" })).toBe(300);
      expect(resolveOnsetPreRollMs({ JOI_ONSET_PREROLL_MS: "9999" })).toBe(ONSET_PRE_ROLL_MAX_MS);
    });
  });

  describe("appendOnsetPreRollFrame", () => {
    it("trims oldest frames to the pre-roll window (20ms frames, 400ms -> 20 frames)", () => {
      const buf: AudioFrame[] = [];
      for (let i = 0; i < 30; i++) appendOnsetPreRollFrame(buf, frame(i), 400);
      expect(buf.length).toBe(20);
      // keeps the MOST RECENT frames (seq 10..29), in order
      expect(buf[0].seq).toBe(10);
      expect(buf[buf.length - 1].seq).toBe(29);
    });

    it("is bounded: total retained audio never exceeds preRoll + one frame", () => {
      const buf: AudioFrame[] = [];
      for (let i = 0; i < 100; i++) appendOnsetPreRollFrame(buf, frame(i), 300);
      const total = buf.reduce((s, f) => s + f.frameMs, 0);
      expect(total).toBeLessThanOrEqual(300 + 20);
      expect(total).toBeGreaterThanOrEqual(300);
    });

    it("preRollMs<=0 keeps the buffer empty (disabled)", () => {
      const buf: AudioFrame[] = [];
      appendOnsetPreRollFrame(buf, frame(1), 0);
      appendOnsetPreRollFrame(buf, frame(2), 0);
      expect(buf.length).toBe(0);
    });

    it("retains at least one frame when a single frame exceeds the window", () => {
      const buf: AudioFrame[] = [];
      appendOnsetPreRollFrame(buf, frame(1, 600), 400);
      expect(buf.length).toBe(1);
      expect(buf[0].seq).toBe(1);
    });
  });
});
