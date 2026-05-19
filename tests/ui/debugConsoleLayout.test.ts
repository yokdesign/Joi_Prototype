/**
 * Debug Console layout regression — DEC-064 / C4-B (mission-control shell)
 * + DEC-065 / C4-C (Roadshow visual signal board)
 * + DEC-066 / C4-D (Runtime Flow + Face Card + Raw Debug JSON wiring)
 * + DEC-062 / DEC-063 mirrored sentinels.
 *
 * Debug Console layout regression — DEC-064 / C4-B (mission-control shell)
 * + DEC-065 / C4-C (Roadshow visual signal board)
 * + DEC-066 / C4-D (Runtime Flow + Face Card + Raw Debug JSON wiring)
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

describe("DEC-064 / C4-B + DEC-065 / C4-C + DEC-066 / C4-D JS surface — window.__joiDebugConsole__", () => {
  it("declares the C4-D shell version anchor (DEC-064 → DEC-065 → DEC-066)", () => {
    const body = readDebugHtml();
    expect(body).toContain("window.__joiDebugConsole__");
    expect(body).toContain('version: "C4-D"');
  });

  it.each([
    // C4-D / DEC-066 functional renderers:
    "renderPipelineFlow",
    "observeRuntimeFlow",
    "renderFaceCard",
    "renderInsightCards",
    "renderRawDebugJson",
    // C4-B backwards-compatible aliases (still exposed):
    "setSourceBadgeMode",
    "setIngestHealth",
    // C4-C / DEC-065 functional renderers:
    "renderSourceBadge",
    "renderIngestHealth",
    "renderRoadshowSignalCards",
    "renderRoadshowSparkline",
  ])("exposes function %s on the console surface", (name) => {
    const body = readDebugHtml();
    expect(body).toContain(`function ${name}`);
    expect(body).toContain(`${name}: ${name}`);
  });

  it("the __joiDebugConsole__ IIFE block performs NO fetch / ws.send / localStorage writes (additive UI only)", () => {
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
    expect(block).not.toContain("setInterval(");
    expect(block).not.toContain("XMLHttpRequest");
    expect(block).not.toContain("WebSocket(");
  });
});

describe("DEC-065 / C4-C Roadshow visual board — IA anchors + signal cards + sparkline + scenario grouping + raw collapsible", () => {
  const NEW_ROADSHOW_BOARD_IDS = [
    'id="roadshowBoardOverview"',
    'id="roadshowSourceBadge"',
    'id="roadshowIngestHealthCard"',
    'id="roadshowIngestHealthEndpoint"',
    'id="roadshowIngestHealthDetail"',
    'id="roadshowIngestHealthMeta"',
    'id="roadshowActiveScenarioChip"',
    'id="roadshowSignalCards"',
    'id="roadshowSparkline"',
    'id="roadshowSparklineEmpty"',
    'id="roadshowSparklineValues"',
    'id="roadshowScenarioGrouping"',
    'id="roadshowConfidenceFill"',
    'id="roadshowRawDetails"',
  ];

  const NEW_SIGNAL_CARD_DATA_ATTRS = [
    'data-roadshow-card="source"',
    'data-roadshow-card="proximity"',
    'data-roadshow-card="gaze"',
    'data-roadshow-card="posture"',
    'data-roadshow-card="speechPace"',
    'data-roadshow-card="voiceEnergy"',
    'data-roadshow-card="silence"',
    'data-roadshow-card="interactionState"',
    'data-roadshow-card="confidence"',
  ];

  const NEW_SIGNAL_CARD_VALUE_IDS = [
    'id="roadshowSignalCardSourceValue"',
    'id="roadshowSignalCardProximityValue"',
    'id="roadshowSignalCardGazeValue"',
    'id="roadshowSignalCardPostureValue"',
    'id="roadshowSignalCardSpeechPaceValue"',
    'id="roadshowSignalCardVoiceEnergyValue"',
    'id="roadshowSignalCardSilenceValue"',
    'id="roadshowSignalCardInteractionStateValue"',
    'id="roadshowSignalCardConfidenceValue"',
  ];

  const NEW_SIGNAL_CARD_CHIP_IDS = [
    'id="roadshowSignalCardSourceChip"',
    'id="roadshowSignalCardProximityChip"',
    'id="roadshowSignalCardGazeChip"',
    'id="roadshowSignalCardPostureChip"',
    'id="roadshowSignalCardSpeechPaceChip"',
    'id="roadshowSignalCardVoiceEnergyChip"',
    'id="roadshowSignalCardSilenceChip"',
    'id="roadshowSignalCardInteractionStateChip"',
  ];

  const SCENARIO_GROUPING_TOKENS = [
    'data-scenario-group="proximity"',
    'data-scenario-group="silence"',
    'data-scenario-group="pace"',
    'data-scenario-group="memory"',
    'data-scenario-group="frame"',
    'data-scenario-group="reset"',
  ];

  it.each(NEW_ROADSHOW_BOARD_IDS)("introduces Roadshow board ID %s", (anchor) => {
    const body = readDebugHtml();
    expect(body).toContain(anchor);
  });

  it.each(NEW_SIGNAL_CARD_DATA_ATTRS)("introduces 9-dim signal card %s", (attr) => {
    const body = readDebugHtml();
    expect(body).toContain(attr);
  });

  it.each(NEW_SIGNAL_CARD_VALUE_IDS)("provides signal-card value write target %s", (id) => {
    const body = readDebugHtml();
    expect(body).toContain(id);
  });

  it.each(NEW_SIGNAL_CARD_CHIP_IDS)("provides signal-card chip target %s", (id) => {
    const body = readDebugHtml();
    expect(body).toContain(id);
  });

  it.each(SCENARIO_GROUPING_TOKENS)("introduces scenario grouping anchor %s", (token) => {
    const body = readDebugHtml();
    expect(body).toContain(token);
  });

  it("the Roadshow board uses each new C4-C visual primitive at least once inside #roadshowSection", () => {
    const body = readDebugHtml();
    const sectionStart = body.indexOf('id="roadshowSection"');
    expect(sectionStart).toBeGreaterThan(-1);
    // We slice until the matching close of the outer #roadshowBoard wrapper.
    const sectionEnd = body.indexOf('id="strategySnapshot"', sectionStart);
    expect(sectionEnd).toBeGreaterThan(sectionStart);
    const roadshowBlock = body.slice(sectionStart, sectionEnd);

    // 视觉基元在 Roadshow 板块内必须各出现至少一次。
    // Each visual primitive must appear at least once inside the Roadshow
    // board (sourced from C4-B's primitives or new C4-C structures).
    expect(roadshowBlock).toContain('class="source-badge"');
    expect(roadshowBlock).toContain('class="ingest-card"');
    expect(roadshowBlock).toContain('class="signal-cards-grid"');
    expect(roadshowBlock).toContain('class="signal-card"');
    expect(roadshowBlock).toContain('class="conf-bar"');
    expect(roadshowBlock).toContain('class="conf-fill"');
    expect(roadshowBlock).toContain('class="signal-chip"');
    expect(roadshowBlock).toContain('class="roadshow-sparkline"');
    expect(roadshowBlock).toContain('class="scenario-group"');
    expect(roadshowBlock).toContain('class="scenario-groups"');
  });

  it("the raw Roadshow stat-grid lives inside the default-collapsed <details id=\"roadshowRawDetails\">", () => {
    const body = readDebugHtml();
    const detailsIdx = body.indexOf('id="roadshowRawDetails"');
    expect(detailsIdx).toBeGreaterThan(-1);
    // The <details> opener must be class="collapsible" with NO `open` attribute.
    // <details> 开头必须带 class="collapsible" 且无 open 属性。
    const detailsTag = body.slice(detailsIdx - 64, detailsIdx + 100);
    expect(detailsTag).toContain('<details class="collapsible"');
    expect(detailsTag).not.toContain(" open");
    // The summary must announce the raw-values purpose.
    // summary 文本必须明确标注 raw values。
    expect(body).toContain("Show raw Roadshow values");
    // Inside the <details> body, all 9 raw stat IDs must be present so the
    // existing wireRoadshowPanel.render() write path continues to function.
    // <details> body 内必须保留 9 项 raw stat ID，原 render() 写入路径不变。
    const detailsEnd = body.indexOf("</details>", detailsIdx);
    expect(detailsEnd).toBeGreaterThan(detailsIdx);
    const detailsBlock = body.slice(detailsIdx, detailsEnd);
    const rawIds = [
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
      'id="roadshowHistory"',
    ];
    for (const id of rawIds) {
      expect(
        detailsBlock,
        `expected ${id} to live inside the collapsed raw details`,
      ).toContain(id);
    }
  });

  it("the scenario-grouping retains all five DEC-062 scenario buttons + the reset button (IDs + data-roadshow-scenario byte-equivalent)", () => {
    const body = readDebugHtml();
    const groupingIdx = body.indexOf('id="roadshowScenarioGrouping"');
    expect(groupingIdx).toBeGreaterThan(-1);
    // The 5 scenario buttons + 1 reset button must all live inside the
    // new grouping (not duplicated elsewhere in the file). We slice up
    // to the active-scenario pill which immediately follows the grouping.
    // 5 个 scenario 按钮 + 1 个 reset 按钮必须全部位于新的 grouping 区域内。
    const groupingEnd = body.indexOf('id="roadshowScenarioPill"', groupingIdx);
    expect(groupingEnd).toBeGreaterThan(groupingIdx);
    const groupingBlock = body.slice(groupingIdx, groupingEnd);
    const ids = [
      'id="roadshowScenarioApproachScreen"',
      'id="roadshowScenarioLongSilence"',
      'id="roadshowScenarioFastSpeech"',
      'id="roadshowScenarioFragileMemory"',
      'id="roadshowScenarioLeavingFrame"',
      'id="roadshowResetBtn"',
    ];
    for (const id of ids) {
      expect(
        groupingBlock,
        `expected ${id} to live inside the scenario grouping`,
      ).toContain(id);
    }
    // Each scenario button must keep its data-roadshow-scenario attribute
    // byte-equivalent (test list mirrors LOCKED_SCENARIO_BUTTON_ATTRS).
    // 每个 scenario 按钮的 data-roadshow-scenario 属性必须保持 byte-equivalent。
    const scenarios = [
      'data-roadshow-scenario="approach_screen"',
      'data-roadshow-scenario="long_silence"',
      'data-roadshow-scenario="fast_speech"',
      'data-roadshow-scenario="fragile_memory"',
      'data-roadshow-scenario="leaving_frame"',
    ];
    for (const attr of scenarios) {
      expect(groupingBlock).toContain(attr);
    }
  });

  it("the visual board mirrors the active scenario into both the canonical pill AND the new chip", () => {
    const body = readDebugHtml();
    // Both the canonical DEC-063 pill AND the new C4-C chip must coexist.
    // DEC-063 既有 pill 与 C4-C 新 chip 必须同时存在；既有写路径不动。
    expect(body).toContain('id="roadshowActiveScenarioValue"');
    expect(body).toContain('id="roadshowActiveScenarioChip"');
  });

  it("the wireRoadshowPanel render path additively calls the new visual functions (DEC-065 hook points)", () => {
    const body = readDebugHtml();
    // We assert the presence of the additive hook strings inside the
    // existing wireRoadshowPanel scope; the underlying writes to the
    // 9-dim stat-grid spans remain byte-equivalent above these hooks.
    // 我们检查 additive hook 字面量出现在 wireRoadshowPanel 内；既有
    // 9 维 stat-grid 写入仍在 hook 之前 byte-equivalent。
    expect(body).toContain("window.__joiDebugConsole__.renderRoadshowSignalCards");
    expect(body).toContain("window.__joiDebugConsole__.renderRoadshowSparkline");
    expect(body).toContain("window.__joiDebugConsole__.renderSourceBadge");
    expect(body).toContain("window.__joiDebugConsole__.renderIngestHealth");
  });

  it("the Confidence card carries a .conf-bar with a .conf-fill (DEC-064 primitive) and the ID #roadshowConfidenceFill", () => {
    const body = readDebugHtml();
    const cardIdx = body.indexOf('data-roadshow-card="confidence"');
    expect(cardIdx).toBeGreaterThan(-1);
    // Find the next closing of this card by looking ahead for the next
    // signal-card opener or the end of the signal-cards-grid.
    // 在 confidence card 之后向前查找下一个 .signal-card 边界。
    const lookahead = body.slice(cardIdx, cardIdx + 1200);
    expect(lookahead).toContain('class="conf-bar"');
    expect(lookahead).toContain('class="conf-fill"');
    expect(lookahead).toContain('id="roadshowConfidenceFill"');
  });

  it("the sparkline container renders inline SVG via JS (no <canvas>, no external library, no canvas reference anywhere in debug.html)", () => {
    const body = readDebugHtml();
    // Document-level: <canvas> must never appear, and no <img src="..."> /
    // canvas/2d / requestAnimationFrame / d3 / chart.js / sparkline.js etc.
    // 全文档不得出现 <canvas> 或外部图表库。
    expect(body).not.toMatch(/<canvas\b/i);
    expect(body).not.toContain("getContext(");
    expect(body).not.toContain("requestAnimationFrame(");
    expect(body).not.toContain("Chart.js");
    expect(body).not.toContain("d3.");
    expect(body).not.toContain("sparkline.js");
    // The sparkline render IIFE must use createElementNS for SVG and the
    // SVG namespace must appear verbatim somewhere in the IIFE block.
    // sparkline 渲染必须使用 createElementNS + SVG 命名空间字面量。
    expect(body).toContain("createElementNS(");
    expect(body).toContain('"http://www.w3.org/2000/svg"');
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

/* ── DEC-066 / C4-D sentinels ────────────────────────────────────────── */

