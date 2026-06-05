import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";
const TRACE_OBSERVER_MODULE_PATH = "public/debug-console-micro-response-trace-observer.js";
const SNAPSHOT_OBSERVER_MODULE_PATH = "public/debug-console-micro-response-snapshot-diagnostics-observer.js";

function readDebugHtml(): string {
  return readFileSync(DEBUG_HTML_PATH, "utf8");
}

function readSlotModule(): string {
  return readFileSync(SLOT_MODULE_PATH, "utf8");
}

function readTraceObserverModule(): string {
  return readFileSync(TRACE_OBSERVER_MODULE_PATH, "utf8");
}

function readSnapshotObserverModule(): string {
  return readFileSync(SNAPSHOT_OBSERVER_MODULE_PATH, "utf8");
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

function loadObserver(snapshot?: unknown, container: FakeElement | null = createFakeElement("section")) {
  const document = createFakeDocument(container);
  const sandbox: Record<string, any> = {
    window: { document },
    console: { warn: vi.fn(), error: vi.fn() },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readSlotModule(), sandbox, { filename: SLOT_MODULE_PATH });
  vm.runInContext(readTraceObserverModule(), sandbox, { filename: TRACE_OBSERVER_MODULE_PATH });
  vm.runInContext(readSnapshotObserverModule(), sandbox, { filename: SNAPSHOT_OBSERVER_MODULE_PATH });
  if (typeof snapshot !== "undefined") {
    sandbox.window.__joiMicroResponseSnapshotDiagnosticsObserver__.refreshMicroResponseSnapshotDiagnosticsObserver(snapshot);
  }
  return {
    api: sandbox.window.__joiMicroResponseSnapshotDiagnosticsObserver__,
    slotApi: sandbox.window.__joiDebugConsoleExtensionSlot__,
    window: sandbox.window,
    container,
    text: () => textOf(container),
  };
}

function debugSnapshot(summary: unknown, diagnosticsExists = true) {
  return {
    type: "debug_snapshot",
    payload: diagnosticsExists
      ? { diagnostics: summary === undefined ? {} : { micro_response_sink_summary: summary } }
      : { session: { id: "09w-session" } },
  };
}

function safeSummary(overrides: Record<string, unknown> = {}) {
  return {
    version: "micro-response-debug-snapshot-sink-summary-source-v1",
    summary_type: "micro_response_debug_snapshot_sink_summary",
    source: "micro_response_runtime_dry_run_result_sink",
    status: "summary_available",
    available: true,
    observer_gate_env_var: "JOI_MICRO_RESPONSE_DEBUG_TRACE_OBSERVER_ENABLED",
    observer_gate_enabled: true,
    dry_run_only: true,
    observer_safe: true,
    summary_only: true,
    raw_records_exposed: false,
    non_client_visible: true,
    non_session_payload: true,
    no_audio_playback: true,
    no_provider_call: true,
    no_network_request: true,
    no_file_io: true,
    scheduler_called: false,
    coordinator_called: false,
    live_hook_called: false,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    debug_snapshot_attached: false,
    sink_enabled: true,
    record_count: 2,
    max_records: 64,
    latest_status: "dry_run_executed",
    status_breakdown: { dry_run_executed: 2 },
    final_action_breakdown: { would_allow: 1, would_suppress: 1 },
    validation_error_count: 0,
    redaction: {
      redacted: true,
      strategy: "summary_allowlist_only",
      raw_records_omitted: true,
      transcript_omitted: true,
      audio_omitted: true,
      path_omitted: true,
      client_server_payload_omitted: true,
      session_payload_omitted: true,
    },
    ...overrides,
  };
}

describe("WP-VOICE-DUPLEX-09W — micro-response debug snapshot diagnostics observer", () => {
  it("references the snapshot diagnostics observer script and refresh hook in debug.html", () => {
    const body = readDebugHtml();
    const runtimeIndex = body.indexOf('<script src="/debug-console-micro-response-runtime-summary-source.js"></script>');
    const snapshotIndex = body.indexOf('<script src="/debug-console-micro-response-snapshot-diagnostics-observer.js"></script>');
    expect(runtimeIndex).toBeGreaterThan(-1);
    expect(snapshotIndex).toBeGreaterThan(runtimeIndex);
    expect(body).toContain("refreshMicroResponseSnapshotDiagnosticsObserver(snapshotMessage)");
  });

  it("registers through the extension slot and renders an absent safe state by default", () => {
    const { api, slotApi, container, text } = loadObserver();
    expect(api.version).toBe("micro-response-snapshot-diagnostics-observer-v1");
    expect(slotApi.defaultSlot.listExtensions()).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "micro_response_snapshot_diagnostics_observer" }),
    ]));
    expect(container?.hidden).toBe(false);
    expect(text()).toContain("Micro-response dry-run");
    expect(text()).toContain("No micro-response dry-run summary available for this snapshot");
    expect(text()).toContain("Dry-run only");
    expect(text()).toContain("No audio playback");
    expect(text()).toContain("Observer only");
  });

  it("renders absent state when diagnostics or the summary key is missing", () => {
    expect(loadObserver(debugSnapshot(undefined, false)).text()).toContain("No micro-response dry-run summary available");
    expect(loadObserver(debugSnapshot(undefined)).text()).toContain("No micro-response dry-run summary available");
  });

  it("renders disabled, sink absent, and empty states without throwing", () => {
    expect(loadObserver(debugSnapshot(safeSummary({
      status: "observer_disabled",
      available: false,
      observer_gate_enabled: false,
      sink_enabled: null,
      record_count: 0,
      latest_status: null,
      status_breakdown: {},
      final_action_breakdown: {},
    }))).text()).toContain("disabled");

    expect(loadObserver(debugSnapshot(safeSummary({
      status: "sink_absent",
      available: false,
      sink_enabled: null,
      record_count: 0,
      latest_status: null,
      status_breakdown: {},
      final_action_breakdown: {},
    }))).text()).toContain("sink absent");

    expect(loadObserver(debugSnapshot(safeSummary({
      record_count: 0,
      latest_status: null,
      status_breakdown: {},
      final_action_breakdown: {},
    }))).text()).toContain("empty");
  });

  it("renders only safe count/status/breakdown fields for an available summary", () => {
    const text = loadObserver(debugSnapshot(safeSummary())).text();
    expect(text).toContain("Records available");
    expect(text).toContain("Record count");
    expect(text).toContain("2");
    expect(text).toContain("Latest status");
    expect(text).toContain("dry_run_executed");
    expect(text).toContain("dry_run_executed x 2");
    expect(text).toContain("would_allow x 1");
    expect(text).toContain("Runtime effect: false");
    expect(text).toContain("playback_started=false");
    expect(text).toContain("Client event emitted: false");
    expect(text).toContain("summary_allowlist_only");
  });

  it("rejects unsafe records, ids, transcript, audio, path, client/server, and session payload fields without rendering values", () => {
    const summary = safeSummary({
      records: [{ record_id: "secret-record-09w", transcript: "private transcript 09w" }],
      latest_record_id: "secret-record-09w",
      nested: {
        audio_path: "/data/joi-voice-lab/assets/private.wav",
        client_message: { payload: "client payload 09w" },
        server_message: { payload: "server payload 09w" },
        session_payload: { private: "session payload 09w" },
      },
    });
    const { api, text } = loadObserver(debugSnapshot(summary));
    const validation = api.validateMicroResponseSnapshotDiagnosticsSummary(summary);
    expect(validation.ok).toBe(false);
    expect(text()).toContain("Validation warning");
    for (const forbidden of [
      "secret-record-09w",
      "private transcript 09w",
      "/data/joi-voice-lab/assets/private.wav",
      "client payload 09w",
      "server payload 09w",
      "session payload 09w",
    ]) {
      expect(text()).not.toContain(forbidden);
    }
  });

  it("does not mutate the incoming debug snapshot object", () => {
    const snapshot = debugSnapshot(safeSummary());
    const before = JSON.stringify(snapshot);
    const { api } = loadObserver(snapshot);
    api.refreshMicroResponseSnapshotDiagnosticsObserver(snapshot);
    expect(JSON.stringify(snapshot)).toBe(before);
  });

  it("safely no-ops when the extension container is missing", () => {
    const { api } = loadObserver(debugSnapshot(safeSummary()), null);
    const result = api.refreshMicroResponseSnapshotDiagnosticsObserver(debugSnapshot(safeSummary()));
    expect(result).toEqual(expect.objectContaining({ ok: true, skipped: true }));
  });

  it("does not add endpoint, websocket, playback, runtime hook, provider, roadshow, or schema wording", () => {
    const source = readSnapshotObserverModule();
    expect(source).not.toMatch(/\bfetch\s*\(/);
    expect(source).not.toContain("XMLHttpRequest");
    expect(source).not.toContain("WebSocket");
    expect(source).not.toContain("new Audio");
    expect(source).not.toMatch(/createElement\(\s*["']audio["']/);
    expect(source).not.toContain("/api/");
    expect(source).not.toContain("send(");
    expect(source).not.toContain("scheduleMicroResponse");
    expect(source).not.toContain("coordinator");
    expect(source).not.toContain("live hook");
    expect(source).not.toContain("ClientMessage");
    expect(source).not.toContain("ServerMessage");
    expect(source).not.toContain("SessionRecord");
    expect(source).not.toContain("CosyVoiceTtsProvider");
    expect(source).not.toContain("roadshow_signal");
  });
});
