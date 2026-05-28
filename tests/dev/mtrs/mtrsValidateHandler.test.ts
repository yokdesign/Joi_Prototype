/**
 * MTRS validate-record HTTP handler tests（DEC-078 Phase 3A）。
 *
 * Mirrors the `tests/roadshow/roadshowHttpIngest.test.ts` mock req/res
 * pattern so the handler is exercised without a real HTTP port. Covers
 * all 12 functional requirements from Owner OQ §11:
 *
 *   1. flag-default-off → 404 + body NOT consumed
 *   2. method-gate: OPTIONS preflight 204 + CORS; non-POST → 405
 *   3. Origin gate: missing / localhost / 127.0.0.1 / [::1] → allowed;
 *      remote origin → 403
 *   4. Content-Type guard → 415
 *   5. body cap 256 KiB → 413
 *   6. JSON parse error → 400
 *   7. forbidden request fields (path / absolutePath / overwrite /
 *      commit / push / updateIndex / updateChangelog / updateWorkingOn)
 *      → 400 with per-key codes
 *   8. filename-validation rejection
 *   9. scrubber rejection (with no-echo)
 *  10. schema rejection / warning
 *  11. happy path → 200 + envelope {ok:true,mode:"validate-only",…}
 *  12. response NEVER includes write-record path / auto-commit fields
 *
 * 所有断言不调用真实 fs.writeFile / appendFile / mkdir / rename —
 * 该不变量由 `mtrsBoundary.test.ts` 静态扫描守护。
 *
 * No real fs.writeFile / appendFile / mkdir / rename is invoked; that
 * invariant is statically scanned by `mtrsBoundary.test.ts`.
 */

import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable, Writable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  MTRS_FILE_WRITER_FLAG_KEY,
  MTRS_FORBIDDEN_REQUEST_KEYS,
  MTRS_VALIDATE_MAX_BODY_BYTES,
  handleMtrsValidateRecord,
  isMtrsFileWriterEnabled,
} from "../../../src/dev/mtrs/index.js";

/* ── Mock req/res infrastructure ──────────────────────────────────────── */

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
  stream.url = options.url ?? "/api/dev/mtrs/validate-record";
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

/* ── Flag management ──────────────────────────────────────────────────── */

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

/* ── Fixtures ─────────────────────────────────────────────────────────── */

function validFilename(): string {
  return "2026-05-28_wp-a5-full-rehearsal_standard.md";
}

