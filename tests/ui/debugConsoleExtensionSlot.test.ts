import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";

function readDebugHtml(): string {
  return readFileSync(DEBUG_HTML_PATH, "utf8");
}

function readSlotModule(): string {
  return readFileSync(SLOT_MODULE_PATH, "utf8");
}

type FakeElement = {
  tagName: string;
  children: FakeElement[];
  attributes: Record<string, string>;
  className: string;
  textContent: string;
  ownerDocument?: FakeDocument;
  appendChild: (child: FakeElement) => FakeElement;
  replaceChildren: (...children: FakeElement[]) => void;
  setAttribute: (name: string, value: string) => void;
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
    appendChild(child: FakeElement) {
      this.children.push(child);
      return child;
    },
    replaceChildren(...children: FakeElement[]) {
      this.children = children;
    },
    setAttribute(name: string, value: string) {
      this.attributes[name] = String(value);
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

function loadSlotModule(container: FakeElement | null = createFakeElement("section")) {
  const document = createFakeDocument(container);
  const sandbox: Record<string, unknown> = {
    window: { document },
    console: { warn: vi.fn(), error: vi.fn() },
  };
  (sandbox.window as Record<string, unknown>).window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readSlotModule(), sandbox, { filename: SLOT_MODULE_PATH });
  return {
    api: (sandbox.window as Record<string, unknown>).__joiDebugConsoleExtensionSlot__ as any,
    container,
    document,
  };
}

describe("WP-DEBUG-CONSOLE-EXTENSION-SLOT-IMPLEMENT — inert mount surface", () => {
  it("references the local extension slot script and exposes a hidden mount container in debug.html", () => {
    const body = readDebugHtml();
    expect(body).toContain('id="debugConsoleExtensionSlot"');
    expect(body).toContain("data-debug-console-extension-slot");
    expect(body).toContain("hidden aria-label=\"Debug Console extension slot\"");
    expect(body).toContain('<script src="/debug-console-extension-slot.js"></script>');
  });

  it("provides the minimal read-only extension slot API without network or endpoint literals", () => {
    const moduleBody = readSlotModule();
    const { api } = loadSlotModule();
    expect(api.version).toBe("debug-console-extension-slot-v1");
    expect(api).toEqual(expect.objectContaining({
      createDebugConsoleExtensionSlot: expect.any(Function),
      registerDebugConsoleExtension: expect.any(Function),
      renderDebugConsoleExtensions: expect.any(Function),
      validateDebugConsoleExtensionPayload: expect.any(Function),
    }));
    expect(moduleBody).not.toMatch(/\bfetch\s*\(/);
    expect(moduleBody).not.toContain("XMLHttpRequest");
    expect(moduleBody).not.toContain("WebSocket");
    expect(moduleBody).not.toContain("ws.send");
    expect(moduleBody).not.toContain("/api/");
    expect(moduleBody).not.toContain("/audio/");
    expect(moduleBody).not.toContain("roadshow_signal");
  });

  it("safely no-ops when the mount container is missing", () => {
    const { api } = loadSlotModule(null);
    const slot = api.createDebugConsoleExtensionSlot({ container: null });
    const result = api.renderDebugConsoleExtensions(slot, { dry_run_only: true });
    expect(result).toEqual(expect.objectContaining({
      ok: true,
      reason: "missing_container_noop",
      rendered: 0,
      skipped: true,
    }));
  });

  it("rejects duplicate stable extension ids", () => {
    const { api } = loadSlotModule();
    const slot = api.createDebugConsoleExtensionSlot({ container: createFakeElement("section") });
    const extension = { id: "trace_probe", label: "Trace probe" };
    expect(api.registerDebugConsoleExtension(slot, extension)).toEqual(expect.objectContaining({
      ok: true,
      id: "trace_probe",
    }));
    expect(api.registerDebugConsoleExtension(slot, extension)).toEqual(expect.objectContaining({
      ok: false,
      reason: "duplicate_extension_id",
      id: "trace_probe",
    }));
    expect(slot.listExtensions()).toHaveLength(1);
  });

  it("renders a registered extension into an isolated child container", () => {
    const container = createFakeElement("section");
    const { api } = loadSlotModule(container);
    const slot = api.createDebugConsoleExtensionSlot({ container });
    const registered = api.registerDebugConsoleExtension(slot, {
      id: "trace_probe",
      label: "Trace probe",
      render(mount: FakeElement, context: any) {
        expect(context.metadata.id).toBe("trace_probe");
        mount.textContent = "rendered in isolated mount";
      },
    });
    expect(registered.ok).toBe(true);
    const result = api.renderDebugConsoleExtensions(slot, {
      dry_run_only: true,
      runtime_effect: false,
      client_event_emitted: false,
      playback_started: false,
    });
    expect(result).toEqual(expect.objectContaining({ ok: true, rendered: 1 }));
    expect(container.children).toHaveLength(1);
    expect(container.children[0].attributes["data-debug-console-extension-id"]).toBe("trace_probe");
    expect(container.children[0].textContent).toBe("rendered in isolated mount");
  });

  it("rejects payloads that imply playback, client events, runtime effect, audio, raw transcript, or OPC-local paths", () => {
    const { api } = loadSlotModule();
    const validation = api.validateDebugConsoleExtensionPayload({
      status: "Played and heard by user",
      playback_started: true,
      client_event_emitted: true,
      runtime_effect: true,
      nested: {
        raw_transcript: "private speech",
        audio_bytes: "AA==",
        opc_path: "/data/joi-voice-lab/assets/example.wav",
      },
    });
    expect(validation.ok).toBe(false);
    const reasons = validation.issues.map((entry: { reason: string }) => entry.reason);
    expect(reasons).toContain("forbidden_runtime_effect_wording");
    expect(reasons).toContain("forbidden_truthy_side_effect_flag");
    expect(reasons).toContain("forbidden_payload_key");
    expect(reasons).toContain("forbidden_opc_local_path");
  });

  it("does not add a new endpoint, WebSocket schema discriminant, client event, or roadshow signal", () => {
    const body = readDebugHtml();
    const moduleBody = readSlotModule();
    const literalFetchCalls = body.match(/fetch\(\s*["'][^"')]+["']/g) ?? [];
    const allowed = [
      "/api/runs",
      "/api/run-report",
      "/api/dev/roadshow/latest",
      "/api/dev/roadshow/history",
      "/api/dev/mtrs/validate-record",
      "/api/dev/mtrs/write-record",
      "/audio/",
    ];
    for (const call of literalFetchCalls) {
      expect(allowed.some((prefix) => call.includes(prefix)), call).toBe(true);
    }
    expect(moduleBody).not.toMatch(/\bfetch\s*\(/);
    expect(`${body}\n${moduleBody}`).not.toContain('"roadshow_signal"');
    expect(`${body}\n${moduleBody}`).not.toContain('"roadshow_signal_v1"');
    expect(moduleBody).not.toContain("ClientMessage");
    expect(moduleBody).not.toContain("ServerMessage");
  });
});
