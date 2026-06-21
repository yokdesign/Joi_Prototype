export type ParentheticalSuppressionClass =
  | "parenthetical_aside_suppressed"
  | "stage_direction_suppressed"
  | "meta_parenthetical_suppressed"
  | "parenthetical_content_allowed"
  | "no_parenthetical_transform"
  | "semantic_parenthetical_rendered"
  | "inner_state_aside_extracted"
  | "delivery_instruction_extracted"
  | "stage_direction_extracted"
  | "debug_or_latency_parenthetical_suppressed"
  | "system_or_prompt_parenthetical_suppressed"
  | "unsafe_parenthetical_suppressed";

export type ParentheticalRejectedClass = "parenthetical_aside" | "stage_direction" | "meta_parenthetical";
export type ParentheticalAsideDecision = "none" | "allowed" | "suppressed" | "extracted" | "rendered";
export type ParentheticalAsideClass =
  | "semantic_parenthetical_allowed"
  | "semantic_parenthetical_rendered"
  | "inner_state_aside_extracted"
  | "delivery_instruction_extracted"
  | "stage_direction_extracted"
  | "meta_parenthetical_suppressed"
  | "debug_or_latency_parenthetical_suppressed"
  | "system_or_prompt_parenthetical_suppressed"
  | "unsafe_parenthetical_suppressed"
  | "no_parenthetical_present"
  | "no_parenthetical_transform";
export type ParentheticalInnerStateClass =
  | "none"
  | "patient_waiting"
  | "attentive_listening"
  | "soft_grounding"
  | "low_pressure_support"
  | "emotionally_present"
  | "reflective_pause"
  | "latency_aware_but_not_exposed"
  | "uncertainty_acknowledged";
export type ParentheticalDeliveryIntentClass =
  | "none"
  | "soft"
  | "slower"
  | "gentle_pause"
  | "warm_grounding"
  | "low_pressure"
  | "low_pressure_support"
  | "concise_reassurance"
  | "reflective"
  | "do_not_rush_user";
export type ParentheticalPauseRhythmClass = "none" | "gentle_pause" | "reflective_pause";
export type ParentheticalPresentationIntentClass =
  | "none"
  | "stable_gaze_relaxed_posture"
  | "thinking_expression"
  | "warm_eye_contact_slight_nod";
export type ParentheticalSpeakableRenderingClass =
  | "none"
  | "parenthetical_to_natural_speech"
  | "aside_intent_extracted";

export interface ParentheticalAsideSuppressionResult {
  readonly text: string;
  readonly changed: boolean;
  readonly suppressedCount: number;
  readonly allowedCount: number;
  readonly renderedCount: number;
  readonly firstSuppressionClass: ParentheticalSuppressionClass;
  readonly firstRejectedClass: ParentheticalRejectedClass | null;
  readonly parentheticalAsideDecision: ParentheticalAsideDecision;
  readonly parentheticalAsideClass: ParentheticalAsideClass;
  readonly innerStateClass: ParentheticalInnerStateClass;
  readonly deliveryIntentClass: ParentheticalDeliveryIntentClass;
  readonly pauseRhythmClass: ParentheticalPauseRhythmClass;
  readonly presentationIntentClass: ParentheticalPresentationIntentClass;
  readonly speakableRenderingClass: ParentheticalSpeakableRenderingClass;
}

interface BracketPair {
  readonly open: string;
  readonly close: string;
}

type ParentheticalAction = "suppress" | "render";

interface ParentheticalClassification {
  readonly action: ParentheticalAction;
  readonly suppressionClass: ParentheticalSuppressionClass;
  readonly rejectedClass: ParentheticalRejectedClass | null;
  readonly parentheticalAsideDecision: ParentheticalAsideDecision;
  readonly parentheticalAsideClass: ParentheticalAsideClass;
  readonly innerStateClass: ParentheticalInnerStateClass;
  readonly deliveryIntentClass: ParentheticalDeliveryIntentClass;
  readonly pauseRhythmClass: ParentheticalPauseRhythmClass;
  readonly presentationIntentClass: ParentheticalPresentationIntentClass;
  readonly speakableRenderingClass: ParentheticalSpeakableRenderingClass;
}

