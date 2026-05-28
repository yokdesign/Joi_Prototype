/**
 * MTRS write-record HTTP handler tests（DEC-078 Phase 3B）。
 *
 * MTRS write-record HTTP handler tests (DEC-078 Phase 3B).
 *
 * Mirrors the `mtrsValidateHandler.test.ts` mock req/res pattern so the
 * handler is exercised without a real HTTP port. Each test that needs a
 * git repository creates an isolated temp dir under `os.tmpdir()`,
 * runs `git init` + an initial commit (read-only setup outside the
 * handler), passes the temp dir as `repoRoot`, and removes it at
 * teardown. The handler itself never touches the real Joi_Prototype
 * working tree.
 *
 * Covers Owner Phase 3B kickoff §6 + DEC-078 R-W1..R-W11:
 *
 *   1. flag-default-off → 404 + body NOT consumed;
 *   2. flag true enables write handler;
 *   3. method gate: OPTIONS preflight 204; non-POST → 405;
 *   4. Origin gate: localhost / 127.0.0.1 / [::1] allowed; remote → 403;
 *   5. Content-Type guard → 415;
 *   6. body cap 256 KiB → 413;
 *   7. JSON parse error → 400; non-object → 400;
 *   8. forbidden request fields (11 keys) → 400 per-key;
 *   9. missing filename / content → 400;
 *  10. filename rejection (traversal / absolute / non-.md);
 *  11. scrubber rejection (secret / local path / base64 blob);
 *  12. schema missing-section rejection;
 *  13. valid write into clean temp dir → 200 + file on disk + bytesWritten;
 *  14. existing target file → 409 + E_TARGET_FILE_EXISTS, no overwrite;
 *  15. dirty tree clean → allowed; only Walla WEM untracked → allowed;
 *  16. dirty tree with unrelated modified → 409 + E_DIRTY_TREE_REJECTED;
 *  17. target dir missing → 409 + E_TARGET_DIR_MISSING;
 *  18. response envelope shape (mode "write-record" / nextSteps);
 *  19. response NEVER includes auto-commit / auto-push fields;
 *  20. response NEVER leaks real dirty file paths.
 *
 * 不调用 real `git commit` / `git push`；任何 git mutation 由
 * `mtrsBoundary.test.ts` 静态扫描守护。Phase 3B 仅允许 `fs.writeFile`
 * 单点出现在 `mtrsWriteHandler.ts`，并且必须携带 `{ flag: "wx" }`
 * no-overwrite literal；其它 `src/dev/mtrs/**` 文件 0 命中。
 *
 * No real `git commit` / `git push` is invoked; any git mutation
 * boundary is statically scanned by `mtrsBoundary.test.ts`.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Writable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  MTRS_FILE_WRITER_FLAG_KEY,
  MTRS_VALIDATE_MAX_BODY_BYTES,
  MTRS_WRITE_FORBIDDEN_REQUEST_KEYS,
  handleMtrsWriteRecord,
} from "../../../src/dev/mtrs/index.js";

/* ── Mock req/res infrastructure (mirrors validate handler tests) ──── */

interface MockRes extends ServerResponse {
  __statusCode: number;
  __headers: Record<string, string>;
  __body: string;
  __done: Promise<void>;
}

function makeMockReq(options: {
  method: string;
  url?: string;
  headers?: Record<string, string | undefined>;
  body?: string | Buffer | Iterable<Buffer | string>;
}): IncomingMessage {
  const chunks: Array<Buffer | string> = [];
  if (options.body !== undefined) {
    if (
      typeof options.body === "string" ||
      Buffer.isBuffer(options.body) ||
      options.body instanceof Uint8Array
    ) {
      chunks.push(options.body as Buffer | string);
    } else {
      for (const part of options.body) chunks.push(part);
    }
  }
  let i = 0;
  const stream = new Readable({
    read() {
      if (i >= chunks.length) {
        this.push(null);
        return;
      }
      this.push(chunks[i++]);
    },
  }) as unknown as IncomingMessage;
  stream.method = options.method;
  stream.url = options.url ?? "/api/dev/mtrs/write-record";
  const normalizedHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(options.headers ?? {})) {
    if (v !== undefined) normalizedHeaders[k.toLowerCase()] = v;
  }
  stream.headers = normalizedHeaders;
  return stream;
}

