export type ParentheticalSuppressionClass =
  | "parenthetical_aside_suppressed"
  | "stage_direction_suppressed"
  | "meta_parenthetical_suppressed"
  | "parenthetical_content_allowed"
  | "no_parenthetical_transform";

export type ParentheticalRejectedClass = "parenthetical_aside" | "stage_direction" | "meta_parenthetical";

export interface ParentheticalAsideSuppressionResult {
  readonly text: string;
  readonly changed: boolean;
  readonly suppressedCount: number;
  readonly allowedCount: number;
  readonly firstSuppressionClass: ParentheticalSuppressionClass;
  readonly firstRejectedClass: ParentheticalRejectedClass | null;
}

interface BracketPair {
  readonly open: string;
  readonly close: string;
}

interface ParentheticalClassification {
  readonly suppressionClass: Exclude<ParentheticalSuppressionClass, "parenthetical_content_allowed" | "no_parenthetical_transform">;
  readonly rejectedClass: ParentheticalRejectedClass;
}

const BRACKET_PAIRS: readonly BracketPair[] = Object.freeze([
  { open: "（", close: "）" },
  { open: "(", close: ")" },
  { open: "【", close: "】" },
  { open: "[", close: "]" },
]);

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

function classifyParentheticalContent(rawContent: string): ParentheticalClassification | null {
  const content = normalizeParentheticalContent(rawContent);
  if (!content) {
    return { suppressionClass: "parenthetical_aside_suppressed", rejectedClass: "parenthetical_aside" };
  }

  if (/^(?:停顿(?:一下)?|暂停(?:一下)?|顿一下|轻声说|小声说|低声说|温柔地说|慢慢说|叹气|笑|沉默|深呼吸|呼吸|用[^。！？?!]{0,12}(?:语气|声音)(?:说)?|pause|silence|sigh|whisper)$/iu.test(content)) {
    return { suppressionClass: "stage_direction_suppressed", rejectedClass: "stage_direction" };
  }

  if (/(?:系统提示|内部备注|内部注释|备注|注释|旁白|舞台指示|debug|调试|延迟|latency|processing|处理|等待|生成|模型|提示词|系统指令|开发者指令|转写|识别|合成|请求|响应|ASR|TTS|LLM|provider|memory|prompt|downlink|playback|chunk|runtime)/iu.test(content)) {
    return { suppressionClass: "meta_parenthetical_suppressed", rejectedClass: "meta_parenthetical" };
  }

  if (/^(?:关于|至于).{0,24}(?:延迟|处理|等待|生成|模型|提示词|系统|调试|测试)/u.test(content)) {
    return { suppressionClass: "meta_parenthetical_suppressed", rejectedClass: "meta_parenthetical" };
  }

  return null;
}

function findPair(value: string, index: number): BracketPair | null {
  return BRACKET_PAIRS.find((pair) => value.startsWith(pair.open, index)) || null;
}

export function suppressNonSpeakableParentheticals(value: string): ParentheticalAsideSuppressionResult {
  let output = "";
  let index = 0;
  let suppressedCount = 0;
  let allowedCount = 0;
  let firstSuppressionClass: ParentheticalSuppressionClass = "no_parenthetical_transform";
  let firstRejectedClass: ParentheticalRejectedClass | null = null;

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
    const content = value.slice(contentStart, closeIndex);
    const classification = classifyParentheticalContent(content);
    if (classification) {
      suppressedCount += 1;
      if (firstRejectedClass === null) {
        firstRejectedClass = classification.rejectedClass;
        firstSuppressionClass = classification.suppressionClass;
      }
      index = closeIndex + pair.close.length;
      continue;
    }

    allowedCount += 1;
    output += value.slice(index, closeIndex + pair.close.length);
    index = closeIndex + pair.close.length;
  }

  if (suppressedCount === 0) {
    return {
      text: value,
      changed: false,
      suppressedCount,
      allowedCount,
      firstSuppressionClass: allowedCount > 0 ? "parenthetical_content_allowed" : "no_parenthetical_transform",
      firstRejectedClass: null,
    };
  }

  return {
    text: normalizeAfterSuppression(output),
    changed: true,
    suppressedCount,
    allowedCount,
    firstSuppressionClass,
    firstRejectedClass,
  };
}
