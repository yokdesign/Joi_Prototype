import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";
const REVIEW_MODULE_PATH = "public/debug-console-micro-response-batch02-audition-review.js";

const ROUTE_PREFIX = "/audio/tts-audio/micro_response_dev/";

const EXPECTED_ASSET_IDS = [
  "MRX-THK-003",
  "MRX-THK-004",
  "MRX-THK-005",
  "MRX-TRN-003",
  "MRX-TRN-004",
  "MRX-TRN-005",
  "MRX-BND-003",
  "MRX-BND-004",
  "MRX-BND-005",
  "MRX-RPR-003",
  "MRX-RPR-004",
  "MRX-RPR-005",
  "MRX-EMO-004",
  "MRX-PRE-004",
  "MRX-CON-004",
  "MRX-REA-004",
  "MRX-ACK-004",
];

type FakeElement = {
  tagName: string;
  children: FakeElement[];
  attributes: Record<string, string>;
  className: string;
  textContent: string;
  value: string;
  checked: boolean;
  hidden: boolean;
  ownerDocument?: FakeDocument;
  play: ReturnType<typeof vi.fn>;
  appendChild: (child: FakeElement) => FakeElement;
  replaceChildren: (...children: FakeElement[]) => void;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
  addEventListener: (name: string, handler: () => void) => void;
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
    value: "",
    checked: false,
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
    addEventListener() {
      /* dev-only listeners are not exercised in this harness */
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

function findByTag(element: FakeElement | null, tagName: string): FakeElement[] {
  if (!element) return [];
  const normalized = tagName.toUpperCase();
  return [
    ...(element.tagName === normalized ? [element] : []),
    ...element.children.flatMap((child) => findByTag(child, tagName)),
  ];
}

function textOf(element: FakeElement | null): string {
  if (!element) return "";
  return [element.textContent, ...element.children.map(textOf)].filter(Boolean).join(" ");
}

function createFakeStorage() {
  const store: Record<string, string> = {};
  return {
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = String(value);
    },
    removeItem: (key: string) => {
      delete store[key];
    },
  };
}

function load(container: FakeElement | null = createFakeElement("section")) {
  const document = createFakeDocument(container);
  const sandbox: Record<string, any> = {
    window: { document, localStorage: createFakeStorage(), Date, navigator: {} },
    console: { warn: vi.fn(), error: vi.fn() },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(SLOT_MODULE_PATH, "utf8"), sandbox, { filename: SLOT_MODULE_PATH });
  vm.runInContext(readFileSync(REVIEW_MODULE_PATH, "utf8"), sandbox, { filename: REVIEW_MODULE_PATH });
  return {
    api: sandbox.window.__joiMicroResponseBatch02AuditionReview__,
    window: sandbox.window,
    document,
    container,
  };
}

describe("WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-REVIEW-UI", () => {
  it("references the batch02 audition review script after the manual review observer in debug.html", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    const manualIndex = body.indexOf('<script src="/debug-console-micro-response-manual-review-observer.js"></script>');
    const reviewIndex = body.indexOf('<script src="/debug-console-micro-response-batch02-audition-review.js"></script>');
    expect(manualIndex).toBeGreaterThan(-1);
    expect(reviewIndex).toBeGreaterThan(manualIndex);
  });

  it("exposes a stable api and lists exactly the 17 batch 02 assets with safe URLs", () => {
    const { api } = load();
    expect(api.version).toBe("micro-response-batch02-audition-review-v1");
    const assets = api.listAssets();
    expect(assets).toHaveLength(17);
    expect(assets.map((a: any) => a.assetId)).toEqual(EXPECTED_ASSET_IDS);
    assets.forEach((asset: any) => {
      expect(asset.candidateId).toBe(asset.assetId);
      expect(asset.plannedAssetId).toBe(asset.assetId);
      expect(asset.playbackUrl).toBe(`${ROUTE_PREFIX}${asset.assetId}.wav`);
      expect(asset.urlSafe).toBe(true);
      expect(asset.urlIssues).toHaveLength(0);
      expect(typeof asset.text).toBe("string");
      expect(asset.text.length).toBeGreaterThan(0);
    });
  });

  it("rejects unsafe, traversal, protocol, absolute, and lab playback URLs", () => {
    const { api } = load();
    const unsafe = [
      `${ROUTE_PREFIX}../secret.wav`,
      `${ROUTE_PREFIX}%2e%2e/secret.wav`,
      `${ROUTE_PREFIX}micro%2fsecret.wav`,
      "https://example.invalid/micro.wav",
      "file:///tmp/micro.wav",
      "C:\\tmp\\micro.wav",
      "/data/joi-voice-lab/secret.wav",
      "data:audio/wav;base64,AAAA",
      "",
    ];
    unsafe.forEach((url) => {
      expect(api.validatePlaybackUrl(url).length).toBeGreaterThan(0);
    });
    expect(api.validatePlaybackUrl(`${ROUTE_PREFIX}MRX-ACK-004.wav`)).toHaveLength(0);
  });

  it("builds an export payload defaulting all verdicts to pending", () => {
    const { api } = load();
    const payload = api.buildExportPayload({}, 1780000000000);
    expect(payload.wp).toBe("WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-REVIEW-UI");
    expect(payload.count).toBe(17);
    expect(payload.exported_at_ms).toBe(1780000000000);
    expect(payload.counts.pending).toBe(17);
    expect(payload.assets).toHaveLength(17);
    payload.assets.forEach((entry: any) => {
      expect(entry.verdict).toBe("pending");
      expect(entry.tags).toEqual([]);
      expect(entry.note).toBe("");
      expect("asset_id" in entry).toBe(true);
    });
  });

  it("normalizes verdicts, tags, and notes in the export payload", () => {
    const { api } = load();
    const payload = api.buildExportPayload(
      {
        "MRX-ACK-004": { verdict: "pass", tags: ["too_flat", "bogus", "too_flat"], note: "warmer please" },
        "MRX-THK-003": { verdict: "not-a-state", tags: "nope", note: 42 },
        "MRX-CON-004": { verdict: "reroll", tags: ["needs_shorter"], note: "shorter" },
      },
      null,
    );
    const byId = Object.fromEntries(payload.assets.map((a: any) => [a.asset_id, a]));
    expect(byId["MRX-ACK-004"].verdict).toBe("pass");
    expect(byId["MRX-ACK-004"].tags).toEqual(["too_flat"]);
    expect(byId["MRX-ACK-004"].note).toBe("warmer please");
    expect(byId["MRX-THK-003"].verdict).toBe("pending");
    expect(byId["MRX-THK-003"].tags).toEqual([]);
    expect(byId["MRX-THK-003"].note).toBe("");
    expect(byId["MRX-CON-004"].verdict).toBe("reroll");
    expect(payload.counts.pass).toBe(1);
    expect(payload.counts.reroll).toBe(1);
    expect(payload.counts.pending).toBe(15);
  });

  it("renders 17 manual audio controls with preload=none and never autoplays or calls play()", () => {
    const { api, container } = load();
    const result = api.renderBatch02AuditionReview(container);
    expect(result.ok).toBe(true);
    expect(result.asset_count).toBe(17);

    const audios = findByTag(container, "audio");
    expect(audios).toHaveLength(17);
    audios.forEach((audio) => {
      expect(audio.attributes.preload).toBe("none");
      expect(audio.attributes.controls).toBe("controls");
      expect(audio.attributes.autoplay).toBeUndefined();
      expect(audio.attributes.loop).toBeUndefined();
      expect(audio.attributes.src.indexOf(ROUTE_PREFIX)).toBe(0);
      expect(audio.play).not.toHaveBeenCalled();
    });

    const selects = findByTag(container, "select");
    expect(selects).toHaveLength(17);
    const checkboxes = findByTag(container, "input");
    expect(checkboxes).toHaveLength(17 * 6);
    const textareas = findByTag(container, "textarea");
    expect(textareas.length).toBeGreaterThanOrEqual(18);

    const text = textOf(container);
    expect(text).toContain("Batch 02 micro-response audition review");
    expect(text).toContain("No runtime playback");
    expect(text).toContain("No autoplay");
  });

  it("registers through the extension slot exactly once", () => {
    const { window } = load();
    const slot = window.__joiDebugConsoleExtensionSlot__;
    const ids = slot.defaultSlot.listExtensions().map((e: any) => e.id);
    expect(ids).toContain("micro_response_batch02_audition_review");
    expect(ids.filter((id: string) => id === "micro_response_batch02_audition_review")).toHaveLength(1);
  });
});
