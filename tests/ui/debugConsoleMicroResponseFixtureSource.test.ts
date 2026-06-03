import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";
const OBSERVER_MODULE_PATH = "public/debug-console-micro-response-trace-observer.js";
const FIXTURE_MODULE_PATH = "public/debug-console-micro-response-summary-fixture-source.js";

function readDebugHtml(): string {
  return readFileSync(DEBUG_HTML_PATH, "utf8");
}

function readSlotModule(): string {
  return readFileSync(SLOT_MODULE_PATH, "utf8");
}

function readObserverModule(): string {
  return readFileSync(OBSERVER_MODULE_PATH, "utf8");
}

function readFixtureModule(): string {
  return readFileSync(FIXTURE_MODULE_PATH, "utf8");
}

type FakeElement = {
  tagName: string;
  children: FakeElement[];
  attributes: Record<string, string>;
  className: string;
  textContent: string;
  hidden: boolean;
  ownerDocument?: FakeDocument;
  appendChild: (child: FakeElement) => FakeElement;
  replaceChildren: (...children: FakeElement[]) => void;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
};

type FakeDocument = {
  getElementById: (id: string) => FakeElement | null;
  createElement: (tagName: string) => FakeElement;
};

function createFakeElement(tagName = "div"): FakeElement {
  const element: FakeElement = {
    tagName: tagName.toUpperCase(),
    children: [],
    attributes: {},
    className: "",
    textContent: "",
    hidden: false,
    appendChild(child: FakeElement) {
      this.children.push(child);
      return child;
    },
    replaceChildren(...children: FakeElement[]) {
      this.children = children;
    },
    setAttribute(name: string, value: string) {
      this.attributes[name] = String(value);
      if (name === "hidden") this.hidden = true;
    },
    removeAttribute(name: string) {
      delete this.attributes[name];
      if (name === "hidden") this.hidden = false;
    },
  };
  return element;
}

function createFakeDocument(container: FakeElement | null): FakeDocument {
  const doc: FakeDocument = {
    getElementById(id: string) {
      return id === "debugConsoleExtensionSlot" ? container : null;
    },
    createElement(tagName: string) {
      const element = createFakeElement(tagName);
      element.ownerDocument = doc;
      return element;
    },
  };
  if (container) container.ownerDocument = doc;
  return doc;
}

function textOf(element: FakeElement | null): string {
  if (!element) return "";
  return [element.textContent, ...element.children.map(textOf)].filter(Boolean).join(" ");
}

function loadStack(container: FakeElement | null = createFakeElement("section")) {
  const document = createFakeDocument(container);
  const sandbox: Record<string, any> = {
    window: { document },
    console: { warn: vi.fn(), error: vi.fn() },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readSlotModule(), sandbox, { filename: SLOT_MODULE_PATH });
  vm.runInContext(readObserverModule(), sandbox, { filename: OBSERVER_MODULE_PATH });
  vm.runInContext(readFixtureModule(), sandbox, { filename: FIXTURE_MODULE_PATH });
  return {
    fixtureApi: sandbox.window.__joiMicroResponseSummaryFixtureSource__,
    observerApi: sandbox.window.__joiMicroResponseTraceObserver__,
    slotApi: sandbox.window.__joiDebugConsoleExtensionSlot__,
    window: sandbox.window,
    container,
    text: () => textOf(container),
  };
}

function issueCodes(result: { issues?: Array<{ code: string }> }) {
  return (result.issues ?? []).map((entry) => entry.code);
}