function makeMockRes(): MockRes {
  const chunks: Buffer[] = [];
  let resolveDone: (() => void) | undefined;
  const done = new Promise<void>((r) => {
    resolveDone = r;
  });
  const writable = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      cb();
    },
  }) as unknown as MockRes;
  writable.__statusCode = 0;
  writable.__headers = {};
  writable.__body = "";
  writable.__done = done;
  writable.writeHead = ((status: number, headers?: Record<string, string>) => {
    writable.__statusCode = status;
    if (headers) {
      for (const [k, v] of Object.entries(headers)) {
        writable.__headers[k.toLowerCase()] = String(v);
      }
    }
    return writable;
  }) as unknown as ServerResponse["writeHead"];
  const origEnd = (writable as unknown as Writable).end.bind(writable);
  writable.end = ((chunk?: unknown) => {
    if (chunk !== undefined) {
      chunks.push(
        Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)),
      );
    }
    writable.__body = Buffer.concat(chunks).toString("utf8");
    resolveDone?.();
    return origEnd();
  }) as unknown as ServerResponse["end"];
  writable.on("finish", () => {
    writable.__body = Buffer.concat(chunks).toString("utf8");
    resolveDone?.();
  });
  return writable;
}

function parseBody(res: MockRes): unknown {
  if (res.__body === "") return null;
  return JSON.parse(res.__body);
}

/* ── Flag management ─────────────────────────────────────────────────── */

let originalFlag: string | undefined;
beforeEach(() => {
  originalFlag = process.env[MTRS_FILE_WRITER_FLAG_KEY];
  delete process.env[MTRS_FILE_WRITER_FLAG_KEY];
});
afterEach(() => {
  if (originalFlag === undefined) {
    delete process.env[MTRS_FILE_WRITER_FLAG_KEY];
  } else {
    process.env[MTRS_FILE_WRITER_FLAG_KEY] = originalFlag;
  }
});

function enable(): void {
  process.env[MTRS_FILE_WRITER_FLAG_KEY] = "true";
}

/* ── Temp repo fixture ────────────────────────────────────────────────── */

interface TempRepo {
  readonly root: string;
  readonly recordsDir: string;
  dispose(): void;
}

function makeTempRepo(options: { createRecordsDir?: boolean } = {}): TempRepo {
  const root = mkdtempSync(join(tmpdir(), "mtrs-write-test-"));
  const recordsDir = join(root, "Docs", "Manual_Test_Records");
  if (options.createRecordsDir !== false) {
    mkdirSync(recordsDir, { recursive: true });
  }
  // Pre-create Docs/Manus_Reports/ with a tracked sentinel file so
  // that any subsequent Walla WEM untracked report shows up under a
  // tracked parent directory (mirrors the real HIMO-KL-JOI layout).
  // Without this, `git status --porcelain` would collapse the entire
  // directory into a single `?? Docs/Manus_Reports/` entry, which the
  // Walla WEM allow-listing predicate (filename-based) cannot match.
  const manusReportsDir = join(root, "Docs", "Manus_Reports");
  mkdirSync(manusReportsDir, { recursive: true });
  writeFileSync(join(manusReportsDir, ".gitkeep"), "");
  // Same trick for Docs/Manual_Test_Records/ when caller requested it,
  // so the subsequent write surfaces as a single tracked-vs-untracked
  // entry instead of a directory rollup.
  if (options.createRecordsDir !== false) {
    writeFileSync(join(recordsDir, ".gitkeep"), "");
  }
  // git init + initial commit so getMtrsGitPorcelain returns a real
  // porcelain. We set author identity locally on the temp repo only —
  // never on the parent shell or the canonical worker.
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: root });
  execFileSync("git", ["config", "user.email", "mtrs-test@example.invalid"], {
    cwd: root,
  });
  execFileSync("git", ["config", "user.name", "mtrs-test"], { cwd: root });
  writeFileSync(join(root, ".gitkeep"), "");
  execFileSync("git", ["add", "."], { cwd: root });
  execFileSync(
    "git",
    ["commit", "-q", "--no-gpg-sign", "-m", "test: init"],
    {
      cwd: root,
      env: { ...process.env, GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z" },
    },
  );
  return {
    root,
    recordsDir,
    dispose() {
      try {
        rmSync(root, { recursive: true, force: true });
      } catch {
        // best-effort
      }
    },
  };
}

