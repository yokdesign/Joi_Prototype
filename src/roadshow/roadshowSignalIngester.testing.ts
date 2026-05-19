/**
 * Test-only reset forwarder for the Roadshow ingester
 * （DEC-063 / Doc 43 v0.2 §10.A / Owner OQ-H）。
 *
 * Test-only reset forwarder for the Roadshow ingester
 * (DEC-063 / Doc 43 v0.2 §10.A / Owner OQ-H).
 *
 * 严格 invariant：
 * Strict invariants:
 *   - 本文件**不**被 `src/roadshow/index.ts` re-export；
 *     This file is NOT re-exported through `src/roadshow/index.ts`.
 *   - 本文件**仅**允许 `tests/roadshow/**` 引用；任何来自 `src/**` /
 *     其它 `tests/**` 路径的 import 必须被 boundary test 静态扫描拒收。
 *     This file may only be imported by `tests/roadshow/**`; any import from
 *     `src/**` or any other `tests/**` path must be rejected by the boundary
 *     test's static scan.
 *   - 本文件不读 `process.env`、不读 `localStorage`、不发起任何网络请求、
 *     不调 vendor / LLM / TTS / ASR、不写盘。
 *     This file does not read `process.env`, does not read `localStorage`,
 *     performs no network request, calls no vendor / LLM / TTS / ASR, and
 *     does not write to disk.
 *
 * 唯一职责：转发 `roadshowSignalIngester.ts` 的内部 `__reset` 给测试。
 *
 * Sole responsibility: forward the internal `__reset` of
 * `roadshowSignalIngester.ts` to tests.
 */

import { __resetRoadshowSignalIngesterForTest as _internalReset } from "./roadshowSignalIngester.js";

export function __resetRoadshowSignalIngesterForTest(): void {
  _internalReset();
}