const BRACKET_PAIRS: readonly BracketPair[] = Object.freeze([
  { open: "（", close: "）" },
  { open: "(", close: ")" },
  { open: "【", close: "】" },
  { open: "[", close: "]" },
]);

const NO_PARENTHESES: ParentheticalAsideSuppressionResult = Object.freeze({
  text: "",
  changed: false,
  suppressedCount: 0,
  allowedCount: 0,
  renderedCount: 0,
  firstSuppressionClass: "no_parenthetical_transform",
  firstRejectedClass: null,
  parentheticalAsideDecision: "none",
  parentheticalAsideClass: "no_parenthetical_present",
  innerStateClass: "none",
  deliveryIntentClass: "none",
  pauseRhythmClass: "none",
  presentationIntentClass: "none",
  speakableRenderingClass: "none",
});

function normalizeAfterSuppression(value: string): string {
  return value
    .replace(/[\t\r\n]+/gu, " ")
    .replace(/\s*([。！？?!，,、：:；;…])\s*/gu, "$1")
    .replace(/[，,、：:；;…]+([。！？?!])/gu, "$1")
    .replace(/([。！？?!])\1+/gu, "$1")
    .replace(/[ ]{2,}/gu, " ")
    .trim();
}

function normalizeParentheticalContent(value: string): string {
  return value.replace(/[\t\r\n]+/gu, " ").replace(/[ ]{2,}/gu, " ").trim();
}

function classification(input: ParentheticalClassification): ParentheticalClassification {
  return input;
}

