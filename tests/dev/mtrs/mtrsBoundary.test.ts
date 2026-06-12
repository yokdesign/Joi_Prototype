/**
 * MTRS File Writer Phase 3A + Phase 3B boundary regression
 * （DEC-078 R-W8 / R-W10 / R-W11）。
 *
 * MTRS File Writer Phase 3A + Phase 3B boundary regression
 * (DEC-078 R-W8 / R-W10 / R-W11).
 *
 * Strategy:
 *   1. `src/dev/mtrs/**` 静态文本扫描：禁止任何 `fs.writeFile` /
 *      `appendFile` / `mkdir` / `rename` / `unlink` / `rmdir` 调用；
 *      唯一允许的 `fs.writeFile` 单点是 `mtrsWriteHandler.ts`，且必须
 *      与 `{ flag: "wx" }` no-overwrite literal 紧邻出现（Phase 3B
 *      R-W10）。禁止 `git commit` / `git push` / `git add` 字面量。
 *      Static-text scan of `src/dev/mtrs/**`: no `fs.writeFile` /
 *      `appendFile` / `mkdir` / `rename` / `unlink` / `rmdir` calls;
 *      the SOLE allowed `fs.writeFile` site is `mtrsWriteHandler.ts`
 *      and it MUST sit next to the no-overwrite `{ flag: "wx" }`
 *      literal (Phase 3B R-W10). No `git commit` / `git push` /
 *      `git add` string literals.
 *
 *   2. `src/dev/mtrs/**` 禁止 `roadshow signal` / `apple_bridge_emitter`
 *      / `getUserMedia` / `MediaRecorder` / `AVFoundation` / `Vision` /
 *      `CoreML` 任意一种 token。
 *      Forbid roadshow signal / apple_bridge_emitter / getUserMedia /
 *      MediaRecorder / AVFoundation / Vision / CoreML tokens.
 *
 *   3. `src/dev/mtrs/**` write-record endpoint literal 与 handler 符号
 *      只允许在 `mtrsWriteHandler.ts` 实现 + `index.ts` re-export
 *      barrel 中出现；其它文件 0 命中。
 *      The `/api/dev/mtrs/write-record` route literal and the handler
 *      symbol (`handleMtrsWriteRecord` / `mtrsWriteHandler`) may
 *      appear only in `mtrsWriteHandler.ts` (implementation) plus
 *      `index.ts` (re-export barrel); other files have zero hits.
 *
 *   4. `public/debug.html` Operator Panel：
 *      - 不出现 `getUserMedia` / `sendBeacon` / `MediaRecorder`；
 *      - 不出现 `apple_bridge_emitter` 字面量；
 *      - 任何 `method:` POST 字面量必须紧邻 validate-record OR
 *        write-record fetch（唯一 POST 字面允许属于这 2 个授权
 *        endpoint；roadshow signal POST 已迁出 debug.html）。
 *      Same boundaries plus the Phase 3B write-record POST exception.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const REPO_ROOT = process.cwd();

function listFiles(absDir: string): string[] {
  const out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(absDir);
  } catch {
    return [];
  }
  for (const e of entries) {
    const p = join(absDir, e);
    let st;
    try {
      st = statSync(p);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      out.push(...listFiles(p));
    } else if (st.isFile()) {
      out.push(p);
    }
  }
  return out;
}

const MTRS_SRC_ROOT = join(REPO_ROOT, "src", "dev", "mtrs");
const PHASE_3B_WRITER_FILE = join(MTRS_SRC_ROOT, "mtrsWriteHandler.ts");
const MTRS_INDEX_BARREL = join(MTRS_SRC_ROOT, "index.ts");

function relFromRoot(absPath: string): string {
  return relative(REPO_ROOT, absPath).replace(/\\/g, "/");
}

/* ── 1. src/dev/mtrs no disk-mutation calls (Phase 3B-aware) ───────── */

