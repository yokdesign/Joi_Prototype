/**
 * MTRS write-record HTTP handler（DEC-078 Phase 3B）。
 *
 * MTRS write-record HTTP handler (DEC-078 Phase 3B).
 *
 * 端点（endpoint）：
 *   POST /api/dev/mtrs/write-record
 *
 * 锁定不变量（locked invariants — DEC-078 redlines + Owner Phase 3B
 * kickoff §1..§5）：
 *   R-W1   flag-gated by `JOI_MTRS_FILE_WRITER_ENABLED`，默认 disabled。
 *          per-call parse via `isMtrsFileWriterEnabled()`，never cached；
 *          off 时直接 404 + `E_ENDPOINT_NOT_ENABLED`，body 不读。
 *          Flag-gated by `JOI_MTRS_FILE_WRITER_ENABLED`, default
 *          disabled; per-call parse via `isMtrsFileWriterEnabled()`,
 *          never cached; when off returns 404 +
 *          `E_ENDPOINT_NOT_ENABLED` without reading the body.
 *   R-W2   Origin gate：missing / localhost / 127.0.0.1 / [::1] 允许；
 *          其它 403。Public origin 永远拒。
 *          Origin gate: only missing / localhost / 127.0.0.1 / [::1]
 *          allowed; everything else 403.
 *   R-W3   body cap 256 KiB → 413；JSON parse fail → 400。
 *          body cap 256 KiB → 413; JSON parse fail → 400.
 *   R-W4   request shape：仅 `{ filename, content }`；任何
 *          `path / absolutePath / overwrite / force / replace /
 *          commit / push / updateIndex / updateChangelog /
 *          updateWorkingOn / updateManifest` → 400。
 *          request shape: only `{ filename, content }`; any of the
 *          11 forbidden keys → 400.
 *   R-W5   filename validation 复用 Phase 3A `mtrsFilenameValidator`。
 *          filename validation reuses Phase 3A validator.
 *   R-W6   server-side scrubber 复用 Phase 3A `mtrsScrubber`。
 *          scrubber reuses Phase 3A.
 *   R-W7   MTRS schema validation 复用 Phase 3A `mtrsSchemaValidator`。
 *          schema validation reuses Phase 3A.
 *   R-W8   Phase 3B hard dirty-tree gate：除 Walla WEM untracked report
 *          外，任何 M / A / D / ?? → 409 + `E_DIRTY_TREE_REJECTED`。
 *          通过 `mtrsGitStatus.getMtrsGitPorcelain()` (read-only) +
 *          `mtrsDirtyTreeGate.decideMtrsDirtyTree()` (pure) 联合判定。
 *          Phase 3B hard dirty-tree gate: except for the Walla WEM
 *          untracked report, any M / A / D / ?? → 409 +
 *          `E_DIRTY_TREE_REJECTED`. Decision is jointly produced by
 *          `mtrsGitStatus.getMtrsGitPorcelain()` (read-only) and
 *          `mtrsDirtyTreeGate.decideMtrsDirtyTree()` (pure).
 *   R-W9   target path resolve + `startsWith` 二次校验：解析后的
 *          absolute path 必须以 `<repoRoot>/Docs/Manual_Test_Records/`
 *          为严格前缀（含 path separator），否则 409 +
 *          `E_TARGET_PATH_ESCAPED_WHITELIST`。
 *          Target path resolve + `startsWith` second check: the
 *          resolved absolute path MUST have
 *          `<repoRoot>/Docs/Manual_Test_Records/` as a strict prefix
 *          (including the path separator), else 409 +
 *          `E_TARGET_PATH_ESCAPED_WHITELIST`.
 *   R-W10  fs.writeFile 必须使用 `{ flag: "wx" }` no-overwrite 模式。
 *          - `EEXIST` → 409 + `E_TARGET_FILE_EXISTS`；
 *          - `ENOENT` (parent dir 不存在) → 409 +
 *            `E_TARGET_DIR_MISSING`（不递归 mkdir）；
 *          - 其它 fs error → 500 + `E_FS_WRITE_FAILED`。
 *          fs.writeFile MUST use `{ flag: "wx" }` no-overwrite mode.
 *          - `EEXIST` → 409 + `E_TARGET_FILE_EXISTS`;
 *          - `ENOENT` (parent dir missing) → 409 +
 *            `E_TARGET_DIR_MISSING` (no recursive mkdir);
 *          - other fs error → 500 + `E_FS_WRITE_FAILED`.
 *   R-W11  Phase 3B 不调用 git mutation 子命令 / 不 `git add` /
 *          不 `git commit` / 不 `git push` / 不自动更新 README /
 *          CHANGELOG / WORKING_ON / DOC_MANIFEST。本 handler 是
 *          整个 `src/dev/mtrs/**` 中唯一允许出现 `fs.writeFile` 调用
 *          的实现单点（由 `mtrsBoundary.test.ts` 静态扫描守护：
 *          其它 dev/mtrs 文件 0 命中；本 handler 命中必须严格携带
 *          `{ flag: "wx" }` no-overwrite literal）。
 *          Phase 3B does NOT invoke any git mutation subcommand /
 *          NOT git add / NOT git commit / NOT git push / NOT
 *          auto-update README / CHANGELOG / WORKING_ON /
 *          DOC_MANIFEST. This handler is the ONLY implementation
 *          site within `src/dev/mtrs/**` where `fs.writeFile` may
 *          appear (statically scanned by `mtrsBoundary.test.ts`:
 *          other dev/mtrs files have zero hits; the hit in this
 *          handler MUST carry the `{ flag: "wx" }` no-overwrite
 *          literal).
 *   R-W12  本 flag **不可**与 roadshow signal flag 或 send-enabled
 *          console flag 共用（继承 Phase 3A R-W12）。
 *          The flag MUST NOT be shared with the roadshow signal flag
 *          nor any send-enabled console flag (inherits Phase 3A
 *          R-W12).
 *
 * Response envelope（locked shape，Owner kickoff §2 / §9）：
 *   - 成功：`{ ok: true, mode: "write-record", filename, targetRelPath,
 *     bytesWritten, warnings, errors: [], nextSteps: [...] }`
 *   - 失败：`{ ok: false, mode: "write-record", errors: [...],
 *     warnings: [...], nextSteps: [] }`
 *   - 永不包含真实 dirty 文件路径或内容（除聚合 count 外），
 *     永不包含 secret 命中正文（scrubber 不回显），
 *     永不包含 `commit` / `push` / `force` / `overwrite` 等字段。
 */

