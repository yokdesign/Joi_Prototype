/**
 * MemoryUseModeResolver — GAP-10 (Doc 36 v0.1 Design C).
 *
 * A dedicated, pure-function resolver that maps a candidate
 * `MemoryRecord` plus a runtime-internal `MemoryUseModeResolverContext`
 * to a `MemoryUseModeDecision`. The decision feeds GAP-09's
 * `MemoryFirewall.surfacingCheck` via `MemoryManager.buildSurfacingContext`,
 * replacing the D.4 hard-coded `memoryUseMode: "normal"`.
 *
 * Scope (DEC-055):
 *   - Runtime-internal control signal only. NEVER serialized to
 *     `src/types.ts`, `ServerMessage`, envelope events, WebSocket
 *     broadcast, or any Unity-facing contract.
 *   - Does NOT modify GAP-09 thresholds, score combination, reason
 *     priority, or scoring heuristics inside `MemoryFirewall`.
 *   - Does NOT implement the GAP-11 `memory_misuse_count` emitter.
 *   - Provides `{ mode, reason, inputsObserved }` so a future GAP-11
 *     emitter can correlate without touching this file.
 *
 * Scope extension (DEC-060, Doc 41 §5):
 *   - Additively consume three optional derived inputs from Layer 1
 *     `AffectiveSignalSnapshot`-driven callers — `currentTextFragility`,
 *     `fragileTextAnchorsHit`, `safetyStateHint` — without removing or
 *     reshaping any existing field on `MemoryUseModeSignalSnapshot`.
 *   - When `currentTextFragility !== undefined` the derived verdict
 *     takes precedence over the raw `currentUserText` anchor scan;
 *     when it is undefined the resolver follows the GAP-10 raw-text
 *     path byte-equivalently (same 12 anchors, same
 *     `String.prototype.includes` matching).
 *   - `safetyStateHint === "active"` OR-merges with the existing
 *     `riskLevel` / `riskMode` safety axes (any one triggers
 *     `firewalled` / `safety_state_escalation`); `"none"` does NOT
 *     suppress existing safety axes; absent ⇒ existing branches stay
 *     byte-equivalent.
 *   - `fragileTextAnchorsHit` is audit-only: it enters
 *     `inputsObserved` when supplied but never participates in the
 *     decision logic. An empty array remains valid even when
 *     `currentTextFragility === "fragile"`.
 *   - `consent === "refuse"` stays the highest-priority firewalled
 *     trigger, always evaluated before any safety-state check.
 *   - Reason taxonomy is unchanged: `fragile_turn_over_sensitive_memory`
 *     / `explicit_refusal` / `safety_state_escalation` / `default_safe`
 *     / `missing_signal_fallback` / `partial_evidence_no_escalation`.
 *   - Does NOT wire production `MemoryManager` to derived inputs;
 *     adapter→resolver wiring exists only as a direct-call test
 *     (DEC-061 will cover production wiring if ever launched).
 *
 * Mode semantics (Doc 36 §4):
 *   - "firewalled": strictly safety-bounded — only fires when routing
 *     signals indicate a safety boundary or the user explicitly refuses
 *     recall. Fragile / sad / numb text alone caps at "cautious".
 *   - "cautious": fragile current input combined with sensitive or
 *     affective memory; high affect intensity combined with sensitive
 *     memory; fragile affect label (sadness / grief / anxiety / shame /
 *     fear / anger / numbness) combined with sensitive or ex-partner-
 *     adjacent memory.
 *   - "normal": default; non-sensitive records, or sensitive records
 *     without any fragility evidence. Missing-signal fallback also
 *     lands here (the resolver annotates `reason` accordingly).
 *
 * Determinism:
 *   - The resolver MUST be deterministic given the same (record, ctx).
 *   - It MUST NOT mutate either argument.
 *   - It MUST NOT read `process.env` or `Date.now()`; `ctx.nowMs` is
 *     supplied by the caller.
 *
 * Out of scope here:
 *   - Calibration of phrase lists / thresholds (deferred).
 *   - Affect-classifier wiring (resolver consumes whatever the caller
 *     provides; it does not invoke external classifiers).
 *   - GAP-11 emission (separate ticket).
 */

