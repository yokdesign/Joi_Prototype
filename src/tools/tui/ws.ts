/**
 * himo-tui Phase 3 — read-only WebSocket observer.
 *
 * Authority: DEC-075 §Lifecycle pre-declares Phase 3 within the same
 * `src/tools/tui/` landing, same zero-new-dep, same read-only constraint
 * (no new DEC required). `ws` is an EXISTING project dependency
 * (`package.json` declares `"ws": "^8.18.3"`) — Phase 3 introduces NO new
 * npm dependency.
 *
 * Two operating modes (selected by CLI):
 *
 *   1. passive (default when `--ws` is set without `--ws-session-id`)
 *      - the observer ONLY opens the socket and listens.
 *      - it sends NOTHING — not even `debug_snapshot`.
 *      - zero side effect on the runtime.
 *
 *   2. pull (only when `--ws-session-id <id>` is explicitly supplied)
 *      - the observer sends `debug_snapshot` requests on a slow cadence
 *        (`--ws-pull-interval-ms`, default 2000 ms).
 *      - it correlates the response by `seq` to compute an RTT.
 *      - the orchestrator-side handler is read-only (`sessions.snapshot()`);
 *        the server-side `recorder.recordSnapshot()` is an audit-log write
 *        only (no session-state mutation). The owner opts in to this audit
 *        write by passing `--ws-session-id`.
 *
 * Closed-set invariant:
 *   - the only outgoing message type the observer is permitted to send
 *     is sourced from `WS_ALLOWED_OUTGOING_TYPES` in `types.ts` (currently
 *     a one-element whitelist containing only the read-only snapshot verb).
 *   - any other verb literal (legacy mutation actions on the runtime
 *     protocol) MUST NOT appear anywhere in this file — the explicit
 *     closed-set list of forbidden verbs lives in
 *     `tests/tools/tui/tui.test.ts` (mutation-grep section), which fails
 *     the build if any forbidden literal ever lands here.
 *
 * Testability:
 *   - the constructor accepts a `socketFactory` so unit tests can inject
 *     an in-memory mock socket without opening a real network connection.
 *   - the constructor accepts a `clock` so tests can drive monotonic time
 *     deterministically.
 */

import WebSocketClient from "ws";

import {
  WS_ALLOWED_OUTGOING_TYPES,
  type WsAllowedOutgoingType,
  type WsObserverStateSnapshot,
  type WsSnapshotSummary,
  type WsStatus,
  type WsMode,
} from "./types.js";

/** Minimal interface the observer needs from the underlying socket. This
 * is a structural subset of both `import("ws").WebSocket` and the in-memory
 * mock used by unit tests. We do NOT depend on the `import("ws").WebSocket`
 * type literally — we only consume the subset of its surface listed here. */
export interface ObservableSocket {
  on(event: "open", listener: () => void): unknown;
  on(event: "message", listener: (data: unknown) => void): unknown;
  on(event: "close", listener: (code: number, reason: unknown) => void): unknown;
  on(event: "error", listener: (err: Error) => void): unknown;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type SocketFactory = (url: string) => ObservableSocket;

export interface WsObserverOptions {
  url: string;
  /** Opt-in pull-mode session-id. `null` = passive. */
  sessionId: string | null;
  /** Pull-mode cadence (ignored in passive). */
  pullIntervalMs: number;
  /** Connect-attempt timeout. */
  connectTimeoutMs: number;
  /** Test seam: override the WebSocket constructor. */
  socketFactory?: SocketFactory;
  /** Test seam: override the clock. */
  clock?: () => number;
  /** Optional hook for tests: invoked synchronously for each parsed
   * server message before the observer mutates its own state. */
  onMessage?: (parsed: unknown) => void;
}

const SENSITIVE_PATTERN =
  /(?:abort|timeout|stack|password|token|secret|api[_-]?key|authorization)/i;

const KNOWN_SUMMARY_KEYS: ReadonlyArray<keyof WsSnapshotSummary> = [
  "duplexState",
  "userTurnState",
  "playbackState",
  "safetyState",
  "avatarMode",
];

const SAFE_ENUM_PATTERN = /^[A-Za-z0-9_\-:.]{1,64}$/;

export class WsObserver {
  private readonly url: string;
  private readonly sessionId: string | null;
  private readonly mode: WsMode;
  private readonly pullIntervalMs: number;
  private readonly connectTimeoutMs: number;
  private readonly socketFactory: SocketFactory;
  private readonly clock: () => number;
  private readonly onMessage: ((parsed: unknown) => void) | undefined;

