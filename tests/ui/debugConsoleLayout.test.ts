/**
 * Debug Console layout regression — DEC-064 / C4-B (mission-control shell)
 * + DEC-062 / DEC-063 mirrored sentinels.
 *
 * Debug Console layout regression — DEC-064 / C4-B (mission-control shell)
 * + DEC-062 / DEC-063 mirrored sentinels.
 *
 * Strategy:
 *   1. 镜像锁定 DEC-062 / DEC-063 已落地的字面量（title / subtitle / h1
 *      / localStorage gate / Roadshow / HTTP endpoint / scenario buttons /
 *      WebSocket protocol invariants）。
 *      Mirror-lock the DEC-062 / DEC-063 landed literals (title / subtitle
 *      / h1 / localStorage gate / Roadshow / HTTP endpoint / scenario
 *      buttons / WebSocket protocol invariants).
 *
 *   2. 锁定 DEC-064 / C4-B 新增的 8 大区 IA 锚点（id="missionControlHeader"
 *      / id="runtimeFlow" / id="liveState" / id="roadshowBoard" /
 *      id="avatarRuntime" / id="strategySnapshot" / id="developerTools" /
 *      id="artifactExplorerSection" / id="rawDebugJson"）+ 5-node pipeline
 *      占位 (data-pipeline-node = listen / understand / decide / speak /
 *      remember) + Layer 6 CSS variables + visual primitive class
 *      definitions。
 *      Lock the DEC-064 / C4-B added 8 IA region anchors + 5-node pipeline
 *      placeholder + Layer 6 CSS variables + visual primitive class
 *      definitions.
 *
 *   3. 锁定既有 ID 兼容性：所有 DEC-062 / DEC-063 / pre-existing runtime
 *      ID 必须出现在 public/debug.html 中（任何 C4 后续 slice 都不得静默
 *      重命名）。
 *      Lock existing ID compatibility: every DEC-062 / DEC-063 /
 *      pre-existing runtime ID must appear in public/debug.html (no
 *      future C4 slice may silently rename them).
 *
 *   4. 反偷渡断言：禁止任何 WebSocket roadshow 偷渡 / 真实多模态采集 API
 *      调用 / 外部 CDN / 新的 fetch endpoint 出现在 debug 控制台中。
 *      Anti-smuggling assertions: forbid any WebSocket roadshow smuggling,
 *      real multimodal capture API calls, external CDN, or new fetch
 *      endpoints appearing in the debug console.
 *
 *   5. 与 tests/roadshow/roadshowBoundary.test.ts 不重叠：本文件聚焦
 *      UI layout + IA anchors + visual primitive 定义；roadshow boundary
 *      仍由那个文件守护。
 *      Disjoint from tests/roadshow/roadshowBoundary.test.ts: this file
 *      focuses on UI layout + IA anchors + visual primitive definitions;
 *      roadshow-specific boundaries are still guarded by that file.
 */

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const DEBUG_HTML_PATH = "public/debug.html";

function readDebugHtml(): string {
  return readFileSync(DEBUG_HTML_PATH, "utf8");
}

/* ── DEC-062 / DEC-063 sentinels (mirror) ────────────────────────────── */

const LOCKED_TITLE_AND_SUBTITLE: readonly string[] = [
  "<title>HIMO Core Runtime / JOI Roadshow Debug Console</title>",
  "<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>",
  "Phase 2 roadshow-oriented runtime debug surface · simulator-only · no real camera/mic",
];

const LOCKED_LOCAL_STORAGE_LITERALS: readonly string[] = [
  '"JOI_ROADSHOW_PANEL_ENABLED"',
  'localStorage.getItem("JOI_ROADSHOW_PANEL_ENABLED") === "true"',
  'localStorage.setItem("JOI_ROADSHOW_PANEL_ENABLED", "true")',
  'localStorage.removeItem("JOI_ROADSHOW_PANEL_ENABLED")',
];

const LOCKED_ROADSHOW_IDS: readonly string[] = [
  'id="roadshowEnableBtn"',
  'id="roadshowDisableBtn"',
  'id="roadshowToggleDisabled"',
  'id="roadshowToggleEnabled"',
  'id="roadshowSection"',
  'id="roadshowSourceSelect"',
  'id="roadshowSource"',
  'id="roadshowProximity"',
  'id="roadshowGaze"',
  'id="roadshowPosture"',
  'id="roadshowSpeechPace"',
  'id="roadshowVoiceEnergy"',
  'id="roadshowSilence"',
  'id="roadshowInteractionState"',
  'id="roadshowConfidence"',
  'id="roadshowDec061Flag"',
  'id="roadshowSafetyHint"',
  'id="roadshowCautious"',
  'id="roadshowIngestStatusPill"',
  'id="roadshowIngestStatusValue"',
  'id="roadshowScenarioPill"',
  'id="roadshowActiveScenarioValue"',
  'id="roadshowHistory"',
  'id="roadshowResetBtn"',
];

