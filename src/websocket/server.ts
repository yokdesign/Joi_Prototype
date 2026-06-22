import { readFile } from "node:fs/promises";
import { createServer, type Server as HttpServer, type ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { RunRecorder, findLatestRunId, listRunMetas, loadRunArtifactBundle } from "../logging/runRecorder.js";
import type { RunArtifactBundle } from "../logging/logTypes.js";
import { DuplexOrchestrator } from "../orchestrator/duplexOrchestrator.js";
import { JsonlPersistenceAdapter } from "../memory/persistence/jsonlAdapter.js";
import type { ProviderSet } from "../providers/interfaces.js";
import { SessionManager } from "../session/sessionManager.js";
import { buildKpiSummary } from "../tools/reportKpis.js";
import { buildReplaySummary } from "../tools/replaySession.js";
import type { ServerMessage, SessionRecord } from "../types.js";
import { EventBus } from "../utils/events.js";
import { handleAudioRequest } from "./audioRoute.js";
import { handleOwnerContinuousExportRequest } from "./ownerContinuousExportRoute.js";
import {
  handleDebugRuntimeStatusRequest,
  type DebugRuntimeStatusSource,
} from "./runtimeStatusRoute.js";
// DEC-063 / Doc 43 v0.2 §9.A specified-consumer exception:
// `src/websocket/server.ts` is the single allowed websocket consumer of the
// 3 HTTP ingest handlers. Mirrors the Doc 42 v0.3 / DEC-061 pattern applied
// to `src/orchestrator/duplexOrchestrator.ts`. The boundary test in
// `tests/roadshow/roadshowBoundary.test.ts` enforces both the positive
// invariant (this file may reference the 3 handlers + 3 path literals) and
// the negative invariant (it must not reference any broader roadshow token).
import {
  handleRoadshowHistory,
  handleRoadshowLatest,
  handleRoadshowPost,
} from "../roadshow/index.js";
// DEC-078 / Phase 3A + 3B specified-consumer exception:
// `src/websocket/server.ts` is the single allowed non-`src/dev/mtrs/**`
// consumer of the MTRS validate-record (Phase 3A) and write-record
// (Phase 3B) handlers. Mirrors the DEC-063 / Doc 43 v0.2 §10.A pattern:
// two parallel `if` branches are appended after the existing HTTP
// routing branches; the per-call flag gate
// (`JOI_MTRS_FILE_WRITER_ENABLED`) lives inside each handler itself.
// Phase 3B writes a single MTRS record file under the
// `Docs/Manual_Test_Records/<filename>.md` whitelist using fs.writeFile
// with the no-overwrite `wx` flag, then refuses to invoke any git
// mutation (no `git add` / `git commit` / `git push`) and refuses to
// auto-update README / CHANGELOG / WORKING_ON / DOC_MANIFEST.
import {
  handleMtrsValidateRecord,
  handleMtrsWriteRecord,
} from "../dev/mtrs/index.js";
import {
  audioChunkSchema,
  debugSnapshotSchema,
  earlyTtsPlaybackTruthSchema,
  heartbeatSchema,
  injectTextTurnSchema,
  parseClientMessage,
  setModeSchema,
  startSessionSchema,
  toAudioFrame
} from "./protocol.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, "../../public");
const audioRootDir = join(__dirname, "../../artifacts/tts-audio");

export type RunningServer = {
  close: () => Promise<void>;
  server: HttpServer;
  runId: string;
  artifactsDir: string;
};

export type ServerOptions = {
  port?: number;
  providers?: ProviderSet;
};

function updateRuntimeStatusSourceFromSession(
  source: DebugRuntimeStatusSource,
  session: SessionRecord,
  now = Date.now(),
): void {
  source.currentSessionId = session.id;
  source.turnCount = session.turns.length;
  source.safetyMode = session.safetyFallbackState.safety_mode;
  source.degradedReason = session.safetyFallbackState.risk_flag === "none" ? null : session.safetyFallbackState.risk_flag;
  source.lastSnapshotAt = now;
}

export function startWebSocketServer(optionsOrPort: number | ServerOptions = 8787): RunningServer {
  const resolvedOpts: Required<ServerOptions> = typeof optionsOrPort === "number"
    ? { port: optionsOrPort, providers: {} }
    : { port: optionsOrPort.port ?? 8787, providers: optionsOrPort.providers ?? {} };
  const { port, providers } = resolvedOpts;
  const runtimeStatusSource: DebugRuntimeStatusSource = {};
  const server = createServer(async (req, res) => {
    try {
      const requestUrl = new URL(req.url ?? "/", "http://127.0.0.1");

      if (requestUrl.pathname === "/") {
        const html = await readFile(join(publicDir, "debug.html"), "utf8");
        sendJson(res, 200, html, "text/html; charset=utf-8");
        return;
      }

      if (requestUrl.pathname === "/roadshow-simulator.js") {
        if (req.method !== "GET" && req.method !== "HEAD") {
          res.writeHead(405, {
            "content-type": "application/json; charset=utf-8",
            allow: "GET, HEAD"
          });
          res.end(JSON.stringify({ error: "method_not_allowed" }));
          return;
        }

        try {
          const js = await readFile(join(publicDir, "roadshow-simulator.js"), "utf8");
          res.writeHead(200, { "content-type": "application/javascript; charset=utf-8" });
          res.end(req.method === "HEAD" ? undefined : js);
        } catch (error) {
          const code = typeof error === "object" && error && "code" in error
            ? (error as { code?: string }).code
            : undefined;
          sendJson(res, code === "ENOENT" ? 404 : 500, {
            error: code === "ENOENT" ? "not_found" : "server_error"
          });
        }
        return;
      }

      // Serve the dev-only Debug Console client modules referenced by
      // debug.html (e.g. /debug-console-realtime-duplex-dev-loop.js,
      // /debug-console-owner-continuous-voice.js). The path is validated
      // against a strict `debug-console-<kebab>.js` allowlist regex so no
      // slash / dot-dot can escape publicDir. GET/HEAD only.
      {
        const debugConsoleScript = /^\/(debug-console-[a-z0-9-]+\.js)$/.exec(
          requestUrl.pathname,
        );
        if (debugConsoleScript) {
          if (req.method !== "GET" && req.method !== "HEAD") {
            res.writeHead(405, {
              "content-type": "application/json; charset=utf-8",
              allow: "GET, HEAD",
            });
            res.end(JSON.stringify({ error: "method_not_allowed" }));
            return;
          }
          try {
            const js = await readFile(join(publicDir, debugConsoleScript[1]), "utf8");
            res.writeHead(200, { "content-type": "application/javascript; charset=utf-8" });
            res.end(req.method === "HEAD" ? undefined : js);
          } catch (error) {
            const code = typeof error === "object" && error && "code" in error
              ? (error as { code?: string }).code
              : undefined;
            sendJson(res, code === "ENOENT" ? 404 : 500, {
              error: code === "ENOENT" ? "not_found" : "server_error",
            });
          }
          return;
        }
      }

      if (requestUrl.pathname === "/health") {
        sendJson(res, 200, { ok: true, service: "joi-phase1-prototype" });
        return;
      }

      if (requestUrl.pathname === "/api/runs") {
        const limit = clampLimit(requestUrl.searchParams.get("limit"));
        const items = await listRunMetas(limit);
        sendJson(res, 200, {
          items,
          latestRunId: items[0]?.runId,
          latestRunIdWithSessions: items.find((item) => item.sessions.length > 0)?.runId
        });
        return;
      }

      if (requestUrl.pathname === "/api/run-report") {
        const runId = requestUrl.searchParams.get("runId") ?? (await findLatestRunId(true));
        if (!runId) {
          sendJson(res, 404, { error: "missing_run_id" });
          return;
        }

        const bundle = await loadRunArtifactBundle(runId);
        const sessionId = resolveSessionId(bundle, requestUrl.searchParams.get("sessionId") ?? undefined);
        if (!sessionId) {
          sendJson(res, 404, { error: "missing_session_id", runId });
          return;
        }

        sendJson(res, 200, {
          meta: bundle.meta,
          selectedSessionId: sessionId,
          replay: buildReplaySummary(bundle, sessionId),
          kpis: buildKpiSummary(bundle, sessionId)
        });
        return;
      }

      // GAP-04: serve TTS audio artifacts inline for the debug panel playback.
      // The route validates sessionId/filename against strict regexes and
      // enforces that the resolved path stays under artifacts/tts-audio.
      if (await handleAudioRequest(req, res, audioRootDir)) {
        return;
      }

      // Dev-only Owner Continuous browser export bridge. This route writes
      // JSON reports to /tmp for worker-side inspection; it does not mutate
      // WebSocket schema, providers, runtime state, or audio artifacts.
      if (await handleOwnerContinuousExportRequest(req, res)) {
        return;
      }

      // Dev/debug-only runtime status route for the Debug Console cockpit.
      // HTTP GET/HEAD only; no WebSocket schema change, no provider mutation.
      if (await handleDebugRuntimeStatusRequest(req, res, {
        source: runtimeStatusSource,
        fetchImpl: (url, init) => fetch(url, init),
      })) {
        return;
      }

      // DEC-063 HTTP ingest bridge endpoints (Doc 43 v0.2 §9.A). All three
      // branches are gated per-call by the JOI_ROADSHOW_INGEST_ENABLED flag
      // inside the handlers themselves; this file performs only routing.
      // No `ClientMessage` / `ServerMessage` / WebSocket protocol change.
      if (requestUrl.pathname === "/api/dev/roadshow/signal") {
        await handleRoadshowPost(req, res);
        return;
      }
      if (requestUrl.pathname === "/api/dev/roadshow/latest") {
        handleRoadshowLatest(req, res);
        return;
      }
      if (requestUrl.pathname === "/api/dev/roadshow/history") {
        handleRoadshowHistory(req, res);
        return;
      }

      // DEC-078 Phase 3A MTRS validate-only endpoint. The handler is
      // gated per-call by `JOI_MTRS_FILE_WRITER_ENABLED` (default
      // disabled); this file performs only routing. No disk write, no
      // auto-commit, no auto-push, no auto-update of README /
      // CHANGELOG / WORKING_ON / DOC_MANIFEST.
      if (requestUrl.pathname === "/api/dev/mtrs/validate-record") {
        await handleMtrsValidateRecord(req, res);
        return;
      }

      // DEC-078 Phase 3B MTRS write-record endpoint. Shares the same
      // per-call `JOI_MTRS_FILE_WRITER_ENABLED` gate as the validate
      // route (default disabled). The handler validates inputs, hard-
      // rejects a dirty working tree (except the Walla WEM untracked
      // report), and writes a single MTRS markdown file under the
      // `Docs/Manual_Test_Records/<filename>.md` whitelist using
      // fs.writeFile with the no-overwrite `wx` flag. This file
      // performs only routing — no git mutation, no auto-commit, no
      // auto-push, no auto-update of README / CHANGELOG / WORKING_ON
      // / DOC_MANIFEST.
      if (requestUrl.pathname === "/api/dev/mtrs/write-record") {
        await handleMtrsWriteRecord(req, res);
        return;
      }

      sendJson(res, 404, { error: "not_found" });
    } catch (error) {
      sendJson(res, 500, {
        error: error instanceof Error ? error.message : "server_error"
      });
    }
  });

  const wss = new WebSocketServer({ server });
  const bus = new EventBus();
  const sessions = new SessionManager();
  const recorder = new RunRecorder();

  // GAP-08 Path A — module-level adapter shared by every connection.
  // The first call to DuplexOrchestrator.createAsync(...) per connection runs
  // hydrate(); subsequent connections re-hydrate from the same disk state
  // (Doc 33 Risk 6 — accepted as Phase 2 P0 baseline cost).
  const memoryDir = process.env.MEMORY_DIR ?? "artifacts/memory";
  const memoryAdapter = new JsonlPersistenceAdapter(memoryDir);

  wss.on("connection", (ws) => {
    // Connection-callback wrapper is sync; the async work runs inside an
    // immediately-invoked async fn so we can await createAsync before
    // registering the message handler (Doc 33 Risk 7 mitigation).
    void (async () => {
      let currentSessionId = "unknown-session";
      const send = (msg: ServerMessage) => {
        if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
      };

      // ws.on("close") is registered BEFORE createAsync so that a connection
      // closing mid-hydrate doesn't leak. cleanupSession is null-safe before
      // the orchestrator exists (we guard on `orchestrator` below).
      let orchestrator: DuplexOrchestrator | null = null;
      ws.on("close", () => {
        if (orchestrator) {
          orchestrator.cleanupSession(currentSessionId);
        }
      });

      try {
        orchestrator = await DuplexOrchestrator.createAsync(
          bus,
          sessions,
          send,
          recorder,
          providers,
          memoryAdapter,
        );
      } catch (err) {
        console.error("[server] DuplexOrchestrator.createAsync failed:", err);
        ws.close(1011, "orchestrator_init_failed");
        return;
      }

      // Doc 33 Risk 7: register message handler ONLY after createAsync resolves.
      // ws messages received before this point are buffered by Node and
      // delivered when the listener is attached.
      const orch = orchestrator;
      ws.on("message", (raw) => {
        try {
          const parsed = parseClientMessage(raw.toString());
          currentSessionId = parsed.sessionId;
          runtimeStatusSource.currentSessionId = parsed.sessionId;

          if (parsed.type === "start_session") {
            const safe = startSessionSchema.parse(parsed);
            orch.startSession(safe.sessionId, safe.payload?.mode);
            return;
          }

          if (parsed.type === "audio_chunk") {
            const safe = audioChunkSchema.parse(parsed);
            orch.ingestAudio(toAudioFrame(safe));
            return;
          }

          if (parsed.type === "inject_text_turn") {
            const safe = injectTextTurnSchema.parse(parsed);
            orch.injectTextTurn(safe.sessionId, safe.payload.text, safe.payload.riskFlag);
            return;
          }

          if (parsed.type === "set_mode") {
            const safe = setModeSchema.parse(parsed);
            orch.setMode(safe.sessionId, safe.payload.mode);
            return;
          }

          if (parsed.type === "debug_snapshot") {
            const safe = debugSnapshotSchema.parse(parsed);
            const snapshot = orch.getSnapshot(safe.sessionId);
            if (snapshot.type === "debug_snapshot") {
              recorder.recordSnapshot(safe.sessionId, "manual_debug_snapshot", snapshot.payload.session);
              updateRuntimeStatusSourceFromSession(runtimeStatusSource, snapshot.payload.session);
            }
            send(snapshot);
            return;
          }

          if ((parsed as any).type === "early_tts_playback_truth") {
            const safe = earlyTtsPlaybackTruthSchema.parse(parsed);
            orch.recordEarlyTtsPlaybackTruth(safe.sessionId, safe.payload);
            return;
          }

          if ((parsed as any).type === "heartbeat") {
            const safe = heartbeatSchema.parse(parsed);
            send({
              type: "event",
            sessionId: safe.sessionId,
            seq: sessions.nextSeq(safe.sessionId),
            timestamp: Date.now(),
            payload: {
              event_name: "session_started",
              schema_version: "1.1",
              timestamp_ms: Date.now(),
              clock_ms: performance.now(),
              session_id: safe.sessionId,
              trace_id: "heartbeat",
              producer: "websocket_server",
              confidence: 1,
              payload: { type: "heartbeat_ack", server_time_ms: Date.now() }
            }
          });
          return;
        }

        // M1: Log unknown message types instead of silently dropping them
        const unknownType = (parsed as Record<string, unknown>).type ?? "undefined";
        recorder.recordEvent({
          event_name: "error",
          schema_version: "1.1",
          timestamp_ms: Date.now(),
          clock_ms: performance.now(),
          session_id: currentSessionId,
          trace_id: `unknown-msg-${Date.now()}`,
          producer: "websocket_server",
          confidence: 1,
          payload: { message: `unknown_message_type: ${String(unknownType)}` }
        });
        console.warn(`[WS] Unknown message type: ${String(unknownType)}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "unknown_error";
        recorder.recordEvent({
          event_name: "error",
          schema_version: "1.1",
          timestamp_ms: Date.now(),
          clock_ms: performance.now(),
          session_id: currentSessionId,
          trace_id: `error-${Date.now()}`,
          producer: "websocket_server",
          confidence: 1,
          payload: { message: errorMessage, raw: raw.toString().slice(0, 500) }
        });
        const errMsg: ServerMessage = {
          type: "error",
          sessionId: currentSessionId,
          seq: sessions.nextSeq(currentSessionId),
          timestamp: Date.now(),
          payload: { message: errorMessage }
        };
        send(errMsg);
      }
    });
    })();
  });

  server.listen(port, () => {
    console.log(`Joi Phase 1 prototype listening on http://0.0.0.0:${port}`);
    console.log(`Debug panel: http://127.0.0.1:${port}`);
  });

  return {
    server,
    runId: recorder.runId,
    artifactsDir: recorder.runDir,
    close: async () => {
      await new Promise<void>((resolve, reject) => {
        wss.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
      await recorder.close();
    }
  };
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  contentType = "application/json; charset=utf-8"
): void {
  res.writeHead(status, { "content-type": contentType });
  res.end(typeof payload === "string" ? payload : JSON.stringify(payload));
}

function clampLimit(raw: string | null): number {
  const parsed = Number(raw ?? 20);
  if (!Number.isFinite(parsed)) return 20;
  return Math.max(1, Math.min(50, Math.trunc(parsed)));
}

function resolveSessionId(bundle: RunArtifactBundle, requestedSessionId?: string): string | undefined {
  const sessionIds = Array.from(collectSessionIds(bundle)).sort();
  if (requestedSessionId) {
    return sessionIds.includes(requestedSessionId) ? requestedSessionId : undefined;
  }
  return sessionIds[0];
}

function collectSessionIds(bundle: RunArtifactBundle): Set<string> {
  const sessionIds = new Set<string>(bundle.meta.sessions);
  for (const entry of bundle.events) sessionIds.add(entry.envelope.session_id);
  for (const entry of bundle.metrics) sessionIds.add(entry.sessionId);
  for (const sessionId of bundle.latestSnapshotBySession.keys()) sessionIds.add(sessionId);
  return sessionIds;
}
