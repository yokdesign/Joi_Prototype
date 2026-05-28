/**
 * `src/dev/mtrs/` public re-exports（DEC-078 Phase 3A）。
 *
 * `src/dev/mtrs/` public re-exports (DEC-078 Phase 3A).
 *
 * 严格 dev-only：本 barrel 仅服务 `src/dev/mtrs/**` 与 `tests/dev/mtrs/**`
 * 消费者，加上 `src/websocket/server.ts` 这个唯一的 *specified consumer*
 * （它在既有 HTTP routing 后追加 *单* 个 `if` 分支消费 validate handler；
 * 模式镜像 DEC-063 §10.A 对 roadshow 的最小化例外）。
 *
 * Strictly dev-only: this barrel only serves consumers under
 * `src/dev/mtrs/**` and `tests/dev/mtrs/**`, plus `src/websocket/server.ts`
 * as the SOLE *specified consumer* (it appends a single `if` branch after
 * the existing HTTP routing to consume the validate handler; mirrors the
 * DEC-063 §10.A minimal exception applied to roadshow).
 *
 * 本 barrel **不**进入 `ClientMessage` / `ServerMessage` 联合，**不**进入
 * WebSocket envelope，**不**进入 Unity-facing contract。任何对该边界的
 * 扩展（含 Phase 3B write-record）必须由独立 WP / DEC update 立案。
 *
 * This barrel does NOT enter the `ClientMessage` / `ServerMessage`
 * unions, does NOT enter the WebSocket envelope, and does NOT enter the
 * Unity-facing contract. Any extension of that boundary (including
 * Phase 3B write-record) requires a separate WP / DEC update.
 */

export {
  MTRS_ALLOWED_LOCAL_HOSTNAMES,
  MTRS_FILE_WRITER_FLAG_KEY,
  MTRS_TARGET_DIR,
  MTRS_VALIDATE_MAX_BODY_BYTES,
  MTRS_VALIDATE_MAX_CONTENT_BYTES,
  isMtrsFileWriterEnabled,
} from "./mtrsConfig.js";

export {
  MTRS_FILENAME_SCHEMA_RE,
  validateMtrsFilename,
  type MtrsFilenameValidationResult,
} from "./mtrsFilenameValidator.js";

export {
  getMtrsScrubberRuleCodes,
  scrubMtrsContent,
  type MtrsScrubResult,
} from "./mtrsScrubber.js";

export {
  validateMtrsSchema,
  type MtrsSchemaValidationResult,
} from "./mtrsSchemaValidator.js";

export {
  getMtrsGitStatusSummary,
  type MtrsGitStatusSummary,
} from "./mtrsGitStatus.js";

export {
  MTRS_FORBIDDEN_REQUEST_KEYS,
  handleMtrsValidateRecord,
} from "./mtrsValidateHandler.js";
