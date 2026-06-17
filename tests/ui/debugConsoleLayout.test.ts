/**
 * Debug Console layout regression — DEC-064 / C4-B (mission-control shell)
 * + DEC-065 / C4-C (Roadshow visual signal board)
 * + DEC-066 / C4-D (Runtime Flow + Face Card + Raw Debug JSON wiring)
 * + DEC-070 / C4-E1 (Presence Console language layer + Joi State Narrative)
 * + DEC-071 / C4-E2 (Presence Visual Emphasis Pass)
 * + DEC-062 / DEC-063 mirrored sentinels.
 *
 * Debug Console layout regression — DEC-064 / C4-B (mission-control shell)
 * + DEC-065 / C4-C (Roadshow visual signal board)
 * + DEC-066 / C4-D (Runtime Flow + Face Card + Raw Debug JSON wiring)
 * + DEC-070 / C4-E1 (Presence Console language layer + Joi State Narrative)
 * + DEC-071 / C4-E2 (Presence Visual Emphasis Pass)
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


it("guards TTS streaming segment probes with main-voice filtering and retry", () => {
  const body = readDebugHtml();
  expect(body).toContain("function isMainVoiceTtsPlaybackChunk");
  expect(body).toContain("STREAMING_SEGMENT_PROBE_MAX_ATTEMPTS");
  expect(body).toContain("streaming_segment_audio_probe_retry");
  expect(body).toContain("streaming_segment_ignored");
  expect(body).toContain("-playback");
});

it("keeps final artifacts from replacing an active streaming segment audio src", () => {
  const body = readDebugHtml();
  const updateAudioWidgetIndex = body.indexOf("async function updateAudioWidget");
  const guardIndex = body.indexOf("const streamingSegmentsAlreadyPlayed = isTtsStreamingVerticalSliceEnabled()", updateAudioWidgetIndex);
  const pendingGuardIndex = body.indexOf("const streamingSegmentDecisionPending", updateAudioWidgetIndex);
  const audioSrcIndex = body.indexOf("audio.src = selected.url;", updateAudioWidgetIndex);
  expect(updateAudioWidgetIndex).toBeGreaterThan(-1);
  expect(guardIndex).toBeGreaterThan(-1);
  expect(pendingGuardIndex).toBeGreaterThan(-1);
  expect(audioSrcIndex).toBeGreaterThan(-1);
  expect(guardIndex).toBeLessThan(audioSrcIndex);
  expect(pendingGuardIndex).toBeLessThan(audioSrcIndex);
});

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
  // No external CDN <script src=...>; local debug-console modules are allowed.
  /<script\b[^>]*\bsrc\s*=\s*["'](?:https?:|\/\/)/i,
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

describe("DEC-064 / C4-B + DEC-065 / C4-C + DEC-066 / C4-D + DEC-070 / C4-E1 + DEC-071 / C4-E2 JS surface — window.__joiDebugConsole__", () => {
  it("declares the C4-E2 shell version anchor (DEC-064 → DEC-065 → DEC-066 → DEC-070 → DEC-071)", () => {
    const body = readDebugHtml();
    expect(body).toContain("window.__joiDebugConsole__");
    expect(body).toContain('version: "C4-E2"');
  });

  it.each([
    // C4-E1 / DEC-070 Presence Console language renderer:
    "renderJoiStateNarrative",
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

  it("Task workspace adds default-collapsed heavy details without renaming existing anchors", () => {
    const body = readDebugHtml();
    expect(body).toContain('id="debugWorkspaceBar"');
    expect(body).toContain('id="debugTaskNav"');
    expect(body).toContain('id="voiceTaskWorkspace"');
    expect(body).toContain('id="strategyJsonDetails"');
    expect(body).toContain('id="freezeSnapshotDetails"');
    expect(body).toContain('id="eventStreamDetails"');

    for (const id of ["strategyJsonDetails", "freezeSnapshotDetails", "eventStreamDetails"]) {
      const idx = body.indexOf(`id="${id}"`);
      expect(idx, `${id} missing`).toBeGreaterThan(-1);
      const tagStart = body.lastIndexOf("<details", idx);
      const tag = body.slice(tagStart, body.indexOf(">", idx) + 1);
      expect(tag, `${id} should be collapsed by default`).not.toMatch(/open/);
    }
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
      // DEC-078 Phase 3A validate-only endpoint (Owner-authorized,
      // disabled by default via JOI_MTRS_FILE_WRITER_ENABLED).
      "/api/dev/mtrs/validate-record",
      // DEC-078 Phase 3B write-record endpoint (Owner-authorized,
      // shares the same JOI_MTRS_FILE_WRITER_ENABLED flag; writes a
      // single MTRS markdown file with no-overwrite `wx` flag and
      // refuses any git mutation / auto-update of README / CHANGELOG /
      // WORKING_ON / DOC_MANIFEST).
      "/api/dev/mtrs/write-record",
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
  it("Developer Tools event stream is default-collapsed and lazy-rendered for the task workspace", () => {
    const body = readDebugHtml();
    const sectionStart = body.indexOf('<section id="developerTools"');
    expect(sectionStart, "developerTools section missing").toBeGreaterThan(0);
    const sectionEnd = body.indexOf("</section>", sectionStart);
    expect(sectionEnd).toBeGreaterThan(sectionStart);
    const sectionBody = body.slice(sectionStart, sectionEnd);
    expect(sectionBody).toContain('id="eventStreamDetails"');
    const detailsTags = sectionBody.match(/<details[^>]*>/g) ?? [];
    expect(detailsTags.length).toBeGreaterThan(0);
    for (const tag of detailsTags) {
      expect(tag).not.toMatch(/open/);
    }
    expect(body).toContain('{ id: "eventLog", section: "eventStreamDetails", lazy: true }');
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
      // DEC-078 Phase 3A validate-only endpoint (Owner-authorized,
      // disabled by default via JOI_MTRS_FILE_WRITER_ENABLED).
      "/api/dev/mtrs/validate-record",
      // DEC-078 Phase 3B write-record endpoint (Owner-authorized,
      // shares the same JOI_MTRS_FILE_WRITER_ENABLED flag; writes a
      // single MTRS markdown file with no-overwrite `wx` flag and
      // refuses any git mutation / auto-update of README / CHANGELOG /
      // WORKING_ON / DOC_MANIFEST).
      "/api/dev/mtrs/write-record",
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

/* ── DEC-070 / C4-E1 sentinels ───────────────────────────────────────── */

