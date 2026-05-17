/**
 * GAP-11 — orchestrator-side no-external-exposure regression.
 *
 * GAP-11 —— orchestrator 侧 no-external-exposure 回归。
 *
 * Doc 38 v0.1 + DEC-056 baseline (owner-locked 2026-05-18):
 *   - GAP-11 telemetry is in-process observation only. It must NEVER
 *     reach the WebSocket envelope, `ServerMessage`, Unity, or any
 *     product channel.
 *   - DEC-054's filter on `memory_surfacing_verdict` must remain
 *     intact; GAP-11 introduces no new envelope event names.
 *   - The Unity-facing contract MUST NOT carry `memory_misuse_count`,
 *     `memory_surfacing_suppressed_count`,
 *     `memory_surfacing_allowed_count`, `memoryUseMode`, surfacing
 *     scores, verdict reasons, or any redacted telemetry ref.
 *
 *   Doc 38 v0.1 + DEC-056 基线（owner 2026-05-18 锁定）：
 *   - GAP-11 telemetry 仅做 in-process 观测。它绝不进入 WebSocket
 *     envelope / `ServerMessage` / Unity / 任何产品 channel。
 *   - DEC-054 对 `memory_surfacing_verdict` 的过滤保持完整；
 *     GAP-11 不新增 envelope event 名。
 *   - Unity-facing contract 不得携带 `memory_misuse_count` /
 *     `memory_surfacing_suppressed_count` /
 *     `memory_surfacing_allowed_count` / `memoryUseMode` /
 *     surfacing 分数 / verdict reason / 任何 redacted telemetry ref。
 *
 * Strategy: drive a real text turn through the live orchestrator,
 * collect every `ServerMessage` it emits, and assert against the
 * serialized payload. Also assert at the memory-layer boundary that
 * the in-process emitter never sees a GAP-11-shaped event.
 *
 * 策略：把真实 text turn 推过实时 orchestrator，收集它发出的所有
 * `ServerMessage`，针对序列化 payload 断言。同时在 memory 层边界断言
 * in-process emitter 永远不会看到 GAP-11 形状的事件。
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import { EventBus } from "../../src/utils/events.js";
import type { ServerMessage, EventEnvelope } from "../../src/types.js";
import { MemoryManager } from "../../src/memory/memoryManager.js";
import type { MemoryEventEmitter } from "../../src/memory/memoryManager.js";
import { COUNTER_NAMES } from "../../src/memory/memoryTelemetry.js";

const FLAG_ENV = "JOI_SURFACING_GATE_ENABLED";

function getEnvelopeEvents(sent: ServerMessage[]): EventEnvelope[] {
  return sent
    .filter((m) => m.type === "event")
    .map((m) => (m as Extract<ServerMessage, { type: "event" }>).payload);
}

const FORBIDDEN_TELEMETRY_TOKENS: readonly string[] = [
  "memory_misuse_count",
  "memory_surfacing_suppressed_count",
  "memory_surfacing_allowed_count",
  "memory_misuse_evaluated",
  "memory_surfacing_observed",
  "memoryUseMode",
  "memoryUseModeReason",
  "redactedRecordRef",
  "telemetrySchemaVersion",
  "timingFitScore",
  "emotionalSafetyScore",
  "combinedScore",
  "scoreSchemaVersion",
];

describe("GAP-11 boundary — orchestrator never exposes telemetry to ServerMessage / WebSocket / Unity", () => {
  let bus: EventBus;
  let sessions: SessionManager;
  let sent: ServerMessage[];
  let orchestrator: DuplexOrchestrator;
  let savedFlag: string | undefined;

  beforeEach(() => {
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
    savedFlag = process.env[FLAG_ENV];
    // Exercise the full GAP-09 + GAP-10 + GAP-11 stack for the boundary
    // assertion. The flag default is "false"; we flip it on so a
    // suppression and an "allowed" event each run through the full
    // telemetry path.
    // 让 GAP-09 + GAP-10 + GAP-11 整套链路真实运行。flag 默认 "false"；
    // 这里翻成 "true"，让 suppression 与 "allowed" 都走完整 telemetry 路径。
    process.env[FLAG_ENV] = "true";
    bus = new EventBus();
    sessions = new SessionManager();
    sent = [];
    orchestrator = new DuplexOrchestrator(bus, sessions, (msg) => sent.push(msg));
  });

  afterEach(() => {
    if (savedFlag === undefined) {
      delete process.env[FLAG_ENV];
    } else {
      process.env[FLAG_ENV] = savedFlag;
    }
    delete process.env.MOCK_LLM_DELAY_MS;
    delete process.env.FALLBACK_DELAY_MS;
  });

  async function runTurnWithMemorySeeds(): Promise<void> {
    const sid = "boundary-s1";
    orchestrator.startSession(sid, "dev");
    // Seed a sensitive affective record so GAP-09 + GAP-10 actually
    // suppress something during retrieve.
    // 注入一条敏感 affective 记录，让 GAP-09 + GAP-10 在 retrieve 时
    // 真的有东西可抑制。
    const mm = (orchestrator as unknown as { memoryManager: MemoryManager }).memoryManager;
    mm.writeEpisodic("default_user", sid, {
      layer: "episodic",
      content: "user mentioned breakup",
      summary: "ex-partner mention",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "topic:ex_partner"],
    });
    orchestrator.injectTextTurn(sid, "心里突然有点堵，不知道为什么");
    // Mock providers complete quickly under MOCK_LLM_DELAY_MS=1.
    await new Promise((resolve) => setTimeout(resolve, 800));
  }

  // (1) memory_telemetry_event names never reach the envelope bus.
  it("ServerMessage event envelope contains no GAP-11 telemetry event names", async () => {
    await runTurnWithMemorySeeds();
    const envelopeEventNames = getEnvelopeEvents(sent).map((e) => e.event_name);
    expect(envelopeEventNames).not.toContain("memory_telemetry_event");
    expect(envelopeEventNames).not.toContain("memory_misuse_evaluated");
    expect(envelopeEventNames).not.toContain("memory_surfacing_observed");
  });

  // (2) DEC-054 still filters memory_surfacing_verdict.
  it("memory_surfacing_verdict (GAP-09 internal event) remains filtered out of the envelope (DEC-054)", async () => {
    await runTurnWithMemorySeeds();
    const envelopeEventNames = getEnvelopeEvents(sent).map((e) => e.event_name);
    expect(envelopeEventNames).not.toContain("memory_surfacing_verdict");
  });

  // (3) ServerMessage payload (full serialization) carries none of the
  //     telemetry-shaped tokens.
  it("ServerMessage payload (serialized) contains no telemetry counter or correlation field", async () => {
    await runTurnWithMemorySeeds();
    const blob = JSON.stringify(sent);
    for (const token of FORBIDDEN_TELEMETRY_TOKENS) {
      expect(blob, `ServerMessage payload must not contain ${token}`).not.toContain(token);
    }
  });

  // (4) The orchestrator's memory manager DID accumulate telemetry
  //     in-process (proving the sub-layer is wired) — but that data is
  //     reachable only via the in-process accessor, never via sent
  //     ServerMessage.
  it("the in-process telemetry collector accumulated counters during the turn (sub-layer is live)", async () => {
    await runTurnWithMemorySeeds();
    const mm = (orchestrator as unknown as { memoryManager: MemoryManager }).memoryManager;
    const collector = mm.getMemoryTelemetry();
    // Either the suppressed counter or the allowed counter must have
    // moved at least once (the seeded affective record is a candidate
    // every retrieve). Asserting the sum > 0 keeps the test resilient
    // to LLM mock pathway changes.
    // suppressed 或 allowed 计数器至少移动一次（被注入的 affective
    // record 在每次 retrieve 都是 candidate）。断言总和 > 0 让本测试
    // 不依赖 LLM mock 路径细节。
    const sess = collector.getSessionSnapshot("boundary-s1");
    expect(sess).toBeDefined();
    const total =
      (sess?.counters[COUNTER_NAMES.suppressed] ?? 0) +
      (sess?.counters[COUNTER_NAMES.allowed] ?? 0);
    expect(total).toBeGreaterThan(0);
  });
});

// ── Memory-level no-external-exposure regression ─────────────────────────
//
// Validates the contract at the source: regardless of what the
// orchestrator does, MemoryManager itself never routes GAP-11 events
// through `MemoryEventEmitter`. This guards the layer from a future
// refactor that might wire telemetry through the emit closure by
// mistake.
//
// 在源头校验契约：不管 orchestrator 怎么用 MemoryManager，manager
// 本身永不通过 `MemoryEventEmitter` 路由 GAP-11 事件。本测试守护层级，
// 防止未来 refactor 误把 telemetry 接到 emit closure 上。

describe("GAP-11 boundary — memory layer never routes telemetry through MemoryEventEmitter", () => {
  let savedFlag: string | undefined;

  beforeEach(() => {
    savedFlag = process.env[FLAG_ENV];
    process.env[FLAG_ENV] = "true";
  });

  afterEach(() => {
    if (savedFlag === undefined) {
      delete process.env[FLAG_ENV];
    } else {
      process.env[FLAG_ENV] = savedFlag;
    }
  });

  it("no GAP-11 telemetry-shaped event ever reaches the in-process emitter", () => {
    const events: Array<{ eventName: string; payload: Record<string, unknown> }> = [];
    const emit: MemoryEventEmitter = (_sessionId, eventName, payload) => {
      events.push({ eventName, payload });
    };
    const mm = new MemoryManager(emit);
    mm.writeEpisodic("default_user", "boundary-mem-s1", {
      layer: "episodic",
      content: "user mentioned breakup",
      summary: "ex-partner mention",
      source: "user_speech",
      confidence: 0.45,
      sensitivity: "high",
      tags: ["affect:hurt", "topic:ex_partner"],
    });
    mm.retrieve({
      userId: "default_user",
      sessionId: "boundary-mem-s1",
      layers: ["episodic"],
      limit: 10,
      runtimeContext: { currentUserText: "心里突然有点堵，不知道为什么" },
    });

    const eventNames = events.map((e) => e.eventName);
    // GAP-11 shapes that must never appear on the emitter:
    expect(eventNames).not.toContain("memory_telemetry_event");
    expect(eventNames).not.toContain("memory_misuse_evaluated");
    expect(eventNames).not.toContain("memory_surfacing_observed");
    // The GAP-11 collector counters live in-process only; serializing
    // the captured emit payloads must not surface any telemetry tokens.
    // GAP-11 collector 计数器只活在 in-process；把抓到的 emit payload
    // 序列化后也不得出现任何 telemetry 字段。
    const blob = JSON.stringify(events);
    for (const token of [
      "memory_misuse_count",
      "memory_surfacing_suppressed_count",
      "memory_surfacing_allowed_count",
      "telemetrySchemaVersion",
      "redactedRecordRef",
    ]) {
      expect(blob, `emit closure payload must not contain ${token}`).not.toContain(token);
    }
  });

  it("GAP-11 collector counters accumulate but stay accessible only via getMemoryTelemetry()", () => {
    const events: Array<{ eventName: string; payload: Record<string, unknown> }> = [];
    const emit: MemoryEventEmitter = (_s, eventName, payload) => {
      events.push({ eventName, payload });
    };
    const mm = new MemoryManager(emit);
    mm.writeEpisodic("default_user", "boundary-mem-s2", {
      layer: "episodic",
      content: "user prefers tea",
      summary: "tea",
      source: "user_speech",
      confidence: 0.7,
      sensitivity: "low",
      tags: ["preference"],
    });
    mm.retrieve({
      userId: "default_user",
      sessionId: "boundary-mem-s2",
      layers: ["episodic"],
      limit: 10,
    });

    // The collector is reachable via the manager accessor.
    // collector 通过 manager accessor 可达。
    const collector = mm.getMemoryTelemetry();
    const sess = collector.getSessionSnapshot("boundary-mem-s2");
    expect(sess).toBeDefined();
    // But the captured emitter trace contains no telemetry-side fields.
    // 但抓到的 emitter trace 不含任何 telemetry 字段。
    const blob = JSON.stringify(events);
    expect(blob).not.toContain("memory_misuse_count");
  });
});
