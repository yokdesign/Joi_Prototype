/**
 * MTRS filename validator tests（DEC-078 Phase 3A R-W5）。
 *
 * Covers Owner OQ §5 locked rules: schema regex, ASCII guard, charset
 * `[a-z0-9._-]`, rejection of `..` / `/` / `\` / absolute paths /
 * non-`.md` / `Docs/` prefix / empty filename.
 */

import { describe, expect, it } from "vitest";

import {
  MTRS_FILENAME_SCHEMA_RE,
  validateMtrsFilename,
} from "../../../src/dev/mtrs/index.js";

describe("DEC-078 Phase 3A · validateMtrsFilename — happy path", () => {
  it("accepts canonical MTRS filename and yields the canonical target path", () => {
    const result = validateMtrsFilename(
      "2026-05-28_wp-a5-full-rehearsal_standard.md",
    );
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.targetRelPath).toBe(
      "Docs/Manual_Test_Records/2026-05-28_wp-a5-full-rehearsal_standard.md",
    );
  });

  it.each([
    "2026-05-28_wp-a5-full-rehearsal_standard.md",
    "2026-01-01_wp-tui-phase-1-prototype_smoke.md",
    "2026-12-31_wp-a5-rehearsal-operator-phase-3a-validate-only_baseline.md",
  ])("accepts canonical schema variant: %s", (name) => {
    expect(validateMtrsFilename(name).ok).toBe(true);
  });
});

describe("DEC-078 Phase 3A · validateMtrsFilename — rejection cases", () => {
  it("rejects non-string input", () => {
    const r = validateMtrsFilename(undefined);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F1_FILENAME_NOT_STRING");
  });

  it("rejects empty string", () => {
    const r = validateMtrsFilename("");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F2_FILENAME_EMPTY");
  });

  it("rejects > 256 char filenames", () => {
    const long = "2026-05-28_" + "a".repeat(260) + "_x.md";
    const r = validateMtrsFilename(long);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F3_FILENAME_TOO_LONG");
  });

  it("rejects non-ASCII (CJK)", () => {
    const r = validateMtrsFilename(
      "2026-05-28_wp-a5-彩排_standard.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F4_FILENAME_NON_ASCII");
  });

  it("rejects path-traversal `..`", () => {
    const r = validateMtrsFilename(
      "2026-05-28_wp-a5-full-rehearsal_..md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F5_FILENAME_PATH_TRAVERSAL");
  });

  it("rejects forward slash", () => {
    const r = validateMtrsFilename(
      "2026-05-28_wp-a5/escape_standard.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F6_FILENAME_CONTAINS_FORWARD_SLASH");
  });

  it("rejects backslash", () => {
    const r = validateMtrsFilename(
      "2026-05-28_wp-a5\\escape_standard.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F7_FILENAME_CONTAINS_BACKSLASH");
  });

  it("rejects POSIX absolute path", () => {
    const r = validateMtrsFilename(
      "/etc/passwd",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F8_FILENAME_ABSOLUTE_PATH");
  });

  it("rejects Windows-style absolute path", () => {
    const r = validateMtrsFilename(
      "C:\\Users\\evil\\foo.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F8_FILENAME_ABSOLUTE_PATH");
  });

  it("rejects tilde home-relative path", () => {
    const r = validateMtrsFilename(
      "~user/foo.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F8_FILENAME_ABSOLUTE_PATH");
  });

  it("rejects `Docs/` prefix", () => {
    const r = validateMtrsFilename(
      "Docs/Manual_Test_Records/2026-05-28_wp-a5-full-rehearsal_standard.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F9_FILENAME_HAS_DOCS_PREFIX");
  });

  it("rejects non-.md extension", () => {
    const r = validateMtrsFilename(
      "2026-05-28_wp-a5-full-rehearsal_standard.txt",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F10_FILENAME_NOT_MARKDOWN");
  });

  it("rejects uppercase letters (charset rule)", () => {
    const r = validateMtrsFilename(
      "2026-05-28_WP-A5-Full-Rehearsal_Standard.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F11_FILENAME_DISALLOWED_CHAR");
  });

  it("rejects schema-mismatched (no date prefix)", () => {
    const r = validateMtrsFilename(
      "wp-a5-full-rehearsal_standard.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F12_FILENAME_SCHEMA_MISMATCH");
  });

  it("rejects schema-mismatched (no second underscore)", () => {
    const r = validateMtrsFilename(
      "2026-05-28_wp-a5-full-rehearsal.md",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("F12_FILENAME_SCHEMA_MISMATCH");
  });
});

describe("DEC-078 Phase 3A · MTRS_FILENAME_SCHEMA_RE — exported regex", () => {
  it("matches canonical name", () => {
    expect(
      MTRS_FILENAME_SCHEMA_RE.test(
        "2026-05-28_wp-a5-full-rehearsal_standard.md",
      ),
    ).toBe(true);
  });
  it("does not match traversal", () => {
    expect(MTRS_FILENAME_SCHEMA_RE.test("../etc/passwd")).toBe(false);
  });
});