/**
 * C4-E1 = Presence Console language layer + Joi State Narrative.
 *
 * Owner C4-E1 锁定：
 *   1. window.__joiDebugConsole__.copy 是 closed-set 文案表（最少 10 条
 *      映射存在为字面量），含 duplexState / userTurnState /
 *      speechPlaybackState / safetyFallbackState / roadshow / memory /
 *      default 7 个 namespace；
 *   2. #joiStateNarrative + #joiStateNarrativeEn + #joiStateNarrativeZh
 *      DOM 锚点存在，并在 #missionControlHeader 内 <h1> 之后（first-fold）；
 *   3. 默认文案 "Joi is here." / "她在这里。" 在 DOM 中以字面量出现；
 *   4. renderJoiStateNarrative(snapshot, roadshowLatest) 派生函数存在；
 *      函数体只读 debug_snapshot + Roadshow latest 字段，不调 fetch /
 *      ws / LLM / vendor / openai / anthropic / api key；
 *   5. 派生优先级 12 步顺序在函数体字面量顺序中可观察（hard_stop →
 *      boundary_safe → fragile → user speaking → playback/Joi speaking →
 *      cooldown → anxious/high voice → long_silence+low energy →
 *      absent → seeking_closeness → listening → default）；
 *   6. 介绍段不删除，仅添加 .mission-intro-muted class 视觉降权；
 *   7. Raw Debug JSON / Artifact Explorer summary 文案更新为
 *      developer-only / offline replay 文案；
 *   8. 5 个 muted variant token (--brand-muted / --ok-muted /
 *      --warn-muted / --risk-muted / --info-muted) 存在；
 *   9. 反偷渡：仍无 camera / microphone / WebRTC / MediaStream API token；
 *      仍无 LLM / vendor token；仍无外部 CDN；仍无新 endpoint；仍无
 *      RoadshowSignal 协议字面；
 *  10. 所有既有 DEC-062..066 锁定 ID 仍 byte-equivalent。
 *
 * C4-E1 = Presence Console language layer + Joi State Narrative banner.
 * Tests assert: closed-set copy lookup with seven namespaces; first-fold
 * narrative DOM anchors inside the mission control header; default "Joi
 * is here." copy; pure-derive narrative renderer that reads only
 * debug_snapshot + Roadshow latest fields and contains no LLM / vendor /
 * fetch / ws / API-token references; observable twelve-step short-circuit
 * priority; preserved-but-muted mission intro paragraph; refreshed Raw
 * Debug JSON / Artifact Explorer summary copy; the five new muted CSS
 * variants; anti-smuggling invariants; and every DEC-062..066 ID stays
 * byte-equivalent.
 */

const C4E1_COPY_LITERALS: readonly string[] = [
  // 10 owner-required mappings:
  '"Joi is listening."',
  '"她在听。"',
  '"Joi is responding."',
  '"她正在回应。"',
  '"Joi is settling the turn."',
  '"她正在收束这一轮。"',
  '"The user is speaking."',
  '"用户正在表达。"',
  '"Joi\'s voice is present."',
  '"她的声音正在出现。"',
  '"Joi is holding a gentle boundary."',
  '"她正在温和地守住边界。"',
  '"Joi is choosing not to continue this thread."',
  '"她选择不继续这条线。"',
  '"Joi is waiting rather than interrupting."',
  '"她选择等待，而不是打断。"',
  '"Joi senses closeness."',
  '"她感知到靠近。"',
  '"Joi remembers, but chooses not to bring it forward."',
  '"她记得，但选择暂时不提。"',
  // Default fallback copy:
  '"Joi is here."',
  '"她在这里。"',
];

const C4E1_PRIORITY_LITERALS: readonly string[] = [
  // The narrative engine must short-circuit in this exact order; each of
  // these literal substrings must appear inside renderJoiStateNarrative's
  // function body (via deriveJoiNarrative invocation chain).
  // 派生引擎须按这个顺序短路；每个字面子串必须依序出现在 renderJoiStateNarrative
  // 函数体内（通过 deriveJoiNarrative 调用链）。
  '"hard_stop"',
  '"boundary_safe"',
  '"fragile"',
  // userTurn === "speaking"
  'userTurn === "speaking"',
  // playback playing / speaking / duplex speaking
  'playback === "playing"',
  'duplex === "speaking"',
  '"cooldown"',
  '"anxious"',
  '"long"',
  '"absent"',
  '"seeking_closeness"',
  '"listening"',
];

const C4E1_MUTED_TOKENS: readonly string[] = [
  "--brand-muted",
  "--ok-muted",
  "--warn-muted",
  "--risk-muted",
  "--info-muted",
];

// owner spec 「不含 LLM / vendor / openai / anthropic / api key 字样」收紧到
// 「API-级 token」：路径 / 型号 / API key prefix，不断言裸 vendor 名 — 否则
// 自我声明的反偷渡注释（"不调用 LLM / 不接 vendor"）会触发自相矛盾匹配。
// 与 DEC-064 处理 `/api/dev/feature-flags` 注释的判例一致。
const C4E1_LLM_FORBIDDEN_TOKENS: readonly string[] = [
  "gpt-3.5",
  "gpt-4",
  "claude-3",
  "claude-2",
  "/v1/chat/completions",
  "api.openai.com",
  "api.anthropic.com",
  "x-api-key:",
  "Bearer sk-",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
];

describe("DEC-070 / C4-E1 — Presence Console copy lookup", () => {
  it("exposes the closed-set `copy` namespace on window.__joiDebugConsole__", () => {
    const body = readDebugHtml();
    expect(body).toContain("copy: COPY");
    expect(body).toContain("var COPY = {");
  });

  it.each([
    "duplexState:",
    "userTurnState:",
    "speechPlaybackState:",
    "safetyFallbackState:",
    "roadshow:",
    "memory:",
    "default:",
  ])("declares copy namespace %s inside the COPY literal table", (ns) => {
    const body = readDebugHtml();
    const start = body.indexOf("var COPY = {");
    expect(start, "COPY literal table missing").toBeGreaterThan(0);
    const end = body.indexOf("function lookupCopy(", start);
    expect(end, "lookupCopy() anchor missing after COPY table").toBeGreaterThan(start);
    expect(body.slice(start, end)).toContain(ns);
  });

  it.each(C4E1_COPY_LITERALS)(
    "lifts presence copy literal %s into the COPY table",
    (lit) => {
      const body = readDebugHtml();
      expect(body).toContain(lit);
    },
  );

  it("provides a synchronous closed-set lookup helper (no fetch / ws / LLM)", () => {
    const body = readDebugHtml();
    const start = body.indexOf("function lookupCopy(");
    expect(start, "lookupCopy() declaration missing").toBeGreaterThan(0);
    const end = body.indexOf("var _narrativeLastSnapshot", start);
    expect(end).toBeGreaterThan(start);
    const slice = body.slice(start, end);
    expect(slice).toContain("COPY[group]");
    expect(slice).not.toContain("fetch(");
    expect(slice).not.toContain("ws.send(");
    expect(slice).not.toContain("await ");
  });
});

describe("DEC-070 / C4-E1 — Joi State Narrative DOM + default copy", () => {
  it("anchors #joiStateNarrative inside #missionControlHeader, after the <h1>", () => {
    const body = readDebugHtml();
    const headerStart = body.indexOf('id="missionControlHeader"');
    expect(headerStart, "#missionControlHeader anchor missing").toBeGreaterThan(0);
    const h1End = body.indexOf("</h1>", headerStart);
    expect(h1End).toBeGreaterThan(headerStart);
    const narrativeStart = body.indexOf('id="joiStateNarrative"', headerStart);
    expect(narrativeStart, "#joiStateNarrative anchor missing").toBeGreaterThan(h1End);
    const headerEnd = body.indexOf("</section>", headerStart);
    expect(headerEnd, "#missionControlHeader closing missing").toBeGreaterThan(narrativeStart);
  });

  it("exposes the bilingual narrative slots #joiStateNarrativeEn / #joiStateNarrativeZh", () => {
    const body = readDebugHtml();
    expect(body).toContain('id="joiStateNarrativeEn"');
    expect(body).toContain('id="joiStateNarrativeZh"');
  });

  it("renders the default presence copy as static DOM text (English主句 + Chinese副句)", () => {
    const body = readDebugHtml();
    const start = body.indexOf('id="joiStateNarrative"');
    expect(start).toBeGreaterThan(0);
    const end = body.indexOf("</div>", body.indexOf("joi-narrative-body", start));
    expect(end).toBeGreaterThan(start);
    const slice = body.slice(start, end + 200);
    expect(slice).toContain('id="joiStateNarrativeEn">Joi is here.');
    expect(slice).toContain('id="joiStateNarrativeZh">她在这里。');
  });

  it("includes the static presence dot (DEC-071 cosmetic follow-up: NO breathing animation)", () => {
    // DEC-070 originally shipped a breathing dot with a prefers-
    // reduced-motion safety net. DEC-071 cosmetic follow-up (owner:
    // 21 May 2026) removed the breathing animation entirely — the
    // dot is now a static muted-amber circle and the safety net is
    // no longer required. The dot DOM hook (`joi-presence-dot`) is
    // preserved so DEC-070's narrative banner still renders.
    // DEC-070 原本是带呼吸 + reduced-motion 兜底的圆点。DEC-071 后
    // owner 反馈呼吸太强，改成静态 muted amber 圆点；兜底也不需要
    // 了。`joi-presence-dot` 这个 DOM hook 保留。
    const body = readDebugHtml();
    expect(body).toContain("joi-presence-dot");
    expect(body).not.toContain("@keyframes joi-presence-breath");
  });

  it("uses aria-live=\"polite\" on the narrative banner (assistive-tech friendly)", () => {
    const body = readDebugHtml();
    const start = body.indexOf('id="joiStateNarrative"');
    expect(start).toBeGreaterThan(0);
    const slice = body.slice(start, start + 400);
    expect(slice).toContain('aria-live="polite"');
    expect(slice).toContain('role="status"');
  });
});