  private status: WsStatus = "idle";
  private socket: ObservableSocket | null = null;
  private pullTimer: ReturnType<typeof setInterval> | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private outgoingSeq = 0;
  private inFlight: Map<number, number> = new Map();

  private state: WsObserverStateSnapshot;
  private firstEventResolvers: Array<() => void> = [];

  constructor(opts: WsObserverOptions) {
    this.url = opts.url;
    this.sessionId = opts.sessionId;
    this.mode = opts.sessionId != null && opts.sessionId.length > 0 ? "pull" : "passive";
    this.pullIntervalMs = Math.max(250, opts.pullIntervalMs);
    this.connectTimeoutMs = Math.max(100, opts.connectTimeoutMs);
    this.socketFactory =
      opts.socketFactory ??
      ((url: string) => new WebSocketClient(url) as unknown as ObservableSocket);
    this.clock = opts.clock ?? (() => Date.now());
    this.onMessage = opts.onMessage;

    this.state = {
      url: this.url,
      mode: this.mode,
      status: "idle",
      lastMessageAtMs: null,
      reconnectCount: 0,
      timeoutCount: 0,
      errorCount: 0,
      messagesReceived: 0,
      debugSnapshotsReceived: 0,
      debugSnapshotsSent: 0,
      lastError: null,
      summary: null,
    };
  }

  start(): void {
    if (this.status === "open" || this.status === "connecting") return;
    this.connect();
  }

  stop(): void {
    this.clearTimers();
    if (this.socket != null) {
      try {
        this.socket.close(1000, "tui_shutdown");
      } catch {
        // best-effort; ignore close errors during shutdown
      }
      this.socket = null;
    }
    this.setStatus("closed");
  }

  getState(): WsObserverStateSnapshot {
    return {
      ...this.state,
      summary: this.state.summary == null ? null : { ...this.state.summary },
    };
  }

  /** Resolves when at least one WS event (open / message / error / close)
   * fires, or when the supplied timeout elapses — whichever comes first.
   * Used by `--once` mode so we can render the WS panel with meaningful
   * state instead of always `connecting`. */
  waitForFirstEvent(timeoutMs: number): Promise<void> {
    return new Promise((resolve) => {
      if (
        this.status === "open" ||
        this.status === "error" ||
        this.status === "closed"
      ) {
        resolve();
        return;
      }
      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        clearTimeout(t);
        resolve();
      };
      this.firstEventResolvers.push(settle);
      const t = setTimeout(settle, Math.max(0, timeoutMs));
      if (typeof t === "object" && t != null && "unref" in t) {
        (t as { unref?: () => void }).unref?.();
      }
    });
  }

  private connect(): void {
    this.setStatus("connecting");
    this.state.reconnectCount += 1;

    let socket: ObservableSocket;
    try {
      socket = this.socketFactory(this.url);
    } catch (err) {
      this.recordError(err, "factory_threw");
      return;
    }
    this.socket = socket;

    this.connectTimer = setTimeout(() => {
      if (this.status === "connecting") {
        this.state.timeoutCount += 1;
        this.recordError(new Error("connect_timeout"), "connect_timeout");
      }
    }, this.connectTimeoutMs);
    if (
      typeof this.connectTimer === "object" &&
      this.connectTimer != null &&
      "unref" in this.connectTimer
    ) {
      (this.connectTimer as { unref?: () => void }).unref?.();
    }

    socket.on("open", () => {
      if (this.connectTimer != null) {
        clearTimeout(this.connectTimer);
        this.connectTimer = null;
      }
      this.setStatus("open");
      this.fireFirstEventResolvers();
      if (this.mode === "pull") {
        this.startPullTimer();
      }
    });

    socket.on("message", (raw) => {
      this.state.lastMessageAtMs = this.clock();
      this.state.messagesReceived += 1;
      const parsed = safeParseJson(raw);
      if (this.onMessage != null) this.onMessage(parsed);
      this.ingestServerMessage(parsed);
      this.fireFirstEventResolvers();
    });

    socket.on("close", () => {
      this.clearTimers();
      this.setStatus("closed");
      this.fireFirstEventResolvers();
    });

    socket.on("error", (err: Error) => {
      this.recordError(err, "socket_error");
    });
  }

