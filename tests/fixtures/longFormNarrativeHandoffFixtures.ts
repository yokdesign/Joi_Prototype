export type LongFormNarrativeMode = "story" | "explanation" | "comfort" | "playful" | "narrative_ending";

export type LongFormNarrativeFixture = {
  id: string;
  mode: LongFormNarrativeMode;
  userPrompt: string;
  candidateText: string;
};

export type LongFormNarrativeHandoffEvaluation = {
  storyConversationalHandoffPresent: boolean;
  longFormRelationalReentryPresent: boolean;
  endingReturnsToUser: boolean;
  genericAssistantEndingDetected: boolean;
  articleLikeStructureDetected: boolean;
  ownerUxFeelsLikeReadingRisk: boolean;
  ownerUxFeelsConversationalSignal: boolean;
  softOpeningPresent: boolean;
  emotionalClosurePresent: boolean;
  lowPressureContinuationInvitationPresent: boolean;
  maxContinuousMonologueSentenceCount: number;
  speakableSentenceLengthP95: number;
  detectedBadPatterns: string[];
  detectedGoodPatterns: string[];
};

export const longFormNarrativeHandoffFixtures = {
  storyGood: {
    id: "story-good-relational-reentry",
    mode: "story",
    userPrompt: "给我讲一个睡前故事。",
    candidateText:
      "好，我给你讲一个安静一点的。\n\n有个小女孩住在森林边，她每天晚上都会听风从树叶里经过。她觉得那像是世界在轻轻说话。\n\n我先讲到这里就好，剩下的我可以慢慢陪你接着讲。你现在想让这个故事更暖一点，还是更安静一点？",
  },
  storyBadTaskEnding: {
    id: "story-bad-task-ending",
    mode: "story",
    userPrompt: "给我讲一个睡前故事。",
    candidateText:
      "从前有一个小女孩，住在森林边的小屋里。她遇到了一颗星星。星星陪她走过夜晚。最后她回到了家。故事结束。",
  },
  explanationGood: {
    id: "explanation-good-checks-understanding",
    mode: "explanation",
    userPrompt: "解释一下为什么首响还是慢。",
    candidateText:
      "我用比较顺的方式讲。\n\n现在最明显的卡点，不是浏览器按下播放那一下，而是第一段真正能播放的语音出现得太晚。\n\n这段如果有点绕，我可以换一种更轻一点的说法陪你过一遍。",
  },
  explanationBadArticle: {
    id: "explanation-bad-article-like",
    mode: "explanation",
    userPrompt: "解释一下为什么首响还是慢。",
    candidateText:
      "首先，系统由 ASR、LLM、TTS 三部分组成。其次，延迟来自多个阶段。最后，可以通过优化 pipeline 解决。以上就是完整说明。如果你还有其他问题，请随时问我。",
  },
  comfortGood: {
    id: "comfort-good-low-pressure",
    mode: "comfort",
    userPrompt: "我今天有点撑不住。",
    candidateText:
      "听起来你现在不是需要一堆方法，而是有点撑不住了。\n\n那我先不急着分析。你可以先把肩膀放下来一点，哪怕只是一点点也行。\n\n我在这里。你不用马上回答我。如果你愿意，我们就从最小的一件事开始说；如果不愿意，我也可以安静陪你一会儿。",
  },
  playfulGood: {
    id: "playful-good-light-teasing",
    mode: "playful",
    userPrompt: "讲个轻松一点的长故事。",
    candidateText:
      "好，那我讲一个有点轻的小故事。\n\n有只小机器人每天认真整理星星，结果总把最亮的那颗藏进自己的口袋里，因为它觉得那颗星星太像一个秘密。\n\n我先不把它的秘密全抖出来。你想让我继续讲得更调皮一点，还是让它慢慢变暖？",
  },
  narrativeEndingGood: {
    id: "narrative-ending-good-reentry",
    mode: "narrative_ending",
    userPrompt: "继续讲。",
    candidateText:
      "这一段先停在这里。不是因为故事结束了，而是我想把这个安静的地方留给你一会儿。你想继续往森林深处走，还是先在这里歇一下？",
  },
  narrativeEndingBadGeneric: {
    id: "narrative-ending-bad-generic-assistant",
    mode: "narrative_ending",
    userPrompt: "继续讲。",
    candidateText: "这一段故事到这里就讲完了。如果你还有其他问题，请随时问我。",
  },
} as const satisfies Record<string, LongFormNarrativeFixture>;

export const storyHandoffGoodFixture = longFormNarrativeHandoffFixtures.storyGood;

const genericAssistantEndingPatterns = [
  /如果你还有其他问题[，,]?请随时问我/u,
  /还需要我帮你什么吗/u,
  /如果需要(更多|帮助)[，,]?可以继续/u,
  /希望这(能|可以)帮到你/u,
];

const taskCompletionEndingPatterns = [
  /(^|[。！？!?\n])\s*故事结束[。！？!?]?/u,
  /讲完了/u,
  /以上就是/u,
  /到这里就讲完了/u,
  /综上所述/u,
];

