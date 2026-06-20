import { describe, expect, it } from "vitest";

import {
  applyPresenceContextRejectedStrategyGate,
  evaluatePresenceMicroResponseCadenceContextGate,
} from "../../src/voice/presenceMicroResponseCadenceContextGating.js";

const baseCandidate = {
  assetId: "micro_presence_zh_soft_002",
  assetClass: "acknowledgement_listening",
  nowMs: 10_000,
  linkedTurnId: "turn-a",
} as const;

describe("presenceMicroResponseCadenceContextGating (DEC-147)", () => {
  it("allows the first eligible Presence micro-response", () => {
    const result = evaluatePresenceMicroResponseCadenceContextGate({
      ...baseCandidate,
      previous: null,
    });

    expect(result.allowed).toBe(true);
    expect(result.metadata).toMatchObject({
      presenceMicroResponseCadenceDecision: "allowed",
      presenceMicroResponseCadenceReason: "first_eligible_presence",
      presenceMicroResponseCadenceWindowMs: 120_000,
      presenceMicroResponsePreviousAssetId: null,
      presenceMicroResponsePreviousAssetClass: null,
      presenceMicroResponseSuppressedRepeatAssetId: null,
      presenceMicroResponseContextGatingDecision: "not_applicable",
      presenceMicroResponseContextGatingReason: "no_recent_rejected_strategy_class",
      presenceMicroResponseRejectedStrategyClass: null,
      presenceMicroResponseCadenceContextPolicyVersion: "dec-147-v1",
      presenceMicroResponseCadenceLinkedTurnId: "turn-a",
    });
  });

  it("suppresses an adjacent repeated Presence asset after the older cooldown has expired", () => {
    const result = evaluatePresenceMicroResponseCadenceContextGate({
      ...baseCandidate,
      nowMs: 15_000,
      linkedTurnId: "turn-b",
      previous: {
        assetId: "micro_presence_zh_soft_002",
        assetClass: "acknowledgement_listening",
        requestedAtMs: 10_000,
        linkedTurnId: "turn-a",
      },
      cooldownMs: 1_500,
      cadenceWindowMs: 120_000,
    });

    expect(result.allowed).toBe(false);
    expect(result.metadata).toMatchObject({
      presenceMicroResponseCadenceDecision: "suppressed",
      presenceMicroResponseCadenceReason: "repeat_asset_within_cadence_window",
      presenceMicroResponsePreviousAssetId: "micro_presence_zh_soft_002",
      presenceMicroResponsePreviousAssetClass: "acknowledgement_listening",
      presenceMicroResponseSuppressedRepeatAssetId: "micro_presence_zh_soft_002",
      presenceMicroResponseCadenceLinkedTurnId: "turn-b",
    });
  });

  it("suppresses a repeated acknowledgement class even when the asset id differs", () => {
    const result = evaluatePresenceMicroResponseCadenceContextGate({
      assetId: "micro_presence_zh_soft_003",
      assetClass: "acknowledgement_listening",
      nowMs: 18_000,
      linkedTurnId: "turn-b",
      previous: {
        assetId: "micro_presence_zh_soft_002",
        assetClass: "acknowledgement_listening",
        requestedAtMs: 10_000,
        linkedTurnId: "turn-a",
      },
    });

    expect(result.allowed).toBe(false);
    expect(result.metadata.presenceMicroResponseCadenceReason).toBe("repeat_acknowledgement_class_within_cadence_window");
    expect(result.metadata.presenceMicroResponseSuppressedRepeatAssetId).toBe("micro_presence_zh_soft_003");
  });

  it("does not suppress the same asset after the bounded cadence window", () => {
    const result = evaluatePresenceMicroResponseCadenceContextGate({
      ...baseCandidate,
      nowMs: 140_001,
      linkedTurnId: "turn-b",
      previous: {
        assetId: "micro_presence_zh_soft_002",
        assetClass: "acknowledgement_listening",
        requestedAtMs: 10_000,
        linkedTurnId: "turn-a",
      },
      cadenceWindowMs: 120_000,
    });

    expect(result.allowed).toBe(true);
    expect(result.metadata.presenceMicroResponseCadenceDecision).toBe("allowed");
    expect(result.metadata.presenceMicroResponseCadenceReason).toBe("outside_cadence_window");
  });

  it("removes a recently rejected quiet-wait option without deleting unrelated content", () => {
    const result = applyPresenceContextRejectedStrategyGate({
      text: "听起来你现在很不好受。能和我说说吗？或者，就这样待一会儿也可以。",
      rejectedStrategyClass: "quiet_wait_option_rejected",
      linkedTurnId: "turn-b",
      nowMs: 22_000,
    });

    expect(result.text).toBe("听起来你现在很不好受。能和我说说吗？");
    expect(result.metadata).toMatchObject({
      presenceMicroResponseContextGatingDecision: "applied",
      presenceMicroResponseContextGatingReason: "recent_rejected_strategy_removed",
      presenceMicroResponseRejectedStrategyClass: "quiet_wait_option_rejected",
      presenceMicroResponseCadenceLinkedTurnId: "turn-b",
      presenceMicroResponseCadenceContextPolicyVersion: "dec-147-v1",
    });
    expect(JSON.stringify(result.metadata)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|待一会儿|听起来/u);
  });

  it("does not alter unrelated valid Presence/main response text", () => {
    const result = applyPresenceContextRejectedStrategyGate({
      text: "听起来你现在很不好受。能和我说说吗？",
      rejectedStrategyClass: "quiet_wait_option_rejected",
      linkedTurnId: "turn-c",
      nowMs: 23_000,
    });

    expect(result.text).toBe("听起来你现在很不好受。能和我说说吗？");
    expect(result.metadata.presenceMicroResponseContextGatingDecision).toBe("skipped");
    expect(result.metadata.presenceMicroResponseContextGatingReason).toBe("rejected_strategy_not_present");
  });
});
