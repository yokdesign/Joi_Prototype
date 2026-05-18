/**
 * AffectiveSignalSnapshot builder + derived-only adapter（DEC-059 / Doc 40）。
 *
 * AffectiveSignalSnapshot builder + derived-only adapter (DEC-059 / Doc 40).
 *
 * 本文件提供两个 pure 入口：
 *   - `buildAffectiveSignalSnapshot(input)`：synthetic / dev-only 构造器。
 *   - `toMemoryUseModeAffectiveInputs(snapshot)`：派生视图 adapter。
 *
 * This file exposes two pure entry points:
 *   - `buildAffectiveSignalSnapshot(input)`: synthetic / dev-only builder.
 *   - `toMemoryUseModeAffectiveInputs(snapshot)`: derived-only adapter view.
 *
 * 不做的事（与 DEC-059 锁定一致）：
 * What this file does NOT do (per DEC-059):
 *   - 不调用 LLM / TTS / ASR / vendor / 任何外部服务。
 *     No LLM / TTS / ASR / vendor / external service call.
 *   - 不读写文件、不发起网络请求、不访问 `process.env`。
 *     No file I/O, no network request, no `process.env` access.
 *   - 不调用 `MemoryUseModeResolver`、不依赖 `src/memory/**` 类型。
 *     Does not call `MemoryUseModeResolver`; does not import from
 *     `src/memory/**`.
 *   - 不存储 raw user text / raw audio / raw video / face embedding /
 *     gaze vector；任何对应 key 都会被立即拒绝。
 *     Stores no raw user text / raw audio / raw video / face embedding /
 *     gaze vector; any such input key is rejected immediately.
 *   - 不在 v1 类型外扩 `sourceMode` / `dataClass` / `governanceMode`。
 *     Does not widen `sourceMode` / `dataClass` / `governanceMode` beyond
 *     the v1 type set.
 */

import {
  AFFECTIVE_SIGNAL_SCHEMA_VERSION,
  type AffectiveSignalCapabilities,
  type AffectiveSignalDataClass,
  type AffectiveSignalGovernanceMode,
  type AffectiveSignalSnapshot,
  type AffectiveSignalSourceMode,
  type CurrentTextFragility,
  type SafetyStateHint,
  type SilenceDurationBucket,
  type UserPacingHint,
} from "./affectiveSignalSnapshot.js";

/* ── Allowed v1 governance literal sets ─────────────────────────────── */
/* ── v1 治理字面量集合（runtime 镜像） ──────────────────────────────── */

const ALLOWED_SOURCE_MODES: ReadonlySet<AffectiveSignalSourceMode> = new Set([
  "synthetic",
  "dev_mock",
  "runtime_heuristic",
]);

const ALLOWED_DATA_CLASSES: ReadonlySet<AffectiveSignalDataClass> = new Set([
  "D0",
  "D1",
  "D2",
]);

const ALLOWED_GOVERNANCE_MODES: ReadonlySet<AffectiveSignalGovernanceMode> =
  new Set(["synthetic_only", "dev_only"]);

const ALLOWED_FRAGILITY: ReadonlySet<CurrentTextFragility> = new Set([
  "none",
  "soft",
  "fragile",
]);

const ALLOWED_SILENCE: ReadonlySet<SilenceDurationBucket> = new Set([
  "short",
  "medium",
  "long",
]);

const ALLOWED_PACING: ReadonlySet<UserPacingHint> = new Set([
  "slower",
  "normal",
  "faster",
]);

const ALLOWED_SAFETY: ReadonlySet<SafetyStateHint> = new Set([
  "none",
  "active",
]);

/* ── Forbidden raw-content keys ────────────────────────────────────── */
/* ── 禁词 key：任何原始内容字段一律拒收 ─────────────────────────── */

/**
 * 任何 builder 输入对象上出现这些 key 都会立即抛错，无论值是什么。
 * 这是 DEC-059 §"safety constraints" 的硬约束：v1 Layer 1 绝不存原文。
 *
 * Any of these keys appearing on the builder input throws immediately,
 * regardless of value. This is the hard guarantee from DEC-059 §"safety
 * constraints": v1 Layer 1 never stores raw text / audio / video / biometric
 * embedding.
 */
export const FORBIDDEN_RAW_CONTENT_KEYS: readonly string[] = [
  "currentUserText",
  "rawUserText",
  "userText",
  "rawText",
  "transcript",
  "rawTranscript",
  "userMessage",
  "messageText",
  "rawAudio",
  "audioBuffer",
  "rawVideo",
  "videoFrame",
  "imageFrame",
  "faceEmbedding",
  "gazeVector",
];