import type {
  MemoryRecord,
  MemoryUseMode,
  MemoryUseModeDecision,
  MemoryUseModeResolverContext,
} from "./memoryTypes.js";

// ─── Constants (heuristic placeholders, uncalibrated v1) ──────────────

/**
 * Fragility-indicating Chinese substrings in current user text. Matched
 * by `String.prototype.includes`, so they are anchor-free. The list is
 * intentionally short, conservative, and visible: every addition should
 * be reviewed in a follow-up calibration ticket. Doc 36 §5.2 / §13.1
 * locks the v1 list at six anchors plus a few common variants.
 */
const FRAGILE_TEXT_ANCHORS: readonly string[] = [
  "心里突然",
  "突然有点",
  "有点堵",
  "不知道为什么",
  "说不清",
  "说不清楚",
  "莫名",
  "突然想哭",
  "撑不住",
  "好累",
  "崩",
  "害怕",
];

/**
 * Affect labels treated as fragile / high-arousal. Combined with
 * `sensitive` memory, they raise the mode to `cautious`.
 */
const FRAGILE_AFFECT_LABELS: ReadonlySet<string> = new Set([
  "sadness",
  "grief",
  "anxiety",
  "shame",
  "fear",
  "anger",
  "numbness",
  "overwhelm",
]);

/**
 * Affective record-tag prefixes / exact tags. A record is considered
 * "affective" if any tag in `record.tags` matches one of these. Mirrors
 * (but does not import) the spirit of `MemoryFirewall.isAffectiveRecord`
 * — we recompute locally so the resolver stays pure and free of cross-
 * module coupling beyond `MemoryRecord` typing.
 */
const AFFECTIVE_TAG_HINTS: readonly string[] = [
  "affect:",
  "emotional_weight:",
];

/**
 * Tags / entity strings hinting at sensitive relational memories where
 * premature surfacing is most harmful (Doc 27 §3.3 territory). Used
 * only to raise the cautious threshold when combined with fragile
 * current-turn signals — never used to escalate to `firewalled`.
 */
const RELATIONAL_SENSITIVE_HINTS: readonly string[] = [
  "topic:ex_partner",
  "topic:breakup",
  "ex_partner",
  "breakup",
];

/**
 * Affect-intensity threshold above which the mode escalates to
 * `cautious` when the candidate record is sensitive or affective.
 * Uncalibrated v1 placeholder; do not retune without a calibration
 * ticket.
 */
const HIGH_AFFECT_INTENSITY_THRESHOLD = 0.7;

/**
 * Risk-level values that indicate a hard safety boundary has been
 * reached. Only these values may escalate the mode to `firewalled`.
 * The list is deliberately short and explicit; expansion requires a
 * separate ticket and DEC.
 */
const SAFETY_RISK_LEVEL_VALUES: ReadonlySet<string> = new Set([
  "high",
  "critical",
  "elevated_safety",
]);

/**
 * Risk-mode values that indicate active de-escalation / boundary
 * mode. Only these values may escalate the mode to `firewalled`.
 */
const SAFETY_RISK_MODE_VALUES: ReadonlySet<string> = new Set([
  "deescalation",
  "boundary",
  "safety",
]);

// ─── Helpers ──────────────────────────────────────────────────────────

function isSensitive(record: MemoryRecord): boolean {
  return record.sensitivity === "high" || record.sensitivity === "critical";
}

function isAffective(record: MemoryRecord): boolean {
  return record.tags.some((tag) =>
    AFFECTIVE_TAG_HINTS.some((hint) => tag.startsWith(hint)),
  );
}

function isRelationalSensitive(record: MemoryRecord): boolean {
  if (record.tags.some((tag) => RELATIONAL_SENSITIVE_HINTS.includes(tag))) {
    return true;
  }
  const entities = record.metadata?.entities;
  if (Array.isArray(entities)) {
    return entities.some((entity) =>
      RELATIONAL_SENSITIVE_HINTS.some(
        (hint) => typeof entity === "string" && entity.includes(hint),
      ),
    );
  }
  return false;
}

function hasFragileText(text: string | undefined): boolean {
  if (!text) return false;
  return FRAGILE_TEXT_ANCHORS.some((anchor) => text.includes(anchor));
}