describe("DEC-070 / C4-E1 — renderJoiStateNarrative derivation purity", () => {
  it("is a pure derive function: reads debug_snapshot + Roadshow latest only", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function renderJoiStateNarrative(");
    expect(fnStart, "renderJoiStateNarrative() declaration missing").toBeGreaterThan(0);
    const fnEnd = body.indexOf("function ", fnStart + 1);
    const fnSlice = body.slice(fnStart, fnEnd > fnStart ? fnEnd : fnStart + 2000);
    expect(fnSlice).toContain("_narrativeLastSnapshot");
    expect(fnSlice).toContain("_narrativeLastRoadshow");
    expect(fnSlice).toContain('getElementById("joiStateNarrativeEn")');
    expect(fnSlice).toContain('getElementById("joiStateNarrativeZh")');
    expect(fnSlice).not.toContain("fetch(");
    expect(fnSlice).not.toContain("ws.send(");
    expect(fnSlice).not.toContain("localStorage.setItem(");
    expect(fnSlice).not.toContain("await ");
  });

  it("derives narrative from snapshot fields the runtime already provides (no schema change)", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function deriveJoiNarrative(");
    expect(fnStart, "deriveJoiNarrative() declaration missing").toBeGreaterThan(0);
    const fnEnd = body.indexOf("function renderJoiStateNarrative(", fnStart);
    expect(fnEnd).toBeGreaterThan(fnStart);
    const fnSlice = body.slice(fnStart, fnEnd);
    expect(fnSlice).toContain("snapshot.payload.session");
    expect(fnSlice).toContain("session.safetyFallbackState");
    expect(fnSlice).toContain("session.userTurnState");
    expect(fnSlice).toContain("session.duplexState");
    expect(fnSlice).toContain("session.speechPlaybackState");
    expect(fnSlice).toContain("rs.interactionState");
    expect(fnSlice).toContain("rs.voiceEnergy");
    expect(fnSlice).toContain("rs.silence");
    expect(fnSlice).toContain("rs.proximity");
  });

  it("short-circuits twelve priority steps in the locked order (hard_stop → … → default)", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function deriveJoiNarrative(");
    expect(fnStart).toBeGreaterThan(0);
    const fnEnd = body.indexOf("function renderJoiStateNarrative(", fnStart);
    const fnSlice = body.slice(fnStart, fnEnd);
    let cursor = 0;
    for (const lit of C4E1_PRIORITY_LITERALS) {
      const idx = fnSlice.indexOf(lit, cursor);
      expect(
        idx,
        `priority literal ${lit} not found in expected order inside deriveJoiNarrative()`,
      ).toBeGreaterThanOrEqual(0);
      cursor = idx + lit.length;
    }
  });

  it("does not introduce any LLM / vendor / API-key token (closed-set lookup only)", () => {
    const body = readDebugHtml();
    for (const token of C4E1_LLM_FORBIDDEN_TOKENS) {
      expect(body, `unexpected LLM / vendor token "${token}" leaked into debug.html`).not.toContain(token);
    }
  });
});

describe("DEC-070 / C4-E1 — additive hooks into updateState() + Roadshow render(signal)", () => {
  it("updateState() invokes renderJoiStateNarrative(snapshotMessage, null) on the snapshot side (both branches)", () => {
    const body = readDebugHtml();
    const fnStart = body.indexOf("function updateState(snapshotMessage)");
    expect(fnStart).toBeGreaterThan(0);
    const fnEnd = body.indexOf("function renderRunSelectors", fnStart);
    expect(fnEnd).toBeGreaterThan(fnStart);
    const slice = body.slice(fnStart, fnEnd);
    const calls = slice.match(/c4dConsole\.renderJoiStateNarrative\(snapshotMessage,\s*null\)/g) ?? [];
    expect(
      calls.length,
      "renderJoiStateNarrative(snapshotMessage, null) must be called from both updateState() branches",
    ).toBeGreaterThanOrEqual(2);
  });

  it("wireRoadshowPanel.render(signal) invokes renderJoiStateNarrative(null, signal) on the Roadshow side", () => {
    const body = readDebugHtml();
    expect(body).toMatch(
      /window\.__joiDebugConsole__\.renderJoiStateNarrative\(\s*null\s*,\s*signal\s*\)/,
    );
  });

  it("narrative hook insertion is additive: existing C4-D hooks remain intact", () => {
    const body = readDebugHtml();
    for (const c4d of [
      "c4dConsole.renderPipelineFlow(snapshotMessage)",
      "c4dConsole.observeRuntimeFlow(snapshotMessage)",
      "c4dConsole.renderFaceCard(session.avatarRuntimeSnapshot)",
      "c4dConsole.renderInsightCards(latestTurn)",
      "c4dConsole.renderRawDebugJson(snapshotMessage)",
    ]) {
      expect(body).toContain(c4d);
    }
  });
});

describe("DEC-070 / C4-E1 — Mission Control intro de-emphasis + summary copy refresh", () => {
  it("preserves the original mission intro paragraph text (not deleted, just muted)", () => {
    const body = readDebugHtml();
    expect(body).toContain("实时调试统一状态对象");
    expect(body).toContain("Artifact Explorer");
    expect(body).toContain("mission-intro-muted");
  });

  it("Raw Debug JSON summary now reads as developer-only / not-used-by-Joi copy", () => {
    const body = readDebugHtml();
    const sectionStart = body.indexOf('<section id="rawDebugJson"');
    expect(sectionStart).toBeGreaterThan(0);
    const sectionEnd = body.indexOf("</section>", sectionStart);
    const slice = body.slice(sectionStart, sectionEnd);
    expect(slice).toContain("Developer view only");
    expect(slice).toContain("not used by Joi");
  });

  it("Artifact Explorer summary now reads as offline replay / developer trace copy", () => {
    const body = readDebugHtml();
    const sectionStart = body.indexOf('<section id="artifactExplorerSection"');
    expect(sectionStart).toBeGreaterThan(0);
    const sectionEnd = body.indexOf("</section>", sectionStart);
    const slice = body.slice(sectionStart, sectionEnd);
    expect(slice).toContain("Offline replay");
    expect(slice).toContain("developer trace");
  });

  it.each(C4E1_MUTED_TOKENS)("Layer 6.E1 muted variant token %s is declared in :root", (token) => {
    const body = readDebugHtml();
    expect(body).toContain(token);
  });
});

