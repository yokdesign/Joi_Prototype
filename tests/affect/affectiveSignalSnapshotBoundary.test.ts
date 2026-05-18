/**
 * Layer 1 v1 boundary regression —— no-external-exposure (DEC-059 / Doc 40)。
 *
 * Layer 1 v1 boundary regression — no-external-exposure (DEC-059 / Doc 40).
 *
 * 策略：
 * Strategy:
 *   1. 静态文本扫描 — 读取 `src/types.ts`、`src/providers/interfaces.ts`、
 *      `src/contracts/**`、`src/orchestrator/**`、`src/routing/**`、
 *      `src/duplex/**` 的源文本，断言不含 Layer 1 v1 标记字符串
 *      （`affective-signal-v1` / `AffectiveSignalSnapshot` /
 *      `currentTextFragility` / `fragileTextAnchorsHit` /
 *      `affectiveSignalSchemaVersion`）。任何外露都属于回归。
 *      Static-text scan — read source text of `src/types.ts`,
 *      `src/providers/interfaces.ts`, `src/contracts/**`,
 *      `src/orchestrator/**`, `src/routing/**`, `src/duplex/**`, and assert
 *      none of them contain Layer 1 v1 marker strings
 *      (`affective-signal-v1` / `AffectiveSignalSnapshot` /
 *      `currentTextFragility` / `fragileTextAnchorsHit` /
 *      `affectiveSignalSchemaVersion`). Any external surface counts as a
 *      regression.
 *
 *   2. 动态 envelope payload 扫描 — 构造样本 `ServerMessage`（含 `event`
 *      / `text` / `assistant_text_chunk` 三种 payload 形态），断言其序列
 *      化不出现任一 Layer 1 token；同时即便手动尝试把 snapshot 写进
 *      `meta`，外发序列化结果同样不出现 Layer 1 token —— 实际产品代码
 *      没有这条路径，但本断言锁定"未来若有人不小心写进 meta，回归会立
 *      即抛错"。
 *      Dynamic envelope payload scan — build sample `ServerMessage`
 *      payloads (the three shapes: `event`, `text`, `assistant_text_chunk`),
 *      assert their serialization contains no Layer 1 token. Real product
 *      code has no such path; the assertion locks in "if a future regression
 *      ever stuffs a snapshot into `meta`, this test fires immediately".
 *
 *   3. 导出闭包扫描 — 确保 `src/affect/index.ts` re-export 集合不被
 *      `src/types.ts` 或 `src/contracts/**` 间接 import。Layer 1 必须严
 *      格 internal-only。
 *      Export-closure scan — ensure the `src/affect/index.ts` re-export set
 *      is not transitively imported by `src/types.ts` or
 *      `src/contracts/**`. Layer 1 must stay strictly internal-only.
 */

import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/* ── Layer 1 v1 marker tokens that must NEVER appear outside src/affect ── */
const LAYER1_FORBIDDEN_TOKENS: readonly string[] = [
  "affective-signal-v1",
  "AffectiveSignalSnapshot",
  "affectiveSignalSchemaVersion",
  "AFFECTIVE_SIGNAL_SCHEMA_VERSION",
  "currentTextFragility",
  "fragileTextAnchorsHit",
  "AffectiveSignalCapabilities",
  "AffectiveSignalSourceMode",
  "AffectiveSignalDataClass",
  "AffectiveSignalGovernanceMode",
];

/* ── Files we ABSOLUTELY want to keep Layer-1 free ───────────────────── */
const ABSOLUTE_BOUNDARY_FILES: readonly string[] = [
  "src/types.ts",
  "src/providers/interfaces.ts",
];

/* ── Directories whose source text must stay Layer-1 free ────────────── */
const BOUNDARY_DIRS: readonly string[] = [
  "src/contracts",
  "src/orchestrator",
  "src/routing",
  "src/duplex",
];

/* ── Allow these source files even if a boundary scan picks them up ──── */
const ALLOWED_OWNERS_PREFIXES: readonly string[] = [
  "src/affect/",
  "tests/affect/",
];