const FORBIDDEN_RAW_CONTENT_KEY_SET: ReadonlySet<string> = new Set(
  FORBIDDEN_RAW_CONTENT_KEYS,
);

/* ── Capability flag defaults (all-false readonly literal) ────────── */
/* ── 能力标志位默认值（v1 强制全 false） ─────────────────────────── */

/**
 * v1 capability flags 不允许任何 caller-provided true。把 default 暴露为
 * 一个 `as const` 字面量，方便测试断言全 false。
 *
 * v1 capability flags forbid any caller-provided true. Exposing the default
 * as an `as const` literal lets tests assert the all-false invariant.
 */
export const V1_CAPABILITIES_DEFAULT: AffectiveSignalCapabilities = {
  realUserText: false,
  realProsody: false,
  realVisual: false,
  realProximity: false,
  trainingData: false,
} as const;

const CAPABILITY_FLAG_KEYS: readonly (keyof AffectiveSignalCapabilities)[] = [
  "realUserText",
  "realProsody",
  "realVisual",
  "realProximity",
  "trainingData",
];

/* ── Builder input shape (recommended typed view) ─────────────────── */
/* ── builder 推荐输入类型（仅推荐，runtime 仍走 unknown 校验） ────── */

/**
 * 推荐 typed input。runtime builder 接受 `Readonly<Record<string, unknown>>`，
 * 以便对 dynamic input 做 forbidden-key / capability / dataClass 全套
 * runtime 校验；这个 typed alias 主要用于测试与生产调用方的可读性。
 *
 * Recommended typed input. The runtime builder accepts
 * `Readonly<Record<string, unknown>>` so it can run forbidden-key /
 * capability / dataClass validation against dynamic inputs; this typed alias
 * is primarily for test and caller-readability convenience.
 */
export interface BuildAffectiveSignalSnapshotInput {
  readonly sourceMode: AffectiveSignalSourceMode;
  readonly dataClass: AffectiveSignalDataClass;
  readonly governanceMode: AffectiveSignalGovernanceMode;
  readonly currentTextFragility: CurrentTextFragility;
  readonly fragileTextAnchorsHit?: readonly string[];
  readonly silenceDurationBucket?: SilenceDurationBucket;
  readonly interruptionRecent?: boolean;
  readonly userPacingHint?: UserPacingHint;
  readonly safetyStateHint?: SafetyStateHint;
  readonly confidence?: number;
  readonly inputsObserved?: readonly string[];
  readonly turnId?: string;
  readonly sessionId?: string;
  readonly producedAtMs?: number;
}

/* ── Validation helpers ────────────────────────────────────────────── */
/* ── 校验辅助 ──────────────────────────────────────────────────────── */

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function fail(reason: string): never {
  throw new Error(`[affect] AffectiveSignalSnapshot builder rejected: ${reason}`);
}

function assertStringIn<T extends string>(
  fieldName: string,
  value: unknown,
  allowed: ReadonlySet<T>,
): T {
  if (typeof value !== "string" || !allowed.has(value as T)) {
    fail(
      `${fieldName}=${JSON.stringify(value)} not in allowed v1 set [${[...allowed].join(", ")}]`,
    );
  }
  return value as T;
}

function assertOptionalStringIn<T extends string>(
  fieldName: string,
  value: unknown,
  allowed: ReadonlySet<T>,
): T | undefined {
  if (value === undefined) return undefined;
  return assertStringIn(fieldName, value, allowed);
}

function assertOptionalBoolean(
  fieldName: string,
  value: unknown,
): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") {
    fail(`${fieldName} must be boolean | undefined, got ${typeof value}`);
  }
  return value;
}

function assertStringArray(
  fieldName: string,
  value: unknown,
): readonly string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    fail(`${fieldName} must be readonly string[] | undefined`);
  }
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") {
      fail(`${fieldName}[*] must be string, got ${typeof entry}`);
    }
    if (entry.length === 0) {
      fail(`${fieldName}[*] must be non-empty string`);
    }
  }
  for (const entry of value as readonly string[]) {
    if (!out.includes(entry)) out.push(entry);
  }
  return out;
}

function assertConfidence(value: unknown, defaultValue: number): number {
  if (value === undefined) return defaultValue;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(`confidence must be a finite number in [0, 1]`);
  }
  if (value < 0 || value > 1) {
    fail(`confidence=${value} out of range [0, 1]`);
  }
  return value;
}

