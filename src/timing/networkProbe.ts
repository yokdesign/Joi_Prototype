/**
 * networkProbe.ts
 *
 * H2: Network health probe stub for Phase 1.
 * Provides network health estimation for routing decisions.
 *
 * Phase 1: Estimates RTT from WebSocket ping/pong or defaults to healthy.
 * Phase 2: Replace with real network quality monitoring (WebRTC stats, STUN probes).
 */

import type { NetworkHealth, NetworkHealthLevel } from "../routing/routingTypes.js";

export interface NetworkProbeConfig {
  /** RTT threshold for degraded (ms). Default: 200 */
  degradedRttMs: number;
  /** RTT threshold for down (ms). Default: 1000 */
  downRttMs: number;
  /** Packet loss threshold for degraded (%). Default: 5 */
  degradedLossPercent: number;
  /** Packet loss threshold for down (%). Default: 20 */
  downLossPercent: number;
}

const DEFAULT_CONFIG: NetworkProbeConfig = {
  degradedRttMs: 200,
  downRttMs: 1000,
  degradedLossPercent: 5,
  downLossPercent: 20,
};

export class NetworkProbe {
  private readonly config: NetworkProbeConfig;
  private readonly rttSamples = new Map<string, number[]>();
  private readonly maxSamples = 10;

  constructor(config: Partial<NetworkProbeConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Record a RTT sample for a session (e.g., from WebSocket ping/pong).
   */
  recordRtt(sessionId: string, rttMs: number): void {
    let samples = this.rttSamples.get(sessionId);
    if (!samples) {
      samples = [];
      this.rttSamples.set(sessionId, samples);
    }
    samples.push(rttMs);
    if (samples.length > this.maxSamples) {
      samples.shift();
    }
  }

  /**
   * Get current network health for a session.
   * Uses rolling average of RTT samples.
   */
  getHealth(sessionId: string): NetworkHealth {
    const samples = this.rttSamples.get(sessionId);
    if (!samples || samples.length === 0) {
      // No data — assume healthy (Phase 1 default)
      return { level: "healthy", rttMs: 50, packetLossPercent: 0 };
    }

    const avgRtt = samples.reduce((a, b) => a + b, 0) / samples.length;
    // Phase 1 heuristic: estimate packet loss from RTT variance.
    // This is NOT real packet loss — it's a rough proxy. Replace with WebRTC stats in Phase 2.
    const variance = samples.reduce((sum, s) => sum + (s - avgRtt) ** 2, 0) / samples.length;
    const estimatedLoss = Math.min(100, (Math.sqrt(variance) / avgRtt) * 10);

    let level: NetworkHealthLevel = "healthy";
    if (avgRtt >= this.config.downRttMs || estimatedLoss >= this.config.downLossPercent) {
      level = "unstable";
    } else if (avgRtt >= this.config.degradedRttMs || estimatedLoss >= this.config.degradedLossPercent) {
      level = "degraded";
    }

    return {
      level,
      rttMs: Math.round(avgRtt),
      packetLossPercent: Math.round(estimatedLoss * 100) / 100,
    };
  }

  /**
   * Remove session data.
   */
  removeSession(sessionId: string): void {
    this.rttSamples.delete(sessionId);
  }
}