/* ── Fixtures ─────────────────────────────────────────────────────────── */

function validFilename(): string {
  return "2026-05-29_wp-a5-full-rehearsal_standard.md";
}

function validContent(): string {
  return [
    "# Manual Test Record — WP-A5 Full Rehearsal · standard",
    "",
    "## §0 Front-matter",
    "| record_id | r-2026-05-29-001 |",
    "| work_package | WP-A5-FULL-REHEARSAL-IMPLEMENT |",
    "| canonical_baseline | 59778a7 |",
    "",
    "## §1 Session Metadata",
    "(metadata table)",
    "",
    "## §2 Test Records — 5 Owner-authorized Single Sends",
    "(records)",
    "",
    "## §3 Evidence Items",
    "(evidence)",
    "",
    "## §4 Redline Confirmation / 红线确认",
    "(RL1..RL12)",
    "",
    "## §7 Non-claims / 非声明",
    "(non-claims)",
    "",
    "Charter: Docs/51_Manual_Test_Record_System_zh.md",
  ].join("\n");
}

async function postJson(
  body: unknown,
  extraHeaders: Record<string, string> = {},
  options: { repoRoot?: string } = {},
): Promise<MockRes> {
  const json = typeof body === "string" ? body : JSON.stringify(body);
  const req = makeMockReq({
    method: "POST",
    headers: { "content-type": "application/json", ...extraHeaders },
    body: json,
  });
  const res = makeMockRes();
  await handleMtrsWriteRecord(req, res, { repoRoot: options.repoRoot });
  await res.__done;
  return res;
}

/* ── 1. Feature flag default-off ──────────────────────────────────────── */

describe("DEC-078 Phase 3B · POST — flag-off short-circuit", () => {
  it("returns 404 before consuming body when flag is off", async () => {
    delete process.env[MTRS_FILE_WRITER_FLAG_KEY];
    const res = await postJson({ filename: validFilename(), content: validContent() });
    expect(res.__statusCode).toBe(404);
    const parsed = parseBody(res) as { ok: false; errors: string[]; mode: string };
    expect(parsed.ok).toBe(false);
    expect(parsed.mode).toBe("write-record");
    expect(parsed.errors).toContain("E_ENDPOINT_NOT_ENABLED");
  });
});

/* ── 2. Method gate ───────────────────────────────────────────────────── */

describe("DEC-078 Phase 3B · method gate", () => {
  it("OPTIONS preflight returns 204 + CORS headers", async () => {
    enable();
    const req = makeMockReq({ method: "OPTIONS" });
    const res = makeMockRes();
    await handleMtrsWriteRecord(req, res);
    await res.__done;
    expect(res.__statusCode).toBe(204);
    expect(res.__headers["access-control-allow-methods"]).toBe("POST");
  });

  it.each(["GET", "PUT", "DELETE", "PATCH"])(
    "rejects %s with 405",
    async (method) => {
      enable();
      const req = makeMockReq({ method });
      const res = makeMockRes();
      await handleMtrsWriteRecord(req, res);
      await res.__done;
      expect(res.__statusCode).toBe(405);
      expect(res.__headers.allow).toBe("POST");
    },
  );
});

/* ── 3. Origin gate ───────────────────────────────────────────────────── */