  private startPullTimer(): void {
    if (this.pullTimer != null) clearInterval(this.pullTimer);
    this.sendDebugSnapshotRequest();
    this.pullTimer = setInterval(
      () => this.sendDebugSnapshotRequest(),
      this.pullIntervalMs,
    );
    if (
      typeof this.pullTimer === "object" &&
      this.pullTimer != null &&
      "unref" in this.pullTimer
    ) {
      (this.pullTimer as { unref?: () => void }).unref?.();
    }
  }

  /** Sends a single read-only `debug_snapshot` request. This is the ONLY
   * point in this file that performs a socket-side write. The message
   * `type` is sourced from the closed `WS_ALLOWED_OUTGOING_TYPES`
   * whitelist; any other type would be a runtime assertion failure. */
  private sendDebugSnapshotRequest(): void {
    if (this.socket == null || this.status !== "open") return;
    if (this.sessionId == null || this.sessionId.length === 0) return;
    const verb: WsAllowedOutgoingType = WS_ALLOWED_OUTGOING_TYPES[0];
    if (!isAllowedOutgoingType(verb)) {
      // This branch is statically unreachable; defense-in-depth.
      return;
    }
    const seq = this.outgoingSeq++;
    const message = {
      type: verb,
      sessionId: this.sessionId,
      seq,
      timestamp: this.clock(),
      payload: {},
    };
    try {
      this.socket.send(JSON.stringify(message));
      this.inFlight.set(seq, this.clock());
      this.state.debugSnapshotsSent += 1;
    } catch (err) {
      this.recordError(err, "send_failed");
    }
  }

  private ingestServerMessage(parsed: unknown): void {
    if (parsed == null || typeof parsed !== "object") return;
    const rec = parsed as Record<string, unknown>;
    const type = typeof rec.type === "string" ? rec.type : "";

    if (type === "debug_snapshot") {
      this.state.debugSnapshotsReceived += 1;
      const seq = typeof rec.seq === "number" ? rec.seq : null;
      const sid = typeof rec.sessionId === "string" ? rec.sessionId : null;
      const summary = this.state.summary ?? blankSummary();
      summary.lastSeq = seq;
      summary.lastSessionIdRedacted = sid != null ? redactSessionId(sid) : null;

      if (seq != null && this.inFlight.has(seq)) {
        const startedAt = this.inFlight.get(seq) ?? 0;
        summary.lastRttMs = Math.max(0, this.clock() - startedAt);
        this.inFlight.delete(seq);
      }

      const payload = rec.payload;
      if (payload != null && typeof payload === "object") {
        const session = (payload as Record<string, unknown>).session;
        if (session != null && typeof session === "object") {
          this.extractKnownSafeFields(session as Record<string, unknown>, summary);
        }
      }

      this.state.summary = summary;
    }
  }