/**
 * Runtime Flow / Face Card / Strategy Insight / Raw Debug JSON 在 C4-D
 * 真正接通 debug_snapshot。这里只断言：
 *   1. 5-node pipeline 仍存在 (反向兜底 C4-B shell)；
 *   2. renderPipelineFlow 真的在 toggle classList + 写 .pipeline-node-state
 *      (即 "可被 JS 更新")，而不是 no-op；
 *   3. Face Card SVG 抽象几何 + 4 个 avatar* ID 同时存在；
 *   4. Raw Debug JSON viewer 在 updateState 的同一点被驱动 (无 fetch / 无 ws)；
 *   5. updateState 内确实通过 window.__joiDebugConsole__.* additively hook 视觉层；
 *   6. 仍不出现 camera / microphone / WebRTC / MediaStream / face recognition /
 *      gaze tracking / 外部 CDN / 新 endpoint。
 *
 * The runtime flow / face card / strategy insight / raw debug JSON viewer
 * is genuinely wired in C4-D. Assert that:
 *   (1) the 5 pipeline nodes still exist (C4-B fallback),
 *   (2) renderPipelineFlow actually toggles classList + writes
 *       .pipeline-node-state (i.e. is wireable from JS, not a no-op),
 *   (3) the abstract geometric face SVG and 4 avatar* IDs coexist,
 *   (4) the raw debug JSON viewer is driven at the same updateState site
 *       (no fetch / no ws),
 *   (5) updateState additively hooks the visual layer via
 *       window.__joiDebugConsole__.*,
 *   (6) no camera / microphone / WebRTC / MediaStream / face recognition /
 *       gaze tracking / external CDN / new endpoint appears.
 */