import type { IncomingMessage, ServerResponse } from "node:http";
import { writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

import {
  MTRS_ALLOWED_LOCAL_HOSTNAMES,
  MTRS_TARGET_DIR,
  MTRS_VALIDATE_MAX_BODY_BYTES,
  isMtrsFileWriterEnabled,
} from "./mtrsConfig.js";
import { validateMtrsFilename } from "./mtrsFilenameValidator.js";
import { scrubMtrsContent } from "./mtrsScrubber.js";
import { validateMtrsSchema } from "./mtrsSchemaValidator.js";
import {
  getMtrsGitPorcelain,
  getMtrsGitStatusSummary,
  type MtrsGitStatusSummary,
} from "./mtrsGitStatus.js";
import { decideMtrsDirtyTree } from "./mtrsDirtyTreeGate.js";

/** Owner Phase 3B kickoff §1 锁定的禁用字段闭集（11 keys）。 */
export const MTRS_WRITE_FORBIDDEN_REQUEST_KEYS: readonly string[] = [
  "path",
  "absolutePath",
  "overwrite",
  "force",
  "replace",
  "commit",
  "push",
  "updateIndex",
  "updateChangelog",
  "updateWorkingOn",
  "updateManifest",
];

/** Phase 3B 标准 nextSteps 文案（response envelope 用）。 */
const PHASE_3B_NEXT_STEPS: readonly string[] = [
  "Review git diff",
  "Run bash scripts/joi-after-action-gate.sh verify",
  "Run gate commit manually from HIMO-KL-JOI canonical worker",
];

interface SuccessEnvelope {
  readonly ok: true;
  readonly mode: "write-record";
  readonly filename: string;
  readonly targetRelPath: string;
  readonly bytesWritten: number;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
  readonly nextSteps: readonly string[];
  readonly gitStatusSummary: MtrsGitStatusSummary;
}

interface FailureEnvelope {
  readonly ok: false;
  readonly mode: "write-record";
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly nextSteps: readonly string[];
}

export interface MtrsWriteHandlerOptions {
  /**
   * Override the repository root used for dirty-tree probe and the
   * `Docs/Manual_Test_Records/` whitelist resolution. Defaults to
   * `process.cwd()`. Used by tests to point at a temp repo.
   */
  readonly repoRoot?: string;
}

function writeJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
): void {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(payload));
}

