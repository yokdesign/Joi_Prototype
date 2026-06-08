import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const SLOT_MODULE_PATH = "public/debug-console-extension-slot.js";
const REVIEW_MODULE_PATH = "public/debug-console-micro-response-batch02-reroll-audition-review.js";

const ROUTE_PREFIX = "/audio/tts-audio/micro_response_dev/";

const EXPECTED_ASSET_IDS = ["RR-PRE-004-B_a1", "RR-PRE-004-B_a2", "RR-PRE-004-B_a3"];
const TAG_COUNT = 7;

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
    api: sandbox.window.__joiMicroResponseBatch02RerollAuditionReview__,
    window: sandbox.window,
    document,
    container,
  };
}

describe("WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-AUDITION-AND-VERDICT", () => {
  it("references the reroll audition review script after the batch02 audition review in debug.html", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    const batch02Index = body.indexOf('<script src="/debug-console-micro-response-batch02-audition-review.js"></script>');
    const rerollIndex = body.indexOf('<script src="/debug-console-micro-response-batch02-reroll-audition-review.js"></script>');
    expect(batch02Index).toBeGreaterThan(-1);
    expect(rerollIndex).toBeGreaterThan(batch02Index);
  });

  it("exposes a stable api and lists exactly the 3 reroll attempts with safe URLs", () => {
    const { api } = load();
    expect(api.version).toBe("micro-response-batch02-reroll-audition-review-v1");
    const assets = api.listAssets();
    expect(assets).toHaveLength(3);
    expect(assets.map((a: any) => a.assetId)).toEqual(EXPECTED_ASSET_IDS);
    assets.forEach((asset: any) => {
      expect(asset.candidateId).toBe("RR-PRE-004-B");
      expect(asset.text).toBe("我没走，就在这儿");
      expect(asset.category).toBe("presence");
      expect(asset.playbackUrl).toBe(`${ROUTE_PREFIX}${asset.assetId}.wav`);
      expect(asset.urlSafe).toBe(true);
      expect(asset.urlIssues).toHaveLength(0);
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
    expect(api.validatePlaybackUrl(`${ROUTE_PREFIX}RR-PRE-004-B_a1.wav`)).toHaveLength(0);
  });

  it("builds an export payload defaulting all verdicts to pending", () => {
    const { api } = load();
    const payload = api.buildExportPayload({}, 1780000000000);
    expect(payload.wp).toBe("WP-VOICE-MICRO-RESPONSE-BATCH02-REROLL-AUDIO-AUDITION-AND-VERDICT");
    expect(payload.candidate_id).toBe("RR-PRE-004-B");
    expect(payload.reroll_for).toBe("MRX-PRE-004");
    expect(payload.count).toBe(3);
    expect(payload.exported_at_ms).toBe(1780000000000);
    expect(payload.counts.pending).toBe(3);
    expect(payload.assets).toHaveLength(3);
    payload.assets.forEach((entry: any) => {
      expect(entry.verdict).toBe("pending");
      expect(entry.tags).toEqual([]);
      expect(entry.note).toBe("");
      expect("asset_id" in entry).toBe(true);
      expect("attempt" in entry).toBe(true);
    });
  });

  it("normalizes verdicts, tags, and notes in the export payload", () => {
    const { api } = load();
    const payload = api.buildExportPayload(
      {
        "RR-PRE-004-B_a1": { verdict: "pass", tags: ["warmer_ok", "bogus", "warmer_ok"], note: "this one" },
        "RR-PRE-004-B_a2": { verdict: "not-a-state", tags: "nope", note: 42 },
        "RR-PRE-004-B_a3": { verdict: "reject", tags: ["still_too_flat"], note: "flat" },
      },
      null,
    );
    const byId = Object.fromEntries(payload.assets.map((a: any) => [a.asset_id, a]));
    expect(byId["RR-PRE-004-B_a1"].verdict).toBe("pass");
    expect(byId["RR-PRE-004-B_a1"].tags).toEqual(["warmer_ok"]);
    expect(byId["RR-PRE-004-B_a1"].note).toBe("this one");
    expect(byId["RR-PRE-004-B_a2"].verdict).toBe("pending");
    expect(byId["RR-PRE-004-B_a2"].tags).toEqual([]);
    expect(byId["RR-PRE-004-B_a3"].verdict).toBe("reject");
    expect(payload.counts.pass).toBe(1);
    expect(payload.counts.reject).toBe(1);
    expect(payload.counts.pending).toBe(1);
  });

  it("renders 3 manual audio controls with preload=none and never autoplays or calls play()", () => {
    const { api, container } = load();
    const result = api.renderRerollAuditionReview(container);
    expect(result.ok).toBe(true);
    expect(result.asset_count).toBe(3);

    const audios = findByTag(container, "audio");
    expect(audios).toHaveLength(3);
    audios.forEach((audio) => {
      expect(audio.attributes.preload).toBe("none");
      expect(audio.attributes.controls).toBe("controls");
      expect(audio.attributes.autoplay).toBeUndefined();
      expect(audio.attributes.loop).toBeUndefined();
      expect(audio.attributes.src.indexOf(ROUTE_PREFIX)).toBe(0);
      expect(audio.play).not.toHaveBeenCalled();
    });

    const selects = findByTag(container, "select");
    expect(selects).toHaveLength(3);
    const checkboxes = findByTag(container, "input");
    expect(checkboxes).toHaveLength(3 * TAG_COUNT);

    const text = textOf(container);
    expect(text).toContain("Batch 02 reroll audition");
    expect(text).toContain("No runtime playback");
    expect(text).toContain("No autoplay");
  });

  it("registers through the extension slot exactly once", () => {
    const { window } = load();
    const slot = window.__joiDebugConsoleExtensionSlot__;
    const ids = slot.defaultSlot.listExtensions().map((e: any) => e.id);
    expect(ids).toContain("micro_response_batch02_reroll_audition_review");
    expect(ids.filter((id: string) => id === "micro_response_batch02_reroll_audition_review")).toHaveLength(1);
  });
});
