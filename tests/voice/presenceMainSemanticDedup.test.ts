import { describe, expect, it } from "vitest";

import { deduplicatePresenceMainResponseOpening } from "../../src/voice/presenceMainSemanticDedup.js";

const requestedPresence = {
  presenceMicroResponseDecision: "playback_requested" as const,
  presenceMicroResponseAssetId: "micro_presence_zh_soft_002",
  presenceMicroResponseLinkedTurnId: "turn-a",
};

describe("presenceMainSemanticDedup", () => {
  it("does not deduplicate when Presence did not request acknowledgement playback", () => {
    const result = deduplicatePresenceMainResponseOpening({
      mainResponseText: "在的。怎么了？",
      presenceMicroResponseDecision: "suppressed",
      presenceMicroResponseAssetId: null,
      presenceMicroResponseLinkedTurnId: "turn-a",
      nowMs: 10,
    });

    expect(result.text).toBe("在的。怎么了？");
    expect(result.metadata.presenceMainSemanticDedupDecision).toBe("not_applicable");
    expect(result.metadata.presenceMainSemanticDedupReason).toBe("presence_acknowledgement_not_requested");
  });

  it.each([
    ["在的。怎么了？", "怎么了？", "在的"],
    ["我在。你慢慢说。", "你慢慢说。", "我在"],
    ["我在呢，你继续。", "你继续。", "我在呢"],
    ["在呢。你说。", "你说。", "在呢"],
    ["听到了。我们继续。", "我们继续。", "听到了"],
    ["我听着。你想让我陪你聊一会儿吗？", "你想让我陪你聊一会儿吗？", "我听着"],
    ["嗯，我在。你想让我陪你聊一会儿吗？", "你想让我陪你聊一会儿吗？", "嗯，我在"],
    ["好的，我在。你慢慢讲。", "你慢慢讲。", "好的，我在"],
    ["我听到了，我们继续看这件事。", "我们继续看这件事。", "我听到了"],
  ])("removes duplicate acknowledgement opening %s", (input, expected, suppressedOpening) => {
    const result = deduplicatePresenceMainResponseOpening({
      mainResponseText: input,
      ...requestedPresence,
      nowMs: 20,
    });

    expect(result.text).toBe(expected);
    expect(result.metadata).toMatchObject({
      presenceMainSemanticDedupDecision: "applied",
      presenceMainSemanticDedupReason: "presence_acknowledgement_already_requested",
      presenceMainSemanticDedupSuppressedOpening: suppressedOpening,
      presenceMainSemanticDedupReplacementClass: "acknowledgement_opening_removed",
      presenceMainSemanticDedupLinkedPresenceAssetId: "micro_presence_zh_soft_002",
      presenceMainSemanticDedupLinkedTurnId: "turn-a",
    });
    expect(result.metadata.presenceMainSemanticDedupAppliedAt).toBe(20);
  });

  it("preserves meaningful rest and does not erase the whole response", () => {
    const onlyAck = deduplicatePresenceMainResponseOpening({
      mainResponseText: "在的。",
      ...requestedPresence,
      nowMs: 30,
    });
    const withRest = deduplicatePresenceMainResponseOpening({
      mainResponseText: "我听到了。你想让我陪你聊一会儿吗？",
      ...requestedPresence,
      nowMs: 31,
    });

    expect(onlyAck.text).toBe("在的。");
    expect(onlyAck.metadata.presenceMainSemanticDedupDecision).toBe("skipped");
    expect(onlyAck.metadata.presenceMainSemanticDedupReason).toBe("empty_after_dedup_guard");
    expect(withRest.text).toBe("你想让我陪你聊一会儿吗？");
  });

  it("does not affect non-acknowledgement openings", () => {
    const result = deduplicatePresenceMainResponseOpening({
      mainResponseText: "你想让我陪你聊一会儿吗？",
      ...requestedPresence,
      nowMs: 40,
    });

    expect(result.text).toBe("你想让我陪你聊一会儿吗？");
    expect(result.metadata.presenceMainSemanticDedupDecision).toBe("skipped");
    expect(result.metadata.presenceMainSemanticDedupReason).toBe("no_acknowledgement_opening");
  });

  it("keeps metadata bounded and free of raw prompt or provider payload fields", () => {
    const result = deduplicatePresenceMainResponseOpening({
      mainResponseText: "在的。这里是一段不应该进入 suppressed opening 的完整正文。",
      ...requestedPresence,
      nowMs: 50,
    });
    const serialized = JSON.stringify(result.metadata);

    expect(result.metadata.presenceMainSemanticDedupSuppressedOpening).toBe("在的");
    expect(result.metadata.presenceMainSemanticDedupSuppressedOpening.length).toBeLessThanOrEqual(12);
    expect(serialized).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|完整正文/i);
  });
});
