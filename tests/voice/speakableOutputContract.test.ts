import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
  applySpeakableOutputContract,
} from "../../src/voice/speakableOutputContract.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

describe("speakable output contract (DEC-148)", () => {
  it("preserves natural JOI self-description openings", () => {
    const result = applySpeakableOutputContract({
      text: "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。",
      linkedTurnId: "turn-natural-self-description",
      nowMs: 150_001,
    });

    expect(result).toMatchObject({
      speakableText: "嗯...我确实不像你那样，有早晨醒来、夜晚入睡这种时间流动的感觉。",
      decision: "accepted",
      reason: "natural_speakable_text",
      rejectedClass: null,
      transformClass: "no_transform",
      changed: false,
      safeToSpeak: true,
    });
    expect(result.metadata.speakableOutputContractAppliedAt).toBeNull();
    expect(JSON.stringify(result.metadata)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|系统指令|提示词/u);
  });

  it("accepts natural companion text and emits bounded metadata", () => {
    const result = applySpeakableOutputContract({
      text: "我在，你可以慢慢说。",
      linkedTurnId: "turn-1234567890abcdefghijklmnopqrstuvwxyz-overflow",
      linkedPresenceAssetId: "micro_presence_zh_soft_002",
      presenceWasPlayed: true,
      nowMs: 12_345,
    });

    expect(result).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "accepted",
      reason: "natural_speakable_text",
      rejectedClass: null,
      transformClass: "no_transform",
      deliveryIntentClass: "warm_presence",
      changed: false,
      safeToSpeak: true,
    });
    expect(result.metadata).toMatchObject({
      speakableOutputContractDecision: "accepted",
      speakableOutputContractReason: "natural_speakable_text",
      speakableOutputContractAppliedAt: null,
      speakableOutputContractRejectedClass: null,
      speakableOutputContractTransformClass: "no_transform",
      speakableOutputContractDeliveryIntentClass: "warm_presence",
      speakableOutputContractPolicyVersion: SPEAKABLE_OUTPUT_CONTRACT_POLICY_VERSION,
      speakableOutputContractLinkedPresenceAssetId: "micro_presence_zh_soft_002",
      speakableOutputContractEarlyChunkStatus: "not_applicable",
    });
    expect(result.metadata.speakableOutputContractLinkedTurnId?.length).toBeLessThanOrEqual(80);
    expect(JSON.stringify(result.metadata)).not.toMatch(/rawPrompt|rawMemory|providerMessages|providerRequestBody|系统指令/u);
  });

  it("removes internal strategy language without blocking natural supportive phrasing", () => {
    const prefix = applySpeakableOutputContract({
      text: "我先接住你现在的这一下。你可以慢慢说。",
      linkedTurnId: "turn-internal-prefix",
      nowMs: 22_000,
    });

    expect(prefix).toMatchObject({
      speakableText: "你可以慢慢说。",
      decision: "transformed",
      reason: "internal_strategy_removed",
      rejectedClass: "internal_strategy_language",
      transformClass: "removed_internal_strategy_prefix",
      deliveryIntentClass: "low_pressure",
      changed: true,
      safeToSpeak: true,
    });
    expect(prefix.metadata.speakableOutputContractAppliedAt).toBe(22_000);

    const embedded = applySpeakableOutputContract({
      text: "你不用急，我先接住你，现在慢慢说。",
      linkedTurnId: "turn-internal-embedded",
      nowMs: 23_000,
    });

    expect(embedded).toMatchObject({
      speakableText: "你不用急。现在慢慢说。",
      decision: "transformed",
      rejectedClass: "internal_strategy_language",
      transformClass: "removed_internal_strategy_embedded",
    });

    const natural = applySpeakableOutputContract({
      text: "我会稳稳接住你这份难受，你不用一个人扛。",
      linkedTurnId: "turn-natural-supportive",
      nowMs: 24_000,
    });

    expect(natural).toMatchObject({
      speakableText: "我会稳稳接住你这份难受，你不用一个人扛。",
      decision: "accepted",
      rejectedClass: null,
      transformClass: "no_transform",
      changed: false,
    });
  });

  it("softens analysis scaffolding and removes AI meta language", () => {
    expect(applySpeakableOutputContract({ text: "从你的表达来看，你现在有点累。" })).toMatchObject({
      speakableText: "你现在好像有点累。",
      decision: "transformed",
      reason: "analysis_scaffold_softened",
      rejectedClass: "analysis_scaffold",
      transformClass: "softened_analysis_scaffold",
      deliveryIntentClass: "concerned_but_calm",
    });

    expect(applySpeakableOutputContract({ text: "作为一个AI，我会尽量帮助你。" })).toMatchObject({
      speakableText: "我会尽量帮你。",
      decision: "transformed",
      reason: "ai_meta_language_removed",
      rejectedClass: "ai_or_system_meta_language",
      transformClass: "removed_ai_meta_language",
    });
  });

  it("rejects prompt-like language and unsafe fragments to a safe speakable fallback", () => {
    expect(applySpeakableOutputContract({ text: "系统指令要求我先安抚用户。", nowMs: 30_000 })).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "rejected_to_fallback",
      reason: "prompt_like_language_rejected",
      rejectedClass: "prompt_like_language",
      transformClass: "fallback_to_safe_presence",
      deliveryIntentClass: "warm_presence",
      changed: true,
      safeToSpeak: true,
    });


    expect(applySpeakableOutputContract({ text: "……", nowMs: 31_000 })).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "rejected_to_fallback",
      reason: "unsafe_partial_fragment_rejected",
      rejectedClass: "unsafe_partial_fragment",
      transformClass: "fallback_to_safe_presence",
    });
  });

  it("suppresses main TTS transcript echo scaffolds in normal product conversation", () => {
    const quotedEcho = applySpeakableOutputContract({
      text: "你刚刚说的是‘我现在有点乱’，我在，你可以继续说。",
      linkedTurnId: "turn-dec149-quoted-echo",
      userIntentClass: "normal_conversation",
      nowMs: 149_001,
    });

    expect(quotedEcho).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "transformed",
      reason: "main_tts_scaffold_suppressed",
      rejectedClass: "main_tts_echo_scaffold",
      transformClass: "replaced_echo_scaffold_with_natural_response",
      deliveryIntentClass: "warm_presence",
      changed: true,
      safeToSpeak: true,
    });
    expect(quotedEcho.metadata.speakableOutputContractAppliedAt).toBe(149_001);
    expect(JSON.stringify(quotedEcho.metadata)).not.toMatch(/我现在有点乱|rawPrompt|rawMemory|providerMessages|providerRequestBody/u);

    expect(applySpeakableOutputContract({
      text: "你说的是我现在有点乱。你可以继续说。",
      linkedTurnId: "turn-dec149-direct-echo",
      nowMs: 149_002,
    })).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "transformed",
      reason: "main_tts_scaffold_suppressed",
      rejectedClass: "transcript_confirmation_without_need",
      transformClass: "replaced_echo_scaffold_with_natural_response",
    });

    expect(applySpeakableOutputContract({
      text: "你刚才说的是：Joi，你在吗？",
      linkedTurnId: "turn-dec149-colon-echo",
      nowMs: 149_003,
    })).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "transformed",
      reason: "main_tts_scaffold_suppressed",
      rejectedClass: "main_tts_echo_scaffold",
      transformClass: "replaced_echo_scaffold_with_natural_response",
    });
  });

  it("suppresses parenthetical asides before TTS while preserving surrounding speakable text", () => {
    const observed = applySpeakableOutputContract({
      text: "嗯，我听到了。很多东西缠在一起的时候，确实很难理清。不用急着说清楚。（关于延迟的事...我在这儿，会等你说完的。）你现在最想说的是什么？",
      linkedTurnId: "turn-parenthetical-observed",
      nowMs: 150_200,
    });

    expect(observed).toMatchObject({
      speakableText: "嗯，我听到了。很多东西缠在一起的时候，确实很难理清。不用急着说清楚。你现在最想说的是什么？",
      decision: "transformed",
      reason: "parenthetical_aside_suppressed",
      rejectedClass: "meta_parenthetical",
      transformClass: "meta_parenthetical_suppressed",
      changed: true,
      safeToSpeak: true,
    });
    expect(observed.speakableText).not.toContain("关于延迟");
    expect(JSON.stringify(observed.metadata)).not.toContain("关于延迟");

    expect(applySpeakableOutputContract({
      text: "我会陪你慢慢说。（关于延迟的事...我在这儿，会等你说完的。）你不用急。",
      nowMs: 150_201,
    })).toMatchObject({
      speakableText: "我会陪你慢慢说。你不用急。",
      reason: "parenthetical_aside_suppressed",
      rejectedClass: "meta_parenthetical",
    });
  });

  it("suppresses stage direction and meta parentheticals without speaking the raw aside", () => {
    for (const text of [
      "（停顿一下）",
      "（轻声说）",
      "（系统提示：先安抚用户）",
      "（内部备注：等待生成完成）",
      "(processing latency note)",
    ]) {
      const result = applySpeakableOutputContract({ text, nowMs: 150_210 });

      expect(result).toMatchObject({
        speakableText: "我在，你可以慢慢说。",
        decision: "rejected_to_fallback",
        reason: "parenthetical_aside_suppressed",
        changed: true,
        safeToSpeak: true,
      });
      expect(result.speakableText).not.toMatch(/[()（）]/u);
    }
  });

  it("renders natural semantic parentheticals that are part of the spoken content", () => {
    const result = applySpeakableOutputContract({
      text: "我们可以从“时间感”（也就是你刚刚说的早晚变化）开始聊。",
      nowMs: 150_220,
    });

    expect(result).toMatchObject({
      speakableText: "我们可以从“时间感”，也就是你刚刚说的早晚变化，开始聊。",
      decision: "transformed",
      reason: "parenthetical_aside_suppressed",
      rejectedClass: null,
      transformClass: "semantic_parenthetical_rendered",
      changed: true,
    });
  });

  it("removes internal presence scaffold phrases observed in Owner E2E from TTS handoff", () => {
    const observed = applySpeakableOutputContract({
      text: `我听到了。你说得对，我可能不完全明白你心里那个"我"是什么。是让你失望的某个人？还是你对自己的某种感觉？我在听。你想说的话，我接住。`,
      linkedTurnId: "turn-owner-e2e-internal-presence-scaffold",
      nowMs: 152_001,
    });

    expect(observed).toMatchObject({
      speakableText: `我听到了。你说得对，我可能不完全明白你心里那个"我"是什么。是让你失望的某个人？还是你对自己的某种感觉？`,
      decision: "transformed",
      reason: "internal_strategy_removed",
      rejectedClass: "internal_strategy_language",
      transformClass: "removed_internal_strategy_embedded",
      changed: true,
      safeToSpeak: true,
    });
    expect(observed.speakableText).not.toMatch(/接住|我在听|想说的话/u);
    expect(JSON.stringify(observed.metadata)).not.toMatch(/接住|我在听|想说的话|rawPrompt|providerMessages|providerRequestBody/u);

    const bare = applySpeakableOutputContract({
      text: "嗯，我在听。你想说什么都可以。",
      linkedTurnId: "turn-owner-e2e-bare-internal-presence-scaffold",
      nowMs: 152_002,
    });

    expect(bare).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "rejected_to_fallback",
      reason: "internal_strategy_removed",
      rejectedClass: "internal_strategy_language",
      transformClass: "fallback_to_safe_presence",
      deliveryIntentClass: "warm_presence",
      changed: true,
      safeToSpeak: true,
    });
  });

  it("classifies low-semantic acknowledgement loops while preserving allowed transcript confirmation", () => {
    expect(applySpeakableOutputContract({
      text: "我在，你可以继续说。",
      userIntentClass: "normal_conversation",
      nowMs: 149_010,
    })).toMatchObject({
      speakableText: "我在，你可以慢慢说。",
      decision: "transformed",
      reason: "main_tts_scaffold_suppressed",
      rejectedClass: "scaffold_acknowledgement_loop",
      transformClass: "replaced_echo_scaffold_with_natural_response",
    });

    expect(applySpeakableOutputContract({
      text: "我听到了，我们慢慢来。",
      userIntentClass: "normal_conversation",
    })).toMatchObject({
      speakableText: "我听到了，我们慢慢来。",
      decision: "accepted",
      rejectedClass: null,
      transformClass: "no_transform",
    });

    expect(applySpeakableOutputContract({
      text: "你刚刚说的是‘我现在有点乱’，我在，你可以继续说。",
      userIntentClass: "transcript_confirmation_requested",
    })).toMatchObject({
      speakableText: "你刚刚说的是‘我现在有点乱’，我在，你可以继续说。",
      decision: "accepted",
      rejectedClass: null,
      transformClass: "no_transform",
    });
  });


  it("extracts delivery instruction parentheticals into bounded intent metadata", () => {
    const result = applySpeakableOutputContract({
      text: "（轻声说）我在。",
      linkedTurnId: "turn-dec151-soft-delivery",
      nowMs: 151_001,
    });

    expect(result).toMatchObject({
      speakableText: "我在。",
      decision: "transformed",
      reason: "parenthetical_aside_suppressed",
      rejectedClass: "stage_direction",
      transformClass: "delivery_instruction_extracted",
      deliveryIntentClass: "soft",
      changed: true,
      safeToSpeak: true,
    });
    expect(result.metadata).toMatchObject({
      parentheticalAsideDecision: "extracted",
      parentheticalAsideClass: "delivery_instruction_extracted",
      deliveryIntentClass: "soft",
      pauseRhythmClass: "gentle_pause",
      speakableRenderingClass: "aside_intent_extracted",
    });
    expect(JSON.stringify(result.metadata)).not.toContain("轻声说");
  });

  it("extracts inner-state parentheticals without speaking raw aside text", () => {
    const result = applySpeakableOutputContract({
      text: "（我先不急着打断你）你可以慢慢说。",
      linkedTurnId: "turn-dec151-patient-waiting",
      nowMs: 151_002,
    });

    expect(result).toMatchObject({
      speakableText: "你可以慢慢说。",
      decision: "transformed",
      rejectedClass: "parenthetical_aside",
      transformClass: "inner_state_aside_extracted",
      deliveryIntentClass: "do_not_rush_user",
    });
    expect(result.metadata).toMatchObject({
      parentheticalAsideClass: "inner_state_aside_extracted",
      innerStateClass: "patient_waiting",
      deliveryIntentClass: "do_not_rush_user",
      speakableRenderingClass: "aside_intent_extracted",
    });
    expect(result.speakableText).not.toContain("打断");
    expect(JSON.stringify(result.metadata)).not.toContain("打断");
  });

  it("renders semantic parentheticals into natural speakable text", () => {
    const result = applySpeakableOutputContract({
      text: "时间感（也就是早晨醒来、夜晚入睡那种变化）其实很重要。",
      linkedTurnId: "turn-dec151-semantic-rendering",
      nowMs: 151_003,
    });

    expect(result).toMatchObject({
      speakableText: "时间感，也就是早晨醒来、夜晚入睡那种变化，其实很重要。",
      decision: "transformed",
      reason: "parenthetical_aside_suppressed",
      rejectedClass: null,
      transformClass: "semantic_parenthetical_rendered",
      changed: true,
      safeToSpeak: true,
    });
    expect(result.metadata).toMatchObject({
      parentheticalAsideDecision: "rendered",
      parentheticalAsideClass: "semantic_parenthetical_rendered",
      speakableRenderingClass: "parenthetical_to_natural_speech",
    });
    expect(result.speakableText).not.toMatch(/[（）()]/u);
  });

  it("does not require provider interface changes", () => {
    const providerInterface = readFileSync(resolve(repoRoot, "src/providers/interfaces.ts"), "utf8");

    expect(providerInterface).toContain("streamSpeak(");
    expect(providerInterface).not.toMatch(/SpeakableOutputContract|speakableOutputContract|deliveryIntentClass/u);
  });
});