/**
 * `fs.writeFile` is *NOT* universally forbidden in Phase 3B — it has
 * exactly ONE legal call site in `mtrsWriteHandler.ts` with the
 * no-overwrite `{ flag: "wx" }` literal nearby. All other disk-mutation
 * tokens remain universally forbidden (no append / mkdir / rename /
 * unlink / rmdir / rm / copyFile anywhere under `src/dev/mtrs/**`).
 */
const FORBIDDEN_FS_MUTATION_TOKENS_UNIVERSAL: readonly string[] = [
  "writeFileSync",
  "fs.appendFile",
  "appendFileSync",
  "fs.mkdir",
  "mkdirSync",
  "fs.rename",
  "renameSync",
  "fs.unlink",
  "unlinkSync",
  "fs.rmdir",
  "rmdirSync",
  "fs.rm",
  "rmSync",
  "fs.copyFile",
  "copyFileSync",
];

const FORBIDDEN_GIT_MUTATION_TOKENS: readonly string[] = [
  '"commit"',
  "'commit'",
  '"push"',
  "'push'",
  '"add"',
  "'add'",
];

describe("DEC-078 Phase 3A + 3B boundary · src/dev/mtrs/** disk write", () => {
  const files = listFiles(MTRS_SRC_ROOT);

  it("scans at least one file (sanity)", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(FORBIDDEN_FS_MUTATION_TOKENS_UNIVERSAL)(
    "no `%s` in src/dev/mtrs/**",
    (token) => {
      const hits: string[] = [];
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        if (txt.includes(token)) hits.push(relFromRoot(f));
      }
      expect(hits).toEqual([]);
    },
  );

  /**
   * Phase 3B locked exception: `fs.writeFile` (bare token, both
   * `fs.writeFile` and the `writeFile` named-import form) may only
   * appear in `mtrsWriteHandler.ts` — every other file is still
   * statically rejected.
   */
  it("`writeFile` named-import appears ONLY in mtrsWriteHandler.ts", () => {
    const hits: string[] = [];
    for (const f of files) {
      const txt = readFileSync(f, "utf8");
      // Skip "writeFile" matches that are part of `writeFileSync` /
      // `appendFile` / etc. — only true bare `writeFile` (as identifier
      // or method) counts.
      const bareWriteFileRe = /\bwriteFile\b(?!Sync)/;
      if (bareWriteFileRe.test(txt)) {
        if (f !== PHASE_3B_WRITER_FILE) hits.push(relFromRoot(f));
      }
    }
    expect(hits).toEqual([]);
  });

  it("the lone `writeFile` call site in mtrsWriteHandler.ts is no-overwrite (`flag: \"wx\"`)", () => {
    const txt = readFileSync(PHASE_3B_WRITER_FILE, "utf8");
    // Must reference writeFile (the only authorized fs-mutation API).
    expect(txt).toMatch(/\bwriteFile\b/);
    // Must invoke it with the no-overwrite flag. We look for the call
    // pattern `writeFile(<args>, { flag: "wx" })` allowing arbitrary
    // whitespace and optional content arg between.
    const wxCallRe = /writeFile\s*\([^)]*\{\s*flag\s*:\s*["']wx["']\s*\}\s*\)/s;
    expect(wxCallRe.test(txt)).toBe(true);
  });

  it.each(FORBIDDEN_GIT_MUTATION_TOKENS)(
    "no `git %s` literal argv in src/dev/mtrs/**",
    (literal) => {
      const hits: string[] = [];
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        const argvCandidate = new RegExp(
          `execFile(?:Sync)?[^\\)]*${literal.replace(/[\\\^\$\.\*\+\?\(\)\[\]\{\}\|]/g, "\\$&")}`,
        );
        if (argvCandidate.test(txt)) hits.push(relFromRoot(f));
      }
      expect(hits).toEqual([]);
    },
  );
});

/* ── 2. src/dev/mtrs no roadshow / apple / media tokens ───────────────── */

const FORBIDDEN_DEVICE_TOKENS: readonly string[] = [
  "apple_bridge_emitter",
  "getUserMedia",
  "MediaRecorder",
  "AVFoundation",
  "CoreML",
  "Vision.framework",
  "roadshow-signal",
];

describe("DEC-078 Phase 3A + 3B boundary · src/dev/mtrs/** no device/roadshow tokens", () => {
  const files = listFiles(MTRS_SRC_ROOT);

  it.each(FORBIDDEN_DEVICE_TOKENS)(
    "no `%s` in src/dev/mtrs/**",
    (token) => {
      const hits: string[] = [];
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        if (txt.includes(token)) hits.push(relFromRoot(f));
      }
      expect(hits).toEqual([]);
    },
  );
});

