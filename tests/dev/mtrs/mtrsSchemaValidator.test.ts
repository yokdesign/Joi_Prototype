/**
 * MTRS basic schema validator tests（DEC-078 Phase 3A R-W7）。
 *
 * Covers Owner OQ §7 required sections / fields → errors, and the
 * optional charter cross-reference → warning.
 */

import { describe, expect, it } from "vitest";

import { validateMtrsSchema } from "../../../src/dev/mtrs/index.js";

function fullSchema(): string {
  return [
    "# Manual Test Record — example",
    "## §0 Front-matter",
    "| record_id | r-1 |",
    "| work_package | WP-x |",
    "| canonical_baseline | abcdef0 |",
    "## §1 Session Metadata",
    "## §2 Test Records",
    "## §3 Evidence Items",
    "## §4 Redline Confirmation / 红线确认",
    "## §7 Non-claims / 非声明",
    "See Docs/51_Manual_Test_Record_System_zh.md.",
  ].join("\n");
}

describe("DEC-078 Phase 3A · validateMtrsSchema — happy paths", () => {
  it("passes on a fully-populated MTRS body", () => {
    const r = validateMtrsSchema(fullSchema());
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it("accepts bare `## §7 Non-claims` (without `/ 非声明`)", () => {
    const c = fullSchema().replace(
      "## §7 Non-claims / 非声明",
      "## §7 Non-claims",
    );
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(true);
  });
});

describe("DEC-078 Phase 3A · validateMtrsSchema — section errors", () => {
  it("errors on missing title", () => {
    const c = fullSchema().replace("# Manual Test Record — example", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S1_MISSING_TITLE");
  });

  it("errors on missing §0 Front-matter", () => {
    const c = fullSchema().replace("## §0 Front-matter", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S2_MISSING_SECTION_0_FRONT_MATTER");
  });

  it("errors on missing §1 Session Metadata", () => {
    const c = fullSchema().replace("## §1 Session Metadata", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S3_MISSING_SECTION_1_SESSION_METADATA");
  });

  it("errors on missing §2 Test Records", () => {
    const c = fullSchema().replace("## §2 Test Records", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S4_MISSING_SECTION_2_TEST_RECORDS");
  });

  it("errors on missing §3 Evidence Items", () => {
    const c = fullSchema().replace("## §3 Evidence Items", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S5_MISSING_SECTION_3_EVIDENCE_ITEMS");
  });

  it("errors on missing §4 Redline", () => {
    const c = fullSchema().replace(
      "## §4 Redline Confirmation / 红线确认",
      "",
    );
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S6_MISSING_SECTION_4_REDLINE");
  });

  it("errors on missing §7 Non-claims (both forms)", () => {
    const c = fullSchema().replace("## §7 Non-claims / 非声明", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S7_MISSING_SECTION_7_NON_CLAIMS");
  });
});

describe("DEC-078 Phase 3A · validateMtrsSchema — field errors", () => {
  it("errors on missing record_id", () => {
    const c = fullSchema().replace("record_id", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S8_MISSING_RECORD_ID");
  });

  it("errors on missing work_package", () => {
    const c = fullSchema().replace("work_package", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S9_MISSING_WORK_PACKAGE");
  });

  it("errors on missing canonical_baseline", () => {
    const c = fullSchema().replace("canonical_baseline", "");
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("S10_MISSING_CANONICAL_BASELINE");
  });
});

describe("DEC-078 Phase 3A · validateMtrsSchema — optional warnings", () => {
  it("warns on missing charter cross-reference (Doc 51 path)", () => {
    const c = fullSchema().replace(
      "Docs/51_Manual_Test_Record_System_zh.md",
      "(no charter link)",
    );
    const r = validateMtrsSchema(c);
    expect(r.ok).toBe(true);
    expect(r.warnings).toContain("S11_MISSING_CHARTER_CROSS_REFERENCE");
  });

  it("non-string content surfaces a single error code", () => {
    const r = validateMtrsSchema(undefined as unknown as string);
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual(["S0_CONTENT_NOT_STRING"]);
  });
});
