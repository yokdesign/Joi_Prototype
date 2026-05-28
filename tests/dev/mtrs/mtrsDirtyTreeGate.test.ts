/**
 * MTRS dirty-tree gate unit tests（DEC-078 Phase 3B R-W8）。
 *
 * Pure-function tests; no I/O, no `git` invocation. Covers:
 *   - clean working tree → authorized;
 *   - sole Walla WEM untracked report → authorized;
 *   - any unrelated M / A / D / ?? line → unauthorized + error code;
 *   - Walla WEM file in a modified (M) status → unauthorized
 *     (kickoff §3: untracked-only exception);
 *   - no real file path leakage in the returned `reasons` (rule code only).
 */

import { describe, expect, it } from "vitest";

import {
  decideMtrsDirtyTree,
  isWallaWemUntrackedPorcelainLine,
} from "../../../src/dev/mtrs/index.js";

const WALLA_UNTRACKED_LINE =
  '?? "Docs/Manus_Reports/Walla \\346\\203\\205\\346\\204\\237\\346\\250\\241\\345\\236\\213\\357\\274\\210WEM\\357\\274\\211\\345\\234\\250 HIMO Core Runtime \\344\\270\\255\\347\\232\\204\\346\\212\\200\\346\\234\\257\\345\\256\\236\\347\\216\\260\\350\\223\\235\\345\\233\\276.md"';

const WALLA_UNTRACKED_LINE_UNQUOTED =
  "?? Docs/Manus_Reports/Walla_WEM_emotion_model.md";

const WALLA_UNTRACKED_LINE_CHINESE =
  "?? Docs/Manus_Reports/情感模型分析报告.md";

describe("DEC-078 Phase 3B · isWallaWemUntrackedPorcelainLine", () => {
  it("recognizes the canonical quoted Walla WEM untracked line", () => {
    expect(isWallaWemUntrackedPorcelainLine(WALLA_UNTRACKED_LINE)).toBe(true);
  });

  it("recognizes an unquoted Walla WEM untracked line", () => {
    expect(isWallaWemUntrackedPorcelainLine(WALLA_UNTRACKED_LINE_UNQUOTED)).toBe(
      true,
    );
  });

  it("recognizes the Chinese 情感模型 marker variant", () => {
    expect(isWallaWemUntrackedPorcelainLine(WALLA_UNTRACKED_LINE_CHINESE)).toBe(
      true,
    );
  });

  it("rejects a modified (M) Walla WEM line — only untracked is allowed", () => {
    expect(
      isWallaWemUntrackedPorcelainLine(
        " M Docs/Manus_Reports/Walla_WEM_emotion_model.md",
      ),
    ).toBe(false);
  });

  it("rejects a deleted (D) Walla WEM line", () => {
    expect(
      isWallaWemUntrackedPorcelainLine(
        " D Docs/Manus_Reports/Walla_WEM_emotion_model.md",
      ),
    ).toBe(false);
  });

  it("rejects untracked file outside Docs/Manus_Reports/", () => {
    expect(
      isWallaWemUntrackedPorcelainLine("?? Docs/Other/Walla_WEM_report.md"),
    ).toBe(false);
  });

  it("rejects untracked file inside Manus_Reports without Walla / WEM marker", () => {
    expect(
      isWallaWemUntrackedPorcelainLine("?? Docs/Manus_Reports/unrelated.md"),
    ).toBe(false);
  });

  it("rejects non-string inputs gracefully", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isWallaWemUntrackedPorcelainLine(123 as any)).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isWallaWemUntrackedPorcelainLine(null as any)).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isWallaWemUntrackedPorcelainLine(undefined as any)).toBe(false);
  });
});

describe("DEC-078 Phase 3B · decideMtrsDirtyTree", () => {
  it("authorizes an empty (clean) porcelain", () => {
    const d = decideMtrsDirtyTree("");
    expect(d.authorized).toBe(true);
    expect(d.clean).toBe(true);
    expect(d.onlyWallaWemUntracked).toBe(false);
    expect(d.unauthorizedDirtyCount).toBe(0);
    expect(d.reasons).toEqual([]);
  });

  it("authorizes when only Walla WEM untracked is present", () => {
    const d = decideMtrsDirtyTree(WALLA_UNTRACKED_LINE + "\n");
    expect(d.authorized).toBe(true);
    expect(d.clean).toBe(false);
    expect(d.onlyWallaWemUntracked).toBe(true);
    expect(d.unauthorizedDirtyCount).toBe(0);
    expect(d.reasons).toEqual([]);
  });

  it("rejects when one unrelated modified file is present", () => {
    const d = decideMtrsDirtyTree(" M README.md\n");
    expect(d.authorized).toBe(false);
    expect(d.clean).toBe(false);
    expect(d.onlyWallaWemUntracked).toBe(false);
    expect(d.unauthorizedDirtyCount).toBe(1);
    expect(d.reasons).toEqual(["E_DIRTY_TREE_REJECTED"]);
  });

  it("rejects when Walla WEM untracked + unrelated modified are mixed", () => {
    const d = decideMtrsDirtyTree(
      WALLA_UNTRACKED_LINE + "\n" + " M README.md\n",
    );
    expect(d.authorized).toBe(false);
    expect(d.unauthorizedDirtyCount).toBe(1);
    expect(d.reasons).toEqual(["E_DIRTY_TREE_REJECTED"]);
  });

  it("rejects when staged add is present", () => {
    const d = decideMtrsDirtyTree("A  CHANGELOG.md\n");
    expect(d.authorized).toBe(false);
    expect(d.unauthorizedDirtyCount).toBe(1);
  });

  it("rejects when staged delete is present", () => {
    const d = decideMtrsDirtyTree(" D src/foo.ts\n");
    expect(d.authorized).toBe(false);
    expect(d.unauthorizedDirtyCount).toBe(1);
  });

  it("counts multiple unauthorized entries correctly", () => {
    const d = decideMtrsDirtyTree(
      " M README.md\n" +
        " M CHANGELOG.md\n" +
        "?? tmp/note.md\n" +
        WALLA_UNTRACKED_LINE +
        "\n",
    );
    expect(d.authorized).toBe(false);
    expect(d.unauthorizedDirtyCount).toBe(3);
    expect(d.reasons).toEqual(["E_DIRTY_TREE_REJECTED"]);
  });

  it("never leaks real file paths in `reasons` (rule code only)", () => {
    const d = decideMtrsDirtyTree(
      " M Docs/secret-internal-doc-please-do-not-leak.md\n",
    );
    expect(d.authorized).toBe(false);
    for (const reason of d.reasons) {
      expect(reason).not.toContain("secret-internal-doc-please-do-not-leak");
      expect(reason).not.toContain("Docs/");
    }
  });
});
