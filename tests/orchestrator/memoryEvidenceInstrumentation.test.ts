import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DuplexOrchestrator } from "../../src/orchestrator/duplexOrchestrator.js";
import { SessionManager } from "../../src/session/sessionManager.js";
import type { ServerMessage } from "../../src/types.js";
import { EventBus } from "../../src/utils/events.js";

async function waitFor(predicate: () => boolean, timeoutMs = 1600): Promise<void> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("timed out waiting for memory evidence turn");
}

describe("memory evidence instrumentation", () => {
  const savedEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of ["MOCK_LLM_DELAY_MS", "FALLBACK_DELAY_MS"]) savedEnv[key] = process.env[key];
    process.env.MOCK_LLM_DELAY_MS = "1";
    process.env.FALLBACK_DELAY_MS = "5000";
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("attaches bounded memory write/retrieval/provider handoff evidence to responseTiming", async () => {
    const sent: ServerMessage[] = [];
    const orchestrator = new DuplexOrchestrator(
      new EventBus(),
      new SessionManager(),
      (message) => sent.push(message),
    );

    orchestrator.startSession("memory-evidence-session", "dev");
    orchestrator.injectTextTurn(
      "memory-evidence-session",
      "我喜欢安静的测试节奏，也希望你记住这件事。",
    );

    await waitFor(() => sent.some((message) => message.type === "turn_finished"));

    const finished = sent.find((message) => message.type === "turn_finished") as Extract<ServerMessage, { type: "turn_finished" }>;
    const transcript = finished.payload.transcript as unknown as { responseTiming?: Record<string, unknown> };
    const timing = transcript.responseTiming;

    expect(timing).toMatchObject({
      memoryWriteAttempted: true,
      memoryWriteSucceeded: true,
      memoryRetrieveAttempted: true,
      memoryRetrieveStatus: "observed",
      memoryContextBuilt: true,
      providerReceivedMemoryContext: true,
      providerMemoryContextUsedInPrompt: false,
      providerMemoryInjectionStatus: "not_injected_current_provider",
    });
    expect(timing?.memoryWriteTypes).toContain("working");
    expect(timing?.memoryRetrieveDurationMs).toEqual(expect.any(Number));
    expect(timing?.memoryContextCharLength).toEqual(expect.any(Number));
    expect(Number(timing?.memoryContextCharLength)).toBeGreaterThan(0);
    expect(Number(timing?.memoryContextRecentTurnsCount)).toBeGreaterThanOrEqual(1);
    expect(String(timing?.memoryTopPreview ?? "").length).toBeLessThanOrEqual(80);
    expect(JSON.stringify(timing)).not.toMatch(/OPENAI_API_KEY|OPENAI_BASE_URL|Authorization|rawPrompt|messages/i);
  });
});