function assertOptionalString(
  fieldName: string,
  value: unknown,
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    fail(`${fieldName} must be string | undefined, got ${typeof value}`);
  }
  if (value.length === 0) {
    fail(`${fieldName} must be non-empty when provided`);
  }
  return value;
}

function assertProducedAtMs(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    fail(`producedAtMs must be a non-negative finite number`);
  }
  return value;
}

function rejectForbiddenRawContentKeys(
  input: Readonly<Record<string, unknown>>,
): void {
  for (const key of Object.keys(input)) {
    if (FORBIDDEN_RAW_CONTENT_KEY_SET.has(key)) {
      fail(
        `forbidden raw-content key "${key}" present; v1 Layer 1 never stores raw user content`,
      );
    }
  }
}

function rejectCapabilitiesOverride(
  input: Readonly<Record<string, unknown>>,
): void {
  if (!("capabilities" in input)) return;
  const caps = input["capabilities"];
  if (caps === undefined) return;
  if (!isPlainRecord(caps)) {
    fail(`capabilities must be a plain object if provided`);
  }
  for (const key of Object.keys(caps)) {
    if (!(CAPABILITY_FLAG_KEYS as readonly string[]).includes(key)) {
      fail(`capabilities.${key} is not a known v1 capability flag`);
    }
    if (caps[key] !== false) {
      fail(
        `capabilities.${key}=${JSON.stringify(caps[key])} is forbidden in v1; all flags must be literal false`,
      );
    }
  }
}

/* ── Public builder ────────────────────────────────────────────────── */
/* ── 公开 builder ─────────────────────────────────────────────────── */

/**
 * Synthetic / dev-only AffectiveSignalSnapshot builder.
 *
 * 用法（synthetic）：
 *   buildAffectiveSignalSnapshot({
 *     sourceMode: "synthetic",
 *     dataClass: "D0",
 *     governanceMode: "synthetic_only",
 *     currentTextFragility: "fragile",
 *     fragileTextAnchorsHit: ["fragile_anchor:soft_blame"],
 *     inputsObserved: ["fixture.scenario_3_3"],
 *     producedAtMs: 1_700_000_000_000,
 *   });
 *
 * 任何禁词 key、任何 caller-provided capability true、任何越界数据类 / 越
 * 界 sourceMode / 越界 governanceMode / 越界 confidence 都会立即抛错。
 *
 * Synthetic / dev-only AffectiveSignalSnapshot builder. Any forbidden
 * raw-content key, any caller-provided capability set to true, any
 * out-of-range data class / sourceMode / governanceMode / confidence is
 * rejected immediately by throwing.
 */
export function buildAffectiveSignalSnapshot(
  input: Readonly<Record<string, unknown>>,
): AffectiveSignalSnapshot {
  if (!isPlainRecord(input)) {
    fail(`input must be a plain object`);
  }

  rejectForbiddenRawContentKeys(input);
  rejectCapabilitiesOverride(input);

  const sourceMode = assertStringIn(
    "sourceMode",
    input["sourceMode"],
    ALLOWED_SOURCE_MODES,
  );
  const dataClass = assertStringIn(
    "dataClass",
    input["dataClass"],
    ALLOWED_DATA_CLASSES,
  );
  const governanceMode = assertStringIn(
    "governanceMode",
    input["governanceMode"],
    ALLOWED_GOVERNANCE_MODES,
  );
  const currentTextFragility = assertStringIn(
    "currentTextFragility",
    input["currentTextFragility"],
    ALLOWED_FRAGILITY,
  );

  const fragileTextAnchorsHit = assertStringArray(
    "fragileTextAnchorsHit",
    input["fragileTextAnchorsHit"],
  );
  const inputsObserved = assertStringArray(
    "inputsObserved",
    input["inputsObserved"],
  );

  const silenceDurationBucket = assertOptionalStringIn(
    "silenceDurationBucket",
    input["silenceDurationBucket"],
    ALLOWED_SILENCE,
  );
  const userPacingHint = assertOptionalStringIn(
    "userPacingHint",
    input["userPacingHint"],
    ALLOWED_PACING,
  );
  const safetyStateHint = assertOptionalStringIn(
    "safetyStateHint",
    input["safetyStateHint"],
    ALLOWED_SAFETY,
  );
  const interruptionRecent = assertOptionalBoolean(
    "interruptionRecent",
    input["interruptionRecent"],
  );

  const turnId = assertOptionalString("turnId", input["turnId"]);
  const sessionId = assertOptionalString("sessionId", input["sessionId"]);

  const defaultConfidence =
    sourceMode === "synthetic" || sourceMode === "dev_mock" ? 1 : 0.5;
  const confidence = assertConfidence(input["confidence"], defaultConfidence);

  const producedAtMs = assertProducedAtMs(input["producedAtMs"], Date.now());

  const snapshot: AffectiveSignalSnapshot = {
    affectiveSignalSchemaVersion: AFFECTIVE_SIGNAL_SCHEMA_VERSION,
    producedAtMs,
    ...(turnId !== undefined ? { turnId } : {}),
    ...(sessionId !== undefined ? { sessionId } : {}),
    sourceMode,
    dataClass,
    governanceMode,
    capabilities: V1_CAPABILITIES_DEFAULT,
    currentTextFragility,
    fragileTextAnchorsHit,
    ...(silenceDurationBucket !== undefined ? { silenceDurationBucket } : {}),
    ...(interruptionRecent !== undefined ? { interruptionRecent } : {}),
    ...(userPacingHint !== undefined ? { userPacingHint } : {}),
    ...(safetyStateHint !== undefined ? { safetyStateHint } : {}),
    confidence,
    inputsObserved,
  };

  return snapshot;
}

