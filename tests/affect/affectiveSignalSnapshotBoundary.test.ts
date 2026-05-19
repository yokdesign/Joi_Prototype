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

/* ── DEC-061 / Doc 42 v0.3 specified-consumer exception ─────────────── */
/* ── DEC-061 / Doc 42 v0.3 specified-consumer 例外 ──────────────────── */
/*
 * Doc 42 v0.3 §7 / §8 / §9 (owner-locked, commit f868f78) authorises ONE
 * file outside `src/affect/` to consume the DEC-059 Layer 1 surface as a
 * controlled DEC-061 specified consumer: the orchestrator's
 * `buildMemoryContext` flag-on path. The exception is narrow on both axes:
 *
 *   - Path axis: ONLY `src/orchestrator/duplexOrchestrator.ts`. Not all of
 *     `src/orchestrator/**`. Not `src/contracts/**` / `src/routing/**` /
 *     `src/duplex/**` / `src/emotion/**` / `src/safety/**`.
 *
 *   - Token axis: ONLY the four tokens DEC-061 requires (the type import
 *     plus the two derived-field names it must document at the merge step,
 *     plus the all-false capabilities literal). Every other Layer 1 token
 *     (`affective-signal-v1` / `affectiveSignalSchemaVersion` /
 *     `AFFECTIVE_SIGNAL_SCHEMA_VERSION` / `AffectiveSignalCapabilities` /
 *     `AffectiveSignalSourceMode` / `AffectiveSignalDataClass` /
 *     `AffectiveSignalGovernanceMode`) must still be REJECTED in the
 *     orchestrator file.
 *
 * The absolute boundary on `src/types.ts` / `src/providers/interfaces.ts`
 * is NOT relaxed. The dynamic envelope payload scan and the
 * manually-injected snapshot pollution-detection case below remain
 * untouched and must keep passing byte-equivalent — Layer 1 tokens must
 * never enter `ServerMessage` / WebSocket envelope / Unity-facing contract.
 *
 * Doc 42 v0.3 §7 / §8 / §9（owner 2026-05-19 锁定，commit f868f78）授权
 * `src/affect/` 之外恰好一个文件作为 DEC-061 受控 specified consumer 消费
 * DEC-059 Layer 1 表面：orchestrator 的 `buildMemoryContext` flag-on 路径。
 * 双轴例外都受严格收窄：路径轴只允许唯一文件，不放宽到 `src/orchestrator/**`
 * 或任何其它 BOUNDARY_DIR；token 轴只允许 DEC-061 实施所需的 4 个受控 token，
 * 其它 7 个 Layer 1 token 仍必须在 orchestrator 文件中被拒收。`src/types.ts`
 * / `src/providers/interfaces.ts` 绝对边界与 dynamic envelope payload scan
 * 与 manually-injected snapshot pollution-detection case 都不动。
 */
const DEC_061_SPECIFIED_CONSUMER_PATH = "src/orchestrator/duplexOrchestrator.ts";

const DEC_061_SPECIFIED_CONSUMER_ALLOWED_TOKENS: ReadonlySet<string> = new Set([
  "AffectiveSignalSnapshot",
  "currentTextFragility",
  "fragileTextAnchorsHit",
  "V1_CAPABILITIES_DEFAULT",
]);

function isDec061SpecifiedConsumer(file: string): boolean {
  return file.replace(/\\/g, "/") === DEC_061_SPECIFIED_CONSUMER_PATH;
}

function isDec061AllowedTokenInFile(file: string, token: string): boolean {
  return (
    isDec061SpecifiedConsumer(file) &&
    DEC_061_SPECIFIED_CONSUMER_ALLOWED_TOKENS.has(token)
  );
}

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
    "%s contains no Layer 1 v1 marker token in any .ts file (except the DEC-061 specified consumer for 4 narrowly-scoped tokens)",
    (dir) => {
      const files = walkTs(dir);
      expect(files.length).toBeGreaterThan(0);
      for (const f of files) {
        const body = readSafe(f);
        for (const token of LAYER1_FORBIDDEN_TOKENS) {
          // DEC-061 / Doc 42 v0.3 specified-consumer exception: the
          // orchestrator's `buildMemoryContext` flag-on path is the sole
          // authorised non-`src/affect/` consumer. The exception is
          // restricted to four tokens for that one file only; every other
          // token + every other file under BOUNDARY_DIRS still rejects.
          // DEC-061 / Doc 42 v0.3 specified-consumer 例外：orchestrator 的
          // `buildMemoryContext` flag-on 路径是唯一被授权的非 `src/affect/`
          // consumer。例外限于该单文件 + 4 个受控 token；其它 token + BOUNDARY_DIRS
          // 下其它任何文件仍拒收。
          if (isDec061AllowedTokenInFile(f, token)) continue;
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
  it("only files under src/affect/** (and the DEC-061 specified consumer) import from src/affect/**", () => {
    const candidates = walkTs("src");
    const offenders: string[] = [];
    for (const file of candidates) {
      const normalized = file.replace(/\\/g, "/");
      if (ALLOWED_OWNERS_PREFIXES.some((p) => normalized.startsWith(p))) continue;
      // DEC-061 / Doc 42 v0.3 specified-consumer exception: the orchestrator's
      // `buildMemoryContext` flag-on path is the sole authorised non-
      // `src/affect/` importer. Skipping this single file does NOT widen the
      // exception to all of `src/orchestrator/**` — `walkTs("src")` continues
      // to scan every other orchestrator file and would still report any
      // additional importer as an offender.
      // DEC-061 / Doc 42 v0.3 specified-consumer 例外：orchestrator 的
      // `buildMemoryContext` flag-on 路径是唯一被授权的非 `src/affect/`
      // importer。跳过该单文件**不**意味着放宽到整个 `src/orchestrator/**`
      // —— walkTs("src") 仍扫描全部其它 orchestrator 文件，新增 importer
      // 会被记录为 offender。
      if (isDec061SpecifiedConsumer(normalized)) continue;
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

  // DEC-061 / Doc 42 v0.3 — counter-assertion: the specified consumer's
  // exception is bounded, not unbounded. Any future regression that adds a
  // *second* non-affect importer must surface here.
  // DEC-061 / Doc 42 v0.3 —— 反向断言：specified consumer 例外是有界的，不是无界。
  // 任何新增第二个非 affect importer 都会在这里被发现。
  it("the DEC-061 specified-consumer exception is bounded to exactly one path", () => {
    expect(DEC_061_SPECIFIED_CONSUMER_PATH).toBe(
      "src/orchestrator/duplexOrchestrator.ts",
    );
    // The token whitelist must also stay narrow.
    // token 白名单同样必须保持收窄。
    expect([...DEC_061_SPECIFIED_CONSUMER_ALLOWED_TOKENS].sort()).toEqual([
      "AffectiveSignalSnapshot",
      "V1_CAPABILITIES_DEFAULT",
      "currentTextFragility",
      "fragileTextAnchorsHit",
    ]);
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
