/**
 * GAP-08 — JsonlPersistenceAdapter malformed-line observability.
 *
 * Doc 33 §5.1 Risk 3: JsonlPersistenceAdapter.loadAll previously had an
 * empty-catch silent skip for malformed JSONL lines. The ticket required
 * that malformed lines be observable, not silently dropped. This file
 * verifies the observability contract:
 *
 *  1. A well-formed JSONL with one malformed line in the middle yields the
 *     valid records and reports `getLastMalformedCount(layer) === 1`.
 *  2. A fully malformed JSONL yields zero records and the malformed count
 *     equals the line count.
 *  3. After a clean reload (no malformed lines), the count for that layer
 *     is cleared from the diagnostic map.
 *  4. logger.warn fires with line number and a sample of the bad payload.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { JsonlPersistenceAdapter } from "../../src/memory/persistence/jsonlAdapter.js";

describe("JsonlPersistenceAdapter — malformed JSONL observability (Risk 3)", () => {
  let dir: string;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "joi-malformed-"));
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
    rmSync(dir, { recursive: true, force: true });
  });

  function writeJsonl(layer: "working" | "episodic" | "profile", lines: string[]): void {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${layer}.jsonl`), lines.join("\n") + "\n", "utf-8");
  }

  it("returns valid records and reports malformedCount=1 when one line is broken", async () => {
    const validRecord = {
      id: "e-1",
      userId: "u1",
      layer: "episodic",
      content: "valid record",
      confidence: 0.7,
      sensitivity: "low",
      createdAt: 1700000000000,
      updatedAt: 1700000000000,
      lastAccessedAt: 1700000000000,
      decayPolicy: "linear",
      source: "user_speech",
      tags: ["t1"],
      metadata: {},
    };
    writeJsonl("episodic", [JSON.stringify(validRecord), "{ this is not valid json"]);

    const adapter = new JsonlPersistenceAdapter(dir);
    const snapshot = await adapter.loadAll();

    // Valid record survives.
    expect(snapshot.episodic).toHaveLength(1);
    expect(snapshot.episodic[0].records).toHaveLength(1);
    expect(snapshot.episodic[0].records[0].id).toBe("e-1");

    // Malformed count is observable.
    expect(adapter.getLastMalformedCount("episodic")).toBe(1);

    // Logger warned with line number + sample.
    expect(warnSpy).toHaveBeenCalled();
    const firstCall = warnSpy.mock.calls[0].join(" ");
    expect(firstCall).toContain("malformed");
    expect(firstCall).toContain("L2");
  });

  it("yields zero valid records when the entire file is malformed", async () => {
    writeJsonl("episodic", ["garbage 1", "garbage 2", "garbage 3"]);

    const adapter = new JsonlPersistenceAdapter(dir);
    const snapshot = await adapter.loadAll();

    expect(snapshot.episodic).toHaveLength(0);
    expect(adapter.getLastMalformedCount("episodic")).toBe(3);
  });

  it("clears the malformed count for a layer when reload sees no errors", async () => {
    writeJsonl("episodic", ["broken json"]);
    const adapter = new JsonlPersistenceAdapter(dir);
    await adapter.loadAll();
    expect(adapter.getLastMalformedCount("episodic")).toBe(1);

    // Replace with valid content.
    const valid = {
      id: "e-clean",
      userId: "u1",
      layer: "episodic",
      content: "clean",
      confidence: 0.5,
      sensitivity: "low",
      createdAt: 1700000000000,
      updatedAt: 1700000000000,
      lastAccessedAt: 1700000000000,
      decayPolicy: "linear",
      source: "user_speech",
      tags: [],
      metadata: {},
    };
    writeJsonl("episodic", [JSON.stringify(valid)]);

    await adapter.loadAll();

    expect(adapter.getLastMalformedCount("episodic")).toBe(0);
  });

  it("returns 0 for layers that never had malformed lines", async () => {
    const adapter = new JsonlPersistenceAdapter(dir);
    expect(adapter.getLastMalformedCount("episodic")).toBe(0);
    expect(adapter.getLastMalformedCount("working")).toBe(0);
  });
});