const C4D_PIPELINE_NODE_KEYS = ["listen", "understand", "decide", "speak", "remember"] as const;

const C4D_FACE_CARD_ANCHORS: readonly string[] = [
  'id="avatarFaceCard"',
  'id="avatarFaceCardSvg"',
  'id="avatarFaceCardHead"',
  'id="avatarFaceCardEyeL"',
  'id="avatarFaceCardEyeR"',
  'id="avatarFaceCardMouth"',
  'id="avatarFaceCardGesture"',
  'id="avatarFaceCardLabel"',
  'id="avatarFaceCardSummary"',
];

const C4D_INSIGHT_CARD_ANCHORS: readonly string[] = [
  'id="strategyInsightCards"',
  'data-insight-card="emotion"',
  'data-insight-card="strategy"',
  'data-insight-card="response"',
  'id="insightCardEmotionValue"',
  'id="insightCardEmotionMeta"',
  'id="insightCardStrategyValue"',
  'id="insightCardStrategyMeta"',
  'id="insightCardResponseValue"',
  'id="insightCardResponseMeta"',
];

// owner spec：不出现 getUserMedia / camera / microphone / WebRTC /
// MediaStream — 取「API/runtime token」的严格读法，而不是字面匹配，否则
// 会与既有 C4-B locked subtitle ("no real camera/mic") 和 C4-D face-card
// 安全注释 ("not face recognition" / "no camera / no facial recognition")
// 冲突。这里 enumerate 的是「真正能拉起摄像头 / 麦克风 / WebRTC / 生物
// 识别」的代码级 token (constructor、API entry point、device enumeration)。
const C4D_FORBIDDEN_RUNTIME_TOKENS: readonly string[] = [
  "navigator.mediaDevices",
  "getUserMedia(",
  "new MediaStream(",
  "new MediaRecorder(",
  "new RTCPeerConnection(",
  ".enumerateDevices(",
  "RTCPeerConnection.",
  "MediaDevices.",
];

