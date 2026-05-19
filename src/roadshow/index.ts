/**
 * `src/roadshow/` 公共 re-export（DEC-062 / Doc 43 §10）。
 *
 * `src/roadshow/` public re-exports (DEC-062 / Doc 43 §10).
 *
 * 严格 internal-only：本 barrel 仅服务 `src/roadshow/**` 与
 * `tests/roadshow/**` 消费者；不被 `src/types.ts` 引用、不被
 * `src/providers/interfaces.ts` 引用、不被 `src/contracts/**` /
 * `src/orchestrator/**` / `src/routing/**` / `src/duplex/**` /
 * `src/affect/**` / `src/memory/**` / `src/websocket/**` 引用；
 * 不进入 `ClientMessage` / `ServerMessage` 联合；不进入 WebSocket envelope；
 * 不进入 Unity-facing contract。任何对该边界的扩展必须由独立 DEC 立案。
 *
 * Strictly internal-only: this barrel only serves consumers under
 * `src/roadshow/**` and `tests/roadshow/**`; it is not referenced by
 * `src/types.ts`, not referenced by `src/providers/interfaces.ts`, not
 * referenced by `src/contracts/**` / `src/orchestrator/**` /
 * `src/routing/**` / `src/duplex/**` / `src/affect/**` / `src/memory/**`
 * / `src/websocket/**`; does not enter the `ClientMessage` /
 * `ServerMessage` unions; does not enter the WebSocket envelope; does not
 * enter the Unity-facing contract. Any extension of that boundary requires
 * a separate DEC.
 *
 * Boundary 由 `tests/roadshow/roadshowBoundary.test.ts` 通过静态文本扫描
 * + import-closure 扫描守护。
 *
 * The boundary is guarded by `tests/roadshow/roadshowBoundary.test.ts`
 * via static-text scan + import-closure scan.
 */

export {
  FORBIDDEN_RAW_KEYS,
  ROADSHOW_GAZE_VALUES,
  ROADSHOW_INTERACTION_STATE_VALUES,
  ROADSHOW_POSTURE_VALUES,
  ROADSHOW_PROXIMITY_VALUES,
  ROADSHOW_SCENARIO_SLUGS,
  ROADSHOW_SILENCE_VALUES,
  ROADSHOW_SOURCE_VALUES,
  ROADSHOW_SPEECH_PACE_VALUES,
  ROADSHOW_VOICE_ENERGY_VALUES,
  type RoadshowGaze,
  type RoadshowInteractionState,
  type RoadshowPosture,
  type RoadshowProximity,
  type RoadshowScenarioSlug,
  type RoadshowSignal,
  type RoadshowSilence,
  type RoadshowSource,
  type RoadshowSpeechPace,
  type RoadshowVoiceEnergy,
} from "./roadshowSignalTypes.js";

export {
  validateRoadshowSignal,
  type RoadshowSignalValidationResult,
} from "./roadshowSignalValidator.js";

// DEC-063 / Doc 43 v0.2 §9.A — process-local ingester public surface.
// 注意：test-only reset helper 故意**不**在此 barrel 中 re-export；仅经由
// 同目录的 .testing.ts 转发，且只允许 `tests/roadshow/**` 引用（Owner OQ-H，
// 由 boundary test 强制守护）。
// Note: the test-only reset helper is intentionally NOT re-exported here;
// it is forwarded exclusively by the sibling .testing.ts file and may only
// be imported by `tests/roadshow/**` (Owner OQ-H, enforced by the boundary
// test).
export {
  getLatestRoadshowSignal,
  getRoadshowHistory,
  pushRoadshowSignal,
} from "./roadshowSignalIngester.js";

// DEC-063 / Doc 43 v0.2 §9.A — HTTP ingest bridge handlers + flag helper.
// 仅供 `src/websocket/server.ts` 在 createServer 既有 HTTP 路由分支后
// 追加 3 个 if 分支消费（specified-consumer pattern，镜像 Doc 42 v0.3 /
// DEC-061 对 `src/orchestrator/duplexOrchestrator.ts` 的最小化例外）。
// `process.env` 仅在 `isRoadshowIngestEnabled()` 中读取。
// Consumed only by `src/websocket/server.ts` to wire 3 `if` branches after
// the existing HTTP routing branches in `createServer` (specified-consumer
// pattern mirroring the Doc 42 v0.3 / DEC-061 minimal exception applied to
// `src/orchestrator/duplexOrchestrator.ts`). `process.env` is read only
// inside `isRoadshowIngestEnabled()`.
export {
  handleRoadshowHistory,
  handleRoadshowLatest,
  handleRoadshowPost,
  isRoadshowIngestEnabled,
} from "./roadshowHttpHandlers.js";