/* ── 3. write-record endpoint literal & handler symbol localization ── */

/**
 * Phase 3B locks where the `/api/dev/mtrs/write-record` route literal
 * and the implementation symbols (`handleMtrsWriteRecord` /
 * `mtrsWriteHandler`) may appear inside `src/dev/mtrs/**`:
 *   - implementation file `mtrsWriteHandler.ts`;
 *   - re-export barrel `index.ts`.
 *
 * Every other file under `src/dev/mtrs/**` MUST have zero hits — this
 * keeps the Phase 3A files (validate handler / config / scrubber /
 * filename / schema / gitStatus / dirty-tree gate) free of write-record
 * coupling and preserves the dev-only boundary.
 */
describe("DEC-078 Phase 3B boundary · write-record locality", () => {
  const files = listFiles(MTRS_SRC_ROOT);
  const ALLOWED_WRITER_FILES = new Set([
    PHASE_3B_WRITER_FILE,
    MTRS_INDEX_BARREL,
  ]);

  it("`/api/dev/mtrs/write-record` route literal appears only in mtrsWriteHandler.ts / index.ts", () => {
    const hits: string[] = [];
    for (const f of files) {
      const txt = readFileSync(f, "utf8");
      if (txt.includes("/api/dev/mtrs/write-record")) {
        if (!ALLOWED_WRITER_FILES.has(f)) hits.push(relFromRoot(f));
      }
    }
    expect(hits).toEqual([]);
  });

  /**
   * Distinguish IMPLEMENTATION-SYMBOL hits (e.g. function calls /
   * identifier imports) from MODULE-PATH literals (e.g. docstring
   * trivia like `\`mtrsWriteHandler.ts\` …` or `from
   * "./mtrsWriteHandler.js"`). The latter is allowed everywhere — it
   * is just commentary referring to the implementation file by name.
   * The former is the actual coupling we want to lock down.
   */
  it.each(["handleMtrsWriteRecord", "mtrsWriteHandler"])(
    "`%s` implementation symbol appears only in mtrsWriteHandler.ts / index.ts",
    (symbol) => {
      const hits: string[] = [];
      // A boundary-violating reference is the symbol NOT immediately
      // followed by `.ts` / `.js` / `.test` (which would make it a
      // module-path / test-file mention rather than a real call site).
      const symbolHitRe = new RegExp(
        `\\b${symbol}\\b(?!\\.(ts|js|test))`,
      );
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        if (symbolHitRe.test(txt)) {
          if (!ALLOWED_WRITER_FILES.has(f)) hits.push(relFromRoot(f));
        }
      }
      expect(hits).toEqual([]);
    },
  );

  it("Phase 3B writer file itself exists and contains the route literal", () => {
    const txt = readFileSync(PHASE_3B_WRITER_FILE, "utf8");
    expect(txt).toContain("/api/dev/mtrs/write-record");
    expect(txt).toContain("handleMtrsWriteRecord");
  });
});

/* ── 4. public/debug.html surface boundaries ─────────────────────────── */

