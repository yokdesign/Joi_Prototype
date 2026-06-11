/**
 * DEC-131 rule 8 / Doc 200 / Doc 213 R1-B — server-side min-content gate (pure).
 *
 * After an ASR final and BEFORE LLM dispatch, an utterance that is empty,
 * punctuation-only (e.g. a lone `。` SenseVoice emits for a breath/silence), or a
 * single non-lexical filler (嗯/呃/…) must NOT drive a full spoken reply. This
 * is the SERVER mirror of the client gate
 * (`evaluateMinContentGatePure` in public/debug-console-owner-continuous-voice.js)
 * — identical filler table and semantics so the two layers never disagree.
 *
 * Real short commands (在吗 / 等一下 / 继续 / 讲故事) and meaningful single words
 * (好 / 停 / 对 / 在) are NEVER suppressed: the filler table is intentionally tiny
 * and only an EXACT single-token match suppresses.
 *
 * Pure: no clock, no I/O, no provider, no audio.
 */

/**
 * Non-lexical fillers that, ALONE, must not drive a full spoken reply. Kept in
 * exact sync with the client `MIN_CONTENT_FILLERS`.
 */
export const MIN_CONTENT_FILLERS = [
  "嗯", "呃", "唔", "额", "uh", "um", "erm", "hmm", "mm", "mhm",
] as const;

export type MinContentReason = "empty" | "punctuation_only" | "filler_only" | "accept";

export interface MinContentGateResult {
  suppress: boolean;
  reason: MinContentReason;
  normalized: string;
  core: string;
}

/** Strip whitespace + ASCII/CJK punctuation, leaving only lexical content. */
export function minContentCore(text: string): string {
  return String(text)
    .replace(/\s+/g, "")
    .replace(/[!-/:-@[-`{-~\u3000-\u303f\uff00-\uffef]/g, "");
}

/**
 * Classify a final transcript as empty / punctuation-only / a single filler
 * (all suppressed) vs accept. Mirrors the client `evaluateMinContentGatePure`.
 */
export function evaluateMinContentGate(rawText: unknown): MinContentGateResult {
  const normalized = (typeof rawText === "string" ? rawText : "").trim();
  const core = minContentCore(normalized);
  if (normalized.length === 0) {
    return { suppress: true, reason: "empty", normalized, core };
  }
  if (core.length === 0) {
    return { suppress: true, reason: "punctuation_only", normalized, core };
  }
  const lower = core.toLowerCase();
  for (const filler of MIN_CONTENT_FILLERS) {
    if (filler.toLowerCase() === lower) {
      return { suppress: true, reason: "filler_only", normalized, core };
    }
  }
  return { suppress: false, reason: "accept", normalized, core };
}

/** Env kill-switch: `JOI_MIN_CONTENT_GATE=off` disables server suppression. */
export const MIN_CONTENT_GATE_ENV = "JOI_MIN_CONTENT_GATE" as const;

export function isMinContentGateEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env[MIN_CONTENT_GATE_ENV] !== "off";
}
