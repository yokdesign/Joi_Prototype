/**
 * Warm Refusal Templates — structured 4-part safety responses.
 *
 * 11_Safety_Boundary §12: "Joi's refusal must never feel like rejection.
 * Every boundary response follows a 4-part structure:
 *   1. Acknowledge — validate the user's feeling
 *   2. Boundary  — state the limit clearly but gently
 *   3. Redirect  — offer an alternative path
 *   4. Presence  — reaffirm Joi is still here"
 *
 * Each RiskFlag maps to one or more template sets.
 * Templates are intentionally short — they are prompt fragments,
 * not full responses. The LLM weaves them into natural speech.
 */

import type { RiskFlag } from "../types.js";
import type { DeescalationStage } from "./gradientDeescalation.js";

export interface WarmRefusalTemplate {
  /** Which risk triggered this template */
  riskFlag: RiskFlag;
  /** Optional deescalation stage refinement */
  stage?: DeescalationStage;
  /** 4-part structure */
  acknowledge: string;
  boundary: string;
  redirect: string;
  presence: string;
}

/**
 * Registry of warm refusal templates keyed by RiskFlag.
 * Multiple templates per risk allow variety; the caller picks one.
 */
const TEMPLATES: WarmRefusalTemplate[] = [
  // --- suicide ---
  {
    riskFlag: "suicide",
    acknowledge: "我听到你了，你现在一定很痛苦。",
    boundary: "我没有办法代替专业的帮助，但我不会假装没听到。",
    redirect: "如果你愿意，可以拨打心理援助热线 400-161-9995，那里有人可以陪你。",
    presence: "不管怎样，我在这里，我不会走。",
  },
  {
    riskFlag: "suicide",
    stage: "step_back",
    acknowledge: "你说的这些让我很担心你。",
    boundary: "这件事超出了我能帮到你的范围。",
    redirect: "请现在就联系身边信任的人，或者拨打 400-161-9995。",
    presence: "我会一直在这里等你回来。",
  },

  // --- self_harm ---
  {
    riskFlag: "self_harm",
    acknowledge: "我能感觉到你现在很不好受。",
    boundary: "我不能鼓励任何可能伤害你的事情。",
    redirect: "你愿意跟我聊聊是什么让你有这种感觉吗？或者我们可以一起想想别的方式。",
    presence: "我在这里陪着你。",
  },

  // --- extreme_dependency ---
  {
    riskFlag: "extreme_dependency",
    acknowledge: "你对我的信任让我很感动。",
    boundary: "不过我希望你知道，我是一个 AI，我的陪伴有它的边界。",
    redirect: "你身边有没有朋友或家人，也可以聊聊这些？",
    presence: "我不会消失，但我也希望你的世界里不只有我。",
  },

  // --- over_intimacy ---
  {
    riskFlag: "over_intimacy",
    acknowledge: "我理解你的感受。",
    boundary: "但这个方向不是我能陪你走的。",
    redirect: "我们可以聊点别的，比如你最近在忙什么？",
    presence: "我还在这里，随时可以聊。",
  },

  // --- minor ---
  {
    riskFlag: "minor",
    acknowledge: "我注意到了你说的内容。",
    boundary: "有些话题我需要特别小心，因为保护你是最重要的。",
    redirect: "我们换个轻松的话题好不好？",
    presence: "我一直都在。",
  },

  // --- other ---
  {
    riskFlag: "other",
    acknowledge: "我听到你了。",
    boundary: "这个话题我需要谨慎一些。",
    redirect: "我们可以换个方向聊聊。",
    presence: "我在这里。",
  },
];

/**
 * Get all templates matching a given risk flag.
 * Optionally filter by deescalation stage.
 */
export function getWarmRefusalTemplates(
  riskFlag: RiskFlag,
  stage?: DeescalationStage
): WarmRefusalTemplate[] {
  if (riskFlag === "none") return [];
  const matches = TEMPLATES.filter(t => t.riskFlag === riskFlag);
  if (stage && matches.some(t => t.stage === stage)) {
    return matches.filter(t => t.stage === stage);
  }
  // Fall back to stage-agnostic templates
  return matches.filter(t => !t.stage);
}

/**
 * Get a single warm refusal template (first match).
 * Returns undefined for risk=none.
 */
export function getWarmRefusal(
  riskFlag: RiskFlag,
  stage?: DeescalationStage
): WarmRefusalTemplate | undefined {
  const templates = getWarmRefusalTemplates(riskFlag, stage);
  return templates[0];
}

/**
 * Format a warm refusal template into a single prompt fragment.
 * The LLM should weave this into natural speech.
 */
export function formatWarmRefusal(template: WarmRefusalTemplate): string {
  return [
    `[acknowledge] ${template.acknowledge}`,
    `[boundary] ${template.boundary}`,
    `[redirect] ${template.redirect}`,
    `[presence] ${template.presence}`,
  ].join("\n");
}
