export const PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION = "dec-147-v1" as const;
export const DEFAULT_PRESENCE_MICRO_RESPONSE_CADENCE_WINDOW_MS = 120_000;

export type PresenceMicroResponseAssetClass = "acknowledgement_listening" | "presence_generic" | "unknown";
export type PresenceMicroResponseCadenceDecision = "allowed" | "suppressed" | "not_applicable";
export type PresenceMicroResponseCadenceReason =
  | "first_eligible_presence"
  | "outside_cadence_window"
  | "asset_class_changed"
  | "cooldown_window_handles_repeat"
  | "repeat_asset_within_cadence_window"
  | "repeat_acknowledgement_class_within_cadence_window"
  | "not_applicable";
export type PresenceMicroResponseContextGatingDecision = "not_applicable" | "applied" | "skipped";
export type PresenceMicroResponseContextGatingReason =
  | "no_recent_rejected_strategy_class"
  | "recent_rejected_strategy_removed"
  | "rejected_strategy_not_present";
export type PresenceMicroResponseRejectedStrategyClass = "quiet_wait_option_rejected" | null;

export interface PresenceMicroResponseCadencePrevious {
  readonly assetId: string | null;
  readonly assetClass: PresenceMicroResponseAssetClass | string | null;
  readonly requestedAtMs: number | null;
  readonly linkedTurnId?: string | null;
}

export interface PresenceMicroResponseCadenceContextMetadata {
  readonly presenceMicroResponseCadenceDecision: PresenceMicroResponseCadenceDecision;
  readonly presenceMicroResponseCadenceReason: PresenceMicroResponseCadenceReason;
  readonly presenceMicroResponseCadenceWindowMs: number | null;
  readonly presenceMicroResponsePreviousAssetId: string | null;
  readonly presenceMicroResponsePreviousAssetClass: string | null;
  readonly presenceMicroResponseSuppressedRepeatAssetId: string | null;
  readonly presenceMicroResponseContextGatingDecision: PresenceMicroResponseContextGatingDecision;
  readonly presenceMicroResponseContextGatingReason: PresenceMicroResponseContextGatingReason;
  readonly presenceMicroResponseRejectedStrategyClass: PresenceMicroResponseRejectedStrategyClass;
  readonly presenceMicroResponseAlternativeAssetClass: string | null;
  readonly presenceMicroResponseCadenceContextPolicyVersion: typeof PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION;
  readonly presenceMicroResponseCadenceLinkedTurnId: string | null;
}

export interface PresenceMicroResponseCadenceContextGateInput {
  readonly assetId: string;
  readonly assetClass: PresenceMicroResponseAssetClass | string;
  readonly nowMs: number;
  readonly linkedTurnId?: string | null;
  readonly previous?: PresenceMicroResponseCadencePrevious | null;
  readonly cooldownMs?: number | null;
  readonly cadenceWindowMs?: number | null;
}

export interface PresenceMicroResponseCadenceContextGateResult {
  readonly allowed: boolean;
  readonly metadata: PresenceMicroResponseCadenceContextMetadata;
}

export interface PresenceContextRejectedStrategyGateInput {
  readonly text: string;
  readonly rejectedStrategyClass?: PresenceMicroResponseRejectedStrategyClass;
  readonly linkedTurnId?: string | null;
  readonly nowMs?: number | null;
}

export interface PresenceContextRejectedStrategyGateResult {
  readonly text: string;
  readonly metadata: PresenceMicroResponseCadenceContextMetadata;
}

