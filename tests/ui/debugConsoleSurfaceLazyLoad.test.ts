import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * WP-DEBUG-CONSOLE-SURFACE-DECOMPOSITION-AND-LAZY-LOAD-IMPLEMENT
 *
 * Dev/debug UI only. Proves the lazy-render gate that stops hidden heavy
 * panels (the default-collapsed Raw Debug JSON viewer) from paying a full-
 * snapshot stringify on every (coalesced) message, while preserving every
 * existing gate/URL, export button, the low-render toggle, and the runtime/
 * schema-free guarantee. Follows the repo's static-substring convention for
 * debug.html (the inline script is not executed under jsdom here).
 */
const DEBUG_HTML_PATH = "public/debug.html";

describe("Debug Console surface lazy-load", () => {
  const body = readFileSync(DEBUG_HTML_PATH, "utf8");

  describe("lazy-render panel registry", () => {
    it("defines the panel registry + isPanelExpanded + panelShouldRender", () => {
      expect(body).toContain("const heavyPanelRegistry = [");
      expect(body).toContain("function isPanelExpanded(sectionId)");
      expect(body).toContain("function panelShouldRender(panelId)");
    });

    it("registers the heavy panels with their gate sections", () => {
      const start = body.indexOf("const heavyPanelRegistry = [");
      const slice = body.slice(start, start + 600);
      expect(slice).toContain('id: "rawDebugJson"');
      expect(slice).toContain('id: "strategyPane"');
      expect(slice).toContain('id: "freezePane"');
      expect(slice).toContain('id: "eventLog"');
      // Raw Debug JSON is the lazily-gated one (default-collapsed details).
      expect(slice).toMatch(/id: "rawDebugJson",\s*section: "rawDebugJson",\s*lazy: true/);
    });

    it("isPanelExpanded treats a closed <details> / hidden / display:none as not expanded", () => {
      const start = body.indexOf("function isPanelExpanded(sectionId)");
      const slice = body.slice(start, start + 800);
      expect(slice).toContain("if (node.hidden) return false;");
      expect(slice).toContain("display:\\s*none");
      expect(slice).toContain("if (own && !own.open) return false;");
    });
  });

  describe("lazy-gated render in updateState", () => {
    const fnStart = body.indexOf("function updateState(snapshotMessage)");
    const fnEnd = body.indexOf("function renderRunSelectors", fnStart);
    const fnSlice = body.slice(fnStart, fnEnd);

    it("guards renderRawDebugJson behind panelShouldRender at both call sites", () => {
      // exact literal preserved (DEC-066/C4-D assertion) ...
      expect(fnSlice).toContain("c4dConsole.renderRawDebugJson(snapshotMessage)");
      // ... but now only invoked when the panel is expanded.
      const guards = fnSlice.match(/if \(panelShouldRender\("rawDebugJson"\)\) \{/g) || [];
      expect(guards.length).toBe(2);
    });

    it("does NOT gate the always-visible visual renderers (no behavior regression)", () => {
      expect(fnSlice).toContain("c4dConsole.renderPipelineFlow(snapshotMessage)");
      expect(fnSlice).toContain("c4dConsole.renderFaceCard(session.avatarRuntimeSnapshot)");
      expect(fnSlice).toContain("c4dConsole.renderInsightCards(latestTurn)");
    });

    it("adds no fetch / ws.send / schema field in updateState", () => {
      expect(fnSlice).not.toContain("fetch(");
      expect(fnSlice).not.toContain("ws.send(");
      expect(fnSlice).not.toContain("roadshow_signal");
    });
  });

  describe("expand renders once from lastSnapshot (no stale pane)", () => {
    it("wires a toggle handler that renders the raw JSON viewer on expand", () => {
      expect(body).toContain("function wireLazyPanelToggles()");
      expect(body).toContain('window.addEventListener("load", wireLazyPanelToggles)');
      const start = body.indexOf("function wireLazyPanelToggles()");
      const slice = body.slice(start, start + 600);
      expect(slice).toContain('querySelector("#rawDebugJson details")');
      expect(slice).toContain('addEventListener("toggle"');
      expect(slice).toContain("renderRawDebugJson(lastSnapshot)");
    });
  });

  describe("preserves existing gates / URLs / toggles / exports", () => {
    it("keeps all existing dev gates referenced", () => {
      expect(body).toContain("duplexDevLoopV0");
      expect(body).toContain("ownerContinuousVoiceV0");
      expect(body).toContain("realtimeLatencyV0");
      expect(body).toContain("downlinkLagV0");
      expect(body).toContain("liveMicPttBaselineV0");
    });

    it("keeps the low-render toggle and its skip path", () => {
      expect(body).toContain('id="lowRenderToggle"');
      expect(body).toContain("if (lowRenderMode) {");
      expect(body).toContain("function setLowRenderMode(");
    });

    it("keeps the voice + downlink export buttons", () => {
      expect(body).toContain('id="ownerVoiceExportLogBtn"');
      expect(body).toContain('id="ownerVoiceExportLatencyBtn"');
      expect(body).toContain('id="ownerVoiceExportDownlinkBtn"');
      expect(body).toContain('id="pttBaselineExportBtn"');
    });

    it("keeps the Raw Debug JSON viewer default-collapsed (lazy gate relies on it)", () => {
      const sectionStart = body.indexOf('<section id="rawDebugJson"');
      const sectionEnd = body.indexOf("</section>", sectionStart);
      const sectionBody = body.slice(sectionStart, sectionEnd);
      expect(sectionBody).toContain("<details");
      expect(sectionBody).not.toMatch(/<details[^>]*\bopen\b/);
    });
  });

  describe("no raw audio / runtime / schema surface change", () => {
    it("introduces no raw audio / base64 token in the lazy-load wiring", () => {
      expect(body).not.toContain("pcm16Base64 =");
      // the only base64 usage remains the pre-existing mic uplink encode path
      expect(body).not.toContain("debug-console-surface-pcm16Base64");
    });
  });
});