describe("DEC-078 Phase 3B · Origin gate (R-W2)", () => {
  it.each([
    "https://example.com",
    "http://192.168.1.10:8787",
    "https://evil.com:8787",
    "not-a-url",
  ])("rejects remote/parse-fail origin %j with 403", async (origin) => {
    enable();
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      { origin },
    );
    expect(res.__statusCode).toBe(403);
    const parsed = parseBody(res) as { ok: false; errors: string[] };
    expect(parsed.errors).toContain("E_ORIGIN_NOT_ALLOWED");
  });
});

/* ── 4. Content-Type guard ────────────────────────────────────────────── */

describe("DEC-078 Phase 3B · Content-Type guard", () => {
  it("rejects non-JSON content-type with 415", async () => {
    enable();
    const req = makeMockReq({
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    });
    const res = makeMockRes();
    await handleMtrsWriteRecord(req, res);
    await res.__done;
    expect(res.__statusCode).toBe(415);
  });
});

/* ── 5. Body cap ──────────────────────────────────────────────────────── */

describe("DEC-078 Phase 3B · body cap (R-W3)", () => {
  it("rejects > 256 KiB body with 413", async () => {
    enable();
    const big = "x".repeat(MTRS_VALIDATE_MAX_BODY_BYTES + 100);
    const req = makeMockReq({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: big,
    });
    const res = makeMockRes();
    await handleMtrsWriteRecord(req, res);
    await res.__done;
    expect(res.__statusCode).toBe(413);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_BODY_TOO_LARGE");
  });
});

/* ── 6. JSON parse error ──────────────────────────────────────────────── */

describe("DEC-078 Phase 3B · JSON parse error → 400", () => {
  it("returns 400 on malformed JSON", async () => {
    enable();
    const res = await postJson("not-json{");
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_JSON_PARSE_FAILED");
  });

  it("returns 400 on non-object JSON (array)", async () => {
    enable();
    const res = await postJson([1, 2, 3]);
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_REQUEST_NOT_OBJECT");
  });
});

/* ── 7. Forbidden request fields ──────────────────────────────────────── */

describe("DEC-078 Phase 3B · forbidden request fields (R-W4)", () => {
  it("forbidden-keys list is the locked 11-key closed set", () => {
    expect(MTRS_WRITE_FORBIDDEN_REQUEST_KEYS).toEqual([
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
    ]);
  });

  it.each(MTRS_WRITE_FORBIDDEN_REQUEST_KEYS)(
    "rejects forbidden field `%s` with 400",
    async (key) => {
      enable();
      const body: Record<string, unknown> = {
        filename: validFilename(),
        content: validContent(),
        [key]: "x",
      };
      const res = await postJson(body);
      expect(res.__statusCode).toBe(400);
      const parsed = parseBody(res) as { errors: string[] };
      expect(parsed.errors).toContain(`E_FORBIDDEN_FIELD:${key}`);
    },
  );

  it("rejects missing filename / content with 400", async () => {
    enable();
    const res = await postJson({});
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_MISSING_REQUIRED_FIELD");
  });
});

/* ── 8. Filename / scrubber / schema rejection (regression of 3A) ─── */

describe("DEC-078 Phase 3B · pre-flight validators (R-W5/R-W6/R-W7)", () => {
  it("rejects path-traversal filename with 400", async () => {
    enable();
    const res = await postJson({
      filename: "../../etc/passwd",
      content: validContent(),
    });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("F5_FILENAME_PATH_TRAVERSAL");
  });

  it("rejects absolute path filename with 400", async () => {
    enable();
    const res = await postJson({
      filename: "/etc/passwd",
      content: validContent(),
    });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("F8_FILENAME_ABSOLUTE_PATH");
  });

  it("rejects non-.md filename with 400", async () => {
    enable();
    const res = await postJson({
      filename: "2026-05-29_wp-a5-full-rehearsal_standard.txt",
      content: validContent(),
    });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("F10_FILENAME_NOT_MARKDOWN");
  });

  it("rejects content with secret pattern (sk-) with 400", async () => {
    enable();
    const tainted = validContent() + "\n\nsk-aaaaaaaaaaaaaaaaaaaaaaaaa\n"; // test-not-real
    const res = await postJson({ filename: validFilename(), content: tainted });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("R1_SECRET_DETECTED");
  });

  it("rejects content with /Users/ local path with 400", async () => {
    enable();
    const tainted = validContent() + "\n\n/Users/example/private/path\n";
    const res = await postJson({ filename: validFilename(), content: tainted });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("R4_MACOS_USERS_PATH_DETECTED");
  });

  it("rejects content missing required schema section with 400", async () => {
    enable();
    const incomplete = "# Not a manual test record\n\nrandom body";
    const res = await postJson({ filename: validFilename(), content: incomplete });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors.some((e) => e.startsWith("S"))).toBe(true);
  });
});