function classifyParentheticalContent(rawContent: string): ParentheticalClassification {
  const content = normalizeParentheticalContent(rawContent);
  if (!content) {
    return classification({
      action: "suppress",
      suppressionClass: "parenthetical_aside_suppressed",
      rejectedClass: "parenthetical_aside",
      parentheticalAsideDecision: "suppressed",
      parentheticalAsideClass: "unsafe_parenthetical_suppressed",
      innerStateClass: "none",
      deliveryIntentClass: "none",
      pauseRhythmClass: "none",
      presentationIntentClass: "none",
      speakableRenderingClass: "none",
    });
  }

  if (/(?:系统提示|系统指令|开发者指令|提示词|prompt|developer\s+message|system\s+message)/iu.test(content)) {
    return classification({
      action: "suppress",
      suppressionClass: "system_or_prompt_parenthetical_suppressed",
      rejectedClass: "meta_parenthetical",
      parentheticalAsideDecision: "suppressed",
      parentheticalAsideClass: "system_or_prompt_parenthetical_suppressed",
      innerStateClass: "none",
      deliveryIntentClass: "none",
      pauseRhythmClass: "none",
      presentationIntentClass: "none",
      speakableRenderingClass: "none",
    });
  }

  if (/(?:debug|调试|延迟|latency|processing|处理|等待|生成|模型|转写|识别|合成|请求|响应|ASR|TTS|LLM|provider|memory|downlink|playback|chunk|runtime)/iu.test(content) || /^(?:关于|至于).{0,24}(?:延迟|处理|等待|生成|模型|提示词|系统|调试|测试)/u.test(content)) {
    return classification({
      action: "suppress",
      suppressionClass: "meta_parenthetical_suppressed",
      rejectedClass: "meta_parenthetical",
      parentheticalAsideDecision: "suppressed",
      parentheticalAsideClass: "debug_or_latency_parenthetical_suppressed",
      innerStateClass: /等你说完|慢慢说|我在/u.test(content) ? "patient_waiting" : "latency_aware_but_not_exposed",
      deliveryIntentClass: /等你说完|慢慢说/u.test(content) ? "do_not_rush_user" : "low_pressure_support",
      pauseRhythmClass: "none",
      presentationIntentClass: "stable_gaze_relaxed_posture",
      speakableRenderingClass: "none",
    });
  }

  if (/^(?:轻声说|小声说|低声说|温柔地说|用轻柔(?:的)?(?:语气|声音)(?:说)?|whisper)$/iu.test(content)) {
    return classification({
      action: "suppress",
      suppressionClass: "delivery_instruction_extracted",
      rejectedClass: "stage_direction",
      parentheticalAsideDecision: "extracted",
      parentheticalAsideClass: "delivery_instruction_extracted",
      innerStateClass: "soft_grounding",
      deliveryIntentClass: "soft",
      pauseRhythmClass: "gentle_pause",
      presentationIntentClass: "warm_eye_contact_slight_nod",
      speakableRenderingClass: "aside_intent_extracted",
    });
  }

  if (/^(?:停顿(?:一下)?|暂停(?:一下)?|顿一下|沉默|深呼吸|呼吸|pause|silence)$/iu.test(content)) {
    return classification({
      action: "suppress",
      suppressionClass: "stage_direction_extracted",
      rejectedClass: "stage_direction",
      parentheticalAsideDecision: "extracted",
      parentheticalAsideClass: "stage_direction_extracted",
      innerStateClass: "reflective_pause",
      deliveryIntentClass: "reflective",
      pauseRhythmClass: "gentle_pause",
      presentationIntentClass: "thinking_expression",
      speakableRenderingClass: "aside_intent_extracted",
    });
  }

  if (/^(?:叹气|笑|微笑|sigh)$/iu.test(content)) {
    return classification({
      action: "suppress",
      suppressionClass: "stage_direction_extracted",
      rejectedClass: "stage_direction",
      parentheticalAsideDecision: "extracted",
      parentheticalAsideClass: "stage_direction_extracted",
      innerStateClass: "emotionally_present",
      deliveryIntentClass: "warm_grounding",
      pauseRhythmClass: "none",
      presentationIntentClass: "warm_eye_contact_slight_nod",
      speakableRenderingClass: "aside_intent_extracted",
    });
  }

  if (/(?:不急着?打断|不打断|等你说完|你慢慢说|我先不急|先不急)/u.test(content)) {
    return classification({
      action: "suppress",
      suppressionClass: "inner_state_aside_extracted",
      rejectedClass: "parenthetical_aside",
      parentheticalAsideDecision: "extracted",
      parentheticalAsideClass: "inner_state_aside_extracted",
      innerStateClass: "patient_waiting",
      deliveryIntentClass: "do_not_rush_user",
      pauseRhythmClass: "none",
      presentationIntentClass: "stable_gaze_relaxed_posture",
      speakableRenderingClass: "aside_intent_extracted",
    });
  }

  if (/(?:内部备注|内部注释|备注|注释|旁白|舞台指示)/iu.test(content)) {
    return classification({
      action: "suppress",
      suppressionClass: "meta_parenthetical_suppressed",
      rejectedClass: "meta_parenthetical",
      parentheticalAsideDecision: "suppressed",
      parentheticalAsideClass: "meta_parenthetical_suppressed",
      innerStateClass: "none",
      deliveryIntentClass: "none",
      pauseRhythmClass: "none",
      presentationIntentClass: "none",
      speakableRenderingClass: "none",
    });
  }

  return classification({
    action: "render",
    suppressionClass: "semantic_parenthetical_rendered",
    rejectedClass: null,
    parentheticalAsideDecision: "rendered",
    parentheticalAsideClass: "semantic_parenthetical_rendered",
    innerStateClass: "none",
    deliveryIntentClass: "none",
    pauseRhythmClass: "none",
    presentationIntentClass: "none",
    speakableRenderingClass: "parenthetical_to_natural_speech",
  });
}

