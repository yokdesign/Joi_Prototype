/**
 * emotionTransitions.ts
 *
 * 情绪表达状态机的合法转换规则。
 * 来源：03_State_Machine 2.2, 04_Emotion_Authority 5
 *
 * 设计原则：
 * - warm_neutral 是枢纽态，可以到达任何其他态
 * - warmly_bounded 只能从 warm_neutral / concerned 进入（安全降级路径）
 * - silent_companion 只能从 warm_neutral / soothing 进入（沉默场景）
 * - 所有态都可以回到 warm_neutral（恢复默认）
 */

import type { EmotionStateName } from "./emotionTypes.js";

export const allowedEmotionTransitions: Record<EmotionStateName, EmotionStateName[]> = {
  warm_neutral: [
    "soothing",
    "playful",
    "concerned",
    "warmly_bounded",
    "silent_companion"
  ],

  soothing: [
    "warm_neutral",
    "concerned",          // 安抚中发现更严重问题
    "silent_companion"    // 安抚后进入沉默陪伴
  ],

  playful: [
    "warm_neutral",
    "concerned",          // 玩闹中用户情绪突变
    "soothing"            // 玩闹中用户需要安抚
  ],

  concerned: [
    "warm_neutral",
    "soothing",           // 关切后转为安抚
    "warmly_bounded"      // 关切中触发安全边界
  ],

  warmly_bounded: [
    "warm_neutral",       // 安全解除后恢复
    "soothing"            // 边界后转为安抚
  ],

  silent_companion: [
    "warm_neutral",       // 沉默结束恢复
    "soothing"            // 沉默中用户开始倾诉
  ]
};