describe("DEC-078 Phase 3A + 3B boundary · public/debug.html surface", () => {
  const html = readFileSync(
    join(REPO_ROOT, "public", "debug.html"),
    "utf8",
  );

  it("does not include getUserMedia", () => {
    expect(html).not.toMatch(/getUserMedia/);
  });
  function ownerContinuousAutoExportPostFunction(): string {
    const start = html.indexOf("function postOwnerContinuousExportBundle");
    const end = html.indexOf("function scheduleOwnerContinuousAutoExport", start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    return html.slice(start, end);
  }

  it("uses sendBeacon only inside the gated Owner Continuous auto-export post function", () => {
    const ownerPost = ownerContinuousAutoExportPostFunction();
    expect(html).toContain("ownerContinuousAutoExportV0");
    expect(ownerPost).toContain("navigator.sendBeacon");
    expect(ownerPost).toContain("/debug/owner-continuous-exports");
    const outsideOwnerPost = html.replace(ownerPost, "");
    expect(outsideOwnerPost).not.toMatch(/sendBeacon/);
  });
  it("does not include MediaRecorder", () => {
    expect(html).not.toMatch(/MediaRecorder/);
  });
  it("does not include apple_bridge_emitter literal", () => {
    expect(html).not.toMatch(/apple_bridge_emitter/);
  });

  it("any method POST literal occurs only adjacent to authorized dev/debug routes", () => {
    // After Phase 3B lands, the operator panel may also POST to the
    // write-record endpoint. WP-VOICE-R1-D-AUTO-EXPORT-BUNDLE-FOR-WORKER
    // adds a gated Owner Continuous export POST. Each POST literal must either
    // be adjacent to the MTRS endpoints or live inside the Owner export post
    // function that hard-codes /debug/owner-continuous-exports.
    const ownerPost = ownerContinuousAutoExportPostFunction();
    const ownerStart = html.indexOf(ownerPost);
    const ownerEnd = ownerStart + ownerPost.length;
    const postLiteralRe = /method\s*:\s*["']POST["']/g;
    let m: RegExpExecArray | null;
    const sites: number[] = [];
    while ((m = postLiteralRe.exec(html)) !== null) {
      sites.push(m.index);
    }
    for (const idx of sites) {
      const window = html.substring(Math.max(0, idx - 300), idx + 300);
      const inOwnerExport = idx >= ownerStart && idx < ownerEnd && ownerPost.includes("/debug/owner-continuous-exports");
      const adjacentMtrs =
        window.includes("/api/dev/mtrs/validate-record") ||
        window.includes("/api/dev/mtrs/write-record");
      expect(inOwnerExport || adjacentMtrs).toBe(true);
    }
  });

  it("no auto-commit / auto-push string in public/debug.html (Phase 3B forbids it)", () => {
    // The Phase 3B UI must NOT advertise auto git mutation. The
    // Save-to-canonical button writes ONLY the file; commit/push is
    // explicitly deferred to the canonical worker `gate verify` +
    // `gate commit` flow.
    expect(html).not.toMatch(/\bgit\s+add\b/);
    expect(html).not.toMatch(/\bgit\s+commit\b/);
    expect(html).not.toMatch(/\bgit\s+push\b/);
  });

  it("no roadshow signal endpoint POST in public/debug.html", () => {
    // The roadshow signal POST endpoint has been migrated out of
    // debug.html (per DEC-063 history); Phase 3B must not reintroduce
    // it under the MTRS file writer UI.
    const html2 = html;
    const signalRe = /\/api\/dev\/roadshow\/signal/g;
    let m: RegExpExecArray | null;
    const sites: number[] = [];
    while ((m = signalRe.exec(html2)) !== null) sites.push(m.index);
    for (const idx of sites) {
      const window = html2.substring(Math.max(0, idx - 80), idx + 80);
      // We accept the literal only in commentary; assert it is NOT in
      // a `method:` block within 80-char window.
      expect(window).not.toMatch(/method\s*:\s*["']POST["']/);
    }
  });
});