describe("DEC-066 / C4-D — 5-node pipeline wiring", () => {
  it("preserves all 5 pipeline node anchors (data-pipeline-node + .pipeline-node-state)", () => {
    const body = readDebugHtml();
    for (const key of C4D_PIPELINE_NODE_KEYS) {
      expect(body).toContain(`data-pipeline-node="${key}"`);
    }
    expect(body.match(/class="pipeline-node-state"/g)?.length ?? 0).toBeGreaterThanOrEqual(5);
  });

  it("renderPipelineFlow is functional (not a no-op): toggles classList + writes .pipeline-node-state", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function renderPipelineFlow(");
    expect(fnStart, "renderPipelineFlow function declaration missing").toBeGreaterThan(0);
    const fnSlice = body.slice(fnStart, fnStart + 4000);
    expect(fnSlice).toContain('querySelector(\'[data-pipeline-node="\'');
    expect(fnSlice).toContain('classList.toggle("active"');
    expect(fnSlice).toContain('classList.toggle("idle"');
    expect(fnSlice).toContain('.pipeline-node-state');
    expect(fnSlice).toContain('session.duplexState');
    expect(fnSlice).toContain('session.userTurnState');
    expect(fnSlice).toContain('session.speechPlaybackState');
    expect(fnSlice).toContain('session.safetyFallbackState');
  });

  it("observeRuntimeFlow is functional and writes to #runtimeFlowTrace (no persistence, no fetch)", () => {
    const body = readDebugHtml();
    expect(body).toContain('id="runtimeFlowTrace"');
    const fnStart = body.indexOf("function observeRuntimeFlow(");
    expect(fnStart, "observeRuntimeFlow function declaration missing").toBeGreaterThan(0);
    const fnSlice = body.slice(fnStart, fnStart + 2000);
    expect(fnSlice).toContain('getElementById("runtimeFlowTrace")');
    expect(fnSlice).toContain('session.duplexState');
    expect(fnSlice).not.toContain("fetch(");
    expect(fnSlice).not.toContain("ws.send(");
    expect(fnSlice).not.toContain("localStorage");
  });
});