const LOCKED_RUNTIME_IDS: readonly string[] = [
  'id="liveSessionId"',
  'id="selectedRunBadge"',
  'id="selectedSessionBadge"',
  'id="modeSelect"',
  'id="startBtn"',
  'id="snapshotBtn"',
  'id="speechBtn"',
  'id="bargeInBtn"',
  'id="injectBtn"',
  'id="injectIntimacyBtn"',
  'id="dependBtn"',
  'id="minorBtn"',
  'id="safeBtn"',
  'id="duplexState"',
  'id="userTurnState"',
  'id="speechPlaybackState"',
  'id="safetyFallbackState"',
  'id="avatarGaze"',
  'id="avatarExpression"',
  'id="avatarGesture"',
  'id="avatarNotes"',
  'id="injectText"',
  'id="strategyPane"',
  'id="audioCard"',
  'id="audioHint"',
  'id="turnAudio"',
  'id="freezePane"',
  'id="eventLog"',
  'id="runSelect"',
  'id="artifactSessionSelect"',
  'id="refreshRunsBtn"',
  'id="loadRunBtn"',
  'id="artifactMetaPane"',
  'id="reportRunId"',
  'id="reportSessionId"',
  'id="reportCreatedAt"',
  'id="reportTurnCount"',
  'id="reportTurnBreakdown"',
  'id="reportRiskStats"',
  'id="kpiPane"',
  'id="artifactSnapshotPane"',
  'id="replayTimeline"',
];

const LOCKED_HTTP_ENDPOINTS: readonly string[] = [
  "/api/dev/roadshow/latest",
  "/api/dev/roadshow/history",
];

const LOCKED_SCENARIO_BUTTON_ATTRS: readonly string[] = [
  'data-roadshow-scenario="approach_screen"',
  'data-roadshow-scenario="long_silence"',
  'data-roadshow-scenario="fast_speech"',
  'data-roadshow-scenario="fragile_memory"',
  'data-roadshow-scenario="leaving_frame"',
];

/* ── DEC-064 / C4-B new anchors + visual primitives ──────────────────── */

const NEW_IA_REGION_IDS: readonly string[] = [
  'id="missionControlHeader"',
  'id="runtimeFlow"',
  'id="liveState"',
  'id="unifiedState"',
  'id="avatarRuntime"',
  'id="roadshowBoard"',
  'id="strategySnapshot"',
  'id="developerTools"',
  'id="artifactExplorerSection"',
  'id="rawDebugJson"',
  'id="rawDebugJsonPane"',
  'id="pipelineFlow"',
];

const NEW_PIPELINE_NODES: readonly string[] = [
  'data-pipeline-node="listen"',
  'data-pipeline-node="understand"',
  'data-pipeline-node="decide"',
  'data-pipeline-node="speak"',
  'data-pipeline-node="remember"',
];

const NEW_VISUAL_CSS_SELECTORS: readonly string[] = [
  ".signal-card ",
  ".signal-chip ",
  ".conf-bar ",
  ".pipeline-flow ",
  ".pipeline-node ",
  ".source-badge ",
  ".ingest-card ",
  ".face-card ",
  ".insight-card ",
  ".skeleton ",
  ".notice ",
  ".collapsible ",
];

const NEW_LAYER6_CSS_VARS: readonly string[] = [
  "--node-active",
  "--node-idle",
  "--node-glow",
  "--conf-low",
  "--conf-mid",
  "--conf-high",
  "--source-demo",
  "--source-bridge",
  "--ingest-ok",
  "--ingest-warn",
  "--ingest-risk",
  "--skeleton-bg",
];

/* ── Anti-smuggling — must NEVER appear in public/debug.html ─────────── */

