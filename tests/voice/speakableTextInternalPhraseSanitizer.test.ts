import { describe, expect, it } from "vitest";

import { sanitizeSpeakableTextInternalPhrases } from "../../src/voice/speakableTextInternalPhraseSanitizer.js";

describe("speakableTextInternalPhraseSanitizer (DEC-146)", () => {
  it("sanitizes internal holding framing without speaking the scaffold", () => {
    const result = sanitizeSpeakableTextInternalPhrases({
      text: "我先接住你现在的这一下。你可以慢慢说。",
      linkedTurnId: "turn-dec146",
      nowMs: 146,
    });

    expect(result.text).toBe("你可以慢慢说。");
    expect(result.metadata).toMatchObject({
      speakableTextSanitizerDecision: "applied",
      speakableTextSanitizerReason: "internal_phrase_sanitized",
      speakableTextSanitizerAppliedAt: 146,
      speakableTextSanitizerMatchedClass: "internal_holding_framing",
      speakableTextSanitizerReplacementClass: "gentle_presence",
      speakableTextSanitizerLinkedTurnId: "turn-dec146",
      speakableTextSanitizerPolicyVersion: "dec-146-v1",
    });
  });

  it.each([
    ["我先接住你。后面这句要保留。", "后面这句要保留。"],
    ["我先承接你的感受。你不用急。", "你不用急。"],
    ["我先把你这句话接住。我们慢慢看。", "我们慢慢看。"],
  ])("sanitizes narrow holding variants without deleting meaningful remaining content", (input, expected) => {
    const result = sanitizeSpeakableTextInternalPhrases({ text: input, nowMs: 1 });

    expect(result.text).toBe(expected);
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("internal_holding_framing");
    expect(result.metadata.speakableTextSanitizerReplacementClass).toBe("gentle_presence");
  });

  it.each([
    ["接住你", "你可以慢慢说。"],
    ["先接住", "你可以慢慢说。"],
    ["我先接住", "你可以慢慢说。"],
    ["先接住你", "你可以慢慢说。"],
    ["我先接住你", "你可以慢慢说。"],
  ])("sanitizes bare internal holding fragments without speaking them", (input, expected) => {
    const result = sanitizeSpeakableTextInternalPhrases({ text: input, nowMs: 10 });

    expect(result.text).toBe(expected);
    expect(result.metadata.speakableTextSanitizerDecision).toBe("applied");
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("internal_holding_framing");
  });

  it("removes embedded holding framing while preserving surrounding speakable content", () => {
    const result = sanitizeSpeakableTextInternalPhrases({
      text: "你说的是：你听得到我吗？。我在。你可以继续说，我先接住你现在的这一下。",
      nowMs: 11,
    });

    expect(result.text).toBe("你说的是：你听得到我吗？。我在。你可以继续说。");
    expect(result.text).not.toMatch(/接住你|先接住/u);
    expect(result.metadata.speakableTextSanitizerDecision).toBe("applied");
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("internal_holding_framing");
  });

  it.each([
    ["我先回应你的情绪。你刚刚那句我听懂了。", "你刚刚那句我听懂了。"],
    ["我先确认一下你的状态。你可以慢慢说。", "你可以慢慢说。"],
    ["我会用一种温柔的方式回应你。你先别急。", "你先别急。"],
  ])("removes meta response strategy phrasing", (input, expected) => {
    const result = sanitizeSpeakableTextInternalPhrases({ text: input, nowMs: 2 });

    expect(result.text).toBe(expected);
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("meta_response_strategy");
    expect(result.metadata.speakableTextSanitizerReplacementClass).toBe("direct_warm_response");
  });

  it("softens expression analysis into a natural observation", () => {
    const result = sanitizeSpeakableTextInternalPhrases({ text: "从你的表达来看，你现在有点累。", nowMs: 3 });

    expect(result.text).toBe("你现在好像有点累。");
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("analysis_scaffold");
    expect(result.metadata.speakableTextSanitizerReplacementClass).toBe("soft_observation");
  });

  it("softens behind-the-scenes analysis language", () => {
    const result = sanitizeSpeakableTextInternalPhrases({ text: "这背后可能是你最近压力很大。", nowMs: 4 });

    expect(result.text).toBe("也许你最近压力有点大。");
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("analysis_scaffold");
    expect(result.metadata.speakableTextSanitizerReplacementClass).toBe("soft_observation");
  });

  it("removes system AI wording while preserving the speakable boundary", () => {
    const result = sanitizeSpeakableTextInternalPhrases({
      text: "作为一个AI，我不能真正陪在你身边，但我可以听你说。",
      nowMs: 5,
    });

    expect(result.text).toBe("我可以听你说。");
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("system_meta_wording");
    expect(result.metadata.speakableTextSanitizerReplacementClass).toBe("natural_boundary_or_direct_response");
  });

  it("turns input-judgement wording into direct natural speech", () => {
    const result = sanitizeSpeakableTextInternalPhrases({ text: "根据你的输入，我判断你有些难过。", nowMs: 6 });

    expect(result.text).toBe("你听起来有些难过。");
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("system_meta_wording");
  });

  it("does not damage normal emotional replies", () => {
    const input = "你可以慢慢说，我在这儿陪你。";
    const result = sanitizeSpeakableTextInternalPhrases({ text: input, linkedTurnId: "normal-turn", nowMs: 7 });

    expect(result.text).toBe(input);
    expect(result.metadata).toMatchObject({
      speakableTextSanitizerDecision: "not_applicable",
      speakableTextSanitizerReason: "no_internal_phrase_matched",
      speakableTextSanitizerAppliedAt: null,
      speakableTextSanitizerMatchedClass: null,
      speakableTextSanitizerReplacementClass: null,
      speakableTextSanitizerLinkedTurnId: "normal-turn",
    });
  });

  it("does not remove natural emotional support that is not standalone scaffold", () => {
    const input = "我会稳稳接住你这份难受，但不会催你。";
    const result = sanitizeSpeakableTextInternalPhrases({ text: input, linkedTurnId: "natural-support", nowMs: 12 });

    expect(result.text).toBe(input);
    expect(result.metadata.speakableTextSanitizerDecision).toBe("not_applicable");
  });

  it("does not erase the whole response or introduce duplicate Presence acknowledgement", () => {
    const result = sanitizeSpeakableTextInternalPhrases({ text: "我先接住你现在的这一下。", nowMs: 8 });

    expect(result.text).toBe("你可以慢慢说。");
    expect(result.text).not.toMatch(/^(我在|我听着|我听见了|在的)/u);
    expect(result.metadata.speakableTextSanitizerDecision).toBe("applied");
  });

  it("keeps metadata bounded and does not invent a provider-facing prosody field", () => {
    const result = sanitizeSpeakableTextInternalPhrases({
      text: "我先接住你现在的这一下。这里是一段不应该作为 matched phrase 导出的正文。",
      linkedTurnId: "x".repeat(120),
      nowMs: 9,
    });
    const serialized = JSON.stringify(result.metadata);

    expect(result.metadata.speakableTextSanitizerLinkedTurnId?.length).toBeLessThanOrEqual(80);
    expect(result.metadata.speakableTextSanitizerMatchedClass).toBe("internal_holding_framing");
    expect(result.metadata.speakableTextSanitizerReplacementClass).toBe("gentle_presence");
    expect(serialized).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|matched phrase|正文|Prosody|prosodyHint/i);
  });
});