function finiteNonNegative(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function boundedString(value: string | null | undefined, maxChars = 80): string | null {
  if (!value) return null;
  return value.length > maxChars ? value.slice(0, maxChars) : value;
}

function normalizeAssetClass(value: string | null | undefined): PresenceMicroResponseAssetClass | string | null {
  if (!value) return null;
  if (value === "acknowledgement_listening" || value === "presence_generic" || value === "unknown") return value;
  return boundedString(value, 80);
}

function baseMetadata(
  linkedTurnId: string | null | undefined,
  overrides: Partial<PresenceMicroResponseCadenceContextMetadata> = {},
): PresenceMicroResponseCadenceContextMetadata {
  return {
    presenceMicroResponseCadenceDecision: "not_applicable",
    presenceMicroResponseCadenceReason: "not_applicable",
    presenceMicroResponseCadenceWindowMs: null,
    presenceMicroResponsePreviousAssetId: null,
    presenceMicroResponsePreviousAssetClass: null,
    presenceMicroResponseSuppressedRepeatAssetId: null,
    presenceMicroResponseContextGatingDecision: "not_applicable",
    presenceMicroResponseContextGatingReason: "no_recent_rejected_strategy_class",
    presenceMicroResponseRejectedStrategyClass: null,
    presenceMicroResponseAlternativeAssetClass: null,
    presenceMicroResponseCadenceContextPolicyVersion: PRESENCE_MICRO_RESPONSE_CADENCE_CONTEXT_POLICY_VERSION,
    presenceMicroResponseCadenceLinkedTurnId: boundedString(linkedTurnId),
    ...overrides,
  };
}

function cadenceMetadata(
  input: PresenceMicroResponseCadenceContextGateInput,
  decision: PresenceMicroResponseCadenceDecision,
  reason: PresenceMicroResponseCadenceReason,
  overrides: Partial<PresenceMicroResponseCadenceContextMetadata> = {},
): PresenceMicroResponseCadenceContextMetadata {
  const previous = input.previous ?? null;
  return baseMetadata(input.linkedTurnId, {
    presenceMicroResponseCadenceDecision: decision,
    presenceMicroResponseCadenceReason: reason,
    presenceMicroResponseCadenceWindowMs:
      finiteNonNegative(input.cadenceWindowMs) ?? DEFAULT_PRESENCE_MICRO_RESPONSE_CADENCE_WINDOW_MS,
    presenceMicroResponsePreviousAssetId: boundedString(previous?.assetId),
    presenceMicroResponsePreviousAssetClass: normalizeAssetClass(previous?.assetClass ?? null),
    ...overrides,
  });
}

function isAcknowledgementClass(value: string | null | undefined): boolean {
  return value === "acknowledgement_listening";
}

export function classifyPresenceMicroResponseAssetClass(input: {
  readonly assetId?: string | null;
  readonly registryId?: string | null;
  readonly category?: string | null;
  readonly textLabel?: string | null;
}): PresenceMicroResponseAssetClass {
  const text = input.textLabel ?? "";
  if (/我听着|听着|我在|在的|在呢|听到了/u.test(text)) return "acknowledgement_listening";
  if (input.registryId?.includes("presence") || input.assetId?.includes("presence") || input.category === "presence") {
    return "presence_generic";
  }
  return "unknown";
}

export function evaluatePresenceMicroResponseCadenceContextGate(
  input: PresenceMicroResponseCadenceContextGateInput,
): PresenceMicroResponseCadenceContextGateResult {
  const nowMs = finiteNonNegative(input.nowMs) ?? Date.now();
  const cadenceWindowMs = finiteNonNegative(input.cadenceWindowMs) ?? DEFAULT_PRESENCE_MICRO_RESPONSE_CADENCE_WINDOW_MS;
  const cooldownMs = finiteNonNegative(input.cooldownMs) ?? 1_500;
  const previous = input.previous ?? null;
  const previousRequestedAt = finiteNonNegative(previous?.requestedAtMs ?? null);
  const candidateAssetId = boundedString(input.assetId);
  const candidateAssetClass = normalizeAssetClass(input.assetClass) ?? "unknown";
  const previousAssetId = boundedString(previous?.assetId);
  const previousAssetClass = normalizeAssetClass(previous?.assetClass ?? null);

  if (!previous || previousRequestedAt === null) {
    return {
      allowed: true,
      metadata: cadenceMetadata(input, "allowed", "first_eligible_presence"),
    };
  }

  const ageMs = nowMs - previousRequestedAt;
  if (ageMs < cooldownMs) {
    return {
      allowed: true,
      metadata: cadenceMetadata(input, "allowed", "cooldown_window_handles_repeat"),
    };
  }

  if (ageMs > cadenceWindowMs) {
    return {
      allowed: true,
      metadata: cadenceMetadata(input, "allowed", "outside_cadence_window"),
    };
  }

  if (candidateAssetId !== null && candidateAssetId === previousAssetId) {
    return {
      allowed: false,
      metadata: cadenceMetadata(input, "suppressed", "repeat_asset_within_cadence_window", {
        presenceMicroResponseSuppressedRepeatAssetId: candidateAssetId,
      }),
    };
  }

  if (
    candidateAssetClass === previousAssetClass &&
    isAcknowledgementClass(candidateAssetClass) &&
    isAcknowledgementClass(previousAssetClass)
  ) {
    return {
      allowed: false,
      metadata: cadenceMetadata(input, "suppressed", "repeat_acknowledgement_class_within_cadence_window", {
        presenceMicroResponseSuppressedRepeatAssetId: candidateAssetId,
        presenceMicroResponseAlternativeAssetClass: candidateAssetClass,
      }),
    };
  }

  return {
    allowed: true,
    metadata: cadenceMetadata(input, "allowed", "asset_class_changed"),
  };
}

export function detectPresenceContextRejectedStrategyClass(
  value: string | { readonly userText?: string | null; readonly recentUserText?: string | null } | null | undefined,
): PresenceMicroResponseRejectedStrategyClass {
  const text = typeof value === "string" ? value : value?.userText ?? value?.recentUserText ?? "";
  if (!text) return null;
  const rejectionBeforeQuietWait = /(?:不要|不想|不用|不需要|别|别再|不要再|不希望|先不要).{0,18}(?:待一会儿|待一下|安静待|静一静|安静一会儿)/u;
  const quietWaitBeforeRejection = /(?:待一会儿|待一下|安静待|静一静|安静一会儿).{0,18}(?:不要|不想|不用|不需要|别|别再|不要再|不希望)/u;
  return rejectionBeforeQuietWait.test(text) || quietWaitBeforeRejection.test(text)
    ? "quiet_wait_option_rejected"
    : null;
}

function cleanQuietWaitRemoval(value: string): string {
  return value
    .replace(/[ \t]+/gu, " ")
    .replace(/([。！？?!])\s+([。！？?!])/gu, "$1")
    .replace(/[，,、；;：:]\s*([。！？?!])/gu, "$1")
    .trim();
}

function removeQuietWaitOption(text: string): string | null {
  const patterns = [
    /\s*(?:或者|要不|也可以)[，,、]?\s*(?:我们)?(?:就这样)?(?:安静地?)?(?:一起)?(?:待|坐|停|歇|缓)(?:一会儿|一下|一阵)(?:也可以|也行|可以)?[。！？?!]*/u,
    /\s*(?:或者|要不|也可以)[，,、]?\s*(?:就这样)?(?:不说话|不用说话|先不说话)(?:也可以|也行|可以)?[。！？?!]*/u,
    /\s*(?:我们)?(?:可以)?(?:安静地?)?(?:待|坐|停|缓)(?:一会儿|一下|一阵)(?:也可以|也行|可以)?[。！？?!]*$/u,
  ];
  for (const pattern of patterns) {
    if (pattern.test(text)) {
      const nextText = cleanQuietWaitRemoval(text.replace(pattern, ""));
      return nextText || text;
    }
  }
  return null;
}

export function applyPresenceContextRejectedStrategyGate(
  input: PresenceContextRejectedStrategyGateInput,
): PresenceContextRejectedStrategyGateResult {
  if (!input.rejectedStrategyClass) {
    return {
      text: input.text,
      metadata: baseMetadata(input.linkedTurnId),
    };
  }

  if (input.rejectedStrategyClass === "quiet_wait_option_rejected") {
    const nextText = removeQuietWaitOption(input.text);
    if (nextText !== null && nextText !== input.text) {
      return {
        text: nextText,
        metadata: baseMetadata(input.linkedTurnId, {
          presenceMicroResponseContextGatingDecision: "applied",
          presenceMicroResponseContextGatingReason: "recent_rejected_strategy_removed",
          presenceMicroResponseRejectedStrategyClass: "quiet_wait_option_rejected",
        }),
      };
    }
  }

  return {
    text: input.text,
    metadata: baseMetadata(input.linkedTurnId, {
      presenceMicroResponseContextGatingDecision: "skipped",
      presenceMicroResponseContextGatingReason: "rejected_strategy_not_present",
      presenceMicroResponseRejectedStrategyClass: input.rejectedStrategyClass,
    }),
  };
}