  /** Extract 5 known-safe scalar fields defensively. Anything that does
   * not match `SAFE_ENUM_PATTERN` is dropped to avoid leaking raw user
   * text or sensitive identifiers into the rendered panel. */
  private extractKnownSafeFields(
    session: Record<string, unknown>,
    summary: WsSnapshotSummary,
  ): void {
    const candidates: Array<[keyof WsSnapshotSummary, ReadonlyArray<string>]> = [
      ["duplexState", ["duplexState", "duplex_state", "state"]],
      ["userTurnState", ["userTurnState", "user_turn_state", "userTurn"]],
      ["playbackState", ["playbackState", "playback_state", "playback"]],
      ["safetyState", ["safetyState", "safety_state", "safety"]],
      ["avatarMode", ["avatarMode", "avatar_mode", "mode"]],
    ];
    const writableSummary = summary as unknown as Record<string, unknown>;
    for (const [target, sourceKeys] of candidates) {
      for (const key of sourceKeys) {
        const v = session[key];
        if (typeof v === "string" && SAFE_ENUM_PATTERN.test(v)) {
          writableSummary[target as string] = v;
          break;
        }
        if (v != null && typeof v === "object") {
          const sub = (v as Record<string, unknown>).state;
          if (typeof sub === "string" && SAFE_ENUM_PATTERN.test(sub)) {
            writableSummary[target as string] = sub;
            break;
          }
        }
      }
    }
    // Touch KNOWN_SUMMARY_KEYS so the linter doesn't drop it; it documents the
    // exhaustive set of fields we extract.
    void KNOWN_SUMMARY_KEYS;
  }

  private recordError(err: unknown, tag: string): void {
    this.state.errorCount += 1;
    this.state.lastError = sanitizeError(err, tag);
    this.clearTimers();
    // Close the underlying socket FIRST (which may synchronously fire its
    // own 'close' event in some implementations) and only then set the
    // sticky 'error' status. This ensures the public status reflects the
    // failure, not the subsequent self-initiated close.
    const sock = this.socket;
    this.socket = null;
    if (sock != null) {
      try {
        sock.close();
      } catch {
        // best-effort
      }
    }
    this.setStatus("error");
    this.fireFirstEventResolvers();
  }

  private setStatus(next: WsStatus): void {
    this.status = next;
    this.state.status = next;
  }

  private clearTimers(): void {
    if (this.connectTimer != null) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.pullTimer != null) {
      clearInterval(this.pullTimer);
      this.pullTimer = null;
    }
  }

  private fireFirstEventResolvers(): void {
    const arr = this.firstEventResolvers;
    this.firstEventResolvers = [];
    for (const r of arr) {
      try {
        r();
      } catch {
        // resolvers must never throw
      }
    }
  }
}

export function createDisabledWsState(): WsObserverStateSnapshot {
  return {
    url: "",
    mode: "disabled",
    status: "disabled",
    lastMessageAtMs: null,
    reconnectCount: 0,
    timeoutCount: 0,
    errorCount: 0,
    messagesReceived: 0,
    debugSnapshotsReceived: 0,
    debugSnapshotsSent: 0,
    lastError: null,
    summary: null,
  };
}

function isAllowedOutgoingType(t: string): t is WsAllowedOutgoingType {
  return (WS_ALLOWED_OUTGOING_TYPES as ReadonlyArray<string>).includes(t);
}

function blankSummary(): WsSnapshotSummary {
  return {
    lastSeq: null,
    lastSessionIdRedacted: null,
    lastRttMs: null,
    duplexState: null,
    userTurnState: null,
    playbackState: null,
    safetyState: null,
    avatarMode: null,
  };
}

function safeParseJson(raw: unknown): unknown {
  let text: string;
  if (typeof raw === "string") {
    text = raw;
  } else if (
    raw != null &&
    typeof (raw as { toString?: () => string }).toString === "function"
  ) {
    text = (raw as { toString: () => string }).toString();
  } else {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function redactSessionId(sid: string): string {
  if (sid.length <= 4) return "[REDACTED]";
  const tail = sid.slice(-4);
  return `…${tail}`;
}

export function sanitizeError(err: unknown, tag: string): string {
  let msg: string;
  if (err instanceof Error) {
    msg = err.message;
  } else if (typeof err === "string") {
    msg = err;
  } else {
    msg = String(err ?? "unknown");
  }
  msg = msg.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "");
  msg = msg.replace(/[\u0000-\u001f\u007f]/g, " ");
  msg = msg.slice(0, 160);
  const looksSensitive = SENSITIVE_PATTERN.test(msg) && !/abort|timeout/i.test(msg);
  if (looksSensitive) msg = "[redacted sensitive error]";
  return `${tag}: ${msg}`;
}