describe("DEC-066 / C4-D — Face Card", () => {
  it.each(C4D_FACE_CARD_ANCHORS)("exposes face-card anchor %s (abstract geometric only)", (anchor) => {
    const body = readDebugHtml();
    expect(body).toContain(anchor);
  });

  it("preserves the 4 avatar* runtime ID sentinels (gaze / expression / gesture / notes)", () => {
    const body = readDebugHtml();
    expect(body).toContain('id="avatarGaze"');
    expect(body).toContain('id="avatarExpression"');
    expect(body).toContain('id="avatarGesture"');
    expect(body).toContain('id="avatarNotes"');
  });

  it("face-card SVG uses only geometric primitives (circle / path / polygon); no <img> / no <video> / no <canvas>", () => {
    const body = readDebugHtml();
    const cardStart = body.indexOf('id="avatarFaceCard"');
    expect(cardStart, "avatarFaceCard anchor missing").toBeGreaterThan(0);
    const cardEnd = body.indexOf("</svg>", cardStart);
    expect(cardEnd, "avatarFaceCard SVG closing tag missing").toBeGreaterThan(cardStart);
    const cardSlice = body.slice(cardStart, cardEnd + 7);
    expect(cardSlice).toContain("<circle");
    expect(cardSlice).toContain("<path");
    expect(cardSlice).toContain("<polygon");
    expect(cardSlice).not.toContain("<img");
    expect(cardSlice).not.toContain("<video");
    expect(cardSlice).not.toContain("<canvas");
    expect(cardSlice).toContain('aria-label="Abstract avatar visualisation');
    expect(cardSlice).toContain("not face recognition");
  });

  it("renderFaceCard reads only string fields from avatar runtime snapshot (no camera / no gaze tracking)", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function renderFaceCard(");
    expect(fnStart, "renderFaceCard function declaration missing").toBeGreaterThan(0);
    const fnSlice = body.slice(fnStart, fnStart + 4000);
    expect(fnSlice).toContain("avatar.gaze_mode");
    expect(fnSlice).toContain("avatar.expression_preset");
    expect(fnSlice).toContain("avatar.gesture_preset");
    for (const token of C4D_FORBIDDEN_RUNTIME_TOKENS) {
      expect(fnSlice).not.toContain(token);
    }
  });
});

