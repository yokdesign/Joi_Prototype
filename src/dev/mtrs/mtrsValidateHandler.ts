/**
 * MTRS validate-record HTTP handler（DEC-078 Phase 3A）。
 *
 * MTRS validate-record HTTP handler (DEC-078 Phase 3A).
 *
 * 端点（endpoint）：
 *   POST /api/dev/mtrs/validate-record
 *
 * 锁定不变量（locked invariants — DEC-078 redlines）：
 *   R-W1  flag-gated by `JOI_MTRS_FILE_WRITER_ENABLED`，默认 disabled。
 *         flag-gated by `JOI_MTRS_FILE_WRITER_ENABLED`, default disabled.
 *   R-W2  Origin gate：missing / localhost / 127.0.0.1 / [::1] 才允许；
 *         其它 403。Public origin 永远拒。
 *         Origin gate: only missing / localhost / 127.0.0.1 / [::1]
 *         allowed; everything else 403. Public origin always denied.
 *   R-W3  body cap 256 KiB；超出 413。JSON parse 失败 400。
 *         body cap 256 KiB; over → 413. JSON parse fail → 400.
 *   R-W4  request shape：仅 `{ filename, content }`；任何
 *         `path / absolutePath / overwrite / commit / push /
 *         updateIndex / updateChangelog / updateWorkingOn` 字段 → 400。
 *         request shape: only `{ filename, content }`; any of the
 *         forbidden keys → 400.
 *   R-W5  filename validation：见 `mtrsFilenameValidator.ts`。
 *   R-W6  server-side scrubber：见 `mtrsScrubber.ts`。
 *   R-W7  basic MTRS schema validation：见 `mtrsSchemaValidator.ts`。
 *   R-W8  Phase 3A 不写盘；不调用任何 fs disk-mutation API；可调用
 *         read-only `git` 摘要 helper。
 *         Phase 3A no disk write; no fs disk-mutation API calls; the
 *         read-only `git` summary helper is allowed.
 *   R-W9  dirty-tree hard reject 留给 Phase 3B write-record，本 handler
 *         仅 advisory 报告 `gitStatusSummary` + `dirtyPolicyForWrite`。
 *         dirty-tree hard reject is deferred to Phase 3B; this handler
 *         only advises via `gitStatusSummary` + `dirtyPolicyForWrite`.
 *   R-W10 不发送 roadshow signal；不调 Apple bridge emitter；不重启 runtime；
 *         不触 OPC container；不触 Walla WEM；不直接编辑 Google Drive。
 *         No roadshow signal send; no Apple bridge emitter; no runtime
 *         restart; no OPC container reach; no Walla WEM touch; no Google
 *         Drive mirror edit.
 *   R-W11 不自动 commit / push；不自动改 README / CHANGELOG / WORKING_ON /
 *         DOC_MANIFEST。
 *         No auto-commit / push; no auto-update of README / CHANGELOG /
 *         WORKING_ON / DOC_MANIFEST.
 *   R-W12 本 flag **不可** 与 roadshow signal flag 或 send-enabled console
 *         flag 共用。
 *         This flag MUST NOT share with roadshow signal flag nor
 *         send-enabled console flag.
 */

import type { IncomingMessage, ServerResponse } from "node:http";

import {
  MTRS_ALLOWED_LOCAL_HOSTNAMES,
  MTRS_VALIDATE_MAX_BODY_BYTES,
  isMtrsFileWriterEnabled,
} from "./mtrsConfig.js";
import { validateMtrsFilename } from "./mtrsFilenameValidator.js";
import { scrubMtrsContent } from "./mtrsScrubber.js";
import { validateMtrsSchema } from "./mtrsSchemaValidator.js";
import {
  getMtrsGitStatusSummary,
  type MtrsGitStatusSummary,
} from "./mtrsGitStatus.js";

/** Owner OQ §4 锁定的禁用字段闭集。 */
export const MTRS_FORBIDDEN_REQUEST_KEYS: readonly string[] = [
  "path",
  "absolutePath",
  "overwrite",
  "commit",
  "push",
  "updateIndex",
  "updateChangelog",
  "updateWorkingOn",
];

/** Phase 3A 标准 nextSteps 文案（response envelope 用）。 */
const PHASE_3A_NEXT_STEPS: readonly string[] = [
  "Review validation result",
  "Phase 3A does not write files",
  "Use canonical worker for gate verify / commit",
];

interface SuccessEnvelope {
  readonly ok: true;
  readonly mode: "validate-only";
  readonly filename: string;
  readonly targetRelPath: string;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
  readonly nextSteps: readonly string[];
  readonly gitStatusSummary: MtrsGitStatusSummary;
  readonly dirtyPolicyForWrite: string;
}

interface FailureEnvelope {
  readonly ok: false;
  readonly mode: "validate-only";
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly nextSteps: readonly string[];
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
    mode: "validate-only",
    errors,
    warnings,
    nextSteps: [],
  };
  writeJson(res, status, envelope);
}

export async function handleMtrsValidateRecord(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  // OPTIONS preflight — dev-only CORS surface for the POST validate route.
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
        mode: "validate-only",
        errors: ["E_METHOD_NOT_ALLOWED"],
        warnings: [],
        nextSteps: [],
      }),
    );
    return;
  }

  // R-W1: flag gate FIRST. When off we return a generic 404 (no
  // internal-path leakage) and never touch the body.
  if (!isMtrsFileWriterEnabled()) {
    writeJson(res, 404, {
      ok: false,
      mode: "validate-only",
      errors: ["E_ENDPOINT_NOT_ENABLED"],
      warnings: [],
      nextSteps: [],
    });
    return;
  }

  // R-W2: Origin gate.
  if (!isOriginAllowed(readOriginHeader(req))) {
    fail(res, 403, ["E_ORIGIN_NOT_ALLOWED"]);
    return;
  }

  // Content-Type guard.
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

  // R-W3: body cap.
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

  // R-W4: request shape.
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    fail(res, 400, ["E_REQUEST_NOT_OBJECT"]);
    return;
  }
  const obj = parsed as Record<string, unknown>;
  const forbiddenHits = MTRS_FORBIDDEN_REQUEST_KEYS.filter((k) =>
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

  // R-W5: filename validation.
  const filenameResult = validateMtrsFilename(filename);
  if (!filenameResult.ok) {
    fail(res, 400, filenameResult.errors);
    return;
  }

  // R-W6: server-side scrubber.
  const scrubResult = scrubMtrsContent(content);
  if (!scrubResult.ok) {
    fail(res, 400, scrubResult.errors);
    return;
  }

  // R-W7: schema validation.
  const schemaResult = validateMtrsSchema(content);
  if (!schemaResult.ok) {
    fail(res, 400, schemaResult.errors, schemaResult.warnings);
    return;
  }

  // R-W8 / R-W9 advisory: collect git status summary (read-only).
  const gitStatusSummary = await getMtrsGitStatusSummary();

  // Success.
  const envelope: SuccessEnvelope = {
    ok: true,
    mode: "validate-only",
    filename,
    targetRelPath: filenameResult.targetRelPath!,
    warnings: schemaResult.warnings,
    errors: [],
    nextSteps: PHASE_3A_NEXT_STEPS,
    gitStatusSummary,
    dirtyPolicyForWrite: gitStatusSummary.dirtyPolicyForWrite,
  };
  writeJson(res, 200, envelope);
}
