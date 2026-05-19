/**
 * Roadshow Multimodal Signal v1 boundary regression (DEC-062 / Doc 43 §10).
 *
 * Strategy:
 *   1. 静态文本扫描 — `src/types.ts` / `src/providers/interfaces.ts` /
 *      `src/contracts/**` / `src/orchestrator/**` / `src/memory/**` /
 *      `src/affect/**` / `src/routing/**` / `src/duplex/**` /
 *      `src/safety/**` / `src/emotion/**` / `src/websocket/**` 的源文本
 *      不含 roadshow 标记 token。
 *      Static-text scan — none of the listed `src/**` paths contain any
 *      roadshow marker token.
 *
 *   2. 动态 `ServerMessage` / WebSocket envelope 序列化扫描 — 模拟典型
 *      payload，JSON.stringify 不出现任何 roadshow token；同时即便手动
 *      把 roadshow 字段塞进 `meta`，pollution detector 必须命中。
 *      Dynamic `ServerMessage` / WebSocket envelope serialization scan —
 *      typical payloads serialise without any roadshow token; the
 *      manually-injected pollution case must trigger.
 *
 *   3. 导出闭包扫描 — 仅 `src/roadshow/**` 与 `tests/roadshow/**` 允许
 *      `import ... from ".../src/roadshow/..."` / `from "./roadshow/..."`。
 *      Export-closure scan — only `src/roadshow/**` and `tests/roadshow/**`
 *      may import from `src/roadshow/**`.
 *
 *   4. `public/debug.html` + `public/roadshow-simulator.js` 是合法的
 *      public-facing UI surface，roadshow token 在 `public/**` 中允许；
 *      该测试不扫描 `public/**`。
 *      `public/debug.html` + `public/roadshow-simulator.js` are legitimate
 *      public-facing UI surfaces; roadshow tokens are permitted under
 *      `public/**` and this test does not scan that directory.
 */

import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/* ── Roadshow marker tokens that must NEVER appear outside src/roadshow/ ── */
const ROADSHOW_FORBIDDEN_TOKENS: readonly string[] = [
  "RoadshowSignal",
  "RoadshowSource",
  "RoadshowScenarioSlug",
  "RoadshowProximity",
  "RoadshowGaze",
  "RoadshowPosture",
  "RoadshowSpeechPace",
  "RoadshowVoiceEnergy",
  "RoadshowSilence",
  "RoadshowInteractionState",
  "validateRoadshowSignal",
  "roadshow-signal",
  "demo_simulator",
  "apple_bridge",
  "ROADSHOW_SCENARIO_SLUGS",
  "ROADSHOW_SOURCE_VALUES",
];

/* ── Files we ABSOLUTELY want to keep roadshow-free ───────────────────── */
const ABSOLUTE_BOUNDARY_FILES: readonly string[] = [
  "src/types.ts",
  "src/providers/interfaces.ts",
];

/* ── Directories whose source text must stay roadshow-free ─────────────── */
const BOUNDARY_DIRS: readonly string[] = [
  "src/contracts",
  "src/orchestrator",
  "src/memory",
  "src/affect",
  "src/routing",
  "src/duplex",
  "src/safety",
  "src/emotion",
  "src/websocket",
];

/* ── Allow these source prefixes to own roadshow tokens / imports ──────── */
const ALLOWED_OWNERS_PREFIXES: readonly string[] = [
  "src/roadshow/",
  "tests/roadshow/",
];

/* ────────────────────────────────────────────────────────────────────────
 * DEC-063 / Doc 43 v0.2 §10.A specified-consumer exception.
 *
 * `src/websocket/server.ts` is the SINGLE allowed non-roadshow consumer of
 * `src/roadshow/**`. It may import the 3 HTTP handlers and reference the 3
 * endpoint path literals. The exception is bounded by a closed token
 * whitelist and is enforced by both positive (allow) and negative (deny)
 * assertions in the dedicated describe blocks below. This mirrors the Doc
 * 42 v0.3 / DEC-061 minimal exception pattern applied to
 * `src/orchestrator/duplexOrchestrator.ts` inside
 * `tests/affect/affectiveSignalSnapshotBoundary.test.ts`.
 *
 * DEC-063 / Doc 43 v0.2 §10.A 指定消费者例外。
 * `src/websocket/server.ts` 是 `src/roadshow/**` 的**唯一**非 roadshow 消费者；
 * 允许 import 3 个 HTTP handler 与 3 个 endpoint 字面量；下方两个 describe
 * 块给出正反双向断言，使例外集合不可被静默放宽。模式镜像 Doc 42 v0.3 /
 * DEC-061 对 `src/orchestrator/duplexOrchestrator.ts` 的最小化例外。
 * ──────────────────────────────────────────────────────────────────────── */