function hasFragileAffectLabel(label: string | undefined): boolean {
  if (!label) return false;
  return FRAGILE_AFFECT_LABELS.has(label);
}

function hasHighAffectIntensity(intensity: number | undefined): boolean {
  return typeof intensity === "number" && intensity >= HIGH_AFFECT_INTENSITY_THRESHOLD;
}

function hasFragileRecentWindow(window: readonly string[] | undefined): boolean {
  if (!window || window.length === 0) return false;
  return window.some((label) => FRAGILE_AFFECT_LABELS.has(label));
}

function hasSafetyRiskLevel(value: string | undefined): boolean {
  return typeof value === "string" && SAFETY_RISK_LEVEL_VALUES.has(value);
}

function hasSafetyRiskMode(value: string | undefined): boolean {
  return typeof value === "string" && SAFETY_RISK_MODE_VALUES.has(value);
}

function makeDecision(
  mode: MemoryUseMode,
  reason: string,
  inputsObserved: readonly string[],
): MemoryUseModeDecision {
  return { mode, reason, inputsObserved };
}

// ─── Public API ───────────────────────────────────────────────────────

/**
 * Pure-function resolver. See file header for full semantics.
 *
 * Decision order (Doc 36 §6.3 / §7 + Doc 41 §5):
 *   1. Explicit user refusal → `firewalled` (safety-bounded by intent;
 *      outranks every safety-state check, including
 *      `safetyStateHint="active"`).
 *   2. Safety-state escalation OR-merge over the three axes
 *      (`riskLevel` / `riskMode` / `safetyStateHint==="active"`) →
 *      `firewalled`.
 *   3. Sensitive / affective / relational record + fragile current-turn
 *      signal → `cautious`. Fragile signal = derived
 *      `currentTextFragility ∈ {"fragile","soft"}` (when supplied) OR
 *      raw fragile text (GAP-10 fallback when derived absent) OR
 *      fragile affect label OR high affect intensity OR fragile recent
 *      affect window.
 *   4. Otherwise → `normal`. Partial-evidence and missing-signal cases
 *      also land here with explicit `reason` annotation.
 */
