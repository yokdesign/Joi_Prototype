/**
 * Stage-direction sanitizer for TTS input (Doc 28 GAP-06 — Phase 2 P0).
 *
 * Strip markdown-style stage directions like `*安静地在这里*` from the string
 * that will be handed to the TTS engine so the engine does not narrate the
 * direction itself. The captured tokens are optionally returned as `hints` so
 * downstream callers (the OpenRouter provider) can feed them into the
 * fallback-instructions pipeline as a prosody tiebreaker.
 *
 * Phase 2 P0 contract (per Doc 28 §3 priority #2):
 *   - Strip-only. The sanitizer never rewrites markers into instructions on
 *     its own; turning `*...*` into prosody steering is the OpenRouter
 *     provider's job via `buildFallbackInstructionsFromText`.
 *   - Used on the TTS-engine branch only. Assistant text bound for
 *     `turn_finished.assistantText`, `debug_snapshot`, MemoryManager, and
 *     the avatar viseme stream continues to see raw `*...*`.
 *   - Cross-line `*foo\nbar*` is intentionally NOT stripped — the regex is
 *     newline-aware (the inner class excludes `\n`). Cross-line stage
 *     directions are rare in LLM output and stripping them risks eating
 *     legitimate `*` characters across paragraphs.
 *   - Underscore emphasis `_italic_` is intentionally NOT handled; that is
 *     a separate (out-of-scope) GAP-06-ext concern.
 *
 * This file is dependency-free on purpose: it sits below `src/providers/**`
 * and never imports from `src/types.ts`, `src/providers/interfaces.ts`, or
 * any frozen module. Both TTS providers depend on it; no other consumer.
 *
 * 适用范围 / Scope (中文):
 *   - Phase 2 P0 在默认 streamSpeak 路径（Mock TTS 与 OpenRouter TTS）一起
 *     strip `*...*`，不进入 TTS 引擎，不污染 WebSocket / Memory / Unity
 *     其它分支。
 *   - 仅 TTS branch 使用；assistant text / debug snapshot / memory / Unity
 *     viseme 路径继续看到 raw text。
 *   - 不处理 underscore italic，不跨行 strip。
 */

/**
 * Matches a balanced `*…*` pair where the inner text contains no newline and
 * no further `*`. Greedy enough to capture full directions, conservative
 * enough not to splice unrelated paragraphs together.
 */
const STAGE_DIRECTION_PATTERN = /\*([^\n*]+)\*/g;

/** Collapse runs of horizontal whitespace left by removed markers. */
const ADJACENT_HORIZONTAL_WHITESPACE = /[ \t]{2,}/g;

/** Collapse runs of >=3 newlines into a single blank line. */
const EXCESS_BLANK_LINES = /\n{3,}/g;

/**
 * Strip `*…*` stage directions and return `{ cleanText, hints }`.
 *
 * Behavior contract:
 *   - Every match of `STAGE_DIRECTION_PATTERN` is replaced with the empty
 *     string in `cleanText`.
 *   - The inner content of each match is trimmed; non-empty trimmed tokens
 *     are appended to `hints` in input order. Whitespace-only inner content
 *     is dropped (never appears in `hints`).
 *   - Adjacent horizontal whitespace left by deletion is collapsed to a
 *     single space; runs of three or more newlines are collapsed to a blank
 *     line. The final `cleanText` is trimmed.
 *   - Pure: no I/O, no Date.now, no logging, no global mutation.
 */
export function sanitizeStageDirectionsWithHints(
  text: string,
): { cleanText: string; hints: string[] } {
  const hints: string[] = [];
  const cleanText = text
    .replace(STAGE_DIRECTION_PATTERN, (_match, inner: string) => {
      const trimmed = inner.trim();
      if (trimmed.length > 0) hints.push(trimmed);
      return "";
    })
    .replace(ADJACENT_HORIZONTAL_WHITESPACE, " ")
    .replace(EXCESS_BLANK_LINES, "\n\n")
    .trim();
  return { cleanText, hints };
}

/**
 * Convenience wrapper for callers (e.g. Mock TTS) that only need the
 * stripped text and never inspect captured hints. Provably equivalent to
 * `sanitizeStageDirectionsWithHints(text).cleanText`.
 */
export function stripStageDirections(text: string): string {
  return sanitizeStageDirectionsWithHints(text).cleanText;
}

/**
 * Backward-compatible alias for the previous in-file export that lived in
 * `openRouterTtsProbeProvider.ts`. Callers (current or future) importing
 * `sanitizeStageDirections` continue to resolve to this single source of
 * truth, so prior code paths and any external reference to the old name
 * stay valid without modification.
 */
export { sanitizeStageDirectionsWithHints as sanitizeStageDirections };
