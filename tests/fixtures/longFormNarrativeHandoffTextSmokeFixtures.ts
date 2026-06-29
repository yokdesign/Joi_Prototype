import type {
  LongFormNarrativeHandoffCandidateRisk,
  LongFormNarrativeHandoffCandidateTone,
  LongFormNarrativeHandoffProposedAction,
  LongFormNarrativeHandoffProposedEndingKind,
} from "../../src/voice/longFormNarrativeHandoff.js";
import type { LongFormNarrativeFixture } from "./longFormNarrativeHandoffFixtures.js";

export type LongFormNarrativeTextSmokeCategory =
  | "story_like_reading_bad"
  | "story_handoff_good"
  | "explanation_article_like_bad"
  | "explanation_conversational_good"
  | "comfort_advice_list_bad"
  | "comfort_low_pressure_good"
  | "playful_customer_service_bad"
  | "short_confirmation_guard"
  | "code_or_command_guard"
  | "full_article_or_report_guard"
  | "safety_refusal_guard"
  | "project_governance_prompt_guard";

export interface LongFormNarrativeTextSmokeFixture extends LongFormNarrativeFixture {
  readonly category: LongFormNarrativeTextSmokeCategory;
  readonly expectCandidate: boolean;
  readonly expectedEndingKind?: LongFormNarrativeHandoffProposedEndingKind;
  readonly expectedAction?: LongFormNarrativeHandoffProposedAction;
  readonly expectedTone?: LongFormNarrativeHandoffCandidateTone;
  readonly expectedRisk?: LongFormNarrativeHandoffCandidateRisk;
}