function findPair(value: string, index: number): BracketPair | null {
  return BRACKET_PAIRS.find((pair) => value.startsWith(pair.open, index)) || null;
}

function mergeFirst<T>(current: T, next: T, empty: T): T {
  return current === empty ? next : current;
}

export function suppressNonSpeakableParentheticals(value: string): ParentheticalAsideSuppressionResult {
  let output = "";
  let index = 0;
  let suppressedCount = 0;
  let allowedCount = 0;
  let renderedCount = 0;
  let firstSuppressionClass: ParentheticalSuppressionClass = "no_parenthetical_transform";
  let firstRejectedClass: ParentheticalRejectedClass | null = null;
  let parentheticalAsideDecision: ParentheticalAsideDecision = "none";
  let parentheticalAsideClass: ParentheticalAsideClass = "no_parenthetical_present";
  let innerStateClass: ParentheticalInnerStateClass = "none";
  let deliveryIntentClass: ParentheticalDeliveryIntentClass = "none";
  let pauseRhythmClass: ParentheticalPauseRhythmClass = "none";
  let presentationIntentClass: ParentheticalPresentationIntentClass = "none";
  let speakableRenderingClass: ParentheticalSpeakableRenderingClass = "none";

  while (index < value.length) {
    const pair = findPair(value, index);
    if (!pair) {
      output += value[index];
      index += 1;
      continue;
    }

    const closeIndex = value.indexOf(pair.close, index + pair.open.length);
    if (closeIndex < 0) {
      output += value[index];
      index += 1;
      continue;
    }

    const contentStart = index + pair.open.length;
    const content = normalizeParentheticalContent(value.slice(contentStart, closeIndex));
    const item = classifyParentheticalContent(content);
    if (item.action === "render") {
      renderedCount += 1;
      output += `，${content}，`;
    } else {
      suppressedCount += 1;
    }

    firstSuppressionClass = mergeFirst(firstSuppressionClass, item.suppressionClass, "no_parenthetical_transform");
    firstRejectedClass = firstRejectedClass ?? item.rejectedClass;
    parentheticalAsideDecision = mergeFirst(parentheticalAsideDecision, item.parentheticalAsideDecision, "none");
    parentheticalAsideClass = mergeFirst(parentheticalAsideClass, item.parentheticalAsideClass, "no_parenthetical_present");
    innerStateClass = mergeFirst(innerStateClass, item.innerStateClass, "none");
    deliveryIntentClass = mergeFirst(deliveryIntentClass, item.deliveryIntentClass, "none");
    pauseRhythmClass = mergeFirst(pauseRhythmClass, item.pauseRhythmClass, "none");
    presentationIntentClass = mergeFirst(presentationIntentClass, item.presentationIntentClass, "none");
    speakableRenderingClass = mergeFirst(speakableRenderingClass, item.speakableRenderingClass, "none");
    index = closeIndex + pair.close.length;
  }

  const changed = suppressedCount > 0 || renderedCount > 0;
  if (!changed) {
    return {
      ...NO_PARENTHESES,
      text: value,
      firstSuppressionClass: allowedCount > 0 ? "parenthetical_content_allowed" : "no_parenthetical_transform",
      parentheticalAsideDecision: allowedCount > 0 ? "allowed" : "none",
      parentheticalAsideClass: allowedCount > 0 ? "semantic_parenthetical_allowed" : "no_parenthetical_present",
    };
  }

  return {
    text: normalizeAfterSuppression(output),
    changed: true,
    suppressedCount,
    allowedCount,
    renderedCount,
    firstSuppressionClass,
    firstRejectedClass,
    parentheticalAsideDecision,
    parentheticalAsideClass,
    innerStateClass,
    deliveryIntentClass,
    pauseRhythmClass,
    presentationIntentClass,
    speakableRenderingClass,
  };
}
