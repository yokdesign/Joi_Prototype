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
