/**
 * MTRS filename validator（DEC-078 Phase 3A R-W4 / R-W5）。
 *
 * MTRS filename validator (DEC-078 Phase 3A R-W4 / R-W5).
 *
 * 锁定规则（Owner OQ §5）：
 *   - 必须匹配 `YYYY-MM-DD_<wp-id-lowercase>_<short-tag>.md`；
 *     must match `YYYY-MM-DD_<wp-id-lowercase>_<short-tag>.md`;
 *   - 字符集：仅 ASCII 且仅 `[a-z0-9._-]`；
 *     charset: ASCII only and only `[a-z0-9._-]`;
 *   - 拒绝：`..` / `/` / `\` / 绝对路径 / 非 `.md` / `Docs/` 前缀 / 空 filename；
 *     reject: `..` / `/` / `\` / absolute paths / non-`.md` / `Docs/`
 *     prefix / empty filename;
 *   - 目标路径固定拼接为 `Docs/Manual_Test_Records/<filename>`。
 *     target path is always `Docs/Manual_Test_Records/<filename>`.
 *
 * 此模块是 *pure*：无 I/O / 无 `process.env` / 无 `child_process`。
 * Pure module: no I/O, no `process.env`, no `child_process`.
 */

import { MTRS_TARGET_DIR } from "./mtrsConfig.js";

export interface MtrsFilenameValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  /** Canonical `Docs/Manual_Test_Records/<filename>`；仅在 `ok` 为 true 时填充。 */
  readonly targetRelPath?: string;
}

/** Owner-locked Phase 3A 文件名 schema。 */
export const MTRS_FILENAME_SCHEMA_RE =
  /^\d{4}-\d{2}-\d{2}_[a-z0-9._-]+_[a-z0-9._-]+\.md$/;

/** ASCII 范围内字符 + 仅允许 `[a-z0-9._-]`（lowercase）。 */
const MTRS_FILENAME_CHAR_RE = /^[a-z0-9._-]+$/;

/** ASCII guard：codePoint > 0x7E 或 < 0x20 一律拒。 */
function isAsciiPrintableOnly(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c > 0x7e) return false;
  }
  return true;
}

export function validateMtrsFilename(
  filename: unknown,
): MtrsFilenameValidationResult {
  const errors: string[] = [];

  if (typeof filename !== "string") {
    return { ok: false, errors: ["F1_FILENAME_NOT_STRING"] };
  }
  if (filename.length === 0) {
    return { ok: false, errors: ["F2_FILENAME_EMPTY"] };
  }
  if (filename.length > 256) {
    return { ok: false, errors: ["F3_FILENAME_TOO_LONG"] };
  }
  if (!isAsciiPrintableOnly(filename)) {
    return { ok: false, errors: ["F4_FILENAME_NON_ASCII"] };
  }
  if (filename.includes("..")) {
    errors.push("F5_FILENAME_PATH_TRAVERSAL");
  }
  if (filename.includes("/")) {
    errors.push("F6_FILENAME_CONTAINS_FORWARD_SLASH");
  }
  if (filename.includes("\\")) {
    errors.push("F7_FILENAME_CONTAINS_BACKSLASH");
  }
  if (
    filename.startsWith("/") ||
    /^[A-Za-z]:[\\/]/.test(filename) ||
    filename.startsWith("~")
  ) {
    errors.push("F8_FILENAME_ABSOLUTE_PATH");
  }
  if (
    filename.toLowerCase().startsWith("docs/") ||
    filename.toLowerCase().startsWith("docs\\")
  ) {
    errors.push("F9_FILENAME_HAS_DOCS_PREFIX");
  }
  if (!filename.toLowerCase().endsWith(".md")) {
    errors.push("F10_FILENAME_NOT_MARKDOWN");
  }
  if (!MTRS_FILENAME_CHAR_RE.test(filename)) {
    errors.push("F11_FILENAME_DISALLOWED_CHAR");
  }
  if (!MTRS_FILENAME_SCHEMA_RE.test(filename)) {
    errors.push("F12_FILENAME_SCHEMA_MISMATCH");
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    errors: [],
    targetRelPath: `${MTRS_TARGET_DIR}${filename}`,
  };
}