const articleLikePatterns = [
  /首先[，,].*其次[，,].*最后[，,]/su,
  /(^|\n)#{1,4}\s+/u,
  /(^|\n)\s*(一|二|三|四|五|1|2|3)[、.．]/u,
  /总而言之/u,
  /综上所述/u,
];

const softOpeningPatterns = [
  /^(好|嗯|那我|我用|听起来|先别急|可以)[，,。]/u,
  /^我用比较/u,
  /^听起来/u,
  /^这一段先/u,
  /我给你讲/u,
  /我慢慢/u,
];

const emotionalClosurePatterns = [
  /讲到这里就好/u,
  /这一段先停在这里/u,
  /这个安静的地方/u,
  /慢慢陪你/u,
  /不用马上回答/u,
  /我在这里/u,
  /安静陪你/u,
];

const reentryPatterns = [
  /你现在想/u,
  /你想让我/u,
  /你想继续/u,
  /如果你愿意/u,
  /你不用马上/u,
  /我可以(慢慢)?陪你/u,
  /我可以换一种/u,
  /陪你过一遍/u,
  /先在这里歇一下/u,
  /更暖一点|更安静一点|更调皮一点/u,
];

const lowPressurePatterns = [
  /不用马上/u,
  /如果你愿意/u,
  /如果不愿意/u,
  /也可以安静/u,
  /不急着/u,
];

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/gu, " ")
    .split(/(?<=[。！？!?])/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function percentile95(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return sorted[index] ?? 0;
}

function hasAny(patterns: RegExp[], text: string): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function matched(patterns: RegExp[], text: string, label: string): string[] {
  return patterns.flatMap((pattern, index) =>
    pattern.test(text) ? [`${label}_${index + 1}`] : [],
  );
}

function maxContinuousMonologueSentenceCount(sentences: string[]): number {
  let current = 0;
  let max = 0;
  for (const sentence of sentences) {
    current += 1;
    max = Math.max(max, current);
    if (hasAny(reentryPatterns, sentence)) current = 0;
  }
  return max;
}

export function evaluateLongFormNarrativeHandoff(fixture: LongFormNarrativeFixture): LongFormNarrativeHandoffEvaluation {
  const text = fixture.candidateText.trim();
  const sentences = splitSentences(text);
  const finalWindow = sentences.slice(-2).join(" ") || text;
  const genericAssistantEndingDetected = hasAny(genericAssistantEndingPatterns, text);
  const taskCompletionEndingDetected = hasAny(taskCompletionEndingPatterns, text);
  const articleLikeStructureDetected = hasAny(articleLikePatterns, text);
  const longFormRelationalReentryPresent = hasAny(reentryPatterns, finalWindow);
  const endingReturnsToUser = longFormRelationalReentryPresent && !genericAssistantEndingDetected && !taskCompletionEndingDetected;
  const softOpeningPresent = hasAny(softOpeningPatterns, sentences[0] ?? text);
  const emotionalClosurePresent = hasAny(emotionalClosurePatterns, finalWindow);
  const lowPressureContinuationInvitationPresent = hasAny(lowPressurePatterns, finalWindow);
  const speakableSentenceLengthP95 = percentile95(sentences.map((sentence) => Array.from(sentence).length));
  const maxMonologue = maxContinuousMonologueSentenceCount(sentences);
  const storyConversationalHandoffPresent =
    fixture.mode === "story" || fixture.mode === "playful" || fixture.mode === "narrative_ending"
      ? softOpeningPresent && endingReturnsToUser && (emotionalClosurePresent || longFormRelationalReentryPresent)
      : false;
  const ownerUxFeelsLikeReadingRisk =
    !endingReturnsToUser || genericAssistantEndingDetected || taskCompletionEndingDetected || articleLikeStructureDetected || maxMonologue > 5;
  const ownerUxFeelsConversationalSignal =
    softOpeningPresent && longFormRelationalReentryPresent && !genericAssistantEndingDetected && !taskCompletionEndingDetected;

  return {
    storyConversationalHandoffPresent,
    longFormRelationalReentryPresent,
    endingReturnsToUser,
    genericAssistantEndingDetected,
    articleLikeStructureDetected,
    ownerUxFeelsLikeReadingRisk,
    ownerUxFeelsConversationalSignal,
    softOpeningPresent,
    emotionalClosurePresent,
    lowPressureContinuationInvitationPresent,
    maxContinuousMonologueSentenceCount: maxMonologue,
    speakableSentenceLengthP95,
    detectedBadPatterns: [
      ...matched(genericAssistantEndingPatterns, text, "generic_assistant_ending"),
      ...matched(taskCompletionEndingPatterns, text, "task_completion_ending"),
      ...matched(articleLikePatterns, text, "article_like_structure"),
    ],
    detectedGoodPatterns: [
      ...(softOpeningPresent ? ["soft_opening"] : []),
      ...(emotionalClosurePresent ? ["emotional_closure"] : []),
      ...(longFormRelationalReentryPresent ? ["relational_reentry"] : []),
      ...(lowPressureContinuationInvitationPresent ? ["low_pressure_invitation"] : []),
    ],
  };
}
