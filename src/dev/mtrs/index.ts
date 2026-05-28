/**
 * `src/dev/mtrs/` public re-exports（DEC-078 Phase 3A + Phase 3B）。
 *
 * `src/dev/mtrs/` public re-exports (DEC-078 Phase 3A + Phase 3B).
 *
 * 严格 dev-only：本 barrel 仅服务 `src/dev/mtrs/**` 与 `tests/dev/mtrs/**`
 * 消费者，加上 `src/websocket/server.ts` 这个唯一的 *specified consumer*
 * （它在既有 HTTP routing 后追加 *两* 个并列 `if` 分支：一个消费
 * validate handler（Phase 3A），一个消费 write handler（Phase 3B）；模式
 * 镜像 DEC-063 §10.A 对 roadshow 的最小化例外）。
 *
 * Strictly dev-only: this barrel only serves consumers under
 * `src/dev/mtrs/**` and `tests/dev/mtrs/**`, plus `src/websocket/server.ts`
 * as the SOLE *specified consumer* (it appends two parallel `if`
 * branches after the existing HTTP routing — one for the validate
 * handler (Phase 3A) and one for the write handler (Phase 3B);
 * mirrors the DEC-063 §10.A minimal exception applied to roadshow).
 *
 * 本 barrel **不**进入 `ClientMessage` / `ServerMessage` 联合，**不**进入
 * WebSocket envelope，**不**进入 Unity-facing contract。Phase 3B 写盘
 * 端点不做 git mutation（no `git add` / `git commit` / `git push`），
 * 不自动更新 README / CHANGELOG / WORKING_ON / DOC_MANIFEST；
 * 任何对该边界的进一步扩展（含 Phase 3C / 3D 假设方向）必须由独立 WP /
 * DEC update 立案。
 *
 * This barrel does NOT enter the `ClientMessage` / `ServerMessage`
 * unions, does NOT enter the WebSocket envelope, and does NOT enter the
 * Unity-facing contract. The Phase 3B writer never invokes git
 * mutation (no `git add` / `git commit` / `git push`) and never
 * auto-updates README / CHANGELOG / WORKING_ON / DOC_MANIFEST; any
 * further extension of that boundary (including any speculative
 * Phase 3C / 3D direction) requires a separate WP / DEC update.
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
  getMtrsGitPorcelain,
  getMtrsGitStatusSummary,
  type MtrsGitStatusSummary,
} from "./mtrsGitStatus.js";

export {
  decideMtrsDirtyTree,
  isWallaWemUntrackedPorcelainLine,
  type MtrsDirtyTreeDecision,
} from "./mtrsDirtyTreeGate.js";

export {
  MTRS_FORBIDDEN_REQUEST_KEYS,
  handleMtrsValidateRecord,
} from "./mtrsValidateHandler.js";

export {
  MTRS_WRITE_FORBIDDEN_REQUEST_KEYS,
  handleMtrsWriteRecord,
  type MtrsWriteHandlerOptions,
} from "./mtrsWriteHandler.js";
