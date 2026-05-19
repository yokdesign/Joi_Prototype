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
  it("only files under src/roadshow/** import from src/roadshow/**", () => {
    const candidates = walkTs("src");
    const offenders: string[] = [];
    for (const file of candidates) {
      const normalized = file.replace(/\\/g, "/");
      if (ALLOWED_OWNERS_PREFIXES.some((p) => normalized.startsWith(p)))
        continue;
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

  it("public/debug.html introduces no roadshow-specific WebSocket / HTTP-ingest protocol extension", () => {
    const body = readSafe("public/debug.html");
    // Owner OQ Q2: WebSocket typeguard-bypass discriminant explicitly
    // rejected; Doc 43 §9 endpoint NOT implemented in C1 v1; this UI patch
    // must not introduce either path.
    // Owner OQ Q2：显式拒绝 WebSocket typeguard-bypass discriminant；
    // Doc 43 §9 endpoint 在 C1 v1 不实施；本 UI 补丁不得引入任一路径。
    expect(body).not.toContain("roadshow_signal_v1");
    expect(body).not.toContain('"roadshow_signal"');
    expect(body).not.toContain("/api/dev/roadshow/signal");
    expect(body).not.toContain("/api/dev/roadshow");
    // Catch any future ws.send / WebSocket-level roadshow message smuggling.
    // 兜底捕捉未来 ws.send("roadshow…") 走 WS 协议的偷渡。
    expect(body).not.toMatch(/ws\.send\([^)]*roadshow/i);
  });
});
