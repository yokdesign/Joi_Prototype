/**
 * MTRS File Writer Phase 3A boundary regression（DEC-078 R-W8 / R-W10
 * / R-W11）。
 *
 * Strategy:
 *   1. `src/dev/mtrs/**` 静态文本扫描：禁止任何 `fs.writeFile` /
 *      `appendFile` / `mkdir` / `rename` / `unlink` / `rmdir` 调用；
 *      禁止 `git commit` / `git push` / `git add` 字面量。
 *      Static-text scan of `src/dev/mtrs/**`: no `fs.writeFile` /
 *      `appendFile` / `mkdir` / `rename` / `unlink` / `rmdir` calls; no
 *      `git commit` / `git push` / `git add` string literals.
 *
 *   2. `src/dev/mtrs/**` 禁止 `roadshow signal` / `apple_bridge_emitter`
 *      / `getUserMedia` / `MediaRecorder` / `AVFoundation` / `Vision` /
 *      `CoreML` 任意一种 token，与 Phase 3A 红线一致。
 *      Forbid roadshow signal / apple_bridge_emitter / getUserMedia /
 *      MediaRecorder / AVFoundation / Vision / CoreML tokens in
 *      `src/dev/mtrs/**`.
 *
 *   3. `src/dev/mtrs/**` 禁止 write-record endpoint 字面量（Phase 3A
 *      不实现 write-record；该端点由 Phase 3B 独立 WP 引入）。
 *      Forbid `write-record` endpoint string in `src/dev/mtrs/**`
 *      (write-record is deferred to a dedicated Phase 3B work package).
 *
 *   4. `public/debug.html` Operator Panel：
 *      - 不出现 `getUserMedia` / `sendBeacon` / `MediaRecorder`；
 *      - 不出现 `apple_bridge_emitter` 字面量；
 *      - 不出现 `write-record` 字面量；
 *      - 任何 `method:` 字面量必须紧邻 validate-record fetch（唯一
 *        POST 字面应只属于 validate-record fetch；roadshow signal POST
 *        现已迁出 debug.html）。
 *      Same boundaries for `public/debug.html` Operator Panel.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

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

/* ── 1. src/dev/mtrs no disk-mutation calls ───────────────────────────── */

const FORBIDDEN_FS_MUTATION_TOKENS: readonly string[] = [
  "fs.writeFile",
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

describe("DEC-078 Phase 3A boundary · src/dev/mtrs/** no disk write", () => {
  const root = join(REPO_ROOT, "src", "dev", "mtrs");
  const files = listFiles(root);

  it("scans at least one file (sanity)", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(FORBIDDEN_FS_MUTATION_TOKENS)(
    "no `%s` in src/dev/mtrs/**",
    (token) => {
      const hits: string[] = [];
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        if (txt.includes(token)) hits.push(f);
      }
      expect(hits).toEqual([]);
    },
  );

  it.each(FORBIDDEN_GIT_MUTATION_TOKENS)(
    "no `git %s` literal argv in src/dev/mtrs/**",
    (literal) => {
      const hits: string[] = [];
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        // `dirtyPolicyForWrite` doc strings explain WRITE-record semantics
        // but never invoke argv; ensure the literal is not in an execFile
        // call.
        const argvCandidate = new RegExp(
          `execFile(?:Sync)?[^\\)]*${literal.replace(/[\\\^\$\.\*\+\?\(\)\[\]\{\}\|]/g, "\\$&")}`,
        );
        if (argvCandidate.test(txt)) hits.push(f);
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

describe("DEC-078 Phase 3A boundary · src/dev/mtrs/** no device/roadshow tokens", () => {
  const root = join(REPO_ROOT, "src", "dev", "mtrs");
  const files = listFiles(root);

  it.each(FORBIDDEN_DEVICE_TOKENS)(
    "no `%s` in src/dev/mtrs/**",
    (token) => {
      const hits: string[] = [];
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        if (txt.includes(token)) hits.push(f);
      }
      expect(hits).toEqual([]);
    },
  );
});

/* ── 3. src/dev/mtrs no write-record endpoint / handler implementation ── */

/**
 * Note: docstring prose mentioning `write-record` is ALLOWED — Phase 3A
 * advises about the deferred Phase 3B dirty rule via the advisory string
 * `write-record will reject any dirty file except Walla WEM untracked`.
 *
 * What is NOT allowed in Phase 3A:
 *   - The route literal `/api/dev/mtrs/write-record`;
 *   - Any handler implementation symbol named `handleMtrsWriteRecord` /
 *     `mtrsWriteRecord` / `mtrsWriteHandler`;
 *   - A `case` / `if pathname === ...` branch that names the route.
 */
describe("DEC-078 Phase 3A boundary · src/dev/mtrs/** does not implement write-record", () => {
  const root = join(REPO_ROOT, "src", "dev", "mtrs");
  const files = listFiles(root);
  it("no `/api/dev/mtrs/write-record` endpoint literal in src/dev/mtrs/**", () => {
    const hits: string[] = [];
    for (const f of files) {
      const txt = readFileSync(f, "utf8");
      if (txt.includes("/api/dev/mtrs/write-record")) hits.push(f);
    }
    expect(hits).toEqual([]);
  });

  it.each([
    "handleMtrsWriteRecord",
    "mtrsWriteHandler",
    "mtrsWriteRecord",
  ])(
    "no `%s` implementation symbol in src/dev/mtrs/**",
    (symbol) => {
      const hits: string[] = [];
      for (const f of files) {
        const txt = readFileSync(f, "utf8");
        if (txt.includes(symbol)) hits.push(f);
      }
      expect(hits).toEqual([]);
    },
  );
});

/* ── 4. public/debug.html surface boundaries ─────────────────────────── */

describe("DEC-078 Phase 3A boundary · public/debug.html surface", () => {
  const html = readFileSync(
    join(REPO_ROOT, "public", "debug.html"),
    "utf8",
  );

  it("does not include getUserMedia", () => {
    expect(html).not.toMatch(/getUserMedia/);
  });
  it("does not include sendBeacon", () => {
    expect(html).not.toMatch(/sendBeacon/);
  });
  it("does not include MediaRecorder", () => {
    expect(html).not.toMatch(/MediaRecorder/);
  });
  it("does not include apple_bridge_emitter literal", () => {
    expect(html).not.toMatch(/apple_bridge_emitter/);
  });
  it("does not include write-record endpoint", () => {
    expect(html).not.toMatch(/write-record/);
  });
  it("any `method: \"POST\"` literal occurs only adjacent to validate-record fetch", () => {
    // Count all POST literal sites and assert each one is within a 200-char
    // window of the validate-record path. If no POST literal is present
    // (e.g. button has not landed yet), the assertion is vacuously true.
    const postLiteralRe = /method\s*:\s*["']POST["']/g;
    let m: RegExpExecArray | null;
    const sites: number[] = [];
    while ((m = postLiteralRe.exec(html)) !== null) {
      sites.push(m.index);
    }
    for (const idx of sites) {
      const window = html.substring(Math.max(0, idx - 200), idx + 200);
      expect(window).toContain("/api/dev/mtrs/validate-record");
    }
  });
});