describe("DEC-066 / C4-D — Strategy Insight Cards", () => {
  it.each(C4D_INSIGHT_CARD_ANCHORS)("exposes insight-card anchor %s", (anchor) => {
    const body = readDebugHtml();
    expect(body).toContain(anchor);
  });

  it("insight cards live inside #strategySnapshot, ABOVE the original #strategyPane (no replacement)", () => {
    const body = readDebugHtml();
    const sectionStart = body.indexOf('id="strategySnapshot"');
    const cardsStart   = body.indexOf('id="strategyInsightCards"');
    const paneStart    = body.indexOf('id="strategyPane"');
    expect(sectionStart).toBeGreaterThan(0);
    expect(cardsStart).toBeGreaterThan(sectionStart);
    expect(paneStart).toBeGreaterThan(cardsStart);
  });

  it("renderInsightCards reads from emotionHypothesis / strategyPlan / responsePayload (snapshot fields only)", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function renderInsightCards(");
    expect(fnStart, "renderInsightCards function declaration missing").toBeGreaterThan(0);
    const fnSlice = body.slice(fnStart, fnStart + 4000);
    expect(fnSlice).toContain("turn.emotionHypothesis");
    expect(fnSlice).toContain("turn.strategyPlan");
    expect(fnSlice).toContain("turn.responsePayload");
    expect(fnSlice).not.toContain("fetch(");
    expect(fnSlice).not.toContain("ws.send(");
  });
});

