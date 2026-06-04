import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";
const OBSERVER_MODULE_PATH = "public/debug-console-micro-response-trace-observer.js";
const FIXTURE_MODULE_PATH = "public/debug-console-micro-response-summary-fixture-source.js";
const RUNTIME_SOURCE_MODULE_PATH = "public/debug-console-micro-response-runtime-summary-source.js";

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

function readRuntimeSourceModule(): string {
  return readFileSync(RUNTIME_SOURCE_MODULE_PATH, "utf8");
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
  vm.runInContext(readRuntimeSourceModule(), sandbox, { filename: RUNTIME_SOURCE_MODULE_PATH });
  return {
    runtimeApi: sandbox.window.__joiMicroResponseRuntimeSummarySource__,
    fixtureApi: sandbox.window.__joiMicroResponseSummaryFixtureSource__,
    observerApi: sandbox.window.__joiMicroResponseTraceObserver__,
    slotApi: sandbox.window.__joiDebugConsoleExtensionSlot__,
    window: sandbox.window,
    container,
    text: () => textOf(container),
  };
}

function validRuntimeExport(overrides: Record<string, unknown> = {}) {
  return {
    summary_version: "micro-response-runtime-trace-summary-export-v1",
    export_type: "micro_response_runtime_trace_summary_export",
    debug_summary_type: "micro_response_trace_metrics_debug_summary",
    source: "runtime_export",
    source_label: "Runtime export",
    dry_run_only: true,
    no_audio_playback: true,
    observer_safe: true,
    runtime_effect: false,
    playback_started: false,
    client_event_emitted: false,
    trace_count: 5,
    updated_at: "2026-06-04T00:00:00.000Z",
    redaction_status: "runtime_export_summary_only",
    validation: { ok: true, error_count: 0, warning_count: 0 },
    counters: {
      dry_run_total: 5,
      would_allow_count: 1,
      would_suppress_count: 2,
      would_delay_count: 1,
      blocked_by_gate_count: 1,
      no_candidate_count: 0,
      suppress_by_user_speaking_count: 2,
      suppress_by_main_voice_active_count: 1,
      suppress_by_self_echo_risk_count: 1,
      suppress_by_vad_risk_count: 0,
      caution_asset_suppressed_count: 1,
      trace_validation_error_count: 0,
      provider_no_candidate_count: 0,
      mixer_suppressed_count: 2,
      no_self_trigger_suppressed_count: 1,
      runtime_effect_count: 0,
      playback_started_count: 0,
      client_event_emitted_count: 0,
    },
    final_action_breakdown: {
      would_allow: 1,
      would_suppress: 2,
      would_delay: 1,
      blocked_by_gate: 1,
    },
    reason_breakdown: {
      dry_run_allowed: 1,
      user_speaking_suppressed: 2,
      main_voice_active_delayed: 1,
      caution_asset_suppressed: 1,
    },
    suppression_reason_breakdown: {
      user_speaking_suppressed: 2,
      main_voice_active_delayed: 1,
      self_echo_risk_suppressed: 1,
    },
    selected_category_breakdown: {
      acknowledgement: 2,
      presence: 1,
    },
    selected_asset_id_breakdown: {
      "08c_r2_ack_zh_soft_001.wav": 1,
      "08c_r2_presence_zh_soft_003.wav": 1,
    },
    telemetry_label_breakdown: {
      internal_evidence_only: 5,
      "runtime_effect:false": 5,
    },
    note: "dry_run_runtime_export_only_no_runtime_or_client_event",
    ...overrides,
  };
}

function issueCodes(result: { issues?: Array<{ code: string }> }) {
  return (result.issues ?? []).map((entry) => entry.code);
}