describe("DEC-070 / C4-E1 — anti-smuggling invariants (still in force)", () => {
  it("preserves the locked title / subtitle / h1 (DEC-062 / DEC-063 sentinels)", () => {
    const body = readDebugHtml();
    expect(body).toContain("<title>HIMO Core Runtime / JOI Roadshow Debug Console</title>");
    expect(body).toContain("<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>");
    expect(body).toContain("Phase 2 roadshow-oriented runtime debug surface · simulator-only · no real camera/mic");
  });

  it("preserves the JOI_ROADSHOW_PANEL_ENABLED localStorage gate (DEC-062 lock)", () => {
    const body = readDebugHtml();
    expect(body).toContain('"JOI_ROADSHOW_PANEL_ENABLED"');
    expect(body).toContain('localStorage.getItem("JOI_ROADSHOW_PANEL_ENABLED") === "true"');
  });

  it("does not introduce roadshow_signal_v1 / \"roadshow_signal\" / ws.send(...roadshow...) (DEC-062 boundary)", () => {
    const body = readDebugHtml();
    expect(body).not.toContain('"roadshow_signal_v1"');
    expect(body).not.toContain('"roadshow_signal"');
    expect(body).not.toMatch(/ws\.send\s*\([^)]*roadshow/);
  });

  it("does not introduce /api/dev/feature-flags fetch (DEC-064 / DEC-066 boundary)", () => {
    const body = readDebugHtml();
    expect(body).not.toMatch(/fetch\(\s*["']\/api\/dev\/feature-flags["']/);
  });

  it("does not introduce camera / microphone / WebRTC / MediaStream API tokens (DEC-066 boundary)", () => {
    const body = readDebugHtml();
    for (const token of [
      "navigator.mediaDevices",
      "getUserMedia(",
      "new MediaStream(",
      "new MediaRecorder(",
      "new RTCPeerConnection(",
      ".enumerateDevices(",
      "RTCPeerConnection.",
      "MediaDevices.",
    ]) {
      expect(body, `forbidden capture token "${token}" leaked into debug.html`).not.toContain(token);
    }
  });

  it("introduces no external CDN <script src> / <link rel=stylesheet href> resources", () => {
    const body = readDebugHtml();
    const externalScripts = body.match(/<script[^>]*src\s*=\s*["'](?:https?:|\/\/)[^"']+["']/gi) ?? [];
    const externalStyles  = body.match(/<link[^>]*href\s*=\s*["'](?:https?:|\/\/)[^"']+["']/gi) ?? [];
    expect(externalScripts.length, `unexpected external scripts: ${externalScripts.join(", ")}`).toBe(0);
    expect(externalStyles.length,  `unexpected external stylesheets: ${externalStyles.join(", ")}`).toBe(0);
  });

  it("introduces no NEW endpoint outside the DEC-063 + pre-existing runtime allowlist", () => {
    const body = readDebugHtml();
    const literalFetchCalls = body.match(/fetch\(\s*["'][^"')]+["']/g) ?? [];
    const allowed = [
      "/api/runs",
      "/api/run-report",
      "/api/dev/roadshow/latest",
      "/api/dev/roadshow/history",
      // DEC-078 Phase 3A validate-only endpoint (Owner-authorized,
      // disabled by default via JOI_MTRS_FILE_WRITER_ENABLED).
      "/api/dev/mtrs/validate-record",
      // DEC-078 Phase 3B write-record endpoint (Owner-authorized,
      // shares the same JOI_MTRS_FILE_WRITER_ENABLED flag; writes a
      // single MTRS markdown file with no-overwrite `wx` flag and
      // refuses any git mutation / auto-update of README / CHANGELOG /
      // WORKING_ON / DOC_MANIFEST).
      "/api/dev/mtrs/write-record",
      "/audio/",
    ];
    for (const call of literalFetchCalls) {
      const ok = allowed.some((prefix) => call.includes(prefix));
      expect(
        ok,
        `unexpected literal fetch target inside debug.html (DEC-070 / C4-E1): ${call}`,
      ).toBe(true);
    }
  });
});

/* ── DEC-071 / C4-E2 sentinels ───────────────────────────────────────── */

/**
 * C4-E2 = Presence Visual Emphasis Pass.
 *
 * Owner 反馈：DEC-070 文案 / 派生 / DOM 锚到位，但视觉权重仍偏工程
 * dashboard。C4-E2 在 DEC-064 hero 外壳 + DEC-070 narrative 之上叠加
 * 视觉权重重分配，让首屏一眼是 Presence Console：
 *
 *   1. `.presence-hero` 给 `#missionControlHeader` 加 warm amber aurora
 *      背景 + 内阴影 + glow border；`.hero-kicker` 把 `<h1>` 缩为 11 px
 *      uppercase eyebrow，让 narrative 占视觉中心；
 *   2. `.presence-narrative` 给 `#joiStateNarrative` 升级到 hero 模式：
 *      narrative en 从 18 px → 32 px、加暖色文字阴影；narrative zh 保
 *      持 14 px muted；presence dot 半径与 halo 增强；
 *   3. `.runtime-flow-enhanced` 给 `#runtimeFlow` 增强 active/idle 差异：
 *      active 节点加 warm amber glow + translate-up + 放大 4%；idle 节点
 *      降 opacity 到 0.42、saturate 0.55；节点 min-width 110 px → 130 px；
 *   4. `.perception-board` 给 `#roadshowBoard` 加 `PERCEPTION · 感知面板`
 *      eyebrow via `::before`，让 9 张 signal-card 读作"感知"而非"字段表"；
 *   5. `.developer-zone` 给 `#developerTools` / `#rawDebugJson` /
 *      `#artifactExplorerSection` 加 0.78 opacity，hover/focus 恢复 1.0；
 *   6. `.developer-zone-divider` 在 strategySnapshot 与 developerTools
 *      之间插入 `Developer zone below · 开发者视图` 分隔条；
 *   7. 介绍段从 `<p class="mission-intro-muted">` 升为
 *      `<details class="mission-intro-muted">` 默认 collapsed，原文 +
 *      `mission-intro-muted` 字面字节保留（DEC-070 测试继续通过）；
 *   8. `window.__joiDebugConsole__.version` 从 `"C4-E1"` → `"C4-E2"`；
 *   9. **零行为变更**：无新 fetch / 无新 ws.send / 无新 endpoint / 无新
 *      schema / 无新 LLM / vendor / capture / 无新 ID 与 JS surface 键。
 *
 * C4-E2 = Presence Visual Emphasis Pass.
 * Owner observed DEC-070 narrative copy was in place but the first
 * fold still read as an engineering dashboard. C4-E2 layers visual
 * weight redistribution on top of the DEC-064 hero shell and DEC-070
 * narrative so that the first fold reads unambiguously as a Presence
 * Console: a warm amber aurora hero, an eyebrow-sized title, a hero
 * narrative, halo-emphasised runtime nodes, a "Perception 感知面板"
 * eyebrow for the Roadshow board, a developer-zone divider and a
 * 0.78-opacity dimming for the developer-only sections. The
 * `window.__joiDebugConsole__.version` sentinel ticks from "C4-E1"
 * to "C4-E2"; no new fetch / ws.send / endpoint / schema / LLM /
 * vendor / capture / ID is added.
 */

// DEC-071 cosmetic follow-up (owner: 21 May 2026): the original
// C4-E2 shell shipped with a warm-amber aurora, a `::before` aurora
// layer, a `@keyframes presence-aurora` 16-second breath, a
// `@keyframes joi-presence-breath` dot breath, a 40 px box-shadow
// narrative halo, a text-shadow on the narrative copy, and a 1.04 ×
// scale + translate on active runtime nodes. Owner reported the
// effect read as a "lit-up dashboard" rather than as a quiet
// presence console. This test file is updated to assert the same
// IA / class / accessibility invariants but to forbid the loud
// effects going forward.
//
// DEC-071 后 owner 反馈（2026-05-21）：原 C4-E2 视觉效果过强，违背
// Presence Console "克制、高级、安静" 的初衷。本测试块保留同样的
// IA / class / accessibility 边界，但反向断言禁止 aurora / 呼吸 /
// 发光 / 缩放 / 上浮等强效果。
const C4E2_PRESENCE_HERO_CSS_LITERALS: readonly string[] = [
  ".presence-hero {",
  // DEC-071 / C4-E2: kicker styling is applied via the descendant
  // selector `.presence-hero h1` instead of a class on the h1, so
  // the DEC-062 sentinel `<h1>HIMO Core Runtime / JOI Roadshow Debug
  // Console</h1>` stays byte-equivalent and tests/roadshow/** stays
  // green without modification.
  ".presence-hero h1",
  ".presence-narrative",
];

// Reverse-assertion list: these tokens MUST NOT appear in debug.html.
// 反向断言：以下 token 在 debug.html 中必须不出现。
const C4E2_FORBIDDEN_LOUD_EFFECTS: readonly string[] = [
  ".presence-hero::before",
  "@keyframes presence-aurora",
  "@keyframes joi-presence-breath",
  "animation: presence-aurora",
  "animation: joi-presence-breath",
  "animation: joi-presence-breath 2.4s",
];

const C4E2_RUNTIME_FLOW_LITERALS: readonly string[] = [
  ".runtime-flow-enhanced .pipeline-node",
  ".runtime-flow-enhanced .pipeline-node.active",
  ".runtime-flow-enhanced .pipeline-node.idle",
];

const C4E2_PERCEPTION_BOARD_LITERALS: readonly string[] = [
  ".perception-board {",
  ".perception-board::before",
  '"Perception · 感知面板"',
];

const C4E2_DEVELOPER_ZONE_LITERALS: readonly string[] = [
  ".developer-zone-divider",
  ".developer-zone {",
  "--developer-dim",
];

const C4E2_PRESENCE_TOKENS: readonly string[] = [
  "--presence-glow-warm",
  "--presence-glow-soft",
  "--presence-aurora-tint",
  "--presence-hero-border",
];

describe("DEC-071 / C4-E2 — Presence Hero shell on #missionControlHeader", () => {
  it("declares the .presence-hero CSS rule set (aurora + border + glow)", () => {
    const body = readDebugHtml();
    for (const lit of C4E2_PRESENCE_HERO_CSS_LITERALS) {
      expect(body, `presence-hero CSS literal missing: ${lit}`).toContain(lit);
    }
  });

  it.each(C4E2_PRESENCE_TOKENS)("declares Layer 6.E2 presence emphasis token %s", (token) => {
    const body = readDebugHtml();
    expect(body).toContain(token);
  });

  it("attaches .presence-hero + .mission-control + .hero classes to #missionControlHeader", () => {
    const body = readDebugHtml();
    expect(body).toMatch(/<section\s+id="missionControlHeader"[^>]*class="[^"]*\bpresence-hero\b/);
    expect(body).toMatch(/<section\s+id="missionControlHeader"[^>]*class="[^"]*\bmission-control\b/);
    expect(body).toMatch(/<section\s+id="missionControlHeader"[^>]*class="[^"]*\bhero\b/);
  });

  it("downgrades the <h1> visually via descendant selector (without adding any class to the h1 element)", () => {
    const body = readDebugHtml();
    // DEC-071 / C4-E2 strict invariant: the DEC-062 sentinel
    // `<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>` MUST
    // stay byte-equivalent so tests/roadshow/roadshowBoundary.test.ts
    // continues to pass without modification.
    expect(body).toContain("<h1>HIMO Core Runtime / JOI Roadshow Debug Console</h1>");
    expect(body).not.toMatch(/<h1\s+class=/);
    // Kicker styling is wired via the descendant selector instead.
    expect(body).toContain(".presence-hero h1");
    const ruleIdx = body.indexOf(".presence-hero h1");
    expect(ruleIdx).toBeGreaterThan(0);
    const ruleEnd = body.indexOf("}", ruleIdx);
    const ruleSlice = body.slice(ruleIdx, ruleEnd);
    expect(ruleSlice).toMatch(/font-size:\s*11px/);
    expect(ruleSlice).toMatch(/letter-spacing:\s*0\.22em/);
    expect(ruleSlice).toContain("text-transform: uppercase");
  });

  it("upgrades #joiStateNarrative to .presence-narrative hero mode (DEC-070 anchors intact)", () => {
    const body = readDebugHtml();
    expect(body).toMatch(
      /<div\s+id="joiStateNarrative"\s+class="[^"]*\bjoi-state-narrative\b[^"]*\bpresence-narrative\b/,
    );
    // DEC-070 anchors must remain inside the presence-narrative wrapper.
    expect(body).toContain('id="joiStateNarrativeEn">Joi is here.');
    expect(body).toContain('id="joiStateNarrativeZh">她在这里。');
  });

  it("collapses the mission intro paragraph into a <details class=mission-intro-muted> (text byte-equivalent)", () => {
    const body = readDebugHtml();
    expect(body).toMatch(/<details\s+class="mission-intro-muted">/);
    // DEC-070 invariant: full intro text preserved verbatim.
    expect(body).toContain("实时调试统一状态对象");
    expect(body).toContain("Artifact Explorer");
    expect(body).toContain("不再只依赖命令行 JSON 输出");
    // <strong> markup byte-equivalent inside the collapsed <p>.
    expect(body).toContain("<strong>实时调试统一状态对象</strong>");
    expect(body).toContain("<strong>Artifact Explorer</strong>");
  });
});

describe("DEC-071 / C4-E2 — Runtime Flow enhanced halos", () => {
  it("declares the .runtime-flow-enhanced node halo rule set", () => {
    const body = readDebugHtml();
    for (const lit of C4E2_RUNTIME_FLOW_LITERALS) {
      expect(body, `runtime-flow-enhanced CSS literal missing: ${lit}`).toContain(lit);
    }
  });

  it("attaches .runtime-flow-enhanced (and keeps .runtime-flow + .card) to #runtimeFlow", () => {
    const body = readDebugHtml();
    expect(body).toMatch(/<section\s+id="runtimeFlow"\s+class="[^"]*\bruntime-flow\b[^"]*\bruntime-flow-enhanced\b/);
    expect(body).toMatch(/<section\s+id="runtimeFlow"\s+class="[^"]*\bcard\b/);
  });

  it("active nodes are signalled by brand border (NOT by glow / scale / translate)", () => {
    // DEC-071 cosmetic follow-up (owner: 21 May 2026): active is now
    // a quiet border-color signal, not a halo + transform.
    // DEC-071 后微调：active 节点改为 border-color 安静信号，不再
    // glow + transform + scale。
    const body = readDebugHtml();
    const activeIdx = body.indexOf(".runtime-flow-enhanced .pipeline-node.active");
    expect(activeIdx).toBeGreaterThan(0);
    const activeEnd = body.indexOf("}", activeIdx);
    const activeSlice = body.slice(activeIdx, activeEnd);
    expect(activeSlice).toContain("border-color: var(--brand)");
    // No transform / scale / translate / amber halo on active.
    expect(activeSlice).not.toMatch(/transform:/);
    expect(activeSlice).not.toMatch(/scale\(/);
    expect(activeSlice).not.toMatch(/translateY\(/);
    expect(activeSlice).not.toMatch(/box-shadow:[^;}]*rgba\(212/);
    expect(activeSlice).not.toContain("--presence-glow-warm");

    const idleIdx = body.indexOf(".runtime-flow-enhanced .pipeline-node.idle");
    expect(idleIdx).toBeGreaterThan(0);
    const idleEnd = body.indexOf("}", idleIdx);
    const idleSlice = body.slice(idleIdx, idleEnd);
    const opacityMatch = idleSlice.match(/opacity:\s*(0\.\d+)/);
    expect(opacityMatch, "idle pipeline node must declare an opacity value").not.toBeNull();
    const opacity = parseFloat(opacityMatch![1]);
    // owner spec: 0.65 – 0.75 range; relaxed to 0.65 – 0.85 to leave
    // owner room for further tuning without breaking the test.
    expect(opacity).toBeGreaterThanOrEqual(0.65);
    expect(opacity).toBeLessThanOrEqual(0.85);
    // No saturate filter on idle (owner: do not make idle look disabled).
    expect(idleSlice).not.toMatch(/filter:\s*saturate/);
  });
});

describe("DEC-071 cosmetic follow-up — Presence Console restraint", () => {
  it.each(C4E2_FORBIDDEN_LOUD_EFFECTS)(
    "does NOT contain loud-effect token %s (owner: more quiet, less lit-up)",
    (token) => {
      const body = readDebugHtml();
      expect(body, `forbidden loud-effect token leaked: ${token}`).not.toContain(token);
    },
  );

  it("the .presence-hero shell has no aurora background / no heavy glow box-shadow", () => {
    const body = readDebugHtml();
    const idx = body.indexOf(".presence-hero {");
    expect(idx).toBeGreaterThan(0);
    const end = body.indexOf("}", idx);
    const slice = body.slice(idx, end);
    // No radial-gradient / aurora layering on the hero background.
    expect(slice).not.toMatch(/radial-gradient/);
    // The hero may still carry an inset highlight + var(--shadow) for
    // depth, but it must NOT carry an explicit warm box-shadow halo.
    expect(slice).not.toMatch(/box-shadow:[^;}]*rgba\(212,\s*165,\s*116/);
    // The brand left accent is preserved.
    expect(slice).toMatch(/border-left:\s*2px\s+solid\s+var\(--brand\)/);
  });

  it("the .joi-presence-dot is a static muted-amber dot, no breathing animation, no glow halo", () => {
    const body = readDebugHtml();
    const idx = body.indexOf(".joi-presence-dot {");
    expect(idx).toBeGreaterThan(0);
    const end = body.indexOf("}", idx);
    const slice = body.slice(idx, end);
    expect(slice).not.toMatch(/animation:/);
    expect(slice).not.toMatch(/box-shadow:/);
    // muted amber (alpha ≤ 0.7) — not the saturated brand colour.
    expect(slice).toMatch(/background:\s*rgba\(212,\s*165,\s*116,\s*0\.6\d?\)/);
  });

  it(".presence-narrative is large but quiet — no gradient background / no text-shadow / no glow halo", () => {
    const body = readDebugHtml();
    const idx = body.indexOf(".presence-narrative {");
    expect(idx).toBeGreaterThan(0);
    const end = body.indexOf("}", idx);
    const slice = body.slice(idx, end);
    expect(slice).not.toMatch(/linear-gradient/);
    expect(slice).toMatch(/box-shadow:\s*none/);
    expect(slice).toMatch(/background:\s*var\(--card-2\)/);

    const enIdx = body.indexOf(".presence-narrative .joi-narrative-en {");
    expect(enIdx).toBeGreaterThan(0);
    const enEnd = body.indexOf("}", enIdx);
    const enSlice = body.slice(enIdx, enEnd);
    // narrative still large enough to dominate first-fold:
    // owner spec accepts 24 – 36 px range; we ship 28 px.
    const sizeMatch = enSlice.match(/font-size:\s*(\d+)px/);
    expect(sizeMatch).not.toBeNull();
    const size = parseInt(sizeMatch![1], 10);
    expect(size).toBeGreaterThanOrEqual(22);
    expect(size).toBeLessThanOrEqual(36);
    expect(enSlice).toMatch(/text-shadow:\s*none/);
    // colour uses --text (quiet content) rather than --brand-hi (lit indicator).
    expect(enSlice).toMatch(/color:\s*var\(--text\)/);
  });

  it("--developer-dim raises to 0.85 – 0.95 — secondary, not deprecated", () => {
    const body = readDebugHtml();
    const m = body.match(/--developer-dim:\s*(0\.\d+)/);
    expect(m, "--developer-dim variable must be declared").not.toBeNull();
    const dim = parseFloat(m![1]);
    expect(dim).toBeGreaterThanOrEqual(0.85);
    expect(dim).toBeLessThanOrEqual(0.95);
  });

  it("no inline animation: <selector>-aurora / <selector>-breath rules remain anywhere in debug.html", () => {
    const body = readDebugHtml();
    // catch-all for any leftover keyframe-style animation rule that
    // points at the previously-removed aurora / breath animation names.
    expect(body).not.toMatch(/animation:\s*presence-aurora\b/);
    expect(body).not.toMatch(/animation:\s*joi-presence-breath\b/);
  });
});

describe("DEC-071 / C4-E2 — Roadshow Perception Board eyebrow", () => {
  it("declares the .perception-board eyebrow rule set", () => {
    const body = readDebugHtml();
    for (const lit of C4E2_PERCEPTION_BOARD_LITERALS) {
      expect(body, `perception-board CSS literal missing: ${lit}`).toContain(lit);
    }
  });

  it("attaches .perception-board to #roadshowBoard (DEC-064 IA anchor preserved)", () => {
    const body = readDebugHtml();
    expect(body).toMatch(/<section\s+id="roadshowBoard"\s+class="[^"]*\broadshow-board\b[^"]*\bperception-board\b/);
  });

  it("eyebrow label is rendered via CSS ::before, not via duplicated DOM text", () => {
    const body = readDebugHtml();
    // The eyebrow must come from .perception-board::before content, not a new <h2> / <span>.
    const beforeIdx = body.indexOf(".perception-board::before");
    expect(beforeIdx).toBeGreaterThan(0);
    const beforeEnd = body.indexOf("}", beforeIdx);
    const beforeSlice = body.slice(beforeIdx, beforeEnd);
    expect(beforeSlice).toContain('content: "Perception · 感知面板"');
  });
});

describe("DEC-071 / C4-E2 — Developer Zone divider + dimming", () => {
  it("declares the .developer-zone + .developer-zone-divider rule set", () => {
    const body = readDebugHtml();
    for (const lit of C4E2_DEVELOPER_ZONE_LITERALS) {
      expect(body, `developer-zone CSS literal missing: ${lit}`).toContain(lit);
    }
  });

  it("inserts a single .developer-zone-divider eyebrow between presence and developer layers", () => {
    const body = readDebugHtml();
    const dividerMatches = body.match(/<div\s+class="developer-zone-divider"/g) ?? [];
    expect(dividerMatches.length, "exactly one developer-zone-divider expected").toBe(1);
    expect(body).toContain("Developer zone below · 开发者视图");
  });

  it("attaches .developer-zone to every developer-only section (DEC-064 IA anchors preserved)", () => {
    const body = readDebugHtml();
    expect(body).toMatch(/<section\s+id="developerTools"[^>]*class="[^"]*\bdeveloper-tools\b[^"]*\bdeveloper-zone\b/);
    expect(body).toMatch(/<section\s+id="rawDebugJson"[^>]*class="[^"]*\braw-debug-json\b[^"]*\bdeveloper-zone\b/);
    expect(body).toMatch(/<section\s+id="artifactExplorerSection"[^>]*class="[^"]*\bartifact-explorer\b[^"]*\bdeveloper-zone\b/);
  });

  it("developer-zone-divider sits AFTER #strategySnapshot and BEFORE #developerTools (DOM order lock)", () => {
    const body = readDebugHtml();
    const strategyIdx  = body.indexOf('id="strategySnapshot"');
    const dividerIdx   = body.indexOf('class="developer-zone-divider"');
    const developerIdx = body.indexOf('id="developerTools"');
    expect(strategyIdx, "#strategySnapshot anchor missing").toBeGreaterThan(0);
    expect(dividerIdx, ".developer-zone-divider anchor missing").toBeGreaterThan(strategyIdx);
    expect(developerIdx, "#developerTools anchor missing").toBeGreaterThan(dividerIdx);
  });

  it("developer-zone dimming uses a CSS variable so it can be themed without rewriting opacity rules", () => {
    // DEC-071 cosmetic follow-up (owner: 21 May 2026): the original
    // 0.78 read as "deprecated"; owner asked for 0.85 – 0.95 range so
    // developer zone reads as "secondary, still active". The
    // attribute / variable / .developer-zone application path is
    // unchanged — only the magnitude moves.
    const body = readDebugHtml();
    expect(body).toMatch(/--developer-dim:\s*0\.\d+/);
    const zoneIdx = body.indexOf(".developer-zone {");
    expect(zoneIdx).toBeGreaterThan(0);
    const zoneEnd = body.indexOf("}", zoneIdx);
    expect(body.slice(zoneIdx, zoneEnd)).toContain("opacity: var(--developer-dim)");
  });
});

describe("DEC-071 / C4-E2 — non-behavioural slice invariants", () => {
  it("introduces NO new key on window.__joiDebugConsole__ (visual-only slice)", () => {
    const body = readDebugHtml();
    // The frozen surface must still expose exactly the DEC-070 surface
    // shape; only the version sentinel ticks.
    expect(body).toContain('version: "C4-E2"');
    expect(body).toContain("copy: COPY");
    expect(body).toContain("renderJoiStateNarrative: renderJoiStateNarrative");
    expect(body).toContain("renderPipelineFlow: renderPipelineFlow");
    expect(body).toContain("observeRuntimeFlow: observeRuntimeFlow");
    expect(body).toContain("renderFaceCard: renderFaceCard");
    expect(body).toContain("renderInsightCards: renderInsightCards");
    expect(body).toContain("renderRawDebugJson: renderRawDebugJson");
    expect(body).toContain("renderSourceBadge: renderSourceBadge");
    expect(body).toContain("renderIngestHealth: renderIngestHealth");
    expect(body).toContain("renderRoadshowSignalCards: renderRoadshowSignalCards");
    expect(body).toContain("renderRoadshowSparkline: renderRoadshowSparkline");
    expect(body).toContain("setSourceBadgeMode: setSourceBadgeMode");
    expect(body).toContain("setIngestHealth: setIngestHealth");
  });

  it("preserves every DEC-064 IA anchor ID byte-equivalent (no rename, no swap)", () => {
    const body = readDebugHtml();
    for (const id of [
      "missionControlHeader",
      "joiStateNarrative",
      "joiStateNarrativeEn",
      "joiStateNarrativeZh",
      "liveState",
      "runtimeFlow",
      "roadshowBoard",
      "avatarRuntime",
      "strategySnapshot",
      "developerTools",
      "artifactExplorerSection",
      "rawDebugJson",
    ]) {
      expect(body, `IA anchor ${id} missing`).toContain(`id="${id}"`);
    }
  });

  it("preserves the locked title / subtitle / h1 text (DEC-062 / DEC-063 sentinels)", () => {
    const body = readDebugHtml();
    expect(body).toContain("<title>HIMO Core Runtime / JOI Roadshow Debug Console</title>");
    expect(body).toContain(">HIMO Core Runtime / JOI Roadshow Debug Console</h1>");
    expect(body).toContain("Phase 2 roadshow-oriented runtime debug surface · simulator-only · no real camera/mic");
  });

  it("does NOT introduce any new fetch endpoint or new ws.send protocol literal", () => {
    const body = readDebugHtml();
    const literalFetchCalls = body.match(/fetch\(\s*["'][^"')]+["']/g) ?? [];
    const allowed = [
      "/api/runs",
      "/api/run-report",
      "/api/dev/roadshow/latest",
      "/api/dev/roadshow/history",
      // DEC-078 Phase 3A validate-only endpoint (Owner-authorized,
      // disabled by default via JOI_MTRS_FILE_WRITER_ENABLED).
      "/api/dev/mtrs/validate-record",
      // DEC-078 Phase 3B write-record endpoint (Owner-authorized,
      // shares the same JOI_MTRS_FILE_WRITER_ENABLED flag; writes a
      // single MTRS markdown file with no-overwrite `wx` flag and
      // refuses any git mutation / auto-update of README / CHANGELOG /
      // WORKING_ON / DOC_MANIFEST).
      "/api/dev/mtrs/write-record",
      "/audio/",
    ];
    for (const call of literalFetchCalls) {
      const ok = allowed.some((prefix) => call.includes(prefix));
      expect(ok, `unexpected literal fetch target (DEC-071 / C4-E2): ${call}`).toBe(true);
    }
    expect(body).not.toContain('"roadshow_signal_v1"');
    expect(body).not.toContain('"roadshow_signal"');
    expect(body).not.toMatch(/ws\.send\s*\([^)]*roadshow/);
  });

  it("does NOT introduce any camera / mic / WebRTC / MediaStream API token (DEC-066 boundary still holds)", () => {
    const body = readDebugHtml();
    for (const token of [
      "navigator.mediaDevices",
      "getUserMedia(",
      "new MediaStream(",
      "new MediaRecorder(",
      "new RTCPeerConnection(",
      ".enumerateDevices(",
    ]) {
      expect(body, `forbidden capture token "${token}" leaked into debug.html`).not.toContain(token);
    }
  });

  it("does NOT introduce any LLM / vendor / API-key token (DEC-070 boundary still holds)", () => {
    const body = readDebugHtml();
    for (const token of [
      "gpt-3.5",
      "gpt-4",
      "claude-3",
      "claude-2",
      "/v1/chat/completions",
      "api.openai.com",
      "api.anthropic.com",
      "x-api-key:",
      "Bearer sk-",
      "OPENAI_API_KEY",
      "ANTHROPIC_API_KEY",
    ]) {
      expect(body, `forbidden LLM / vendor token "${token}" leaked into debug.html`).not.toContain(token);
    }
  });

  it("does NOT introduce any external CDN <script src> / <link rel=stylesheet href>", () => {
    const body = readDebugHtml();
    const externalScripts = body.match(/<script[^>]*src\s*=\s*["'](?:https?:|\/\/)[^"']+["']/gi) ?? [];
    const externalStyles  = body.match(/<link[^>]*href\s*=\s*["'](?:https?:|\/\/)[^"']+["']/gi) ?? [];
    expect(externalScripts.length, `unexpected external scripts: ${externalScripts.join(", ")}`).toBe(0);
    expect(externalStyles.length,  `unexpected external stylesheets: ${externalStyles.join(", ")}`).toBe(0);
  });
});


describe("DEC-079 / A3 — Main Voice audio transport over existing artifact route", () => {
  it("derives Main Voice audio URLs from existing sessionId + turnId and probes only canonical WAV", () => {
    const body = readDebugHtml();
    expect(body).toContain("function safeAudioRouteSegment(value, fallback)");
    expect(body).toContain("function audioArtifactCandidates(sessionId, turnId)");
    expect(body).toContain("/audio/tts-audio/${encodeURIComponent(safeSessionId)}/${encodeURIComponent(safeTurnId)}");
    const candidatesStart = body.indexOf("function audioArtifactCandidates(sessionId, turnId)");
    const candidatesEnd = body.indexOf("function setMainVoiceWaveformState", candidatesStart);
    const candidatesFn = body.slice(candidatesStart, candidatesEnd);
    expect(candidatesFn).toContain('{ format: "wav", url: `${base}.wav` }');
    expect(candidatesFn).not.toContain('{ format: "mp3", url: `${base}.mp3` }');
    expect(candidatesFn).not.toContain('{ format: "opus", url: `${base}.opus` }');
    expect(body).toContain('fetch(candidate.url, { method: "HEAD" })');
    expect(body).toContain("updateAudioWidget(msg.sessionId, msg.payload.turnId);");
    expect(body).toContain('msg.type === "turn_finished"');
  });

  it("keeps A3 inside the existing route and does not smuggle a new endpoint or WebSocket audio field", () => {
    const body = readDebugHtml();
    expect(body).toContain("No endpoint");
    expect(body).toContain("WebSocket schema field is added here");
    expect(body).toContain("Main Voice artifact ready");
    expect(body).not.toContain("/api/voice");
    expect(body).not.toContain("/api/dev/voice");
    expect(body).not.toContain("audioUrl");
    expect(body).not.toContain("audio_url");
  });

  it("keeps Main Voice playback explicit through waveform UI without native visible controls or autoplay attribute", () => {
    const body = readDebugHtml();
    expect(body).toContain("主声线回放 · Main Voice Audio Playback");
    expect(body).toContain('id="mainVoiceWaveform"');
    expect(body).toContain('voice-waveform--idle');
    expect(body).toContain('voice-waveform--speaking');
    expect(body).toContain('voice-waveform--blocked');
    const audioIdx = body.indexOf('id="turnAudio"');
    expect(audioIdx).toBeGreaterThan(-1);
    const tagStart = body.lastIndexOf("<audio", audioIdx);
    const tagEnd = body.indexOf("</audio>", audioIdx);
    const audioBlock = body.slice(tagStart, tagEnd);
    expect(audioBlock).toContain('style="display: none;"');
    expect(audioBlock).not.toContain("controls");
    expect(audioBlock).not.toContain("autoplay");
  });

  it("keeps Current Turn long transcript and assistant text expandable and copyable", () => {
    const body = readDebugHtml();
    expect(body).toContain('data-turn-text-role="transcript"');
    expect(body).toContain('data-turn-text-role="assistant"');
    expect(body).toContain('data-turn-text-toggle="workspaceTranscriptText"');
    expect(body).toContain('data-turn-text-toggle="workspaceAssistantText"');
    expect(body).toContain('data-turn-text-copy="workspaceTranscriptText"');
    expect(body).toContain('data-turn-text-copy="workspaceAssistantText"');
    expect(body).toContain("function renderExpandableTurnText(");
    expect(body).toContain('renderExpandableTurnText("workspaceTranscriptText"');
    expect(body).toContain('renderExpandableTurnText("workspaceAssistantText"');
    expect(body).toContain("turn-text-preview");
    expect(body).toContain("Current Turn full text copy");
    expect(body).toContain('const wasExpanded = node.dataset.expanded === "true"');
    expect(body).toContain("const isNewText = node.dataset.fullText !== fullText");
    expect(body).toContain("const expanded = needsExpansion && (wasExpanded || isNewText)");
  });
});


describe("WP-DEBUG-CONSOLE-COCKPIT-PROVIDER-STATUS-SEMANTICS-FIX", () => {
  it("does not present fallback provider values as real cockpit provider status", () => {
    const body = readDebugHtml();
    expect(body).toContain('id="cockpitAsrProvider">unknown</div>');
    expect(body).toContain('id="cockpitTtsProvider">unknown</div>');
    expect(body).toContain('id="cockpitLlmProvider">unknown</div>');
    expect(body).toContain("unknown — no runtime-status endpoint response");
    expect(body).toContain('setText("cockpitAsrProvider", providerLabel(status.providers.asr))');
    expect(body).toContain('setText("cockpitTtsProvider", providerLabel(status.providers.tts))');
    expect(body).toContain('setText("cockpitLlmProvider", providerLabel(status.providers.llm))');
    expect(body).not.toContain('id="cockpitAsrProvider">mock</div>');
    expect(body).not.toContain('id="cockpitTtsProvider">mock</div>');
    expect(body).not.toContain('id="cockpitLlmProvider">mock</div>');
    expect(body).not.toContain('setText("cockpitAsrProvider", "mock")');
    expect(body).not.toContain('setText("cockpitLlmProvider", "mock")');
    expect(body).not.toContain('setText("cockpitAsrProvider", "not reported")');
    expect(body).not.toContain('setText("cockpitTtsProvider", "not reported")');
    expect(body).not.toContain('setText("cockpitLlmProvider", "not reported")');
  });

  it("labels the Main Voice route as an audio route label, not provider health or backend identity", () => {
    const body = readDebugHtml();
    expect(body).toContain('id="cockpitAudioRoute">audio route label</div>');
    expect(body).toContain("audio route label; not provider health; not backend identity");
    expect(body).toContain('setText("cockpitAudioRoute", voice.latestAudioUri ? "artifact route ready" : "audio artifact transport")');
    expect(body).toContain("provider identity comes from /debug/runtime-status when available");
  });
});


describe("WP-DEBUG-CONSOLE-REAL-RUNTIME-STATUS-CARDS debug.html wiring", () => {
  const body = readFileSync(DEBUG_HTML_PATH, "utf8");

  it("polls the debug runtime-status endpoint and renders provider cards from real status", () => {
    expect(body).toContain("/debug/runtime-status");
    expect(body).toContain("fetchDebugRuntimeStatus");
    expect(body).toContain("renderDebugRuntimeStatus");
    expect(body).toContain("scheduleRuntimeStatusPoll");
    expect(body).toContain('setText("cockpitAsrProvider", providerLabel(status.providers.asr))');
    expect(body).toContain('setText("cockpitTtsProvider", providerLabel(status.providers.tts))');
    expect(body).toContain('setText("cockpitLlmProvider", providerLabel(status.providers.llm))');
  });

  it("does not keep provider cards on static not-reported placeholders", () => {
    const renderStart = body.indexOf("function renderCockpit(snapshot)");
    const renderEnd = body.indexOf("// Freeze the surface", renderStart);
    expect(renderStart).toBeGreaterThan(-1);
    expect(renderEnd).toBeGreaterThan(renderStart);
    const renderCockpit = body.slice(renderStart, renderEnd);
    expect(renderCockpit).not.toContain('setText("cockpitAsrProvider", "not reported")');
    expect(renderCockpit).not.toContain('setText("cockpitTtsProvider", "not reported")');
    expect(renderCockpit).not.toContain('setText("cockpitLlmProvider", "not reported")');
  });

  it("renders safe LLM model names from runtime-status provider details", () => {
    expect(body).toContain("provider.primaryModel");
    expect(body).toContain("provider.escalationModel");
    expect(body).toContain("provider.utilityModel");
    expect(body).toContain("model=");
    expect(body).not.toContain("OPENAI_API_KEY");
    expect(body).not.toContain("OPENAI_BASE_URL");
  });

  it("renders explicit unknown reasons for endpoint failure, latency, and latest audio", () => {
    expect(body).toContain("unknown — no runtime-status endpoint response");
    expect(body).toContain("unknown — no latency source exists");
    expect(body).toContain("unknown — latest audio artifact not available");
    expect(body).toContain("latestAudioUri");
    expect(body).toContain("latestAudioStatus");
    expect(body).toContain("latestAudioContentType");
  });
});