function readOriginHeader(req: IncomingMessage): string | undefined {
  const value = req.headers["origin"];
  if (Array.isArray(value)) return value[0];
  return value;
}

function isOriginAllowed(originHeader: string | undefined): boolean {
  if (originHeader === undefined || originHeader === "") return true;
  let parsed: URL;
  try {
    parsed = new URL(originHeader);
  } catch {
    return false;
  }
  const stripped = parsed.hostname.replace(/^\[/, "").replace(/\]$/, "");
  return MTRS_ALLOWED_LOCAL_HOSTNAMES.has(stripped);
}

async function readBodyWithCap(
  req: IncomingMessage,
  cap: number,
): Promise<
  | { ok: true; body: string }
  | { ok: false; status: 413 | 400; reason: string }
> {
  let received = 0;
  const chunks: Buffer[] = [];
  try {
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk)
        ? chunk
        : typeof chunk === "string"
          ? Buffer.from(chunk, "utf8")
          : Buffer.from(chunk as ArrayBufferLike);
      received += buf.length;
      if (received > cap) {
        return {
          ok: false,
          status: 413,
          reason: "body exceeds 256 KiB cap",
        };
      }
      chunks.push(buf);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "body read error";
    return { ok: false, status: 400, reason: `body read error: ${message}` };
  }
  return { ok: true, body: Buffer.concat(chunks).toString("utf8") };
}

function fail(
  res: ServerResponse,
  status: number,
  errors: readonly string[],
  warnings: readonly string[] = [],
): void {
  const envelope: FailureEnvelope = {
    ok: false,
    mode: "write-record",
    errors,
    warnings,
    nextSteps: [],
  };
  writeJson(res, status, envelope);
}

