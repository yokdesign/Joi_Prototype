import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";
const OBSERVER_MODULE_PATH = "public/debug-console-micro-response-trace-observer.js";

function readDebugHtml(): string {
  return readFileSync(DEBUG_HTML_PATH, "utf8");
}

function readSlotModule(): string {
  return readFileSync(SLOT_MODULE_PATH, "utf8");
}

function readObserverModule(): string {
  return readFileSync(OBSERVER_MODULE_PATH, "utf8");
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
  if (container) doc.createElement("noop");
  if (container) container.ownerDocument = doc;
  return doc;
}

function textOf(element: FakeElement | null): string {
  if (!element) return "";
  return [element.textContent, ...element.children.map(textOf)].filter(Boolean).join(" ");
}

function safePayload(overrides: Record<string, unknown> = {}) {
  return {
    debug_summary_type: "micro_response_trace_metrics_debug_summary",
    dry_run_only: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    trace_count: 5,
    counters: {
      dry_run_total: 5,
      would_allow_count: 1,
      would_suppress_count: 2,
      would_delay_count: 1,
      blocked_by_gate_count: 1,
      no_candidate_count: 0,
      runtime_effect_count: 0,
      playback_started_count: 0,
      client_event_emitted_count: 0,
    },
    suppression_reason_breakdown: {
      user_speaking_suppressed: 2,
      main_voice_active_delayed: 1,
    },
    selected_category_breakdown: {
      acknowledgement: 3,
      presence: 2,
    },
    telemetry_label_breakdown: {
      internal_evidence_only: 5,
      "mixer_action:suppress": 2,
    },
    redaction_status: "redaction_safe",
    validation: {
      ok: true,
      error_count: 0,
      warning_count: 0,
    },
    updated_at: "2026-06-03T00:00:00.000Z",
    ...overrides,
  };
}

function loadObserver(payload?: unknown, container: FakeElement | null = createFakeElement("section")) {
  const document = createFakeDocument(container);
  const sandbox: Record<string, any> = {
    window: { document },
    console: { warn: vi.fn(), error: vi.fn() },
  };
  sandbox.window.window = sandbox.window;
  if (typeof payload !== "undefined") {
    sandbox.window.__joiDebugConsoleMicroResponseTraceSummary = payload;
  }
  vm.createContext(sandbox);
  vm.runInContext(readSlotModule(), sandbox, { filename: SLOT_MODULE_PATH });
  vm.runInContext(readObserverModule(), sandbox, { filename: OBSERVER_MODULE_PATH });
  return {
    observerApi: sandbox.window.__joiMicroResponseTraceObserver__,
    slotApi: sandbox.window.__joiDebugConsoleExtensionSlot__,
    container,
    text: textOf(container),
  };
}

describe("WP-VOICE-DUPLEX-08S — Debug Console micro-response trace observer", () => {
  it("references the observer module after the extension slot script in debug.html", () => {
    const body = readDebugHtml();
    const slotIndex = body.indexOf('<script src="/debug-console-extension-slot.js"></script>');
    const observerIndex = body.indexOf('<script src="/debug-console-micro-response-trace-observer.js"></script>');
    expect(slotIndex).toBeGreaterThan(-1);
    expect(observerIndex).toBeGreaterThan(slotIndex);
  });

  it("registers through the extension slot and renders an empty safe observer state", () => {
    const { slotApi, observerApi, container, text } = loadObserver();
    expect(observerApi.version).toBe("micro-response-trace-observer-v1");
    expect(slotApi.defaultSlot.listExtensions()).toEqual([
      expect.objectContaining({ id: "micro_response_trace_observer" }),
    ]);
    expect(container?.hidden).toBe(false);
    expect(text).toContain("Micro-response dry-run observer");
    expect(text).toContain("No dry-run trace summary available");
    expect(text).toContain("Dry-run only");
    expect(text).toContain("No audio playback");
  });

  it("renders a redaction-safe metrics payload", () => {
    const { text } = loadObserver(safePayload());
    expect(text).toContain("Total dry-runs");
    expect(text).toContain("5");
    expect(text).toContain("Would allow");
    expect(text).toContain("Would suppress");
    expect(text).toContain("Would delay");
    expect(text).toContain("Blocked by gate");
    expect(text).toContain("No candidate");
    expect(text).toContain("user_speaking_suppressed x 2");
    expect(text).toContain("acknowledgement x 3");
    expect(text).toContain("Validation: OK");
    expect(text).toContain("Runtime effect: false");
    expect(text).toContain("playback_started=false");
    expect(text).toContain("Client event emitted: false");
  });

  it("redacts forbidden raw transcript fields and surfaces validation warnings", () => {
    const payload = safePayload({
      raw_transcript: "private transcript should never render",
      nested: { transcript: "another private transcript" },
    });
    const { text, observerApi } = loadObserver(payload);
    const validation = observerApi.validateMicroResponseTraceObserverPayload(payload);
    expect(validation.ok).toBe(false);
    expect(text).not.toContain("private transcript should never render");
    expect(text).not.toContain("another private transcript");
    expect(text).toContain("Validation warning");
    expect(text).toContain("forbidden_payload_key");
  });

  it("redacts audio payload fields and OPC-local paths", () => {
    const payload = safePayload({
      audio_base64: "AAECAwQ=",
      nested: {
        local_audio_path: "/data/joi-voice-lab/assets/micro-response/example.wav",
      },
    });
    const { text, observerApi } = loadObserver(payload);
    const validation = observerApi.validateMicroResponseTraceObserverPayload(payload);
    expect(validation.ok).toBe(false);
    expect(text).not.toContain("AAECAwQ=");
    expect(text).not.toContain("/data/joi-voice-lab/");
    expect(text).toContain("forbidden_payload_key");
    expect(text).toContain("forbidden_opc_local_path");
  });

  it("flags runtime/client/playback side-effect claims without throwing", () => {
    const payload = safePayload({
      runtime_effect: true,
      playback_started: true,
      client_event_emitted: true,
      counters: {
        ...safePayload().counters,
        runtime_effect_count: 1,
        playback_started_count: 1,
        client_event_emitted_count: 1,
      },
    });
    const { text, observerApi } = loadObserver(payload);
    const view = observerApi.formatMicroResponseTraceObserverView(payload);
    expect(view.validation_ok).toBe(false);
    expect(text).toContain("Runtime effect: violation");
    expect(text).toContain("playback_started=violation");
    expect(text).toContain("Client event emitted: violation");
    expect(text).toContain("side_effect_counter_nonzero");
    expect(text).toContain("forbidden_truthy_side_effect_flag");
  });

  it("does not render forbidden playback-implying wording", () => {
    const { text } = loadObserver(safePayload());
    for (const phrase of [
      "Played",
      "Spoken",
      "Sent to client",
      "User heard this",
      "Triggered audio",
      "Playback started",
      "Response was played",
    ]) {
      expect(text).not.toContain(phrase);
    }
  });

  it("does not create audio elements, call network APIs, expose OPC paths, or add schema/endpoint wording", () => {
    const source = readObserverModule();
    expect(source).not.toMatch(/\bfetch\s*\(/);
    expect(source).not.toContain("XMLHttpRequest");
    expect(source).not.toContain("WebSocket");
    expect(source).not.toContain("new Audio");
    expect(source).not.toMatch(/createElement\(\s*["']audio["']/);
    expect(source).not.toContain("/data/joi-voice-lab/");
    expect(source).not.toContain("/api/");
    expect(source).not.toContain("ServerMessage");
    expect(source).not.toContain("ClientMessage");
    expect(source).not.toContain("CosyVoiceTtsProvider");
  });
});
