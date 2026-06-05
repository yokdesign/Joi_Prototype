import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";
const MANUAL_REVIEW_MODULE_PATH = "public/debug-console-micro-response-manual-review-observer.js";

function readDebugHtml(): string {
  return readFileSync(DEBUG_HTML_PATH, "utf8");
}

function readSlotModule(): string {
  return readFileSync(SLOT_MODULE_PATH, "utf8");
}

function readManualReviewModule(): string {
  return readFileSync(MANUAL_REVIEW_MODULE_PATH, "utf8");
}

type FakeElement = {
  tagName: string;
  children: FakeElement[];
  attributes: Record<string, string>;
  className: string;
  textContent: string;
  hidden: boolean;
  ownerDocument?: FakeDocument;
  play: ReturnType<typeof vi.fn>;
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
    play: vi.fn(),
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

function findByTag(element: FakeElement | null, tagName: string): FakeElement[] {
  if (!element) return [];
  const normalized = tagName.toUpperCase();
  return [
    ...(element.tagName === normalized ? [element] : []),
    ...element.children.flatMap((child) => findByTag(child, tagName)),
  ];
}

function loadObserver(payload?: unknown, container: FakeElement | null = createFakeElement("section")) {
  const document = createFakeDocument(container);
  const fetch = vi.fn();
  const WebSocket = vi.fn();
  const sandbox: Record<string, any> = {
    window: { document, fetch, WebSocket },
    console: { warn: vi.fn(), error: vi.fn() },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readSlotModule(), sandbox, { filename: SLOT_MODULE_PATH });
  vm.runInContext(readManualReviewModule(), sandbox, { filename: MANUAL_REVIEW_MODULE_PATH });
  if (typeof payload !== "undefined") {
    sandbox.window.__joiMicroResponseManualReviewObserver__.refreshMicroResponseManualReviewObserver(payload);
  }
  return {
    api: sandbox.window.__joiMicroResponseManualReviewObserver__,
    slotApi: sandbox.window.__joiDebugConsoleExtensionSlot__,
    window: sandbox.window,
    fetch,
    WebSocket,
    container,
    text: () => textOf(container),
    audio: () => findByTag(container, "audio"),
  };
}

function safeDescriptor(overrides: Record<string, unknown> = {}) {
  const descriptor = {
    registryId: "micro_ack_zh_soft_001",
    stagedFileName: "micro_ack_zh_soft_001.wav",
    playbackUrl: "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
    routeKind: "existing-tts-audio-transport",
    devOnly: true,
    manualOnly: true,
    clientVisibleAudio: true,
    runtimeTriggered: false,
    playbackStarted: false,
    audioGenerated: false,
    generatedAudio: false,
    bytes: 1234,
    stagedAtMs: 1780677000000,
  };
  return {
    status: "staged",
    reason: "review asset file staged into local dev cache",
    label: "Soft acknowledgement candidate",
    category: "acknowledgement",
    reviewState: "review_authorized",
    registryId: "micro_ack_zh_soft_001",
    staged: true,
    devOnly: true,
    manualOnly: true,
    clientVisibleAudio: true,
    generatedAudio: false,
    runtimeTriggered: false,
    playbackStarted: false,
    safeDescriptor: descriptor,
    ...overrides,
  };
}

function debugSnapshot(descriptor: unknown, diagnosticsExists = true) {
  return {
    type: "debug_snapshot",
    payload: diagnosticsExists
      ? { diagnostics: descriptor === undefined ? {} : { micro_response_manual_review_descriptor: descriptor } }
      : { session: { id: "10g-session" } },
  };
}

describe("WP-VOICE-DUPLEX-10G - micro-response manual review observer", () => {
  it("references the manual review observer script and refresh hook in debug.html", () => {
    const body = readDebugHtml();
    const snapshotIndex = body.indexOf('<script src="/debug-console-micro-response-snapshot-diagnostics-observer.js"></script>');
    const manualIndex = body.indexOf('<script src="/debug-console-micro-response-manual-review-observer.js"></script>');
    expect(snapshotIndex).toBeGreaterThan(-1);
    expect(manualIndex).toBeGreaterThan(snapshotIndex);
    expect(body).toContain("refreshMicroResponseManualReviewObserver(snapshotMessage)");
  });

  it("registers through the extension slot and renders an absent state by default", () => {
    const { api, slotApi, container, text } = loadObserver();
    expect(api.version).toBe("micro-response-manual-review-observer-v1");
    expect(slotApi.defaultSlot.listExtensions()).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "micro_response_manual_review_observer" }),
    ]));
    expect(container?.hidden).toBe(false);
    expect(text()).toContain("Micro-response manual review");
    expect(text()).toContain("No manual review descriptor available");
    expect(text()).toContain("Dev-only");
    expect(text()).toContain("Manual review");
    expect(text()).toContain("No runtime playback");
  });

  it("renders absent, disabled, blocked, and not-staged states without creating audio controls", () => {
    expect(loadObserver(debugSnapshot(undefined, false)).text()).toContain("No manual review descriptor available");
    expect(loadObserver(debugSnapshot(undefined)).text()).toContain("No manual review descriptor available");

    const disabled = loadObserver(debugSnapshot(safeDescriptor({
      status: "disabled",
      staged: false,
      safeDescriptor: null,
    })));
    expect(disabled.text()).toContain("disabled");
    expect(disabled.audio()).toHaveLength(0);

    const blocked = loadObserver(debugSnapshot(safeDescriptor({
      status: "blocked_unsafe_descriptor",
      staged: false,
      safeDescriptor: null,
    })));
    expect(blocked.text()).toContain("blocked");
    expect(blocked.audio()).toHaveLength(0);

    const notStaged = loadObserver(debugSnapshot(safeDescriptor({
      status: "review_candidate",
      staged: false,
      safeDescriptor: {
        ...(safeDescriptor().safeDescriptor as Record<string, unknown>),
        playbackUrl: "/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav",
      },
    })));
    expect(notStaged.text()).toContain("Playback unavailable until staging");
    expect(notStaged.audio()).toHaveLength(0);
  });

  it("renders a manual-review-ready state with a manual audio control only for a safe descriptor", () => {
    const { text, audio } = loadObserver(debugSnapshot(safeDescriptor()));
    const controls = audio();

    expect(text()).toContain("manual review ready");
    expect(text()).toContain("Soft acknowledgement candidate");
    expect(text()).toContain("micro_ack_zh_soft_001");
    expect(text()).toContain("/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav");
    expect(controls).toHaveLength(1);
    expect(controls[0].attributes.src).toBe("/audio/tts-audio/micro_response_dev/micro_ack_zh_soft_001.wav");
    expect(controls[0].attributes.preload).toBe("none");
    expect(controls[0].attributes.controls).toBe("controls");
    expect(controls[0].attributes.autoplay).toBeUndefined();
    expect(controls[0].attributes.loop).toBeUndefined();
    expect(controls[0].play).not.toHaveBeenCalled();
  });

  it("rejects unsafe, traversal, protocol, absolute, and null-like URLs", () => {
    const unsafeUrls = [
      "/audio/tts-audio/micro_response_dev/../secret.wav",
      "/audio/tts-audio/micro_response_dev/%2e%2e/secret.wav",
      "/audio/tts-audio/micro_response_dev/micro%2fsecret.wav",
      "https://example.invalid/micro.wav",
      "file:///tmp/micro.wav",
      "C:\\\\tmp\\\\micro.wav",
      "/data/joi-voice-lab/assets/micro.wav",
      "/audio/tts-audio/micro_response_dev/null%00.wav",
    ];

    for (const playbackUrl of unsafeUrls) {
      const payload = safeDescriptor({
        safeDescriptor: {
          ...(safeDescriptor().safeDescriptor as Record<string, unknown>),
          playbackUrl,
        },
      });
      const { api, text, audio } = loadObserver(debugSnapshot(payload));
      const validation = api.validateMicroResponseManualReviewDescriptor(payload);
      expect(validation.ok, playbackUrl).toBe(false);
      expect(text(), playbackUrl).toContain("blocked");
      expect(audio(), playbackUrl).toHaveLength(0);
    }
  });

  it("does not render raw source/destination paths, transcript, prompt, or client/server/session payload fields", () => {
    const payload = safeDescriptor({
      rawSourcePath: "C:\\\\private\\\\source-secret-10g.wav",
      rawDestinationPath: "C:\\\\private\\\\dest-secret-10g.wav",
      sourcePath: "/data/joi-voice-lab/assets/private-source.wav",
      transcript: "private transcript 10g",
      prompt: "private prompt 10g",
      ClientMessage: "private client message 10g",
      ServerMessage: "private server message 10g",
      SessionRecord: "private session record 10g",
      session: { payload: "private session payload 10g" },
    });
    const { api, text, audio } = loadObserver(debugSnapshot(payload));

    expect(api.validateMicroResponseManualReviewDescriptor(payload).ok).toBe(false);
    expect(text()).toContain("blocked");
    expect(audio()).toHaveLength(0);
    for (const forbidden of [
      "source-secret-10g",
      "dest-secret-10g",
      "/data/joi-voice-lab",
      "private transcript 10g",
      "private prompt 10g",
      "private client message 10g",
      "private server message 10g",
      "private session record 10g",
      "private session payload 10g",
    ]) {
      expect(text()).not.toContain(forbidden);
    }
  });

  it("does not mutate the input payload while formatting or rendering", () => {
    const snapshot = debugSnapshot(safeDescriptor());
    const before = JSON.stringify(snapshot);
    const { api } = loadObserver(snapshot);

    api.formatMicroResponseManualReviewObserverView(snapshot);
    api.refreshMicroResponseManualReviewObserver(snapshot);

    expect(JSON.stringify(snapshot)).toBe(before);
  });

  it("does not create endpoint or WebSocket calls and does not programmatically play audio", () => {
    const { fetch, WebSocket, audio } = loadObserver(debugSnapshot(safeDescriptor()));

    expect(fetch).not.toHaveBeenCalled();
    expect(WebSocket).not.toHaveBeenCalled();
    expect(audio()[0].play).not.toHaveBeenCalled();

    const moduleBody = readManualReviewModule();
    expect(moduleBody).not.toMatch(/\bfetch\s*\(/);
    expect(moduleBody).not.toContain("XMLHttpRequest");
    expect(moduleBody).not.toContain("WebSocket");
    expect(moduleBody).not.toContain("/api/");
    expect(moduleBody).not.toMatch(/\.play\s*\(/);
    expect(moduleBody).not.toContain("autoplay");
    expect(moduleBody).not.toContain("roadshow_signal");
    expect(moduleBody).not.toContain("ClientMessage");
    expect(moduleBody).not.toContain("ServerMessage");
    expect(moduleBody).not.toContain("SessionRecord");
    expect(moduleBody).not.toContain("session.payload");
    expect(moduleBody).not.toContain("CosyVoice");
  });
});