export async function handleMtrsWriteRecord(
  req: IncomingMessage,
  res: ServerResponse,
  options: MtrsWriteHandlerOptions = {},
): Promise<void> {
  const repoRoot = options.repoRoot ?? process.cwd();

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-methods": "POST",
      "access-control-allow-origin": "*",
    });
    res.end();
    return;
  }
  if (req.method !== "POST") {
    res.writeHead(405, {
      "content-type": "application/json; charset=utf-8",
      allow: "POST",
    });
    res.end(
      JSON.stringify({
        ok: false,
        mode: "write-record",
        errors: ["E_METHOD_NOT_ALLOWED"],
        warnings: [],
        nextSteps: [],
      }),
    );
    return;
  }

  if (!isMtrsFileWriterEnabled()) {
    writeJson(res, 404, {
      ok: false,
      mode: "write-record",
      errors: ["E_ENDPOINT_NOT_ENABLED"],
      warnings: [],
      nextSteps: [],
    });
    return;
  }

  if (!isOriginAllowed(readOriginHeader(req))) {
    fail(res, 403, ["E_ORIGIN_NOT_ALLOWED"]);
    return;
  }

  const rawContentType = req.headers["content-type"];
  const contentType = Array.isArray(rawContentType)
    ? rawContentType[0]
    : rawContentType;
  if (
    typeof contentType !== "string" ||
    !contentType.toLowerCase().split(";")[0]?.trim().startsWith("application/json")
  ) {
    fail(res, 415, ["E_CONTENT_TYPE_NOT_JSON"]);
    return;
  }

  const bodyResult = await readBodyWithCap(req, MTRS_VALIDATE_MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    fail(
      res,
      bodyResult.status,
      bodyResult.status === 413 ? ["E_BODY_TOO_LARGE"] : ["E_BODY_READ_ERROR"],
    );
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyResult.body);
  } catch {
    fail(res, 400, ["E_JSON_PARSE_FAILED"]);
    return;
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    fail(res, 400, ["E_REQUEST_NOT_OBJECT"]);
    return;
  }
  const obj = parsed as Record<string, unknown>;
  const forbiddenHits = MTRS_WRITE_FORBIDDEN_REQUEST_KEYS.filter((k) =>
    Object.prototype.hasOwnProperty.call(obj, k),
  );
  if (forbiddenHits.length > 0) {
    fail(
      res,
      400,
      forbiddenHits.map((k) => `E_FORBIDDEN_FIELD:${k}`),
    );
    return;
  }
  const filename = obj.filename;
  const content = obj.content;
  if (filename === undefined || content === undefined) {
    fail(res, 400, ["E_MISSING_REQUIRED_FIELD"]);
    return;
  }
  if (typeof filename !== "string") {
    fail(res, 400, ["E_FILENAME_NOT_STRING"]);
    return;
  }
  if (typeof content !== "string") {
    fail(res, 400, ["E_CONTENT_NOT_STRING"]);
    return;
  }

  const filenameResult = validateMtrsFilename(filename);
  if (!filenameResult.ok) {
    fail(res, 400, filenameResult.errors);
    return;
  }

  const scrubResult = scrubMtrsContent(content);
  if (!scrubResult.ok) {
    fail(res, 400, scrubResult.errors);
    return;
  }

  const schemaResult = validateMtrsSchema(content);
  if (!schemaResult.ok) {
    fail(res, 400, schemaResult.errors, schemaResult.warnings);
    return;
  }

  // R-W8 dirty-tree HARD gate (Phase 3B).
  const porcelain = await getMtrsGitPorcelain(repoRoot);
  if (porcelain === null) {
    fail(res, 409, ["E_GIT_STATUS_UNAVAILABLE"]);
    return;
  }
  const dirtyDecision = decideMtrsDirtyTree(porcelain);
  if (!dirtyDecision.authorized) {
    // Carry the unauthorizedDirtyCount in nextSteps prose only? No —
    // the envelope must not leak file paths. We surface the rule code
    // only; the operator can inspect their own working tree separately.
    fail(res, 409, dirtyDecision.reasons);
    return;
  }

  // R-W9 target path resolve + startsWith second check.
  const targetDirAbs = resolve(repoRoot, MTRS_TARGET_DIR);
  const targetAbsPath = resolve(targetDirAbs, filename);
  if (!targetAbsPath.startsWith(targetDirAbs + sep)) {
    fail(res, 409, ["E_TARGET_PATH_ESCAPED_WHITELIST"]);
    return;
  }

  // R-W10 fs.writeFile with no-overwrite `wx` flag (this is the only
  // fs disk-mutation call in the entire `src/dev/mtrs/**` boundary —
  // any other site is statically rejected by `mtrsBoundary.test.ts`).
  // 不递归 mkdir — 父目录缺失直接 409，由 Owner / governance 决定如何
  // 创建目录（DEC-078 红线之外的目录创建语义需要单独 DEC）。
  const bytesWritten = Buffer.byteLength(content, "utf8");
  try {
    await writeFile(targetAbsPath, content, { flag: "wx" });
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "EEXIST") {
      fail(res, 409, ["E_TARGET_FILE_EXISTS"]);
      return;
    }
    if (code === "ENOENT") {
      fail(res, 409, ["E_TARGET_DIR_MISSING"]);
      return;
    }
    fail(res, 500, ["E_FS_WRITE_FAILED"]);
    return;
  }

  // Best-effort: include a post-write git status summary for the UI
  // (read-only, advisory). On any failure we degrade gracefully.
  let gitStatusSummary: MtrsGitStatusSummary;
  try {
    gitStatusSummary = await getMtrsGitStatusSummary(repoRoot);
  } catch {
    gitStatusSummary = {
      available: false,
      branch: null,
      headShort: null,
      clean: false,
      dirtyCount: 0,
      dirtyPolicyForWrite:
        "write-record will reject any dirty file except Walla WEM untracked",
    };
  }

  const envelope: SuccessEnvelope = {
    ok: true,
    mode: "write-record",
    filename,
    targetRelPath: filenameResult.targetRelPath!,
    bytesWritten,
    warnings: schemaResult.warnings,
    errors: [],
    nextSteps: PHASE_3B_NEXT_STEPS,
    gitStatusSummary,
  };
  writeJson(res, 200, envelope);
}