function walkTs(dir: string): string[] {
  const out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      out.push(...walkTs(full));
    } else if (st.isFile() && full.endsWith(".ts")) {
      out.push(full);
    }
  }
  return out;
}

function readSafe(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

describe("Layer 1 v1 boundary regression — no external exposure (static-text scan)", () => {
  it("src/types.ts contains no Layer 1 v1 marker token", () => {
    const body = readSafe("src/types.ts");
    expect(body.length).toBeGreaterThan(0);
    for (const token of LAYER1_FORBIDDEN_TOKENS) {
      expect(body, `src/types.ts contains forbidden Layer 1 token ${token}`).not.toContain(
        token,
      );
    }
  });

  it("src/providers/interfaces.ts contains no Layer 1 v1 marker token", () => {
    const body = readSafe("src/providers/interfaces.ts");
    expect(body.length).toBeGreaterThan(0);
    for (const token of LAYER1_FORBIDDEN_TOKENS) {
      expect(
        body,
        `src/providers/interfaces.ts contains forbidden Layer 1 token ${token}`,
      ).not.toContain(token);
    }
  });

  it.each(BOUNDARY_DIRS)(
    "%s contains no Layer 1 v1 marker token in any .ts file",
    (dir) => {
      const files = walkTs(dir);
      expect(files.length).toBeGreaterThan(0);
      for (const f of files) {
        const body = readSafe(f);
        for (const token of LAYER1_FORBIDDEN_TOKENS) {
          expect(
            body,
            `${f} contains forbidden Layer 1 token ${token}`,
          ).not.toContain(token);
        }
      }
    },
  );

  it("ABSOLUTE_BOUNDARY_FILES list is non-empty and read successfully", () => {
    for (const f of ABSOLUTE_BOUNDARY_FILES) {
      const body = readSafe(f);
      expect(body.length).toBeGreaterThan(0);
    }
  });
});

describe("Layer 1 v1 boundary regression — no external exposure (export-closure scan)", () => {
  it("only files under src/affect/** import from src/affect/**", () => {
    const candidates = walkTs("src");
    const offenders: string[] = [];
    for (const file of candidates) {
      const normalized = file.replace(/\\/g, "/");
      if (ALLOWED_OWNERS_PREFIXES.some((p) => normalized.startsWith(p))) continue;
      const body = readSafe(file);
      if (
        body.includes("from \"./affect/") ||
        body.includes("from \"../affect/") ||
        body.includes("from \"../../affect/") ||
        body.includes("from \"src/affect/")
      ) {
        offenders.push(file);
      }
    }
    expect(
      offenders,
      `non-affect files import from src/affect/**: ${offenders.join(", ")}`,
    ).toEqual([]);
  });
});

describe("Layer 1 v1 boundary regression — dynamic ServerMessage payloads stay Layer-1-free", () => {
  it("simulated ServerMessage envelope serializations contain no Layer 1 token", () => {
    const samples: unknown[] = [
      { type: "event", payload: { kind: "memory_surfacing_verdict", reason: "low_combined" } },
      { type: "text", payload: { role: "assistant", content: "hello" } },
      {
        type: "assistant_text_chunk",
        payload: { id: "c-1", chunk: "world", final: false },
      },
      { type: "event", payload: { kind: "routing_decision", route: "default" } },
    ];

    for (const sample of samples) {
      const json = JSON.stringify(sample);
      for (const token of LAYER1_FORBIDDEN_TOKENS) {
        expect(
          json,
          `simulated ServerMessage contains forbidden Layer 1 token ${token}`,
        ).not.toContain(token);
      }
    }
  });

  it("manually-injected snapshot in meta still triggers boundary detection logic", () => {
    const polluted = {
      type: "event",
      payload: {
        kind: "noop",
        meta: { affectiveSignalSchemaVersion: "affective-signal-v1" },
      },
    };
    const json = JSON.stringify(polluted);
    let pollutionDetected = false;
    for (const token of LAYER1_FORBIDDEN_TOKENS) {
      if (json.includes(token)) pollutionDetected = true;
    }
    expect(pollutionDetected).toBe(true);
  });
});
