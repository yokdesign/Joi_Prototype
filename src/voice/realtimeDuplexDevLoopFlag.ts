/**
 * Realtime Duplex Dev Loop v0 — dev-only feature flag helper.
 *
 * Authorized by DEC-127 (Docs/176) and planned by Docs/177. This is a PURE,
 * dev-only flag parser. It decides whether the realtime duplex dev loop v0
 * (dev-client full-turn TTS playback + barge-in stop) is enabled.
 *
 * Governance invariants:
 * - default OFF: only the literal string "true" enables it (mirrors the repo's
 *   existing micro-response env-gate convention; unset / "false" / anything
 *   else = off).
 * - dev-only: this gate never enables production/default runtime playback and
 *   never sets runtime_ready / runtime_enabled / client_visible.
 * - inert by itself: this helper is a boolean decision only. It is not wired
 *   into the frozen DuplexOrchestrator / turnController / provider interface /
 *   WebSocket schema. The dev client (public/debug.html) and the dev smoke
 *   harness read this decision to gate dev-client autoplay / stop behavior.
 */

export const REALTIME_DUPLEX_DEV_LOOP_V0_VERSION =
  "realtime-duplex-dev-loop-v0-flag-v1" as const;

export const REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE =
  "JOI_REALTIME_DUPLEX_DEV_LOOP_V0" as const;

export interface RealtimeDuplexDevLoopFlagDecision {
  readonly enabled: boolean;
  readonly envGate: typeof REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE;
  readonly rawValue: string | undefined;
  readonly version: typeof REALTIME_DUPLEX_DEV_LOOP_V0_VERSION;
  /** Always false: this gate never enables production/default runtime playback. */
  readonly productionPlaybackEnabled: false;
}

/**
 * Decide whether the realtime duplex dev loop v0 is enabled, from an env-like
 * map. Defaults to OFF; only the exact literal "true" turns it on.
 */
export function evaluateRealtimeDuplexDevLoopFlag(
  env: Record<string, string | undefined> = {},
): RealtimeDuplexDevLoopFlagDecision {
  const rawValue = env[REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE];
  const enabled = rawValue === "true";
  return {
    enabled,
    envGate: REALTIME_DUPLEX_DEV_LOOP_V0_ENV_GATE,
    rawValue,
    version: REALTIME_DUPLEX_DEV_LOOP_V0_VERSION,
    productionPlaybackEnabled: false,
  };
}

/** Convenience boolean wrapper over {@link evaluateRealtimeDuplexDevLoopFlag}. */
export function isRealtimeDuplexDevLoopV0Enabled(
  env: Record<string, string | undefined> = {},
): boolean {
  return evaluateRealtimeDuplexDevLoopFlag(env).enabled;
}