const DEC_063_SPECIFIED_CONSUMER_PATH = "src/websocket/server.ts";
const DEC_063_SPECIFIED_CONSUMER_ALLOWED_TOKENS: readonly string[] = [
  "handleRoadshowPost",
  "handleRoadshowLatest",
  "handleRoadshowHistory",
  "/api/dev/roadshow/signal",
  "/api/dev/roadshow/latest",
  "/api/dev/roadshow/history",
];

/**
 * `src/websocket/server.ts` MUST NOT carry any of these broader roadshow
 * tokens. They are the high-coupling identifiers that would, if present,
 * indicate the file has crossed into the Layer-1 / runtime contract
 * boundary instead of acting as a pure HTTP router.
 *
 * `src/websocket/server.ts` 不得出现以下更宽的 roadshow token —— 若出现，
 * 即表示该文件越界进入 Layer-1 / runtime contract 而非纯 HTTP 路由。
 */
const DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS: readonly string[] = [
  "RoadshowSignal",
  "RoadshowSource",
  "RoadshowScenarioSlug",
  "RoadshowProximity",
  "RoadshowGaze",
  "RoadshowPosture",
  "RoadshowSpeechPace",
  "RoadshowVoiceEnergy",
  "RoadshowSilence",
  "RoadshowInteractionState",
  "validateRoadshowSignal",
  "roadshow-signal",
  "demo_simulator",
  "apple_bridge",
  "ROADSHOW_SCENARIO_SLUGS",
  "ROADSHOW_SOURCE_VALUES",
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

describe("Roadshow v1 boundary regression — no external exposure (static-text scan)", () => {
  it("src/types.ts contains no roadshow marker token (ClientMessage / ServerMessage not extended)", () => {
    const body = readSafe("src/types.ts");
    expect(body.length).toBeGreaterThan(0);
    for (const token of ROADSHOW_FORBIDDEN_TOKENS) {
      expect(
        body,
        `src/types.ts contains forbidden roadshow token ${token}`,
      ).not.toContain(token);
    }
  });

  it("src/providers/interfaces.ts contains no roadshow marker token", () => {
    const body = readSafe("src/providers/interfaces.ts");
    expect(body.length).toBeGreaterThan(0);
    for (const token of ROADSHOW_FORBIDDEN_TOKENS) {
      expect(
        body,
        `src/providers/interfaces.ts contains forbidden roadshow token ${token}`,
      ).not.toContain(token);
    }
  });

  it.each(BOUNDARY_DIRS)(
    "%s contains no roadshow marker token in any .ts file",
    (dir) => {
      const files = walkTs(dir);
      // Some boundary dirs may not exist yet; skip empty ones rather than
      // failing the test for an unrelated absence.
      // 一些 boundary dir 暂未存在时跳过；不要因为不相关的目录缺席而 fail。
      if (files.length === 0) return;
      for (const f of files) {
        const body = readSafe(f);
        for (const token of ROADSHOW_FORBIDDEN_TOKENS) {
          expect(
            body,
            `${f} contains forbidden roadshow token ${token}`,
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

describe("Roadshow v1 boundary regression — no external exposure (export-closure scan)", () => {
  it("only files under src/roadshow/** import from src/roadshow/** (DEC-063 specified-consumer exception narrowly applied)", () => {
    const candidates = walkTs("src");
    const offenders: string[] = [];
    for (const file of candidates) {
      const normalized = file.replace(/\\/g, "/");
      if (ALLOWED_OWNERS_PREFIXES.some((p) => normalized.startsWith(p)))
        continue;
      // DEC-063 / Doc 43 v0.2 §10.A: the single specified-consumer file is
      // allowed to import from src/roadshow/**. Every OTHER file must
      // remain roadshow-import-free.
      // DEC-063 / Doc 43 v0.2 §10.A：指定消费者文件允许从 src/roadshow/**
      // import；其它任何文件都不允许出现 roadshow import。
      if (normalized === DEC_063_SPECIFIED_CONSUMER_PATH) continue;
      const body = readSafe(file);
      if (
        body.includes('from "./roadshow/') ||
        body.includes('from "../roadshow/') ||
        body.includes('from "../../roadshow/') ||
        body.includes('from "src/roadshow/')
      ) {
        offenders.push(file);
      }
    }
    expect(
      offenders,
      `non-roadshow src files import from src/roadshow/**: ${offenders.join(
        ", ",
      )}`,
    ).toEqual([]);
  });

  it("export-closure scan covers a non-trivial number of src files", () => {
    // Sanity check: ensure the scan actually visited the codebase. Without
    // this the previous assertion would trivially pass on an empty scan.
    // 健壮性断言：保证扫描确实遍历了代码库；否则上面的 offenders 断言
    // 在空扫描下也是 trivially passing。
    const candidates = walkTs("src");
    expect(candidates.length).toBeGreaterThan(10);
  });
});

describe("Roadshow v1 boundary regression — ClientMessage / ServerMessage / Unity contract unchanged", () => {
  it("simulated ServerMessage envelope serializations contain no roadshow token", () => {
    const samples: unknown[] = [
      {
        type: "event",
        payload: { kind: "memory_surfacing_verdict", reason: "low_combined" },
      },
      { type: "text", payload: { role: "assistant", content: "hello" } },
      {
        type: "assistant_text_chunk",
        payload: { id: "c-1", chunk: "world", final: false },
      },
      { type: "event", payload: { kind: "routing_decision", route: "default" } },
    ];

    for (const sample of samples) {
      const json = JSON.stringify(sample);
      for (const token of ROADSHOW_FORBIDDEN_TOKENS) {
        expect(
          json,
          `simulated ServerMessage contains forbidden roadshow token ${token}`,
        ).not.toContain(token);
      }
    }
  });

  it("manually-injected roadshow field in meta still triggers boundary detection logic", () => {
    const polluted = {
      type: "event",
      payload: {
        kind: "noop",
        meta: { source: "demo_simulator" },
      },
    };
    const json = JSON.stringify(polluted);
    let pollutionDetected = false;
    for (const token of ROADSHOW_FORBIDDEN_TOKENS) {
      if (json.includes(token)) {
        pollutionDetected = true;
        break;
      }
    }
    expect(pollutionDetected).toBe(true);
  });

  it("src/types.ts ClientMessage / ServerMessage discriminant list unchanged by DEC-062", () => {
    const body = readSafe("src/types.ts");
    // ClientMessage v1 discriminants (DEC-061 baseline) — DEC-062 must not
    // add any new entry. DEC-062 explicitly rejects `roadshow_signal_v1`.
    // ClientMessage v1 判别项（DEC-061 基线）—— DEC-062 不允许新增任何项。
    expect(body).toContain('"start_session"');
    expect(body).toContain('"audio_chunk"');
    expect(body).toContain('"inject_text_turn"');
    expect(body).toContain('"set_mode"');
    expect(body).toContain('"debug_snapshot"');
    expect(body).not.toContain('"roadshow_signal_v1"');
    expect(body).not.toContain('"roadshow_signal"');
  });
});

/* ────────────────────────────────────────────────────────────────────────
 * DEC-062 follow-up UI patch — public/debug.html naming + gate assertions.
 * Locks the post-DEC-062 console rename ("HIMO Core Runtime / JOI Roadshow
 * Debug Console") and the localStorage gate, and ensures the patch did not
 * smuggle in any roadshow-specific WebSocket / HTTP-ingest path.
 *
 * DEC-062 follow-up UI patch —— public/debug.html 命名 + gate 断言。
 * 锁定 console 改名 + localStorage gate，确保改动未引入任何 roadshow 专属
 * WebSocket / HTTP-ingest 路径。
 * ──────────────────────────────────────────────────────────────────────── */

describe("DEC-062 follow-up UI patch — public/debug.html naming + gate (no protocol extension)", () => {
  it("public/debug.html carries the new console title in <title> and <h1>", () => {
    const body = readSafe("public/debug.html");
    expect(body.length).toBeGreaterThan(0);
    expect(body).toContain(
      "<title>HIMO Core Runtime / JOI Roadshow Debug Console</title>",
    );
    expect(body).toContain(
      "<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>",
    );
  });

  it("public/debug.html carries the new Phase 2 roadshow-oriented subtitle", () => {
    const body = readSafe("public/debug.html");
    expect(body).toContain(
      "Phase 2 roadshow-oriented runtime debug surface · simulator-only · no real camera/mic",
    );
  });

  it("public/debug.html no longer contains the legacy 'Joi Phase 1 Prototype Debug Panel' / 'Joi Phase 1 Debug Panel' titles", () => {
    const body = readSafe("public/debug.html");
    expect(body).not.toContain("Joi Phase 1 Prototype Debug Panel");
    expect(body).not.toContain("Joi Phase 1 Debug Panel");
  });

  it("public/debug.html keeps the Roadshow panel gated on localStorage.JOI_ROADSHOW_PANEL_ENABLED", () => {
    const body = readSafe("public/debug.html");
    expect(body).toContain('"JOI_ROADSHOW_PANEL_ENABLED"');
    expect(body).toContain(
      'localStorage.getItem("JOI_ROADSHOW_PANEL_ENABLED") === "true"',
    );
    // Enable / disable buttons must wire to the same localStorage key.
    // Enable / disable 按钮必须接同一个 localStorage 键。
    expect(body).toContain('id="roadshowEnableBtn"');
    expect(body).toContain('id="roadshowDisableBtn"');
    expect(body).toContain(
      'localStorage.setItem("JOI_ROADSHOW_PANEL_ENABLED", "true")',
    );
    expect(body).toContain(
      'localStorage.removeItem("JOI_ROADSHOW_PANEL_ENABLED")',
    );
  });

  it("public/debug.html introduces no roadshow-specific WebSocket protocol extension (DEC-063 keeps HTTP-only ingest)", () => {
    const body = readSafe("public/debug.html");
    // Owner OQ Q2: WebSocket typeguard-bypass discriminant explicitly
    // rejected; Doc 43 §9 / DEC-063 only adds HTTP endpoints. The UI must
    // never carry the rejected WebSocket discriminant.
    // Owner OQ Q2：显式拒绝 WebSocket typeguard-bypass discriminant；
    // Doc 43 §9 / DEC-063 仅追加 HTTP endpoint；UI 不得携带被拒绝的
    // WebSocket discriminant。
    expect(body).not.toContain("roadshow_signal_v1");
    expect(body).not.toContain('"roadshow_signal"');
    // Catch any future ws.send / WebSocket-level roadshow message smuggling.
    // 兜底捕捉未来 ws.send("roadshow…") 走 WS 协议的偷渡。
    expect(body).not.toMatch(/ws\.send\([^)]*roadshow/i);
  });
});

/* ────────────────────────────────────────────────────────────────────────
 * DEC-063 / Doc 43 v0.2 §10.A — specified-consumer exception for
 * src/websocket/server.ts. Owner-locked closed token set + closed denied
 * token set + closed file scope. Mirrors the Doc 42 v0.3 / DEC-061 minimal
 * exception pattern.
 *
 * DEC-063 / Doc 43 v0.2 §10.A —— src/websocket/server.ts 指定消费者例外。
 * Owner 锁定的允许 token 闭集 + 拒绝 token 闭集 + 文件 scope 闭集；模式
 * 镜像 Doc 42 v0.3 / DEC-061 的最小化例外。
 * ──────────────────────────────────────────────────────────────────────── */

describe("DEC-063 specified-consumer exception — src/websocket/server.ts allowed tokens", () => {
  it("contains the 3 HTTP handler identifiers (positive invariant)", () => {
    const body = readSafe(DEC_063_SPECIFIED_CONSUMER_PATH);
    expect(body.length).toBeGreaterThan(0);
    expect(body).toContain("handleRoadshowPost");
    expect(body).toContain("handleRoadshowLatest");
    expect(body).toContain("handleRoadshowHistory");
  });

  it("contains the 3 endpoint path literals (positive invariant)", () => {
    const body = readSafe(DEC_063_SPECIFIED_CONSUMER_PATH);
    expect(body).toContain("/api/dev/roadshow/signal");
    expect(body).toContain("/api/dev/roadshow/latest");
    expect(body).toContain("/api/dev/roadshow/history");
  });

  it("imports the 3 handlers from src/roadshow/** through the barrel only", () => {
    const body = readSafe(DEC_063_SPECIFIED_CONSUMER_PATH);
    // Exactly one import line from src/roadshow/index.js / src/roadshow/.
    // 仅允许一条 from "../roadshow/" import 行 — 守护 import surface 不被
    // 静默扩大到其它 roadshow 子模块。
    const roadshowImportLines = body
      .split("\n")
      .filter((line) => /from\s+"\.\.\/roadshow\//.test(line));
    expect(roadshowImportLines.length).toBe(1);
    expect(roadshowImportLines[0]).toContain('from "../roadshow/index.js"');
  });

  it("DEC_063_SPECIFIED_CONSUMER_ALLOWED_TOKENS list is closed and consistent with positive invariants", () => {
    expect(DEC_063_SPECIFIED_CONSUMER_ALLOWED_TOKENS.length).toBe(6);
    // Owner-locked closed set: 3 handler identifiers + 3 endpoint paths.
    // Owner 锁定的闭集：3 个 handler 标识符 + 3 个 endpoint 路径。
    expect([...DEC_063_SPECIFIED_CONSUMER_ALLOWED_TOKENS].sort()).toEqual(
      [
        "/api/dev/roadshow/history",
        "/api/dev/roadshow/latest",
        "/api/dev/roadshow/signal",
        "handleRoadshowHistory",
        "handleRoadshowLatest",
        "handleRoadshowPost",
      ].sort(),
    );
  });
});

describe("DEC-063 specified-consumer exception — src/websocket/server.ts denied tokens (counter-assertion)", () => {
  it.each(DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS)(
    "must NOT contain broader roadshow token %s",
    (token) => {
      const body = readSafe(DEC_063_SPECIFIED_CONSUMER_PATH);
      expect(
        body,
        `${DEC_063_SPECIFIED_CONSUMER_PATH} contains denied roadshow token ${token}; widen DEC-063 exception only via new DEC`,
      ).not.toContain(token);
    },
  );

  it("counter-assertion guards against silent widening of the exception set", () => {
    // If the denied-token list is mistakenly emptied, this sentinel keeps
    // the suite honest: there is at least one denied token always-on.
    // 防御性断言：denied-token 集合不得为空，保证例外不可被静默放宽。
    expect(DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS).toContain("RoadshowSignal");
    expect(DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS).toContain(
      "validateRoadshowSignal",
    );
    expect(DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS).toContain("demo_simulator");
    expect(DEC_063_SPECIFIED_CONSUMER_DENIED_TOKENS).toContain("apple_bridge");
  });
});

describe("DEC-063 — src/roadshow/index.ts must NOT re-export the test-only reset helper (Owner OQ-H)", () => {
  it("src/roadshow/index.ts does not contain __resetRoadshowSignalIngesterForTest", () => {
    const body = readSafe("src/roadshow/index.ts");
    expect(body.length).toBeGreaterThan(0);
    expect(body).not.toContain("__resetRoadshowSignalIngesterForTest");
    expect(body).not.toContain('from "./roadshowSignalIngester.testing.js"');
    expect(body).not.toContain('from "./roadshowSignalIngester.testing"');
  });
});

describe("DEC-063 — src/roadshow/roadshowSignalIngester.testing.ts may only be imported by tests/roadshow/**", () => {
  it("no src/** file imports the testing helper", () => {
    const candidates = walkTs("src");
    const offenders: string[] = [];
    for (const file of candidates) {
      const body = readSafe(file);
      if (
        body.includes("roadshowSignalIngester.testing") ||
        body.includes("__resetRoadshowSignalIngesterForTest")
      ) {
        // The ingester itself defines `__resetRoadshowSignalIngesterForTest`
        // and the testing forwarder imports it; that's the only allowed
        // referent inside src/**.
        // Ingester 自身定义 reset；testing forwarder 引用它 —— 这两个是
        // src/** 中唯二允许出现该 token 的文件。
        const allowed =
          file.replace(/\\/g, "/") ===
            "src/roadshow/roadshowSignalIngester.ts" ||
          file.replace(/\\/g, "/") ===
            "src/roadshow/roadshowSignalIngester.testing.ts";
        if (!allowed) offenders.push(file);
      }
    }
    expect(
      offenders,
      `src/** files reference the testing helper: ${offenders.join(", ")}`,
    ).toEqual([]);
  });

  it("non-roadshow tests/** do not import the testing helper", () => {
    function walkAll(dir: string): string[] {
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
          out.push(...walkAll(full));
        } else if (
          st.isFile() &&
          (full.endsWith(".ts") || full.endsWith(".tsx"))
        ) {
          out.push(full);
        }
      }
      return out;
    }
    const candidates = walkAll("tests");
    const offenders: string[] = [];
    for (const file of candidates) {
      const normalized = file.replace(/\\/g, "/");
      if (normalized.startsWith("tests/roadshow/")) continue;
      const body = readSafe(file);
      if (
        body.includes("roadshowSignalIngester.testing") ||
        body.includes("__resetRoadshowSignalIngesterForTest")
      ) {
        offenders.push(file);
      }
    }
    expect(
      offenders,
      `non-roadshow tests/** files import the testing helper: ${offenders.join(
        ", ",
      )}`,
    ).toEqual([]);
  });
});