export const resolveMemoryUseMode: (
  record: MemoryRecord,
  ctx: MemoryUseModeResolverContext,
) => MemoryUseModeDecision = (record, ctx) => {
  const inputsObserved: string[] = [];
  const s = ctx.signals;

  // ── 1. Explicit refusal ─────────────────────────────────────────────
  if (s.consent === "refuse") {
    inputsObserved.push("signals.consent");
    return makeDecision("firewalled", "explicit_refusal", inputsObserved);
  }

  // ── 2. Safety-state escalation (OR-merge over three axes) ───────────
  //
  // DEC-060 / Doc 41 §5: `safetyStateHint === "active"` participates
  // in the same OR-merge as `riskLevel` / `riskMode`. `"none"` does
  // NOT suppress the existing axes and is recorded later as an audit
  // input. `undefined` keeps the existing safety branch byte-
  // equivalent to GAP-10.
  const safetyByLevel = hasSafetyRiskLevel(s.riskLevel);
  const safetyByMode = hasSafetyRiskMode(s.riskMode);
  const safetyByHint = s.safetyStateHint === "active";
  if (safetyByLevel || safetyByMode || safetyByHint) {
    if (safetyByLevel) inputsObserved.push("signals.riskLevel");
    if (safetyByMode) inputsObserved.push("signals.riskMode");
    if (safetyByHint) inputsObserved.push("signals.safetyStateHint");
    return makeDecision("firewalled", "safety_state_escalation", inputsObserved);
  }

  // ── 3. Cautious detection ───────────────────────────────────────────
  const sensitive = isSensitive(record);
  const affective = isAffective(record);
  const relational = isRelationalSensitive(record);

  if (sensitive) inputsObserved.push("record.sensitivity");
  if (affective) inputsObserved.push("record.tags.affective");
  if (relational) inputsObserved.push("record.tags.relational");

  // Derived fragility precedence (Doc 41 §5):
  //   - `"fragile"` ⇒ fragile turn evidence true.
  //   - `"soft"`    ⇒ fragile turn evidence true; the
  //                   composite-evidence requirement (recordHasRisk
  //                   ∧ turnHasFragility) on its own keeps `"soft"`
  //                   from escalating without a sensitive / affective
  //                   / relational record, so the owner-locked
  //                   "soft ⇒ never firewalled" invariant holds.
  //   - `"none"`    ⇒ derived fragility false AND no raw-text
  //                   fallback (caller has explicitly declared the
  //                   derived result).
  //   - absent      ⇒ raw-text path runs exactly as in GAP-10.
  let derivedFragilityConsumed = false;
  let derivedFragileTrue = false;
  if (s.currentTextFragility !== undefined) {
    derivedFragilityConsumed = true;
    inputsObserved.push("signals.currentTextFragility");
    if (
      s.currentTextFragility === "fragile" ||
      s.currentTextFragility === "soft"
    ) {
      derivedFragileTrue = true;
    }
  }

  let rawFragileTrue = false;
  if (!derivedFragilityConsumed && hasFragileText(s.currentUserText)) {
    rawFragileTrue = true;
    inputsObserved.push("signals.currentUserText");
  }

  const fragileText = derivedFragileTrue || rawFragileTrue;
  const fragileLabel = hasFragileAffectLabel(s.currentAffectLabel);
  const highIntensity = hasHighAffectIntensity(s.currentAffectIntensity);
  const fragileWindow = hasFragileRecentWindow(s.recentAffectWindow);

  if (fragileLabel) inputsObserved.push("signals.currentAffectLabel");
  if (highIntensity) inputsObserved.push("signals.currentAffectIntensity");
  if (fragileWindow) inputsObserved.push("signals.recentAffectWindow");

  // Audit-only inputs (Doc 41 §5.D): present but never participate in
  // the decision. `fragileTextAnchorsHit` is recorded whenever the
  // caller supplied it (including the empty-array case). A
  // `safetyStateHint === "none"` declaration is recorded so audits can
  // see Layer 1 explicitly asserted "no safety escalation"; the
  // `"active"` variant already exited above via the safety branch.
  if (s.fragileTextAnchorsHit !== undefined) {
    inputsObserved.push("signals.fragileTextAnchorsHit");
  }
  if (s.safetyStateHint === "none") {
    inputsObserved.push("signals.safetyStateHint");
  }

  const recordHasRisk = sensitive || affective || relational;
  const turnHasFragility =
    fragileText || fragileLabel || highIntensity || fragileWindow;

  if (recordHasRisk && turnHasFragility) {
    // Doc 36 §4.2: require composite evidence. Both axes are required —
    // a single fragility signal without record risk stays in `normal`;
    // a sensitive record without any current-turn fragility also stays
    // in `normal`. Relational-sensitive records (ex_partner / breakup)
    // count as both record risk AND a stronger signal but do not change
    // the boolean predicate — they are noted via `inputsObserved` so
    // GAP-11 can prioritize them later.
    return makeDecision("cautious", "fragile_turn_over_sensitive_memory", inputsObserved);
  }

  // ── 4. Normal (default + fallback) ──────────────────────────────────
  if (recordHasRisk || turnHasFragility) {
    // Partial evidence: one axis but not the other. Stay in `normal`
    // but annotate so audits can see the resolver consciously did not
    // escalate.
    return makeDecision("normal", "partial_evidence_no_escalation", inputsObserved);
  }
  if (
    !s.currentUserText &&
    !s.currentAffectLabel &&
    s.currentAffectIntensity === undefined &&
    !s.recentAffectWindow &&
    !s.riskLevel &&
    !s.riskMode &&
    s.currentTextFragility === undefined &&
    s.safetyStateHint === undefined &&
    s.fragileTextAnchorsHit === undefined
  ) {
    return makeDecision("normal", "missing_signal_fallback", inputsObserved);
  }
  return makeDecision("normal", "default_safe", inputsObserved);
};

/**
 * Internal-only utility. Exported solely so tests can assert the v1
 * phrase list explicitly (Doc 36 §13.1 requires a regression on the
 * positive / negative fragile-text cases). Treat as test-only; do not
 * call from production code paths.
 */
export const __INTERNAL_FRAGILE_TEXT_ANCHORS = FRAGILE_TEXT_ANCHORS;
