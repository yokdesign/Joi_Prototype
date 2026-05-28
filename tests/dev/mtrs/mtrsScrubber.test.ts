/**
 * MTRS server-side scrubber tests（DEC-078 Phase 3A R-W6）。
 *
 * Covers Owner OQ §6 R1..R10 rule fires, plus the no-echo invariant
 * (errors carry only rule codes, never the matching text).
 */

import { describe, expect, it } from "vitest";

import {
  getMtrsScrubberRuleCodes,
  scrubMtrsContent,
} from "../../../src/dev/mtrs/index.js";

describe("DEC-078 Phase 3A · scrubMtrsContent — rule fires", () => {
  it("R0: rejects non-string content", () => {
    const r = scrubMtrsContent(undefined as unknown as string);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R0_CONTENT_NOT_STRING");
  });

  it("R1: rejects OpenAI-style secret (sk-…20+ chars)", () => {
    const r = scrubMtrsContent("hello sk-abcdefghijklmnopqrstuvwxyz hello"); // test-not-real
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R1_SECRET_DETECTED");
    expect(r.errors.join(" ")).not.toContain("sk-abcdefgh");
  });

  it("R2: rejects GitHub PAT token (ghp_/gho_/ghs_/ghu_/ghr_)", () => {
    const r = scrubMtrsContent("token: ghp_aaaaaaaaaaaaaaaaaaaa");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R2_GITHUB_TOKEN_DETECTED");
  });

  it("R3: rejects PEM private key marker", () => {
    const r = scrubMtrsContent("-----BEGIN RSA PRIVATE KEY-----");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R3_PRIVATE_KEY_DETECTED");
  });

  it("R4: rejects macOS `/Users/` path", () => {
    const r = scrubMtrsContent("see /Users/alice/Documents");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R4_MACOS_USERS_PATH_DETECTED");
  });

  it("R5: rejects Windows `C:\\Users\\` path", () => {
    const r = scrubMtrsContent("see C:\\Users\\Alice\\Desktop");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R5_WINDOWS_USERS_PATH_DETECTED");
  });

  it("R6: rejects `.env` file reference", () => {
    const r = scrubMtrsContent("source the .env file");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R6_DOTENV_REFERENCE_DETECTED");
  });

  it("R7: rejects long base64-like blob (>= 200 chars)", () => {
    const blob = "x".repeat(0) + "QUJDREVGRw==".padEnd(220, "A") + "==";
    const r = scrubMtrsContent(blob);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R7_BASE64_BLOB_DETECTED");
  });

  it("R8: rejects raw UUID v4 (unredacted sessionId/turnId)", () => {
    const r = scrubMtrsContent(
      "sessionId: 550e8400-e29b-41d4-a716-446655440000",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R8_UNREDACTED_SESSION_OR_TURN_ID_DETECTED");
  });

  it("R8: rejects sessionId keyword followed by long raw token", () => {
    const r = scrubMtrsContent("sessionId=AbCdEfGhIjKlMnOpQrSt");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R8_UNREDACTED_SESSION_OR_TURN_ID_DETECTED");
  });

  it("R8: accepts canonical short forms S-1234 / T-5678", () => {
    const r = scrubMtrsContent("sessionId: S-1234, turnId: T-5678");
    expect(r.ok).toBe(true);
  });

  it("R9: rejects inline base64 data URI (image)", () => {
    const r = scrubMtrsContent(
      "![pic](data:image/png;base64,iVBORw0KGgo=)",
    );
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R9_INLINE_BINARY_MEDIA_DETECTED");
  });

  it("R9: does NOT flag plain image filename reference", () => {
    const r = scrubMtrsContent("![screenshot](./assets/screenshot.png)");
    // R9 should not fire (no data: prefix); other rules must also be clean.
    expect(r.errors).not.toContain("R9_INLINE_BINARY_MEDIA_DETECTED");
  });

  it("R10: rejects content > 200 KiB", () => {
    const big = "a".repeat(200 * 1024 + 1);
    const r = scrubMtrsContent(big);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("R10_CONTENT_TOO_LARGE");
  });

  it("happy: passes on canonical short MTRS-shaped content", () => {
    const content = [
      "# Manual Test Record — sanity",
      "## §0 Front-matter",
      "## §1 Session Metadata",
      "## §2 Test Records",
      "## §3 Evidence Items",
      "## §4 Redline",
      "## §7 Non-claims / 非声明",
      "record_id work_package canonical_baseline",
      "See Docs/51_Manual_Test_Record_System_zh.md.",
    ].join("\n");
    const r = scrubMtrsContent(content);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
  });
});

describe("DEC-078 Phase 3A · scrubber no-echo invariant", () => {
  it("does NOT echo matched secret text in errors (only rule codes)", () => {
    const secret = "sk-XYZ0123456789ABCDEFGHIJKLMNOP"; // test-not-real
    const r = scrubMtrsContent("payload: " + secret);
    expect(r.ok).toBe(false);
    // The full secret literal MUST NOT appear in the errors envelope, nor
    // any distinctive substring of the secret body (we use "XYZ0123" as a
    // canary that exists ONLY in the secret, not in any rule code).
    for (const e of r.errors) {
      expect(e).not.toContain(secret);
      expect(e).not.toContain("XYZ0123");
      expect(e).not.toContain("sk-XYZ");
    }
    // Rule codes themselves may legitimately contain the word `SECRET`
    // (e.g. `R1_SECRET_DETECTED`); that is the rule-code surface, not a
    // PII echo. We only assert against the matched payload's distinctive
    // body characters.
  });

  it("exposes a closed rule-code list (no PII surface)", () => {
    const codes = getMtrsScrubberRuleCodes();
    expect(codes).toEqual([
      "R1_SECRET_DETECTED",
      "R2_GITHUB_TOKEN_DETECTED",
      "R3_PRIVATE_KEY_DETECTED",
      "R4_MACOS_USERS_PATH_DETECTED",
      "R5_WINDOWS_USERS_PATH_DETECTED",
      "R6_DOTENV_REFERENCE_DETECTED",
      "R7_BASE64_BLOB_DETECTED",
      "R8_UNREDACTED_SESSION_OR_TURN_ID_DETECTED",
      "R9_INLINE_BINARY_MEDIA_DETECTED",
      "R10_CONTENT_TOO_LARGE",
    ]);
  });
});