describe("DEC-066 / C4-D — Raw Debug JSON viewer", () => {
  it("rawDebugJson section + rawDebugJsonPane anchor exist; default collapsed", () => {
    const body = readDebugHtml();
    expect(body).toContain('<section id="rawDebugJson"');
    expect(body).toContain('id="rawDebugJsonPane"');
    const sectionStart = body.indexOf('<section id="rawDebugJson"');
    const sectionEnd = body.indexOf("</section>", sectionStart);
    expect(sectionEnd).toBeGreaterThan(sectionStart);
    const sectionBody = body.slice(sectionStart, sectionEnd);
    expect(sectionBody).toContain("<details");
    // owner OQ-O10 + OQ-O8 锁定默认 collapsed (无 open 属性)；OQ-O9 仅适用于
    // Developer Tools (#developerTools) 的 <details open>。
    expect(sectionBody).not.toMatch(/<details[^>]*\bopen\b/);
  });

  it("renderRawDebugJson serialises JSON locally and writes only to #rawDebugJsonPane (no fetch / no ws / no localStorage / no telemetry)", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function renderRawDebugJson(");
    expect(fnStart, "renderRawDebugJson function declaration missing").toBeGreaterThan(0);
    const fnSlice = body.slice(fnStart, fnStart + 2000);
    expect(fnSlice).toContain('getElementById("rawDebugJsonPane")');
    expect(fnSlice).toContain("JSON.stringify(snapshot");
    expect(fnSlice).not.toContain("fetch(");
    expect(fnSlice).not.toContain("ws.send(");
    expect(fnSlice).not.toContain("localStorage");
    expect(fnSlice).not.toContain("telemetry");
  });
});

describe("DEC-066 / C4-D — updateState additive hooks", () => {
  it("updateState() drives the visual layer via window.__joiDebugConsole__.* (no data flow change)", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function updateState(snapshotMessage)");
    expect(fnStart, "updateState() function declaration missing").toBeGreaterThan(0);
    const fnEnd = body.indexOf("function renderRunSelectors", fnStart);
    expect(fnEnd, "renderRunSelectors anchor missing").toBeGreaterThan(fnStart);
    const fnSlice = body.slice(fnStart, fnEnd);

    // 接通 5 个 visual renderer：
    expect(fnSlice).toContain("c4dConsole.renderPipelineFlow(snapshotMessage)");
    expect(fnSlice).toContain("c4dConsole.observeRuntimeFlow(snapshotMessage)");
    expect(fnSlice).toContain("c4dConsole.renderFaceCard(session.avatarRuntimeSnapshot)");
    expect(fnSlice).toContain("c4dConsole.renderInsightCards(latestTurn)");
    expect(fnSlice).toContain("c4dConsole.renderRawDebugJson(snapshotMessage)");

    // updateState 内部不得新增 fetch / ws.send / 修改协议字段：
    expect(fnSlice).not.toContain("fetch(");
    expect(fnSlice).not.toContain("ws.send(");
    expect(fnSlice).not.toContain('"roadshow_signal"');
    expect(fnSlice).not.toContain("roadshow_signal_v1");
  });
});

