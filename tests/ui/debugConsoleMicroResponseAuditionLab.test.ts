import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const DEBUG_HTML_PATH = "public/debug.html";
const LAB_MODULE_PATH = "public/debug-console-micro-response-audition-lab.js";

const BATCH_SCRIPT = "/debug-console-micro-response-batch02-audition-review.js";
const REROLL_SCRIPT = "/debug-console-micro-response-batch02-reroll-audition-review.js";

type FakeDocument = {
  getElementById: (id: string) => null;
  createElement: (tagName: string) => { tagName: string; setAttribute: () => void };
};

function loadLabModule() {
  const document: FakeDocument = {
    getElementById() {
      return null;
    },
    createElement(tagName: string) {
      return { tagName, setAttribute() {} };
    },
  };
  const sandbox: Record<string, any> = {
    window: { document, localStorage: { getItem: vi.fn(() => null) } },
    console: { warn: vi.fn(), error: vi.fn() },
    Promise,
    Error,
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(LAB_MODULE_PATH, "utf8"), sandbox, { filename: LAB_MODULE_PATH });
  return sandbox.window.__joiMicroResponseAuditionLab__;
}

describe("WP-MICRO-RESPONSE-AUDITION-SURFACE-EXTRACTION-IMPLEMENT", () => {
  it("keeps Debug Console first screen to a lightweight audition-lab entry", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    expect(body).toContain('id="microResponseAuditionLabEntry"');
    expect(body).toContain("Open Micro-response Audition Lab");
    expect(body).toContain('id="microResponseAuditionFilter"');
    expect(body).toContain('<script src="/debug-console-micro-response-audition-lab.js"></script>');
    expect(body).not.toContain('<script src="/debug-console-micro-response-batch02-audition-review.js"></script>');
    expect(body).not.toContain('<script src="/debug-console-micro-response-batch02-reroll-audition-review.js"></script>');
    expect(body).not.toContain("MRX-THK-003");
    expect(body).not.toContain("RR-PRE-004-B_a1");
  });

  it("lazy loader references only existing debug-console script routes", () => {
    const api = loadLabModule();
    expect(api.version).toBe("micro-response-audition-lab-v1");
    expect(api.scriptUrls).toEqual([BATCH_SCRIPT, REROLL_SCRIPT]);
    api.scriptUrls.forEach((url: string) => {
      expect(url).toMatch(/^\/debug-console-[a-z0-9-]+\.js$/);
    });
  });

  it("offers the required review filters with pending as the default-safe filter", () => {
    const api = loadLabModule();
    expect(api.filters).toEqual(["pending", "passed", "rejected", "reroll", "archived", "all"]);
    expect(api.normalizeFilter("bogus")).toBe("pending");
    expect(api.normalizeFilter("passed")).toBe("passed");
  });

  it("hides promoted, rejected, and archived historical assets from the pending default", () => {
    const api = loadLabModule();
    const promoted = api.classifyAuditionAsset("MRX-ACK-004", "pending");
    const rejected = api.classifyAuditionAsset("RR-PRE-004-B_a2", "pending");
    const archived = api.classifyAuditionAsset("MRX-PRE-004", "pending");
    const newPending = api.classifyAuditionAsset("MRX-NEW-999", "pending");

    expect(promoted).toEqual(expect.objectContaining({ status: "passed", archived: true }));
    expect(rejected).toEqual(expect.objectContaining({ status: "rejected", archived: true }));
    expect(archived).toEqual(expect.objectContaining({ status: "archived", archived: true }));
    expect(newPending).toEqual(expect.objectContaining({ status: "pending", archived: false }));

    const visiblePending = api.filterAssetSummaries([promoted, rejected, archived, newPending], "pending");
    expect(visiblePending).toEqual([newPending]);
    expect(api.filterAssetSummaries([promoted, rejected, archived, newPending], "archived")).toEqual([
      promoted,
      rejected,
      archived,
    ]);
  });

  it("summarizes batch02 and reroll assets without writing registry or enabling playback", () => {
    const api = loadLabModule();
    const summary = api.buildReviewSummary(
      [{ assetId: "MRX-ACK-004" }, { assetId: "MRX-PRE-004" }],
      [{ assetId: "RR-PRE-004-B_a1" }, { assetId: "RR-PRE-004-B_a2" }],
      {},
    );
    expect(summary.counts.all).toBe(4);
    expect(summary.counts.passed).toBe(2);
    expect(summary.counts.rejected).toBe(1);
    expect(summary.counts.archived).toBe(4);
    expect(summary.counts.pending).toBe(0);
  });

  it("does not add runtime, endpoint, WebSocket, roadshow, fetch, or raw audio behavior", () => {
    const body = readFileSync(DEBUG_HTML_PATH, "utf8");
    const moduleBody = readFileSync(LAB_MODULE_PATH, "utf8");
    expect(moduleBody).not.toMatch(/\bfetch\s*\(/);
    expect(moduleBody).not.toContain("XMLHttpRequest");
    expect(moduleBody).not.toContain("WebSocket");
    expect(moduleBody).not.toContain("ws.send");
    expect(moduleBody).not.toContain("/api/");
    expect(moduleBody).not.toContain("/audio/tts-audio/");
    expect(moduleBody).not.toContain("roadshow_signal");
    expect(`${body}\n${moduleBody}`).not.toContain("micro_response_registry_write");
    expect(`${body}\n${moduleBody}`).not.toContain("runtime_enabled=true");
  });
});
