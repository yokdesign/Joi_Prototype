/**
 * `src/affect/` 公共 re-export（DEC-059 / Doc 40 v0.1）。
 *
 * `src/affect/` public re-exports (DEC-059 / Doc 40 v0.1).
 *
 * 严格 internal-only：本 barrel 仅服务 HIMO Core Runtime 内部消费者；
 * 不被 `src/types.ts` 引用、不被 `src/contracts/**` 引用、不被 `ServerMessage`
 * / WebSocket envelope / Unity-facing contract 引用（boundary regression
 * 兜底）。
 *
 * Strictly internal-only: this barrel only serves HIMO Core Runtime internal
 * consumers; it is not referenced by `src/types.ts`, not referenced by
 * `src/contracts/**`, not referenced by `ServerMessage` / the WebSocket
 * envelope / the Unity-facing contract (a boundary regression backs this).
 */

export {
  AFFECTIVE_SIGNAL_SCHEMA_VERSION,
  type AffectiveSignalCapabilities,
  type AffectiveSignalDataClass,
  type AffectiveSignalGovernanceMode,
  type AffectiveSignalSchemaVersion,
  type AffectiveSignalSnapshot,
  type AffectiveSignalSourceMode,
  type CurrentTextFragility,
  type SafetyStateHint,
  type SilenceDurationBucket,
  type UserPacingHint,
} from "./affectiveSignalSnapshot.js";

export {
  buildAffectiveSignalSnapshot,
  toMemoryUseModeAffectiveInputs,
  FORBIDDEN_RAW_CONTENT_KEYS,
  V1_CAPABILITIES_DEFAULT,
  type BuildAffectiveSignalSnapshotInput,
  type MemoryUseModeAffectiveInputs,
} from "./affectiveSignalSnapshotBuilder.js";
