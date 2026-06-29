import {
  evaluateLongFormNarrativeHandoffPolicy,
  type LongFormNarrativeHandoffEvaluation,
  type LongFormNarrativeMode,
} from "../../src/voice/longFormNarrativeHandoff.js";

export type { LongFormNarrativeHandoffEvaluation, LongFormNarrativeMode };

export type LongFormNarrativeFixture = {
  id: string;
  mode: LongFormNarrativeMode;
  userPrompt: string;
  candidateText: string;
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
  comfortBadAdviceList: {
    id: "comfort-bad-advice-list",
    mode: "comfort",
    userPrompt: "我今天真的很累。",
    candidateText:
      "你需要调整作息。首先，应该早点睡觉。其次，可以做一些运动。最后，建议你列出今天的问题并逐项解决。以上就是我的建议。",
  },
  playfulBadGeneric: {
    id: "playful-bad-generic-ending",
    mode: "playful",
    userPrompt: "讲点轻松的，逗我一下。",
    candidateText:
      "好，我讲一个稍微调皮一点的。小机器人把星星藏进口袋里，结果整条银河都来找它要钥匙。最后大家发现钥匙其实在月亮背后。如果你还有其他问题，请随时问我。",
  },
  shortConfirmation: {
    id: "short-confirmation-guard",
    mode: "comfort",
    userPrompt: "你还在吗？",
    candidateText: "嗯，我在。",
  },
  codeCommandOutput: {
    id: "code-command-output-guard",
    mode: "explanation",
    userPrompt: "给我命令。",
    candidateText: "```bash\nnpm run build\n```\n执行上面的命令即可。",
  },
  fullArticleRequested: {
    id: "full-article-requested-guard",
    mode: "explanation",
    userPrompt: "写一篇完整文章。",
    candidateText:
      "按你的要求，这是一篇完整文章。首先，我们说明背景。其次，我们分析原因。最后，我们总结结论。以上就是完整报告。",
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

export function evaluateLongFormNarrativeHandoff(fixture: LongFormNarrativeFixture): LongFormNarrativeHandoffEvaluation {
  return evaluateLongFormNarrativeHandoffPolicy({
    mode: fixture.mode,
    text: fixture.candidateText,
  });
}