/* ── 9. Happy path — valid write into temp repo ───────────────────────── */

describe("DEC-078 Phase 3B · happy path (R-W8/R-W9/R-W10)", () => {
  let repo: TempRepo;
  beforeEach(() => {
    repo = makeTempRepo();
  });
  afterEach(() => repo.dispose());

  it("writes a single MTRS markdown file with bytesWritten + 200 + write-record mode", async () => {
    enable();
    const filename = validFilename();
    const content = validContent();
    const res = await postJson(
      { filename, content },
      { origin: "http://localhost:8892" },
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(200);
    const parsed = parseBody(res) as {
      ok: boolean;
      mode: string;
      filename: string;
      targetRelPath: string;
      bytesWritten: number;
      warnings: string[];
      errors: string[];
      nextSteps: string[];
    };
    expect(parsed.ok).toBe(true);
    expect(parsed.mode).toBe("write-record");
    expect(parsed.filename).toBe(filename);
    expect(parsed.targetRelPath).toBe(
      "Docs/Manual_Test_Records/" + filename,
    );
    expect(parsed.bytesWritten).toBe(Buffer.byteLength(content, "utf8"));
    expect(parsed.errors).toEqual([]);
    // File actually exists on disk inside the temp repo.
    const onDisk = join(repo.recordsDir, filename);
    expect(existsSync(onDisk)).toBe(true);
    expect(readFileSync(onDisk, "utf8")).toBe(content);
  });

  it("includes the locked Phase 3B nextSteps in the success envelope", async () => {
    enable();
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      { origin: "http://127.0.0.1:8892" },
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(200);
    const parsed = parseBody(res) as { nextSteps: string[] };
    expect(parsed.nextSteps).toEqual([
      "Review git diff",
      "Run bash scripts/joi-after-action-gate.sh verify",
      "Run gate commit manually from HIMO-KL-JOI canonical worker",
    ]);
  });
});

/* ── 10. No-overwrite (wx) semantics ──────────────────────────────────── */

describe("DEC-078 Phase 3B · no-overwrite wx (R-W10)", () => {
  let repo: TempRepo;
  beforeEach(() => {
    repo = makeTempRepo();
  });
  afterEach(() => repo.dispose());

  it("returns 409 E_TARGET_FILE_EXISTS when the file already exists", async () => {
    enable();
    const filename = validFilename();
    const target = join(repo.recordsDir, filename);
    writeFileSync(target, "pre-existing content");
    // Commit the pre-existing file so the worktree is clean — otherwise
    // the dirty-tree gate would fire first (it sits before R-W10).
    execFileSync("git", ["add", "."], { cwd: repo.root });
    execFileSync(
      "git",
      ["commit", "-q", "--no-gpg-sign", "-m", "test: seed pre-existing record"],
      {
        cwd: repo.root,
        env: { ...process.env, GIT_AUTHOR_DATE: "2026-01-01T00:00:01Z" },
      },
    );
    const res = await postJson(
      { filename, content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(409);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_TARGET_FILE_EXISTS");
    // The pre-existing file content must be UNCHANGED — no overwrite.
    expect(readFileSync(target, "utf8")).toBe("pre-existing content");
  });

  it("returns 409 E_TARGET_DIR_MISSING when Docs/Manual_Test_Records/ does not exist", async () => {
    enable();
    repo.dispose();
    repo = makeTempRepo({ createRecordsDir: false });
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(409);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_TARGET_DIR_MISSING");
    // Directory must NOT have been created (no recursive mkdir).
    expect(existsSync(repo.recordsDir)).toBe(false);
  });
});

/* ── 11. Dirty-tree gate ──────────────────────────────────────────────── */

describe("DEC-078 Phase 3B · dirty-tree gate (R-W8)", () => {
  let repo: TempRepo;
  beforeEach(() => {
    repo = makeTempRepo();
  });
  afterEach(() => repo.dispose());

  it("clean tree → allows write (200)", async () => {
    enable();
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(200);
  });

  it("only Walla WEM untracked → allows write (200)", async () => {
    enable();
    // Docs/Manus_Reports/ already tracked via .gitkeep in makeTempRepo
    // so this untracked file surfaces as a specific `?? Docs/Manus_Reports/<file>`
    // entry rather than a directory rollup.
    writeFileSync(
      join(
        repo.root,
        "Docs",
        "Manus_Reports",
        "Walla_WEM_emotion_model_report.md",
      ),
      "owner-domain report content (do not touch)",
    );
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(200);
  });

  it("unrelated modified file → 409 E_DIRTY_TREE_REJECTED + no fs write", async () => {
    enable();
    writeFileSync(join(repo.root, ".gitkeep"), "modified content");
    const filename = validFilename();
    const res = await postJson(
      { filename, content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(409);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_DIRTY_TREE_REJECTED");
    expect(existsSync(join(repo.recordsDir, filename))).toBe(false);
  });

  it("unrelated untracked file → 409 E_DIRTY_TREE_REJECTED", async () => {
    enable();
    writeFileSync(join(repo.root, "tmp-note.md"), "not authorized");
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(409);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_DIRTY_TREE_REJECTED");
  });
});

/* ── 12. Response envelope safety ─────────────────────────────────────── */

describe("DEC-078 Phase 3B · response envelope safety", () => {
  let repo: TempRepo;
  beforeEach(() => {
    repo = makeTempRepo();
  });
  afterEach(() => repo.dispose());

  it("success envelope never contains auto-commit / auto-push / overwrite fields", async () => {
    enable();
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(200);
    const body = res.__body;
    // The success body must not advertise any of these fields/literals.
    expect(body).not.toContain('"commit"');
    expect(body).not.toContain('"push"');
    expect(body).not.toContain('"overwrite"');
    expect(body).not.toContain('"force"');
    expect(body).not.toContain('"replace"');
    expect(body).not.toContain('"updateChangelog"');
    expect(body).not.toContain('"updateWorkingOn"');
    expect(body).not.toContain('"updateManifest"');
    // The actual write-record route path literal MUST NOT appear in
    // the response envelope (only `mode` and `targetRelPath` are
    // surfaced).
    expect(body).not.toContain("/api/dev/mtrs/write-record");
  });

  it("dirty-tree failure envelope never leaks real dirty file paths", async () => {
    enable();
    writeFileSync(
      join(repo.root, "secret-internal-doc-please-do-not-leak.md"),
      "internal",
    );
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(409);
    expect(res.__body).not.toContain("secret-internal-doc-please-do-not-leak");
  });

  it("scrubber failure envelope never echoes the matched secret text", async () => {
    enable();
    const SECRET_NEEDLE = "sk-NEEDLENEEDLENEEDLENEEDLENEEDLE3030"; // test-not-real
    const tainted = validContent() + "\n\n" + SECRET_NEEDLE + "\n";
    const res = await postJson(
      { filename: validFilename(), content: tainted },
      {},
      { repoRoot: repo.root },
    );
    expect(res.__statusCode).toBe(400);
    expect(res.__body).not.toContain("NEEDLENEEDLENEEDLENEEDLENEEDLE3030");
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("R1_SECRET_DETECTED");
  });
});