describe("DEC-066 / C4-D — Developer Tools / Artifact Explorer / KPI / Replay polish", () => {
  it("Developer Tools section default open (OQ-O9)", () => {
    const body = readDebugHtml();
    const sectionStart = body.indexOf('<section id="developerTools"');
    expect(sectionStart, "developerTools section missing").toBeGreaterThan(0);
    const sectionEnd = body.indexOf("</section>", sectionStart);
    expect(sectionEnd).toBeGreaterThan(sectionStart);
    const sectionBody = body.slice(sectionStart, sectionEnd);
    // Developer Tools 区域要么不裹 <details>，要么任意 <details> 都
    // 默认 open；不允许默认折叠状态。
    const detailsTags = sectionBody.match(/<details[^>]*>/g) ?? [];
    for (const tag of detailsTags) {
      expect(tag).toMatch(/\bopen\b/);
    }
  });

  it("Artifact Explorer / Replay default collapsed (OQ-O8)", () => {
    const body = readDebugHtml();
    const sectionStart = body.indexOf('<section id="artifactExplorerSection"');
    expect(sectionStart, "artifactExplorerSection missing").toBeGreaterThan(0);
    const sectionEnd = body.indexOf("</section>", sectionStart);
    expect(sectionEnd).toBeGreaterThan(sectionStart);
    const sectionBody = body.slice(sectionStart, sectionEnd);
    const detailsTags = sectionBody.match(/<details[^>]*>/g) ?? [];
    expect(detailsTags.length, "artifactExplorerSection should wrap content in <details>").toBeGreaterThan(0);
    for (const tag of detailsTags) {
      expect(tag).not.toMatch(/\bopen\b/);
    }
  });

  it.each([
    'id="runSelect"',
    'id="artifactSessionSelect"',
    'id="kpiPane"',
    'id="replayTimeline"',
    'id="artifactMetaPane"',
    'id="artifactSnapshotPane"',
    'id="loadRunBtn"',
    'id="eventLog"',
    'id="strategyPane"',
    'id="freezePane"',
    'id="injectText"',
    'id="injectBtn"',
    'id="audioCard"',
    'id="turnAudio"',
    'id="audioHint"',
  ])("preserves runtime / replay / KPI / artifact anchor %s", (anchor) => {
    const body = readDebugHtml();
    expect(body).toContain(anchor);
  });
});

describe("DEC-066 / C4-D — forbidden patterns (anti-smuggling)", () => {
  it.each(C4D_FORBIDDEN_RUNTIME_TOKENS)("does not introduce forbidden runtime token %s anywhere in debug.html", (token) => {
    const body = readDebugHtml();
    expect(body).not.toContain(token);
  });

  it("does not introduce roadshow_signal / roadshow_signal_v1 WebSocket payloads", () => {
    const body = readDebugHtml();
    expect(body).not.toContain('"roadshow_signal_v1"');
    expect(body).not.toContain('"roadshow_signal"');
    expect(body).not.toMatch(/ws\.send\s*\([^)]*roadshow/);
  });

  it("does not introduce /api/dev/feature-flags fetch (still forbidden by C4-B/C/D)", () => {
    const body = readDebugHtml();
    expect(body).not.toMatch(/fetch\(\s*["']\/api\/dev\/feature-flags["']/);
  });

  it("preserves /api/dev/roadshow/latest + /api/dev/roadshow/history endpoints (DEC-063 surface unchanged)", () => {
    const body = readDebugHtml();
    expect(body).toContain("/api/dev/roadshow/latest");
    expect(body).toContain("/api/dev/roadshow/history");
  });

  it("no external CDN <script src> / <link rel=\"stylesheet\" href> appears outside the runtime-allowed list", () => {
    const body = readDebugHtml();
    // 反向兜底：C4-D 不得引入 //cdn / https:// 资源 script / link。
    const externalScripts = body.match(/<script[^>]*src\s*=\s*["'](?:https?:|\/\/)[^"']+["']/gi) ?? [];
    const externalStyles  = body.match(/<link[^>]*href\s*=\s*["'](?:https?:|\/\/)[^"']+["']/gi) ?? [];
    expect(externalScripts.length, `unexpected external scripts: ${externalScripts.join(", ")}`).toBe(0);
    expect(externalStyles.length,  `unexpected external stylesheets: ${externalStyles.join(", ")}`).toBe(0);
  });

  it("does not introduce any NEW endpoint outside the DEC-063 + pre-existing runtime allowlist", () => {
    const body = readDebugHtml();
    const literalFetchCalls = body.match(/fetch\(\s*["'][^"')]+["']/g) ?? [];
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
        `unexpected literal fetch target inside debug.html (DEC-066 / C4-D): ${call}`,
      ).toBe(true);
    }
  });
});
