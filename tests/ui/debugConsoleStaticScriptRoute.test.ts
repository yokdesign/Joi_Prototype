import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startWebSocketServer, type RunningServer } from "../../src/websocket/server.js";

/**
 * Owner Continuous Voice v0 — verifies the server serves the dev-only Debug
 * Console client modules referenced by debug.html (previously they 404'd, so
 * the live-mic / playback modules never loaded in a browser). The route is a
 * strict `debug-console-<kebab>.js` allowlist that cannot escape publicDir.
 */
describe("Debug Console static script route", () => {
  let running: RunningServer;
  let base: string;

  beforeAll(async () => {
    running = startWebSocketServer({ port: 0, providers: {} });
    await new Promise<void>((resolve) => {
      running.server.once("listening", () => resolve());
      // already listening if started synchronously fast enough
      if ((running.server.address() as AddressInfo | null)?.port) resolve();
    });
    const addr = running.server.address() as AddressInfo;
    base = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await running.close();
  });

  it("serves the owner continuous voice module with a javascript content-type", async () => {
    const res = await fetch(`${base}/debug-console-owner-continuous-voice.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("javascript");
    const body = await res.text();
    expect(body).toContain("owner-continuous-voice-v0-client-v1");
  });

  it("serves the v0 realtime duplex dev loop module", async () => {
    const res = await fetch(`${base}/debug-console-realtime-duplex-dev-loop.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("javascript");
  });

  it("404s an unknown debug-console module", async () => {
    const res = await fetch(`${base}/debug-console-does-not-exist.js`);
    expect(res.status).toBe(404);
  });

  it("does not match non debug-console script names (no arbitrary file serving)", async () => {
    const res = await fetch(`${base}/server.js`);
    expect(res.status).toBe(404);
  });

  it("rejects non GET/HEAD methods on a valid module path", async () => {
    const res = await fetch(`${base}/debug-console-owner-continuous-voice.js`, { method: "POST" });
    expect(res.status).toBe(405);
  });
});
