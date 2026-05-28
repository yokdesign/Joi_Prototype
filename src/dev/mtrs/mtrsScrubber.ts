/**
 * MTRS server-side scrubber（DEC-078 Phase 3A R-W6）。
 *
 * MTRS server-side scrubber (DEC-078 Phase 3A R-W6).
 *
 * 与 `public/debug.html` 中的 client-side scrubber 是 *独立* 实现（Doc 43
 * v0.2 §9.A defense-in-depth pattern）：client scrubber 在生成 draft 时
 * 阻断，server scrubber 在 validate 时再次独立检查。命中规则只回送规则
 * 代号，绝不回显命中正文（避免 405 leak）。
 *
 * Independent of the client-side scrubber in `public/debug.html`
 * (defense-in-depth pattern from Doc 43 v0.2 §9.A): the client scrubber
 * blocks at draft generation, while the server scrubber independently
 * re-checks at validate time. When a rule fires, only the rule code is
 * returned; the matching text is NEVER echoed back (avoids 405 leak).
 *
 * 此模块是 *pure*：无 I/O / 无 `process.env` / 无 `child_process`。
 * Pure module: no I/O, no `process.env`, no `child_process`.
 */

import { MTRS_VALIDATE_MAX_CONTENT_BYTES } from "./mtrsConfig.js";

export interface MtrsScrubResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

interface ScrubRule {
  readonly code: string;
  readonly test: (s: string) => boolean;
}

const RULES: readonly ScrubRule[] = [
  {
    code: "R1_SECRET_DETECTED",
    test: (s) => /sk-[A-Za-z0-9]{20,}/.test(s),
  },
  {
    code: "R2_GITHUB_TOKEN_DETECTED",
    test: (s) => /\bgh[posru]_[A-Za-z0-9]{16,}/.test(s),
  },
  {
    code: "R3_PRIVATE_KEY_DETECTED",
    test: (s) => s.includes("-----BEGIN"),
  },
  {
    code: "R4_MACOS_USERS_PATH_DETECTED",
    test: (s) => /(^|[\s"'`(\[<])\/Users\//.test(s),
  },
  {
    code: "R5_WINDOWS_USERS_PATH_DETECTED",
    test: (s) => /C:\\Users\\/i.test(s),
  },
  {
    code: "R6_DOTENV_REFERENCE_DETECTED",
    test: (s) =>
      // Match `.env` only when it looks like a file reference, NOT inside
      // a markdown filename like `.envoy.md` etc. We also avoid matching
      // "environment.env" by requiring a non-word boundary before `.env`.
      /(?:^|[\s"'`(\[<\/\\])\.env(?:[\s"'`)\]>:,;]|\.local|\.production|$)/i.test(s),
  },
  {
    code: "R7_BASE64_BLOB_DETECTED",
    // ≥ 200 consecutive base64-alphabet chars with optional padding. This is
    // unlikely in ordinary prose (which contains whitespace / punctuation),
    // so 200 is a comfortable threshold against false positives.
    test: (s) => /[A-Za-z0-9+/]{200,}={0,2}/.test(s),
  },
  {
    code: "R8_UNREDACTED_SESSION_OR_TURN_ID_DETECTED",
    test: (s) => {
      // Raw UUID v4 form (most common sessionId / turnId on-disk shape).
      if (
        /\b[0-9a-f]{8}-[0-9a-f]{4}-[14][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i.test(
          s,
        )
      ) {
        return true;
      }
      // `sessionId`/`turnId` keyword followed by a long unredacted token,
      // excluding the canonical short forms `S-1234` / `T-5678`.
      const kwMatch = s.match(
        /\b(?:session_?id|turn_?id)\b\s*[=:]\s*"?([^"\s,}\]]+)/gi,
      );
      if (kwMatch) {
        for (const m of kwMatch) {
          const v = m.replace(/.*[=:]\s*"?/, "").trim();
          if (/^[ST]-\d+$/.test(v)) continue;
          if (v.length >= 12 && /^[A-Za-z0-9_-]+$/.test(v)) return true;
        }
      }
      return false;
    },
  },
  {
    code: "R9_INLINE_BINARY_MEDIA_DETECTED",
    // Inline binary embeds (data URI) are the only Phase 3A binary surface
    // we care about. References like "screenshot.png" are FINE because they
    // are file pointers, not binary payloads.
    test: (s) =>
      /data:(?:image|video|audio|application\/octet-stream)\/?[A-Za-z0-9.+-]*;base64,/i.test(
        s,
      ),
  },
  {
    code: "R10_CONTENT_TOO_LARGE",
    test: (s) => Buffer.byteLength(s, "utf8") > MTRS_VALIDATE_MAX_CONTENT_BYTES,
  },
];

export function scrubMtrsContent(content: unknown): MtrsScrubResult {
  if (typeof content !== "string") {
    return { ok: false, errors: ["R0_CONTENT_NOT_STRING"] };
  }
  const errors: string[] = [];
  for (const rule of RULES) {
    if (rule.test(content)) {
      errors.push(rule.code);
    }
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, errors: [] };
}

/** Test-only：暴露规则代号清单，给 test fixture / docs 反射用。 */
export function getMtrsScrubberRuleCodes(): readonly string[] {
  return RULES.map((r) => r.code);
}
