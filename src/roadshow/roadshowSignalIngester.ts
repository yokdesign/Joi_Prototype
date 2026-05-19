/**
 * Roadshow Multimodal Signal v1 process-local ingester（DEC-063 / Doc 43 v0.2 §9.A）。
 *
 * Roadshow Multimodal Signal v1 process-local ingester (DEC-063 / Doc 43 v0.2 §9.A).
 *
 * 严格 demo-only：
 * Strictly demo-only:
 *   - 仅保存 latest + ring buffer ≤ 5 条；max history length 5。
 *     Only the latest signal + a ring buffer of at most 5 entries.
 *   - 最新 emit 永远在 index 0；FIFO eviction。
 *     The most recent emit is always at index 0; FIFO eviction.
 *   - 不写盘、不读盘、不调 telemetry、不接 MemoryManager、不接
 *     MemoryTelemetry、不接 SurfacingContext、不发 WebSocket、不发
 *     ServerMessage、不构建 training data、不调 vendor / LLM / TTS / ASR。
 *     No disk write, no disk read, no telemetry, no MemoryManager, no
 *     MemoryTelemetry, no SurfacingContext, no WebSocket emit, no
 *     ServerMessage emit, no training data accumulation, no vendor / LLM /
 *     TTS / ASR call.
 *   - 不读 `process.env`。Flag 读取在 `roadshowHttpHandlers.ts` 的 isolated
 *     helper `isRoadshowIngestEnabled()` 内部完成；ingester 仅在 flag-on 时
 *     被 HTTP handler 调用。
 *     Does not read `process.env`. Flag parsing is performed by
 *     `isRoadshowIngestEnabled()` inside `roadshowHttpHandlers.ts`; the
 *     ingester is invoked only when the flag is on.
 *
 * Boundary discipline（DEC-062 / DEC-063 / Doc 43 v0.2 §10.A）：
 * Boundary discipline (DEC-062 / DEC-063 / Doc 43 v0.2 §10.A):
 *   - 本模块禁止被 `src/types.ts` / `src/providers/interfaces.ts` /
 *     `src/contracts/**` / `src/orchestrator/**` / `src/routing/**` /
 *     `src/duplex/**` / `src/affect/**` / `src/memory/**` / `src/safety/**`
 *     / `src/emotion/**` 引用；导出仅经由 `src/roadshow/index.ts` barrel；
 *     `__resetRoadshowSignalIngesterForTest` 不被 `src/roadshow/index.ts`
 *     re-export，仅经由 `roadshowSignalIngester.testing.ts` 转发，且只允许
 *     `tests/roadshow/**` 引用。任何对该边界的扩展必须由独立 DEC 立案。
 *     This module must NOT be imported by `src/types.ts` /
 *     `src/providers/interfaces.ts` / `src/contracts/**` /
 *     `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` /
 *     `src/affect/**` / `src/memory/**` / `src/safety/**` / `src/emotion/**`;
 *     exports flow only through `src/roadshow/index.ts`;
 *     `__resetRoadshowSignalIngesterForTest` is NOT re-exported through
 *     `src/roadshow/index.ts`, only forwarded by
 *     `roadshowSignalIngester.testing.ts`, and only `tests/roadshow/**` may
 *     import the forwarder. Any extension of that boundary requires a
 *     separate DEC.
 */

import type { RoadshowSignal } from "./roadshowSignalTypes.js";

/**
 * Doc 43 v0.2 §9.A 锁定：ring buffer 最多 5 条。
 *
 * Doc 43 v0.2 §9.A locks the ring buffer at 5 entries.
 */
const MAX_HISTORY = 5;

let latest: RoadshowSignal | null = null;
let history: RoadshowSignal[] = [];

/**
 * 把一条已通过 validator 的 RoadshowSignal 推入 process-local 状态。
 *
 * Push a validator-approved RoadshowSignal into process-local state.
 *
 * 约束：
 * Constraints:
 *   - caller 必须先调用 `validateRoadshowSignal` 并消费其 `{ ok: true; signal }`
 *     分支再调用本函数；ingester 不再做二次校验。
 *     The caller MUST first invoke `validateRoadshowSignal` and consume the
 *     `{ ok: true; signal }` branch before calling this; the ingester does
 *     not re-validate.
 *   - 不复制 / freeze input；caller 持有的是 validator 返回的 signal，
 *     validator 不会持有该引用，因此该引用对 ingester 是 caller-owned 视图；
 *     ingester 不会再修改它。
 *     No copy / freeze; the caller passes the validator-returned signal,
 *     which the validator does not retain, so the reference is caller-owned;
 *     the ingester does not mutate it.
 */
export function pushRoadshowSignal(signal: RoadshowSignal): void {
  latest = signal;
  history = [signal, ...history].slice(0, MAX_HISTORY);
}

export function getLatestRoadshowSignal(): RoadshowSignal | null {
  return latest;
}

/**
 * 返回最近 ≤ 5 条 signal 的只读视图，最新在 index 0。返回的数组是当前内部
 * 状态的浅拷贝；callers 不应修改其中条目。
 *
 * Returns a read-only view of the most recent ≤ 5 signals, newest at index 0.
 * The returned array is a shallow copy of the current internal state;
 * callers MUST NOT mutate its entries.
 */
export function getRoadshowHistory(): readonly RoadshowSignal[] {
  return history.slice();
}

/**
 * Test-only reset helper. **不**被 `src/roadshow/index.ts` re-export；
 * 仅经由 `src/roadshow/roadshowSignalIngester.testing.ts` 转发，且只允许
 * `tests/roadshow/**` 引用（boundary test 强制守护）。
 *
 * Test-only reset helper. NOT re-exported by `src/roadshow/index.ts`;
 * forwarded only through `src/roadshow/roadshowSignalIngester.testing.ts`
 * and consumed only by `tests/roadshow/**` (enforced by the boundary test).
 */
export function __resetRoadshowSignalIngesterForTest(): void {
  latest = null;
  history = [];
}
