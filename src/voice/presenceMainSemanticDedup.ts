export type PresenceMainSemanticDedupDecision = "not_applicable" | "applied" | "skipped";
export type PresenceMainSemanticDedupReason =
  | "presence_acknowledgement_not_requested"
  | "presence_acknowledgement_already_requested"
  | "no_acknowledgement_opening"
  | "empty_after_dedup_guard";
export type PresenceMainSemanticDedupReplacementClass = "acknowledgement_opening_removed" | null;

export interface PresenceMainSemanticDedupMetadata {
  readonly presenceMainSemanticDedupDecision: PresenceMainSemanticDedupDecision;
  readonly presenceMainSemanticDedupReason: PresenceMainSemanticDedupReason;
  readonly presenceMainSemanticDedupAppliedAt: number | null;
  readonly presenceMainSemanticDedupSuppressedOpening: string | null;
  readonly presenceMainSemanticDedupReplacementClass: PresenceMainSemanticDedupReplacementClass;
  readonly presenceMainSemanticDedupLinkedPresenceAssetId: string | null;
  readonly presenceMainSemanticDedupLinkedTurnId: string | null;
}

export interface PresenceMainSemanticDedupInput {
  readonly mainResponseText: string;
  readonly presenceMicroResponseDecision?: string | null;
  readonly presenceMicroResponseTruthStatus?: string | null;
  readonly presenceMicroResponseAssetId?: string | null;
  readonly presenceMicroResponseLinkedTurnId?: string | null;
  readonly nowMs?: number | null;
}

export interface PresenceMainSemanticDedupResult {
  readonly text: string;
  readonly metadata: PresenceMainSemanticDedupMetadata;
}

const ACKNOWLEDGEMENT_OPENINGS = [
  "好的，我在",
  "嗯，我在",
  "我听到了",
  "我在呢",
  "我听着",
  "听到了",
  "在的",
  "在呢",
  "我在",
] as const;

const OPENING_PATTERN = new RegExp(
  `^\s*(${ACKNOWLEDGEMENT_OPENINGS.map(escapeRegExp).join("|")})(?:[\s。！？?!，,、：:；;]*)`,
  "u",
);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function finiteNonNegative(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function boundedString(value: string | null | undefined, maxChars = 80): string | null {
  if (!value) return null;
  return value.length > maxChars ? value.slice(0, maxChars) : value;
}

function isPresenceAcknowledgementAlreadyRequested(input: PresenceMainSemanticDedupInput): boolean {
  if (input.presenceMicroResponseDecision === "playback_requested") return true;
  return input.presenceMicroResponseTruthStatus === "playback_requested_not_yet_observed" ||
    input.presenceMicroResponseTruthStatus === "playback_attempted" ||
    input.presenceMicroResponseTruthStatus === "playback_started" ||
    input.presenceMicroResponseTruthStatus === "played_truthful";
}

function metadata(
  input: PresenceMainSemanticDedupInput,
  decision: PresenceMainSemanticDedupDecision,
  reason: PresenceMainSemanticDedupReason,
  overrides: Partial<PresenceMainSemanticDedupMetadata> = {},
): PresenceMainSemanticDedupMetadata {
  return {
    presenceMainSemanticDedupDecision: decision,
    presenceMainSemanticDedupReason: reason,
    presenceMainSemanticDedupAppliedAt: null,
    presenceMainSemanticDedupSuppressedOpening: null,
    presenceMainSemanticDedupReplacementClass: null,
    presenceMainSemanticDedupLinkedPresenceAssetId: boundedString(input.presenceMicroResponseAssetId),
    presenceMainSemanticDedupLinkedTurnId: boundedString(input.presenceMicroResponseLinkedTurnId),
    ...overrides,
  };
}

export function deduplicatePresenceMainResponseOpening(
  input: PresenceMainSemanticDedupInput,
): PresenceMainSemanticDedupResult {
  const text = input.mainResponseText;
  if (!isPresenceAcknowledgementAlreadyRequested(input)) {
    return {
      text,
      metadata: metadata(input, "not_applicable", "presence_acknowledgement_not_requested"),
    };
  }

  const match = OPENING_PATTERN.exec(text);
  const suppressedOpening = match?.[1] ?? null;
  if (!match || !suppressedOpening) {
    return {
      text,
      metadata: metadata(input, "skipped", "no_acknowledgement_opening"),
    };
  }

  const nextText = text.slice(match[0].length).trimStart();
  if (!nextText) {
    return {
      text,
      metadata: metadata(input, "skipped", "empty_after_dedup_guard"),
    };
  }

  return {
    text: nextText,
    metadata: metadata(input, "applied", "presence_acknowledgement_already_requested", {
      presenceMainSemanticDedupAppliedAt: finiteNonNegative(input.nowMs) ?? Date.now(),
      presenceMainSemanticDedupSuppressedOpening: suppressedOpening,
      presenceMainSemanticDedupReplacementClass: "acknowledgement_opening_removed",
    }),
  };
}