/* ── Derived-only adapter ──────────────────────────────────────────── */
/* ── derived-only adapter（不调 resolver、不依赖 src/memory） ────── */

/**
 * derived-only 派生视图。从 AffectiveSignalSnapshot 派生若干"可作为未来
 * MemoryUseModeResolver 输入面的派生字段"，但**不**直接构造
 * `MemoryUseModeSignalSnapshot` 也**不**调用 resolver —— resolver wiring
 * 由独立 DEC-060 单独立案（owner 决定）。
 *
 * 字段对照（未来 DEC-060 候选映射）：
 *   - `safetyStateHint = "active"` 可作为 resolver `signals.riskMode =
 *     "safety"` 或 `signals.riskLevel = "elevated_safety"` 的输入。
 *   - `currentTextFragility` 与 `fragileTextAnchorsHit` 可作为 resolver
 *     "派生脆弱度" 输入面的源（替代当前 `signals.currentUserText` raw
 *     text 解析）。
 *   - `inputsObserved` 透传给 audit / GAP-11 correlation。
 *
 * Derived-only view: derives a handful of "future MemoryUseModeResolver
 * input-surface candidates" from an AffectiveSignalSnapshot, but it does
 * NOT directly assemble `MemoryUseModeSignalSnapshot` and does NOT call the
 * resolver — resolver wiring is reserved for a separate DEC-060 (owner
 * decision).
 */
export interface MemoryUseModeAffectiveInputs {
  readonly safetyStateHint?: SafetyStateHint;
  readonly riskLevelHint?: "elevated_safety";
  readonly riskModeHint?: "safety";
  readonly currentTextFragility: CurrentTextFragility;
  readonly fragileTextAnchorsHit: readonly string[];
  readonly inputsObserved: readonly string[];
}

/**
 * Pure adapter — produces a derived-only view; never fabricates raw text,
 * never calls the resolver, never imports from `src/memory/**`.
 *
 * Pure adapter —— 仅产出派生视图；不伪造 raw text，不调用 resolver，不
 * import `src/memory/**`。
 */
export function toMemoryUseModeAffectiveInputs(
  snapshot: AffectiveSignalSnapshot,
): MemoryUseModeAffectiveInputs {
  const safety: SafetyStateHint | undefined = snapshot.safetyStateHint;
  const inputsObserved: string[] = [];

  for (const key of snapshot.inputsObserved) inputsObserved.push(key);
  if (!inputsObserved.includes("affect.currentTextFragility")) {
    inputsObserved.push("affect.currentTextFragility");
  }
  if (
    snapshot.fragileTextAnchorsHit.length > 0 &&
    !inputsObserved.includes("affect.fragileTextAnchorsHit")
  ) {
    inputsObserved.push("affect.fragileTextAnchorsHit");
  }
  if (safety === "active" && !inputsObserved.includes("affect.safetyStateHint")) {
    inputsObserved.push("affect.safetyStateHint");
  }

  const adapter: MemoryUseModeAffectiveInputs = {
    ...(safety !== undefined ? { safetyStateHint: safety } : {}),
    ...(safety === "active"
      ? { riskLevelHint: "elevated_safety" as const, riskModeHint: "safety" as const }
      : {}),
    currentTextFragility: snapshot.currentTextFragility,
    fragileTextAnchorsHit: snapshot.fragileTextAnchorsHit,
    inputsObserved,
  };

  return adapter;
}