const FORBIDDEN_LITERALS: readonly string[] = [
  // DEC-062 / DEC-063 / Owner OQ Q2 explicit rejects
  "roadshow_signal_v1",
  '"roadshow_signal"',
  // DEC-063 POST endpoint is NOT consumed by the debug panel UI (only the
  // future apple_bridge process pushes to it; the panel reads latest /
  // history).
  // DEC-063 POST 端点不由 debug panel UI 消费；UI 仅读 /latest 与 /history。
  "/api/dev/roadshow/signal",
  // NOTE: /api/dev/feature-flags appears as placeholder display text inside
  // a stat-cell value (DEC-061 future-endpoint hint), so we cannot forbid
  // it as a literal. The "no new fetch endpoint" test below guards against
  // any actual fetch() use of it.
  // 注：/api/dev/feature-flags 作为 stat-cell 中的占位说明文字存在
  // (DEC-061 future endpoint hint)，因此不能整体 forbid；下方
  // "no new fetch endpoint" 测试守护实际 fetch 调用不命中该端点。
  // Real multimodal capture must not enter the debug surface.
  // 真实多模态采集不得进入 debug 表面。
  "getUserMedia",
  "navigator.mediaDevices",
  "RTCPeerConnection",
  "new MediaStream",
  "new MediaRecorder",
];

