/**
 * MTRS File Writer config / feature-flag helpers
 * （DEC-078 Phase 3A validate-only）。
 *
 * MTRS File Writer config / feature-flag helpers
 * (DEC-078 Phase 3A validate-only).
 *
 * 锁定语义（locked semantics）：
 *   - Feature flag：`JOI_MTRS_FILE_WRITER_ENABLED`。
 *     Feature flag: `JOI_MTRS_FILE_WRITER_ENABLED`.
 *   - Default：`false`。仅字面量 `"true"` 启用。
 *     Default `false`. Only the literal `"true"` enables.
 *   - Per-call parse，never cached。
 *     Per-call parse, never cached.
 *   - `process.env` 仅在 `isMtrsFileWriterEnabled()` 内部读取，
 *     是本模块**唯一**的 `process.env` 读点（mirrors DEC-063 OQ-C
 *     的 roadshow flag 模式）。
 *     `process.env` is read only inside `isMtrsFileWriterEnabled()`,
 *     the sole `process.env` read site in this module (mirrors the
 *     DEC-063 OQ-C roadshow flag pattern).
 *
 * Phase boundaries (DEC-078 redlines R-W1..R-W12)：
 *   - 共享同一 flag 仅意味着 endpoint disabled-by-default；
 *     Phase 3A 仅授权 validate-only，**不**包含 write-record；
 *     write-record 路由的实现由 Phase 3B 独立 WP 携带。
 *     Sharing this flag merely means the endpoint is disabled by
 *     default; Phase 3A only authorizes validate-only and does NOT
 *     include write-record. The write-record route lands in a
 *     dedicated Phase 3B work package.
 *   - 本 flag **不可与** roadshow signal flag
 *     (`JOI_ROADSHOW_INGEST_ENABLED`) / 任何 send-enabled console
 *     flag 共用（DEC-078 R-W12）。
 *     This flag MUST NOT be shared with the roadshow signal flag
 *     (`JOI_ROADSHOW_INGEST_ENABLED`) nor any send-enabled console
 *     flag (DEC-078 R-W12).
 */

/** Owner-locked flag key（与 README / DEC-078 文本字面一致）。 */
export const MTRS_FILE_WRITER_FLAG_KEY = "JOI_MTRS_FILE_WRITER_ENABLED";

/** Phase 3A body cap：256 KiB（DEC-078 R-W3 / Owner OQ §3 锁定）。 */
export const MTRS_VALIDATE_MAX_BODY_BYTES = 256 * 1024;

/** Phase 3A 内容字段上限：200 KiB（scrubber R10 上限；body cap 之内）。 */
export const MTRS_VALIDATE_MAX_CONTENT_BYTES = 200 * 1024;

/** Phase 3A canonical 目标目录前缀（拼接 targetRelPath 用）。 */
export const MTRS_TARGET_DIR = "Docs/Manual_Test_Records/";

/** Origin gate：DEC-078 R-W2 锁定的本地 hostname 闭集。 */
export const MTRS_ALLOWED_LOCAL_HOSTNAMES: ReadonlySet<string> = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
]);

/**
 * Feature flag 唯一读取点（DEC-078 R-W1）。
 *
 * The sole feature-flag read site (DEC-078 R-W1).
 *
 * 仅字面量 `"true"` 启用；空串 / `"True"` / `"1"` 等一律 `false`。
 * Only the literal `"true"` enables; empty / `"True"` / `"1"` / etc.
 * all evaluate to `false`.
 */
export function isMtrsFileWriterEnabled(): boolean {
  return process.env[MTRS_FILE_WRITER_FLAG_KEY] === "true";
}