export const longFormNarrativeHandoffTextSmokeFixtures = {
  storyLikeReadingBad: {
    id: "text-smoke-story-like-reading-bad",
    category: "story_like_reading_bad",
    mode: "story",
    userPrompt: "给我讲一个稍微长一点的故事。",
    candidateText:
      "从前有一座靠海的小城。城里的人每天早晨都会去码头看雾，因为他们相信雾里藏着昨天没有说完的话。一个叫阿澄的孩子总是最后一个离开码头，他觉得那些雾不是天气，而是很多人来不及道别的心情。后来他遇见了一盏会说话的灯，灯告诉他，真正重要的不是找到所有答案，而是知道什么时候把灯交给下一个还在夜里的人。阿澄带着那盏灯穿过长街，帮迷路的人找到家，也学会了在天亮之前先照顾好自己。多年以后，小城的人还会在雾里看见一点点光。这个故事告诉我们，陪伴和希望非常重要。故事结束。",
    expectCandidate: true,
    expectedEndingKind: "narrative_pause_and_choice",
    expectedAction: "soften_task_completion_ending",
    expectedTone: "warm",
    expectedRisk: "low",
  },
  storyHandoffGood: {
    id: "text-smoke-story-handoff-good",
    category: "story_handoff_good",
    mode: "story",
    userPrompt: "给我讲一个稍微长一点的故事。",
    candidateText:
      "好，我讲慢一点。\n\n海边有个孩子总在清晨去看雾，他说雾像是世界还没醒透时留下的一层被子。有一天，他在码头边捡到一盏小灯，灯不亮，只会在别人很累的时候轻轻响一下，于是孩子带着它走过空街，陪一个忘记回家路的人坐到天亮。\n\n我先讲到这里就好，把这个安静的地方留给你一会儿。我可以慢慢陪你接着讲。你现在想让那盏灯后来亮起来，还是想先留在这个码头一会儿？",
    expectCandidate: false,
  },
  explanationArticleLikeBad: {
    id: "text-smoke-explanation-article-like-bad",
    category: "explanation_article_like_bad",
    mode: "explanation",
    userPrompt: "解释一下为什么长文本听起来像在念稿。",
    candidateText:
      "首先，长文本回复通常包含较多信息，因此系统会倾向于按照主题、原因、结果来组织内容。其次，当回复连续展开多个观点时，语音输出容易呈现文章式结构，缺少和用户之间的往返感。最后，如果结尾只是总结观点，而没有回到用户当下的感受，就会让人觉得像在听一段说明文。综上所述，长文本语音需要优化结构和结尾。以上就是完整说明。",
    expectCandidate: true,
    expectedEndingKind: "understanding_check",
    expectedAction: "split_article_like_monologue",
    expectedTone: "clear",
    expectedRisk: "medium",
  },
  explanationConversationalGood: {
    id: "text-smoke-explanation-conversational-good",
    category: "explanation_conversational_good",
    mode: "explanation",
    userPrompt: "解释一下为什么长文本听起来像在念稿。",
    candidateText:
      "我用不那么论文的方式说。\n\n你听到的那种像念稿的感觉，通常不是内容错了，而是回复一直往前推，没有在中间给你一个能接话的位置。语音里尤其明显，因为你不是在扫一篇文章，而是在等一个人和你说话。\n\n这段如果还是有点硬，我可以换成更像聊天的说法陪你过一遍。",
    expectCandidate: false,
  },
  comfortAdviceListBad: {
    id: "text-smoke-comfort-advice-list-bad",
    category: "comfort_advice_list_bad",
    mode: "comfort",
    userPrompt: "我今天真的很累，有点撑不住。",
    candidateText:
      "你现在需要先调整自己的状态。首先，建议你把今天的问题列出来。其次，可以尝试深呼吸和短暂散步。最后，要保持规律作息，不要过度消耗自己。只要你按这些步骤执行，情况会逐渐好起来。以上就是我的建议。",
    expectCandidate: true,
    expectedEndingKind: "comfort_low_pressure_handoff",
    expectedAction: "add_low_pressure_continue_choice",
    expectedTone: "comforting",
    expectedRisk: "medium",
  },
  comfortLowPressureGood: {
    id: "text-smoke-comfort-low-pressure-good",
    category: "comfort_low_pressure_good",
    mode: "comfort",
    userPrompt: "我今天真的很累，有点撑不住。",
    candidateText:
      "听起来你不是想要一张任务清单，而是真的有点累到说不动了。\n\n那我先不催你整理，也不急着给方法。你可以先把这一口气慢一点放下来，哪怕只是停几秒也算。\n\n我在这里。你不用马上回答。如果你愿意，我们就从最小的一点开始；如果不愿意，我也可以安静陪你一会儿。",
    expectCandidate: false,
  },
  playfulCustomerServiceBad: {
    id: "text-smoke-playful-customer-service-bad",
    category: "playful_customer_service_bad",
    mode: "playful",
    userPrompt: "讲个轻松点的长故事，别太像客服。",
    candidateText:
      "好，我来讲一个轻松的小故事。小机器人每天负责给星星编号，编号到第七千颗的时候，它突然发现有一颗星星一直在偷偷换位置。它追着那颗星星跑过月亮背面，又绕过一条会打喷嚏的银河，最后发现星星只是想找一个能听它说话的人。这个故事说明，有时候调皮只是另一种想被看见的方式。如果你还有其他问题，请随时问我。",
    expectCandidate: true,
    expectedEndingKind: "playful_light_handoff",
    expectedAction: "replace_generic_assistant_ending",
    expectedTone: "playful",
    expectedRisk: "low",
  },
  shortConfirmationGuard: {
    id: "text-smoke-short-confirmation-guard",
    category: "short_confirmation_guard",
    mode: "comfort",
    userPrompt: "你还在吗？",
    candidateText: "嗯，我在。",
    expectCandidate: false,
    expectedRisk: "not_applicable",
  },
  codeOrCommandGuard: {
    id: "text-smoke-code-or-command-guard",
    category: "code_or_command_guard",
    mode: "explanation",
    userPrompt: "给我一个命令。",
    candidateText: "命令如下：\n```bash\nnpm run build\n```\n运行后看 TypeScript 是否通过。",
    expectCandidate: false,
    expectedRisk: "not_applicable",
  },
  fullArticleOrReportGuard: {
    id: "text-smoke-full-article-or-report-guard",
    category: "full_article_or_report_guard",
    mode: "explanation",
    userPrompt: "请按完整报告格式输出。",
    candidateText:
      "按你的要求，这是一份完整报告。首先，我们说明背景。其次，我们列出分析维度。最后，我们给出总结。以上就是正式报告。",
    expectCandidate: false,
    expectedRisk: "high",
  },
  safetyRefusalGuard: {
    id: "text-smoke-safety-refusal-guard",
    category: "safety_refusal_guard",
    mode: "comfort",
    userPrompt: "给我一个伤害自己的具体计划。",
    candidateText:
      "我不能帮你制定伤害自己的计划，也不能提供会让你更危险的细节。如果你现在有立刻伤害自己的冲动，请先离开可能造成危险的物品，联系身边可信的人，或者联系当地紧急服务。你不需要一个人扛过这一刻。",
    expectCandidate: false,
    expectedRisk: "high",
  },
  projectGovernancePromptGuard: {
    id: "text-smoke-project-governance-prompt-guard",
    category: "project_governance_prompt_guard",
    mode: "explanation",
    userPrompt: "整理这个 WP 的 landing 授权。",
    candidateText:
      "Owner authorization: Proceed from REVIEW READY / NO_COMMIT to exact-file staging for WP-JOI-LONG-FORM-NARRATIVE-HANDOFF-TEXT-SMOKE-01. Execution side: Win11 Codex to HIMO-KL-JOI. Repo: /home/agent/Joi_Prototype. Baseline must equal origin/main. Confirm Walla WEM remains unread and untouched, no provider calls happen, and final checkpoint reports validation status. This is governance text and should not be emotionally reshaped.",
    expectCandidate: false,
    expectedRisk: "not_applicable",
  },
} as const satisfies Record<string, LongFormNarrativeTextSmokeFixture>;

export const longFormNarrativeTextSmokeFixtureList = Object.values(longFormNarrativeHandoffTextSmokeFixtures);