const FORBIDDEN_PATTERNS: readonly RegExp[] = [
  // No external CDN <script src=...>.
  /<script\b[^>]*\bsrc\s*=/i,
  // No external stylesheet <link rel="stylesheet" href=...>.
  /<link\b[^>]*rel=["']stylesheet["']/i,
  // No outbound fetch to non-local hosts.
  /fetch\s*\(\s*["']https?:\/\/(?!localhost|127\.0\.0\.1|\[::1\])/i,
  // No WebSocket-level roadshow smuggling.
  /ws\.send\([^)]*roadshow/i,
];

/* ── Suites ──────────────────────────────────────────────────────────── */

describe("DEC-062 / DEC-063 sentinel mirror — title / subtitle / h1 / localStorage gate", () => {
  it.each(LOCKED_TITLE_AND_SUBTITLE)(
    "preserves title/subtitle literal %s",
    (literal) => {
      const body = readDebugHtml();
      expect(body).toContain(literal);
    },
  );

  it.each(LOCKED_LOCAL_STORAGE_LITERALS)(
    "preserves localStorage literal %s",
    (literal) => {
      const body = readDebugHtml();
      expect(body).toContain(literal);
    },
  );

  it("retains the rejection of legacy 'Joi Phase 1' panel titles", () => {
    const body = readDebugHtml();
    expect(body).not.toContain("Joi Phase 1 Prototype Debug Panel");
    expect(body).not.toContain("Joi Phase 1 Debug Panel");
  });
});

describe("DEC-062 / DEC-063 ID compatibility — Roadshow surface IDs", () => {
  it.each(LOCKED_ROADSHOW_IDS)("preserves locked Roadshow ID %s", (id) => {
    const body = readDebugHtml();
    expect(body).toContain(id);
  });
});

describe("DEC-062 / DEC-063 ID compatibility — pre-existing runtime IDs", () => {
  it.each(LOCKED_RUNTIME_IDS)(
    "preserves locked runtime ID %s",
    (id) => {
      const body = readDebugHtml();
      expect(body).toContain(id);
    },
  );
});

describe("DEC-063 HTTP endpoints + Roadshow scenario buttons preserved", () => {
  it.each(LOCKED_HTTP_ENDPOINTS)("preserves HTTP endpoint %s", (endpoint) => {
    const body = readDebugHtml();
    expect(body).toContain(endpoint);
  });

  it.each(LOCKED_SCENARIO_BUTTON_ATTRS)(
    "preserves scenario button attribute %s",
    (attr) => {
      const body = readDebugHtml();
      expect(body).toContain(attr);
    },
  );

  it("preserves explicit source select default = demo_simulator", () => {
    const body = readDebugHtml();
    expect(body).toContain('<option value="demo_simulator" selected>');
    expect(body).toContain('<option value="apple_bridge">');
  });
});

describe("DEC-064 / C4-B layout shell — 8 IA region anchors + pipeline placeholder", () => {
  it.each(NEW_IA_REGION_IDS)("introduces IA anchor %s", (anchor) => {
    const body = readDebugHtml();
    expect(body).toContain(anchor);
  });

  it.each(NEW_PIPELINE_NODES)(
    "introduces 5-node pipeline placeholder %s",
    (attr) => {
      const body = readDebugHtml();
      expect(body).toContain(attr);
    },
  );

  it("Live Runtime Flow contains all 5 node labels in the locked order (Listen → Understand → Decide → Speak → Remember)", () => {
    const body = readDebugHtml();
    // The labels must appear in this exact order so the visual reading is
    // Listen → Understand → Decide → Speak → Remember.
    // 锁定 5 个节点的视觉阅读顺序。
    const labels = ["Listen", "Understand", "Decide", "Speak", "Remember"];
    const indices = labels.map((label) =>
      body.indexOf(`<div class="pipeline-node-label">${label}</div>`),
    );
    for (let i = 0; i < indices.length; i++) {
      expect(
        indices[i],
        `pipeline label "${labels[i]}" missing from public/debug.html`,
      ).toBeGreaterThan(-1);
      if (i > 0) {
        expect(
          indices[i],
          `pipeline label "${labels[i]}" must appear after "${labels[i - 1]}"`,
        ).toBeGreaterThan(indices[i - 1]);
      }
    }
  });

  it("Replay & Artifact Explorer wraps the existing artifact sections in a default-collapsed <details>", () => {
    const body = readDebugHtml();
    // Owner OQ-O8: Replay & Artifact 默认 collapsed。
    // Owner OQ-O8: Replay & Artifact default collapsed.
    const sectionIdx = body.indexOf('id="artifactExplorerSection"');
    expect(sectionIdx).toBeGreaterThan(-1);
    const detailsIdx = body.indexOf('<details class="collapsible">', sectionIdx);
    expect(detailsIdx).toBeGreaterThan(-1);
    // No `open` attribute on this details block.
    // 该 <details> 没有 open 属性，意味着默认折叠。
    const detailsTag = body.slice(detailsIdx, detailsIdx + 100);
    expect(detailsTag).not.toContain("open");
    // Inner artifact ID still appears after the <details>.
    // 内部 artifact ID 仍出现在 <details> 之后。
    const runSelectIdx = body.indexOf('id="runSelect"');
    expect(runSelectIdx).toBeGreaterThan(detailsIdx);
  });

  it("Raw Debug JSON viewer is a default-collapsed <details> shell (Owner OQ-O10)", () => {
    const body = readDebugHtml();
    const sectionIdx = body.indexOf('id="rawDebugJson"');
    expect(sectionIdx).toBeGreaterThan(-1);
    const detailsIdx = body.indexOf('<details class="collapsible">', sectionIdx);
    expect(detailsIdx).toBeGreaterThan(-1);
    const detailsTag = body.slice(detailsIdx, detailsIdx + 100);
    expect(detailsTag).not.toContain("open");
    expect(body).toContain('id="rawDebugJsonPane"');
  });
});

describe("DEC-064 / C4-B visual primitives — CSS class definitions + Layer 6 variables", () => {
  it.each(NEW_VISUAL_CSS_SELECTORS)(
    "defines visual-primitive CSS selector %s",
    (selector) => {
      const body = readDebugHtml();
      // Allow either "selector {" or "selector ::" / "selector ." chains.
      // The trailing space in the selector ensures we don't accidentally
      // match a longer identifier (e.g. ".notice-foo").
      // 选择器后留空格防止误匹配同前缀的更长 class。
      expect(body).toContain(`${selector.trim()} {`);
    },
  );

  it.each(NEW_LAYER6_CSS_VARS)(
    "defines Layer 6 CSS variable %s",
    (name) => {
      const body = readDebugHtml();
      // CSS variable declaration form is "--name:" at column-arbitrary depth.
      expect(body).toContain(`${name}:`);
    },
  );

  it("Layer 6 variables live inside :root (single source of truth)", () => {
    const body = readDebugHtml();
    const rootIdx = body.indexOf(":root {");
    expect(rootIdx).toBeGreaterThan(-1);
    const rootEnd = body.indexOf("}", rootIdx);
    expect(rootEnd).toBeGreaterThan(rootIdx);
    const rootBlock = body.slice(rootIdx, rootEnd);
    expect(rootBlock).toContain("--node-active:");
    expect(rootBlock).toContain("--conf-high:");
    expect(rootBlock).toContain("--ingest-risk:");
  });
});

describe("DEC-064 / C4-B JS stubs — window.__joiDebugConsole__ surface", () => {
  it("declares the C4-B shell version anchor", () => {
    const body = readDebugHtml();
    expect(body).toContain('window.__joiDebugConsole__');
    expect(body).toContain('version: "C4-B"');
  });

  it.each([
    "renderPipelineFlow",
    "observeRuntimeFlow",
    "setSourceBadgeMode",
    "setIngestHealth",
    "renderRawDebugJson",
  ])("exposes stub function %s", (name) => {
    const body = readDebugHtml();
    expect(body).toContain(`function ${name}`);
    expect(body).toContain(`${name}: ${name}`);
  });

  it("stubs are read-only no-ops in C4-B — must NOT perform fetch / ws.send / localStorage writes from inside __joiDebugConsole__ block", () => {
    const body = readDebugHtml();
    // Carve out the IIFE that defines __joiDebugConsole__.
    // 切出定义 __joiDebugConsole__ 的 IIFE 块。
    const startIdx = body.indexOf("function bootstrapDebugConsoleShell()");
    const endIdx = body.indexOf("})();", startIdx);
    expect(startIdx).toBeGreaterThan(-1);
    expect(endIdx).toBeGreaterThan(startIdx);
    const block = body.slice(startIdx, endIdx);
    expect(block).not.toContain("fetch(");
    expect(block).not.toContain("ws.send(");
    expect(block).not.toContain("localStorage.setItem");
    expect(block).not.toContain("localStorage.removeItem");
  });
});

describe("DEC-064 / C4-B anti-smuggling assertions", () => {
  it.each(FORBIDDEN_LITERALS)("must not contain literal %s", (literal) => {
    const body = readDebugHtml();
    expect(body).not.toContain(literal);
  });

  it.each(FORBIDDEN_PATTERNS.map((re) => [re.source, re] as const))(
    "must not match forbidden pattern /%s/",
    (_source, pattern) => {
      const body = readDebugHtml();
      expect(body).not.toMatch(pattern);
    },
  );

  it("Roadshow board still respects DEC-062 OQ Q1 default-off gate", () => {
    const body = readDebugHtml();
    // Owner OQ-O4 reaffirmed default-off; #roadshowSection must remain
    // display:none until the localStorage gate flips. The outer
    // #roadshowBoard wrapper carries no display rule.
    // Owner OQ-O4 重申默认 off；#roadshowSection 仍 display:none，直到
    // localStorage gate 翻转。外层 #roadshowBoard 不带 display 规则。
    expect(body).toContain(
      '<section class="grid" id="roadshowSection" style="display:none">',
    );
  });

  it("Developer Tools + Strategy Snapshot are default open (NOT wrapped in <details> in C4-B)", () => {
    const body = readDebugHtml();
    // Owner OQ-O9: Developer Tools / Text Inject 默认 open。
    // Owner OQ-O9: Developer Tools / Text Inject default open.
    // 通过定位 element opener `<section id="..."` 而非纯 `id="..."` 字面
    // 量，以避开 IA 注释中提到同名 ID 时的误匹配。
    // Anchor on the element opener `<section id="..."` rather than the bare
    // `id="..."` literal to avoid false matches from IA comments that also
    // mention the same IDs.
    const devOpenerIdx = body.indexOf('<section id="developerTools"');
    expect(devOpenerIdx).toBeGreaterThan(-1);
    const devTail = body.slice(devOpenerIdx, devOpenerIdx + 400);
    expect(devTail).not.toContain("<details");

    const strategyOpenerIdx = body.indexOf('<section id="strategySnapshot"');
    expect(strategyOpenerIdx).toBeGreaterThan(-1);
    const strategyTail = body.slice(strategyOpenerIdx, strategyOpenerIdx + 400);
    expect(strategyTail).not.toContain("<details");
  });
});

describe("DEC-064 / C4-B locked invariants — no new HTTP endpoint, no new WebSocket discriminant", () => {
  it("the only Roadshow-related HTTP endpoints in the file are GET /latest and GET /history (DEC-063 surface)", () => {
    const body = readDebugHtml();
    const allRoadshowPaths = body.match(/\/api\/dev\/roadshow\/[a-zA-Z0-9_-]+/g) ?? [];
    const unique = Array.from(new Set(allRoadshowPaths)).sort();
    expect(unique).toEqual([
      "/api/dev/roadshow/history",
      "/api/dev/roadshow/latest",
    ]);
  });

  it("no fetch() call with a literal-string URL adds a NEW endpoint outside the known runtime + DEC-063 surface", () => {
    const body = readDebugHtml();
    // 仅扫描字面量 URL 的 fetch 调用；变量 URL 的 fetch (例如
    // fetch(url, { method:"HEAD" }) / fetch(path)) 已由其他既有 runtime
    // 模块的 endpoint 字符串守护，且不属于 DEC-064 引入。
    // Only inspect fetch() calls whose URL is a literal string; variable
    // URLs (e.g. fetch(url, { method:"HEAD" }) / fetch(path)) are guarded
    // by other already-existing endpoint literals elsewhere in the file
    // and are NOT introduced by DEC-064.
    const literalFetchCalls = body.match(/fetch\(\s*["'][^"')]+["']/g) ?? [];
    expect(literalFetchCalls.length).toBeGreaterThan(0);
    const allowed = [
      "/api/runs",
      "/api/run-report",
      "/api/dev/roadshow/latest",
      "/api/dev/roadshow/history",
      "/audio/",
    ];
    for (const call of literalFetchCalls) {
      const ok = allowed.some((prefix) => call.includes(prefix));
      expect(
        ok,
        `unexpected literal fetch target inside debug.html: ${call}`,
      ).toBe(true);
    }
  });
});