describe("WP-VOICE-DUPLEX-08U — micro-response fixture summary source", () => {
  it("references the fixture source script after slot and observer scripts", () => {
    const body = readDebugHtml();
    const slotIndex = body.indexOf('<script src="/debug-console-extension-slot.js"></script>');
    const observerIndex = body.indexOf('<script src="/debug-console-micro-response-trace-observer.js"></script>');
    const fixtureIndex = body.indexOf('<script src="/debug-console-micro-response-summary-fixture-source.js"></script>');
    expect(slotIndex).toBeGreaterThan(-1);
    expect(observerIndex).toBeGreaterThan(slotIndex);
    expect(fixtureIndex).toBeGreaterThan(observerIndex);
  });

  it("exposes a fixture-only API and stays inert by default", () => {
    const { fixtureApi, window, text } = loadStack();
    expect(fixtureApi.version).toBe("micro-response-summary-fixture-source-v1");
    expect(fixtureApi).toEqual(expect.objectContaining({
      createMicroResponseDebugSummaryFixtureSource: expect.any(Function),
      loadMicroResponseDebugSummaryFixture: expect.any(Function),
      validateMicroResponseDebugSummarySourcePayload: expect.any(Function),
      getMicroResponseDebugSummaryForObserver: expect.any(Function),
      installMicroResponseDebugSummaryFixture: expect.any(Function),
    }));
    expect(window.__joiDebugConsoleMicroResponseTraceSummary).toBeUndefined();
    expect(text()).toContain("No dry-run trace summary available");
    expect(text()).not.toContain("Fixture data");
  });

  it("creates a redaction-safe dry-run fixture payload", () => {
    const { fixtureApi } = loadStack();
    const payload = fixtureApi.loadMicroResponseDebugSummaryFixture();
    const validation = fixtureApi.validateMicroResponseDebugSummarySourcePayload(payload);

    expect(validation.ok).toBe(true);
    expect(payload).toMatchObject({
      debug_summary_type: "micro_response_trace_metrics_debug_summary",
      source: "fixture",
      source_label: "Fixture data",
      dry_run_only: true,
      fixture_only: true,
      not_live_runtime_data: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
    });
    expect(payload.counters).toMatchObject({
      dry_run_total: 7,
      would_allow_count: 2,
      would_suppress_count: 3,
      would_delay_count: 1,
      blocked_by_gate_count: 1,
      no_candidate_count: 0,
      runtime_effect_count: 0,
      playback_started_count: 0,
      client_event_emitted_count: 0,
    });
  });

  it("installs fixture data only through explicit manual activation and renders observer labels", () => {
    const { fixtureApi, window, text } = loadStack();
    const result = fixtureApi.installMicroResponseDebugSummaryFixture();

    expect(result).toEqual(expect.objectContaining({
      ok: true,
      source: "fixture",
      installed: true,
      observer_refreshed: true,
    }));
    expect(window.__joiDebugConsoleMicroResponseTraceSummary).toEqual(result.payload);
    expect(text()).toContain("Fixture data");
    expect(text()).toContain("Dry-run only");
    expect(text()).toContain("No audio playback");
    expect(text()).toContain("Observer only");
    expect(text()).toContain("Not live runtime data");
    expect(text()).toContain("Runtime effect: false");
    expect(text()).toContain("Client event emitted: false");
    expect(text()).toContain("Total dry-runs");
    expect(text()).toContain("Would allow");
    expect(text()).toContain("Would suppress");
    expect(text()).toContain("user_speaking_suppressed x 2");
    expect(text()).toContain("presence x 2");
  });

  it("can expose a validated payload through a fixture source object", () => {
    const { fixtureApi } = loadStack();
    const source = fixtureApi.createMicroResponseDebugSummaryFixtureSource({
      counters: { dry_run_total: 3, would_allow_count: 1 },
      trace_count: 3,
      selected_category_breakdown: { acknowledgement: 1, pause: 2 },
    });
    const result = fixtureApi.getMicroResponseDebugSummaryForObserver(source);

    expect(source.source_type).toBe("micro_response_debug_summary_fixture_source");
    expect(result.ok).toBe(true);
    expect(result.payload.trace_count).toBe(3);
    expect(result.payload.counters.dry_run_total).toBe(3);
    expect(result.payload.selected_category_breakdown.pause).toBe(2);
  });

  it("rejects forbidden raw transcript fields and does not install them", () => {
    const { fixtureApi, window } = loadStack();
    const payload = fixtureApi.loadMicroResponseDebugSummaryFixture({
      raw_transcript: "private transcript",
      nested: { transcript: "another private transcript", user_text: "private user text" },
    });
    const validation = fixtureApi.validateMicroResponseDebugSummarySourcePayload(payload);
    const install = fixtureApi.installMicroResponseDebugSummaryFixture(payload);

    expect(validation.ok).toBe(false);
    expect(issueCodes(validation)).toContain("forbidden_payload_key");
    expect(install.ok).toBe(false);
    expect(install.reason).toBe("invalid_fixture_payload");
    expect(window.__joiDebugConsoleMicroResponseTraceSummary).toBeUndefined();
  });

  it("rejects forbidden audio payload fields", () => {
    const { fixtureApi } = loadStack();
    const payload = fixtureApi.loadMicroResponseDebugSummaryFixture({
      audio_base64: "AAECAwQ=",
      nested: { raw_audio: "bytes", audio_bytes: "bytes" },
    });
    const validation = fixtureApi.validateMicroResponseDebugSummarySourcePayload(payload);

    expect(validation.ok).toBe(false);
    expect(issueCodes(validation)).toContain("forbidden_payload_key");
  });

  it("rejects OPC-local paths without exposing the path in rendered text", () => {
    const { fixtureApi, observerApi, text } = loadStack();
    const unsafePath = ["/data", "joi-voice-lab", "assets", "example.wav"].join("/");
    const payload = fixtureApi.loadMicroResponseDebugSummaryFixture({
      nested: { local_audio_path: unsafePath },
      redaction_status: unsafePath,
    });
    const validation = fixtureApi.validateMicroResponseDebugSummarySourcePayload(payload);
    const observerValidation = observerApi.validateMicroResponseTraceObserverPayload(payload);
    observerApi.refreshMicroResponseTraceObserver(payload);

    expect(validation.ok).toBe(false);
    expect(observerValidation.ok).toBe(false);
    expect(issueCodes(validation)).toContain("forbidden_payload_key");
    expect(issueCodes(validation)).toContain("forbidden_opc_local_path");
    expect(text()).not.toContain(unsafePath);
    expect(text()).toContain("forbidden_opc_local_path");
  });

  it("rejects runtime, playback, and client-event side effects", () => {
    const { fixtureApi } = loadStack();
    const payload = fixtureApi.loadMicroResponseDebugSummaryFixture({
      runtime_effect: true,
      playback_started: true,
      client_event_emitted: true,
      counters: {
        runtime_effect_count: 1,
        playback_started_count: 1,
        client_event_emitted_count: 1,
      },
    });
    const validation = fixtureApi.validateMicroResponseDebugSummarySourcePayload(payload);

    expect(validation.ok).toBe(false);
    expect(issueCodes(validation)).toContain("side_effect_flag_not_false");
    expect(issueCodes(validation)).toContain("forbidden_truthy_side_effect_flag");
    expect(issueCodes(validation)).toContain("side_effect_counter_nonzero");
  });

  it("does not render forbidden playback-implying wording after fixture install", () => {
    const { fixtureApi, text } = loadStack();
    fixtureApi.installMicroResponseDebugSummaryFixture();
    for (const phrase of [
      "Played",
      "Spoken",
      "Sent to client",
      "User heard this",
      "Triggered audio",
      "Live runtime",
      "Playback started",
    ]) {
      expect(text()).not.toContain(phrase);
    }
  });

  it("does not add network, audio element, endpoint, OPC, provider, or schema behavior", () => {
    const source = readFixtureModule();
    expect(source).not.toMatch(/\bfetch\s*\(/);
    expect(source).not.toContain("XMLHttpRequest");
    expect(source).not.toContain("WebSocket");
    expect(source).not.toContain("ws.send");
    expect(source).not.toContain("new Audio");
    expect(source).not.toMatch(/createElement\(\s*["']audio["']/);
    expect(source).not.toContain("/data/joi-voice-lab/");
    expect(source).not.toContain("/api/");
    expect(source).not.toContain("ServerMessage");
    expect(source).not.toContain("ClientMessage");
    expect(source).not.toContain("CosyVoiceTtsProvider");
  });
});