describe("WP-VOICE-DUPLEX-08Y — micro-response runtime summary source", () => {
  it("references the runtime summary source script after slot, observer, and fixture scripts", () => {
    const body = readDebugHtml();
    const slotIndex = body.indexOf('<script src="/debug-console-extension-slot.js"></script>');
    const observerIndex = body.indexOf('<script src="/debug-console-micro-response-trace-observer.js"></script>');
    const fixtureIndex = body.indexOf('<script src="/debug-console-micro-response-summary-fixture-source.js"></script>');
    const runtimeIndex = body.indexOf('<script src="/debug-console-micro-response-runtime-summary-source.js"></script>');
    expect(slotIndex).toBeGreaterThan(-1);
    expect(observerIndex).toBeGreaterThan(slotIndex);
    expect(fixtureIndex).toBeGreaterThan(observerIndex);
    expect(runtimeIndex).toBeGreaterThan(fixtureIndex);
  });

  it("exposes a dev-only manual API and stays inert by default", () => {
    const { runtimeApi, window, text } = loadStack();
    expect(runtimeApi.version).toBe("micro-response-runtime-summary-source-v1");
    expect(runtimeApi).toEqual(expect.objectContaining({
      installMicroResponseRuntimeSummaryExport: expect.any(Function),
      validateMicroResponseRuntimeSummaryExportPayload: expect.any(Function),
      normalizeMicroResponseRuntimeSummaryExportPayload: expect.any(Function),
      clearMicroResponseRuntimeSummaryExport: expect.any(Function),
      getMicroResponseRuntimeSummaryExportStatus: expect.any(Function),
    }));
    expect(runtimeApi.getMicroResponseRuntimeSummaryExportStatus()).toEqual(expect.objectContaining({
      installed: false,
      inert_by_default: true,
      explicit_manual_activation_only: true,
    }));
    expect(window.__joiDebugConsoleMicroResponseTraceSummary).toBeUndefined();
    expect(text()).toContain("No dry-run trace summary available");
    expect(text()).not.toContain("Runtime export");
  });

  it("accepts and normalizes a valid source=runtime_export payload", () => {
    const { runtimeApi } = loadStack();
    const normalized = runtimeApi.normalizeMicroResponseRuntimeSummaryExportPayload(validRuntimeExport());
    expect(normalized.ok).toBe(true);
    expect(normalized.payload).toMatchObject({
      source: "runtime_export",
      source_label: "Runtime export",
      dry_run_only: true,
      no_audio_playback: true,
      observer_safe: true,
      observer_only: true,
      runtime_effect: false,
      playback_started: false,
      client_event_emitted: false,
      dry_run_total: 5,
      would_allow_count: 1,
      runtime_effect_count: 0,
      playback_started_count: 0,
      client_event_emitted_count: 0,
    });
    expect(normalized.payload.display_labels).toContain("Runtime export");
    expect(normalized.payload.display_labels).toContain("Not a playback event");
  });

  it("installs runtime_export only through explicit manual activation and renders observer labels", () => {
    const { runtimeApi, window, text } = loadStack();
    const result = runtimeApi.installMicroResponseRuntimeSummaryExport(validRuntimeExport());
    expect(result).toEqual(expect.objectContaining({
      ok: true,
      source: "runtime_export",
      installed: true,
      explicit_manual_activation: true,
      observer_refreshed: true,
    }));
    expect(window.__joiDebugConsoleMicroResponseTraceSummary).toEqual(result.payload);
    expect(runtimeApi.getMicroResponseRuntimeSummaryExportStatus()).toEqual(expect.objectContaining({ installed: true }));
    expect(text()).toContain("Runtime export");
    expect(text()).toContain("Dry-run only");
    expect(text()).toContain("No audio playback");
    expect(text()).toContain("Runtime effect: false");
    expect(text()).toContain("Client event emitted: false");
    expect(text()).toContain("Observer only");
    expect(text()).toContain("Not a playback event");
    expect(text()).toContain("user_speaking_suppressed x 2");
    expect(text()).toContain("acknowledgement x 2");
  });

  it("does not clear fixture data when runtime clear is called against a fixture payload", () => {
    const { runtimeApi, fixtureApi, window } = loadStack();
    const fixture = fixtureApi.installMicroResponseDebugSummaryFixture();
    const cleared = runtimeApi.clearMicroResponseRuntimeSummaryExport();
    expect(fixture.ok).toBe(true);
    expect(cleared.ok).toBe(true);
    expect(cleared.cleared).toBe(false);
    expect(window.__joiDebugConsoleMicroResponseTraceSummary.source).toBe("fixture");
  });

  it("rejects missing source and fixture source passed to runtime adapter", () => {
    const { runtimeApi } = loadStack();
    const missingSource = runtimeApi.validateMicroResponseRuntimeSummaryExportPayload((({ source: _source, ...payload }) => payload)(validRuntimeExport()));
    const fixtureSource = runtimeApi.validateMicroResponseRuntimeSummaryExportPayload({ ...validRuntimeExport(), source: "fixture" });
    expect(missingSource.ok).toBe(false);
    expect(fixtureSource.ok).toBe(false);
    expect(issueCodes(missingSource)).toContain("source_missing");
    expect(issueCodes(fixtureSource)).toContain("source_is_fixture");
  });

  it("rejects runtime, playback, client-event flags and non-zero side-effect counters", () => {
    const { runtimeApi, window } = loadStack();
    for (const payload of [
      validRuntimeExport({ runtime_effect: true }),
      validRuntimeExport({ playback_started: true }),
      validRuntimeExport({ client_event_emitted: true }),
      validRuntimeExport({ counters: { ...validRuntimeExport().counters, runtime_effect_count: 1 } }),
      validRuntimeExport({ counters: { ...validRuntimeExport().counters, playback_started_count: 1 } }),
      validRuntimeExport({ counters: { ...validRuntimeExport().counters, client_event_emitted_count: 1 } }),
    ]) {
      const validation = runtimeApi.validateMicroResponseRuntimeSummaryExportPayload(payload);
      const install = runtimeApi.installMicroResponseRuntimeSummaryExport(payload);
      expect(validation.ok).toBe(false);
      expect(install.ok).toBe(false);
    }
    expect(window.__joiDebugConsoleMicroResponseTraceSummary).toBeUndefined();
  });

  it("rejects raw transcript fields without exposing their values", () => {
    const { runtimeApi, text } = loadStack();
    const payload = validRuntimeExport({
      raw_transcript: "private transcript",
      nested: { transcript: "another private transcript", user_text: "private user text" },
    });
    const install = runtimeApi.installMicroResponseRuntimeSummaryExport(payload);
    expect(install.ok).toBe(false);
    expect(issueCodes(install)).toContain("forbidden_payload_key");
    expect(text()).not.toContain("private transcript");
    expect(text()).not.toContain("another private transcript");
  });

  it("rejects audio payload fields, reference audio markers, and local OPC paths", () => {
    const { runtimeApi, observerApi, text } = loadStack();
    const unsafePath = ["/data", "joi-voice-lab", "assets", "micro-response", "unsafe.wav"].join("/");
    const payload = validRuntimeExport({
      audio_base64: "AAECAwQ=",
      prompt_wav: "reference_audio.wav",
      nested: { local_audio_path: unsafePath, raw_audio: "bytes", playback_url: "local" },
    });
    const validation = runtimeApi.validateMicroResponseRuntimeSummaryExportPayload(payload);
    const install = runtimeApi.installMicroResponseRuntimeSummaryExport(payload);
    expect(validation.ok).toBe(false);
    expect(install.ok).toBe(false);
    expect(issueCodes(validation)).toContain("forbidden_payload_key");
    expect(issueCodes(validation)).toContain("forbidden_opc_local_path");
    expect(observerApi.validateMicroResponseTraceObserverPayload(payload).ok).toBe(false);
    expect(text()).not.toContain("AAECAwQ=");
    expect(text()).not.toContain(unsafePath);
  });

  it("observer can render a runtime_export payload through the approved manual source path", () => {
    const { runtimeApi, observerApi, text } = loadStack();
    const install = runtimeApi.installMicroResponseRuntimeSummaryExport(validRuntimeExport());
    const view = observerApi.formatMicroResponseTraceObserverView(install.payload);
    expect(install.ok).toBe(true);
    expect(view.runtime_export).toBe(true);
    expect(view.validation_ok).toBe(true);
    expect(text()).toContain("Runtime export");
    expect(text()).toContain("Dry-run only");
  });

  it("does not render forbidden playback-implying wording", () => {
    const { runtimeApi, text } = loadStack();
    runtimeApi.installMicroResponseRuntimeSummaryExport(validRuntimeExport());
    for (const phrase of [
      "Played",
      "Spoken",
      "Sent to client",
      "User heard this",
      "Triggered audio",
      "Live playback",
      "Playback started",
    ]) {
      expect(text()).not.toContain(phrase);
    }
  });

  it("does not add network, audio element, endpoint, runtime module, provider, schema, OPC, or client event behavior", () => {
    const source = readRuntimeSourceModule();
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
    expect(source).not.toContain("MicroResponseRuntimeTraceSummaryExporter");
    expect(source).not.toContain("src/voice");
  });
});