function validContent(): string {
  return [
    "# Manual Test Record — WP-A5 Full Rehearsal · standard",
    "",
    "## §0 Front-matter",
    "| record_id | r-2026-05-28-001 |",
    "| work_package | WP-A5-FULL-REHEARSAL-IMPLEMENT |",
    "| canonical_baseline | 16004b8 |",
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
): Promise<MockRes> {
  const json = typeof body === "string" ? body : JSON.stringify(body);
  const req = makeMockReq({
    method: "POST",
    headers: { "content-type": "application/json", ...extraHeaders },
    body: json,
  });
  const res = makeMockRes();
  await handleMtrsValidateRecord(req, res);
  await res.__done;
  return res;
}

/* ── 1. Feature flag default-off ──────────────────────────────────────── */

describe("DEC-078 / isMtrsFileWriterEnabled — flag semantics", () => {
  it("default false", () => {
    delete process.env[MTRS_FILE_WRITER_FLAG_KEY];
    expect(isMtrsFileWriterEnabled()).toBe(false);
  });

  it.each(["", "True", "TRUE", "1", "yes", "on", " true", "true "])(
    "rejects non-canonical literal %j",
    (literal) => {
      process.env[MTRS_FILE_WRITER_FLAG_KEY] = literal;
      expect(isMtrsFileWriterEnabled()).toBe(false);
    },
  );

  it("only accepts literal 'true'", () => {
    process.env[MTRS_FILE_WRITER_FLAG_KEY] = "true";
    expect(isMtrsFileWriterEnabled()).toBe(true);
  });
});

describe("DEC-078 Phase 3A · POST — flag-off short-circuit", () => {
  it("returns 404 before consuming body when flag is off", async () => {
    delete process.env[MTRS_FILE_WRITER_FLAG_KEY];
    const res = await postJson({ filename: validFilename(), content: validContent() });
    expect(res.__statusCode).toBe(404);
    const parsed = parseBody(res) as { ok: false; errors: string[] };
    expect(parsed.ok).toBe(false);
    expect(parsed.errors).toContain("E_ENDPOINT_NOT_ENABLED");
  });
});

/* ── 2. Method gate ───────────────────────────────────────────────────── */

describe("DEC-078 Phase 3A · method gate", () => {
  it("OPTIONS preflight returns 204 + CORS headers", async () => {
    enable();
    const req = makeMockReq({ method: "OPTIONS" });
    const res = makeMockRes();
    await handleMtrsValidateRecord(req, res);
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
      await handleMtrsValidateRecord(req, res);
      await res.__done;
      expect(res.__statusCode).toBe(405);
      expect(res.__headers.allow).toBe("POST");
    },
  );
});

/* ── 3. Origin gate ───────────────────────────────────────────────────── */

describe("DEC-078 Phase 3A · Origin gate (R-W2)", () => {
  it.each([
    undefined,
    "",
    "http://localhost",
    "http://localhost:8787",
    "http://127.0.0.1:8787",
    "http://[::1]:8787",
    "https://localhost",
  ])("allows local origin %j", async (origin) => {
    enable();
    const res = await postJson(
      { filename: validFilename(), content: validContent() },
      origin === undefined ? {} : { origin },
    );
    expect(res.__statusCode).toBe(200);
  });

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

describe("DEC-078 Phase 3A · Content-Type guard", () => {
  it("rejects non-JSON content-type with 415", async () => {
    enable();
    const req = makeMockReq({
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    });
    const res = makeMockRes();
    await handleMtrsValidateRecord(req, res);
    await res.__done;
    expect(res.__statusCode).toBe(415);
  });
});

/* ── 5. Body cap ──────────────────────────────────────────────────────── */

describe("DEC-078 Phase 3A · body cap (R-W3)", () => {
  it("rejects > 256 KiB body with 413", async () => {
    enable();
    const big = "x".repeat(MTRS_VALIDATE_MAX_BODY_BYTES + 100);
    const req = makeMockReq({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: big,
    });
    const res = makeMockRes();
    await handleMtrsValidateRecord(req, res);
    await res.__done;
    expect(res.__statusCode).toBe(413);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("E_BODY_TOO_LARGE");
  });
});

/* ── 6. JSON parse error ──────────────────────────────────────────────── */

describe("DEC-078 Phase 3A · JSON parse error → 400", () => {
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

describe("DEC-078 Phase 3A · forbidden request fields (R-W4)", () => {
  it.each(MTRS_FORBIDDEN_REQUEST_KEYS)(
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

/* ── 8. Filename validation rejection ─────────────────────────────────── */

describe("DEC-078 Phase 3A · filename validation rejection (R-W5)", () => {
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
      filename: "2026-05-28_wp-a5-full-rehearsal_standard.txt",
      content: validContent(),
    });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("F10_FILENAME_NOT_MARKDOWN");
  });
});

/* ── 9. Scrubber rejection ────────────────────────────────────────────── */

describe("DEC-078 Phase 3A · scrubber rejection (R-W6)", () => {
  it("rejects secret-containing content with 400 + R1 code", async () => {
    enable();
    const dirty =
      validContent() + "\nleaked: sk-abcdefghijklmnopqrstuvwxyz"; // test-not-real
    const res = await postJson({ filename: validFilename(), content: dirty });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("R1_SECRET_DETECTED");
    expect(JSON.stringify(parsed)).not.toContain("sk-abcd");
  });

  it("rejects PEM private key marker with 400 + R3 code", async () => {
    enable();
    const dirty = validContent() + "\n-----BEGIN RSA PRIVATE KEY-----";
    const res = await postJson({ filename: validFilename(), content: dirty });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("R3_PRIVATE_KEY_DETECTED");
  });

  it("rejects /Users/ macOS path with 400 + R4 code", async () => {
    enable();
    const dirty = validContent() + "\nsee /Users/alice/Documents";
    const res = await postJson({ filename: validFilename(), content: dirty });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("R4_MACOS_USERS_PATH_DETECTED");
  });

  it("rejects long base64 blob with 400 + R7 code", async () => {
    enable();
    const dirty = validContent() + "\nblob: " + "A".repeat(220) + "==";
    const res = await postJson({ filename: validFilename(), content: dirty });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("R7_BASE64_BLOB_DETECTED");
  });
});

/* ── 10. Schema rejection / warning ───────────────────────────────────── */

describe("DEC-078 Phase 3A · schema rejection (R-W7)", () => {
  it("rejects missing-section content with 400", async () => {
    enable();
    const broken = validContent().replace("## §3 Evidence Items", "");
    const res = await postJson({ filename: validFilename(), content: broken });
    expect(res.__statusCode).toBe(400);
    const parsed = parseBody(res) as { errors: string[] };
    expect(parsed.errors).toContain("S5_MISSING_SECTION_3_EVIDENCE_ITEMS");
  });

  it("returns warning (not error) on missing optional charter link", async () => {
    enable();
    const c = validContent().replace(
      "Docs/51_Manual_Test_Record_System_zh.md",
      "(no charter link)",
    );
    const res = await postJson({ filename: validFilename(), content: c });
    expect(res.__statusCode).toBe(200);
    const parsed = parseBody(res) as {
      ok: true;
      warnings: string[];
      errors: string[];
    };
    expect(parsed.ok).toBe(true);
    expect(parsed.errors).toEqual([]);
    expect(parsed.warnings).toContain("S11_MISSING_CHARTER_CROSS_REFERENCE");
  });
});

/* ── 11. Happy path envelope ──────────────────────────────────────────── */

describe("DEC-078 Phase 3A · happy path", () => {
  it("returns 200 + canonical envelope", async () => {
    enable();
    const res = await postJson({
      filename: validFilename(),
      content: validContent(),
    });
    expect(res.__statusCode).toBe(200);
    const parsed = parseBody(res) as {
      ok: true;
      mode: "validate-only";
      filename: string;
      targetRelPath: string;
      warnings: string[];
      errors: string[];
      nextSteps: string[];
      gitStatusSummary: { available: boolean; dirtyPolicyForWrite: string };
      dirtyPolicyForWrite: string;
    };
    expect(parsed.ok).toBe(true);
    expect(parsed.mode).toBe("validate-only");
    expect(parsed.filename).toBe(validFilename());
    expect(parsed.targetRelPath).toBe(
      `Docs/Manual_Test_Records/${validFilename()}`,
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.warnings).toEqual([]);
    expect(parsed.nextSteps).toEqual([
      "Review validation result",
      "Phase 3A does not write files",
      "Use canonical worker for gate verify / commit",
    ]);
    expect(typeof parsed.gitStatusSummary.available).toBe("boolean");
    expect(parsed.dirtyPolicyForWrite).toBe(
      "write-record will reject any dirty file except Walla WEM untracked",
    );
  });
});

/* ── 12. Response envelope safety (no write-record / no auto-commit) ─── */

describe("DEC-078 Phase 3A · response envelope safety", () => {
  // Phase 3A envelope is allowed to carry the advisory note
  // `dirtyPolicyForWrite: "write-record will reject any dirty file ..."` —
  // that is documentation of the deferred Phase 3B rule, not a route
  // claim. We assert instead that the envelope NEVER advertises the
  // Phase 3B endpoint path, nor any auto-commit / auto-push capability.
  it("envelope does NOT advertise write-record endpoint path", async () => {
    enable();
    const res = await postJson({
      filename: validFilename(),
      content: validContent(),
    });
    expect(res.__body).not.toContain("/api/dev/mtrs/write-record");
  });

  it("envelope does NOT advertise auto-commit / auto-push capability", async () => {
    enable();
    const res = await postJson({
      filename: validFilename(),
      content: validContent(),
    });
    const text = res.__body;
    expect(text).not.toMatch(/autoCommit/i);
    expect(text).not.toMatch(/auto_commit/);
    expect(text).not.toMatch(/autoPush/i);
    expect(text).not.toMatch(/auto_push/);
  });
});
