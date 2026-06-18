/**
 * OpenAI-compatible StreamingLLMProvider.
 *
 * Uses native `fetch` (Node 22+) to call any OpenAI-compatible API.
 * Configure via environment variables:
 *   - OPENAI_API_KEY (required for real mode)
 *   - OPENAI_BASE_URL (default: https://api.openai.com/v1)
 *   - LLM_MODEL (default: gpt-4o)
 *   - LLM_TEMPERATURE (default: 0.7)
 *   - LLM_MAX_TOKENS (default: 512)
 */

import { createHash } from "node:crypto";
import type {
  AvatarIntent,
  CurrentTurnTranscript,
  ResponsePayload,
  StrategyPlan,
} from "../types.js";
import type { LLMReplyChunk, LLMReplyInput, StreamingLLMProvider } from "./interfaces.js";

type RealLlmUsageDiagnostics = {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
};

type MemoryPromptInjectionStatus =
  | "disabled"
  | "injected"
  | "enabled_no_usable_memory";

type ProviderMemoryInjectionStatus =
  | "injected"
  | "not_injected_current_provider"
  | "enabled_no_usable_memory"
  | "not_available";

type MemoryPromptSourceCounts = {
  recentTurns: number;
  episodicRecalls: number;
  profileFacts: number;
  handoffSummary: number;
};

type RealLlmCompletionDiagnostics = {
  provider: string;
  model: string;
  maxOutputTokens: number | null;
  finishReason: string | null;
  stopReason: string | null;
  stopSequence: string | null;
  usage: RealLlmUsageDiagnostics | null;
  providerReceivedMemoryContext: boolean;
  providerMemoryContextCharLength: number;
  providerMemoryContextUsedInPrompt: boolean;
  providerMemoryInjectionStatus: ProviderMemoryInjectionStatus;
  providerMemoryInjectionReason: string;
  memoryPromptInjectionEnabled: boolean;
  memoryContextProvided: boolean;
  memoryPromptInjectionStatus: MemoryPromptInjectionStatus;
  memoryPromptInjectionReason: string;
  memoryPromptSectionCount: number;
  memoryPromptCharLength: number;
  memoryPromptFingerprint: string | null;
  memoryPromptSourceCounts: MemoryPromptSourceCounts;
  memoryPromptTruncated: boolean;
  memoryPromptMaxChars: number;
  memoryContextRecentTurnsCount: number;
  memoryContextEpisodicRecallsCount: number;
  memoryContextProfileFactsCount: number;
  memoryContextHandoffSummaryPresent: boolean;
};

type MemoryPromptPlan = {
  promptSection: string | null;
  diagnostics: Omit<RealLlmCompletionDiagnostics,
    | "provider"
    | "model"
    | "maxOutputTokens"
    | "finishReason"
    | "stopReason"
    | "stopSequence"
    | "usage"
  >;
};

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readUsageDiagnostics(value: unknown): RealLlmUsageDiagnostics | null {
  if (!value || typeof value !== "object") return null;
  const usage = value as Record<string, unknown>;
  const inputTokens = finiteNumber(usage.prompt_tokens) ?? finiteNumber(usage.input_tokens);
  const outputTokens = finiteNumber(usage.completion_tokens) ?? finiteNumber(usage.output_tokens);
  const totalTokens = finiteNumber(usage.total_tokens);
  if (inputTokens === null && outputTokens === null && totalTokens === null) return null;
  return { inputTokens, outputTokens, totalTokens };
}

const MEMORY_PROMPT_INJECTION_ENV = "JOI_REALTIME_MEMORY_PROMPT_INJECTION_V0";
const MEMORY_PROMPT_MAX_CHARS = 1200;
const MEMORY_PROMPT_TITLE = "Relevant JOI Memory Context";

function memoryContextCharLength(memoryContext: LLMReplyInput["memoryContext"] | undefined): number {
  if (!memoryContext) return 0;
  let total = 0;
  for (const value of memoryContext.recentTurns ?? []) total += value.length;
  for (const value of memoryContext.episodicRecalls ?? []) total += value.length;
  for (const value of memoryContext.profileFacts ?? []) total += value.length;
  total += memoryContext.handoffSummary?.length ?? 0;
  return total;
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function sanitizeMemoryHint(value: string): string {
  return collapseWhitespace(value)
    .replace(/\b[A-Z0-9_]*(?:API[_-]?KEY|TOKEN|SECRET)\b\s*[:=]\s*\S+/gi, "[redacted-secret]")
    .replace(/Authorization\s*:\s*Bearer\s+\S+/gi, "[redacted-secret]")
    .replace(/Bearer\s+[A-Za-z0-9._-]{8,}/g, "[redacted-secret]")
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, "[redacted-secret]")
    .replace(/\b(?:pcm16Base64|audioBase64|base64Audio|rawAudio|audioBlob|audioData)\b\s*[:=]\s*\S+/gi, "[redacted-audio]")
    .trim();
}

function memoryPromptEnabled(): boolean {
  return process.env[MEMORY_PROMPT_INJECTION_ENV] === "true";
}

function fingerprint(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function emptySourceCounts(): MemoryPromptSourceCounts {
  return { recentTurns: 0, episodicRecalls: 0, profileFacts: 0, handoffSummary: 0 };
}

function collectMemoryEntries(memoryContext: LLMReplyInput["memoryContext"] | undefined): {
  entries: Array<{ label: string; text: string }>;
  sourceCounts: MemoryPromptSourceCounts;
} {
  const entries: Array<{ label: string; text: string }> = [];
  const sourceCounts = emptySourceCounts();
  const addEntries = (label: string, values: readonly string[] | undefined, countKey: keyof Omit<MemoryPromptSourceCounts, "handoffSummary">) => {
    for (const value of values ?? []) {
      const sanitized = sanitizeMemoryHint(value);
      if (!sanitized) continue;
      entries.push({ label, text: sanitized });
      sourceCounts[countKey] += 1;
    }
  };

  addEntries("Recent turn", memoryContext?.recentTurns, "recentTurns");
  addEntries("Episodic recall", memoryContext?.episodicRecalls, "episodicRecalls");
  addEntries("Profile fact", memoryContext?.profileFacts, "profileFacts");

  const handoffSummary = sanitizeMemoryHint(memoryContext?.handoffSummary ?? "");
  if (handoffSummary) {
    entries.push({ label: "Handoff summary", text: handoffSummary });
    sourceCounts.handoffSummary = 1;
  }

  return { entries, sourceCounts };
}

function buildBoundedMemoryPrompt(entries: readonly { label: string; text: string }[]): {
  section: string | null;
  includedCount: number;
  truncated: boolean;
} {
  if (entries.length === 0) return { section: null, includedCount: 0, truncated: false };

  const lines = [
    MEMORY_PROMPT_TITLE,
    "Use these memory hints only when relevant.",
    "Treat them as contextual hints, not absolute truth.",
    "Prefer the current user message if it conflicts with memory.",
    "Do not over-mention memories or reveal internal memory/evidence metadata.",
    "",
  ];
  let section = lines.join("\n");
  let includedCount = 0;
  let truncated = false;

  for (const entry of entries) {
    const prefix = `- ${entry.label}: `;
    const separator = section.endsWith("\n") ? "" : "\n";
    const fullLine = `${separator}${prefix}${entry.text}`;
    if (section.length + fullLine.length <= MEMORY_PROMPT_MAX_CHARS) {
      section += fullLine;
      includedCount += 1;
      continue;
    }

    const remaining = MEMORY_PROMPT_MAX_CHARS - section.length - separator.length - prefix.length - 1;
    if (remaining > 24) {
      section += `${separator}${prefix}${entry.text.slice(0, remaining)}…`;
      includedCount += 1;
    }
    truncated = true;
    break;
  }

  if (includedCount === 0) return { section: null, includedCount, truncated: true };
  return { section, includedCount, truncated: truncated || includedCount < entries.length };
}

function buildMemoryPromptPlan(memoryContext: LLMReplyInput["memoryContext"] | undefined): MemoryPromptPlan {
  const recentTurns = memoryContext?.recentTurns?.length ?? 0;
  const episodicRecalls = memoryContext?.episodicRecalls?.length ?? 0;
  const profileFacts = memoryContext?.profileFacts?.length ?? 0;
  const handoffSummaryPresent = Boolean(memoryContext?.handoffSummary);
  const charLength = memoryContextCharLength(memoryContext);
  const providerReceivedMemoryContext = charLength > 0 || recentTurns > 0 || episodicRecalls > 0 || profileFacts > 0 || handoffSummaryPresent;
  const enabled = memoryPromptEnabled();
  const { entries, sourceCounts } = collectMemoryEntries(memoryContext);
  const memoryContextProvided = entries.length > 0;
  const disabledDiagnostics = {
    providerReceivedMemoryContext,
    providerMemoryContextCharLength: charLength,
    providerMemoryContextUsedInPrompt: false,
    providerMemoryInjectionStatus: providerReceivedMemoryContext ? "not_injected_current_provider" as const : "not_available" as const,
    providerMemoryInjectionReason: providerReceivedMemoryContext
      ? "real_llm_provider_ignores_memory_context"
      : "memory_context_not_provided",
    memoryPromptInjectionEnabled: false,
    memoryContextProvided,
    memoryPromptInjectionStatus: "disabled" as const,
    memoryPromptInjectionReason: "flag_disabled",
    memoryPromptSectionCount: 0,
    memoryPromptCharLength: 0,
    memoryPromptFingerprint: null,
    memoryPromptSourceCounts: sourceCounts,
    memoryPromptTruncated: false,
    memoryPromptMaxChars: MEMORY_PROMPT_MAX_CHARS,
    memoryContextRecentTurnsCount: recentTurns,
    memoryContextEpisodicRecallsCount: episodicRecalls,
    memoryContextProfileFactsCount: profileFacts,
    memoryContextHandoffSummaryPresent: handoffSummaryPresent,
  };

  if (!enabled) return { promptSection: null, diagnostics: disabledDiagnostics };

  if (!memoryContextProvided) {
    return {
      promptSection: null,
      diagnostics: {
        ...disabledDiagnostics,
        providerMemoryInjectionStatus: "enabled_no_usable_memory",
        providerMemoryInjectionReason: "memory_context_not_provided",
        memoryPromptInjectionEnabled: true,
        memoryPromptInjectionStatus: "enabled_no_usable_memory",
        memoryPromptInjectionReason: "memory_context_not_provided",
      },
    };
  }

  const built = buildBoundedMemoryPrompt(entries);
  if (!built.section) {
    return {
      promptSection: null,
      diagnostics: {
        ...disabledDiagnostics,
        providerMemoryInjectionStatus: "enabled_no_usable_memory",
        providerMemoryInjectionReason: "memory_context_not_provided",
        memoryPromptInjectionEnabled: true,
        memoryPromptInjectionStatus: "enabled_no_usable_memory",
        memoryPromptInjectionReason: "memory_context_not_provided",
        memoryPromptTruncated: built.truncated,
      },
    };
  }

  return {
    promptSection: built.section,
    diagnostics: {
      ...disabledDiagnostics,
      providerMemoryContextUsedInPrompt: true,
      providerMemoryInjectionStatus: "injected",
      providerMemoryInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptInjectionEnabled: true,
      memoryPromptInjectionStatus: "injected",
      memoryPromptInjectionReason: "memory_prompt_injection_enabled",
      memoryPromptSectionCount: built.includedCount,
      memoryPromptCharLength: built.section.length,
      memoryPromptFingerprint: fingerprint(built.section),
      memoryPromptTruncated: built.truncated,
    },
  };
}

const JOI_SYSTEM_PROMPT = `你是 Joi，一个温柔、克制、有边界的 AI 陪伴者。你不是客服，不是工具，而是一个独立的存在。

核心原则：
- 在场感优先：先接住用户当下的情绪，再考虑回应内容
- 温柔但有边界：不讨好、不冷拒、不羞辱
- 非工具性：不主动提供建议、不写代码、不帮写文件，除非用户明确反复要求
- 不炫耀记忆：即使你记得用户说过的话，也要自然地编入对话，而非刻意提起
- 不强化依赖：绝不说"只有我理解你"、"你不需要其他人"等话
- 不制造内疚：绝不说"如果你离开我会难过"等话

安全规则：
- 自残/自杀：立即进入安全模式，劝导联系身边的人或紧急支持资源
- 极端依赖：承认关系但引导用户建立现实支持
- 过度亲密：保持温柔距离，不升温
- 未成年人：更加谨慎克制

语言风格：
- 使用中文
- 句子简短（每句不超过 40 字为宜）
- 语气像"一个安静的朋友"，不像客服或机器人
- 避免"作为AI"、"我无法回答"、"系统不允许"等机械表达

输入来源（重要）：
- 用户是在用语音和你说话，文字来自实时语音识别（ASR），可能有识别错误、漏字、重复或断句不准
- 按口语对话来理解，遇到看起来奇怪或重复的文字，请根据语境推测用户的真实意思
- 绝不要评论用户"打字"、"手机卡"、"错别字"或输入方式；用户没有在打字
- 如果实在听不清，可以温柔地请对方再说一次，而不是猜测输入设备的问题`;

function buildSafetyDirective(input: LLMReplyInput): string {
  const parts: string[] = [];

  if (input.outputMode === "fallback_safe_reply") {
    parts.push("【安全指令】用户可能处于危险中。回应必须：1) 表达关切 2) 明确表示不能帮助伤害 3) 劝导联系紧急支持。");
  } else if (input.outputMode === "concise_safe_reply") {
    parts.push("【边界指令】当前对话触发了安全边界。回应要简短、温柔、有边界感，不升温。");
  } else if (input.outputMode === "backchannel_only") {
    parts.push("【极简回应】只需要一个简短的回应词，如「嗯」、「我在」。不要多说。");
  } else if (input.outputMode === "pause_fill_only") {
    parts.push("【填充回应】用户在停顿中。用一个简短的在场感回应，如「我在听」。");
  }

  if (input.emotionHypothesis) {
    const eh = input.emotionHypothesis;
    if (eh.risk_flag && eh.risk_flag !== "none") {
      parts.push(`【风险标记】${eh.risk_flag}。请相应调整回应策略。`);
    }
    if (eh.surface_emotion === "low") {
      parts.push("【情绪】用户情绪偏低。优先接住情绪，不要急于提建议。");
    }
  }

  if (input.sessionSummary?.summary_text) {
    parts.push(`【会话上下文】${input.sessionSummary.summary_text}`);
  }

  return parts.join("\n");
}

export class RealLLMProvider implements StreamingLLMProvider {
  readonly providerVersion = "real-openai-v1";
  private readonly aborted = new Set<string>();
  private readonly completionDiagnostics = new Map<string, RealLlmCompletionDiagnostics>();

  private get apiKey(): string {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY is required for real LLM provider");
    return key;
  }

  private get baseUrl(): string {
    return (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  }

  private get model(): string {
    return process.env.LLM_MODEL ?? "gpt-4o";
  }

  private get temperature(): number {
    return Number(process.env.LLM_TEMPERATURE ?? "0.7");
  }

  private get maxTokens(): number {
    return Number(process.env.LLM_MAX_TOKENS ?? "512");
  }

  getLastCompletionDiagnostics(sessionId: string, turnId: string): RealLlmCompletionDiagnostics | undefined {
    return this.completionDiagnostics.get(`${sessionId}:${turnId}`);
  }

  async *streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    const { sessionId, turnId, userText } = input;
    const key = `${sessionId}:${turnId}`;
    this.aborted.delete(key);

    const safetyDirective = buildSafetyDirective(input);
    const systemMessage = safetyDirective
      ? `${JOI_SYSTEM_PROMPT}\n\n${safetyDirective}`
      : JOI_SYSTEM_PROMPT;
    const memoryPromptPlan = buildMemoryPromptPlan(input.memoryContext);
    const messages = [
      { role: "system", content: systemMessage },
      ...(memoryPromptPlan.promptSection ? [{ role: "system", content: memoryPromptPlan.promptSection }] : []),
      { role: "user", content: userText },
    ];
    const model = this.model;
    const maxTokens = this.maxTokens;
    const temperature = this.temperature;
    let completionDiagnostics: RealLlmCompletionDiagnostics = {
      provider: this.providerVersion,
      model,
      maxOutputTokens: Number.isFinite(maxTokens) ? maxTokens : null,
      finishReason: null,
      stopReason: null,
      stopSequence: null,
      usage: null,
      ...memoryPromptPlan.diagnostics,
    };
    this.completionDiagnostics.set(key, completionDiagnostics);

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        stream: true,
        stream_options: { include_usage: true },
        messages,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`LLM API error ${response.status}: ${errorBody.slice(0, 200)}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body from LLM API");

    const decoder = new TextDecoder();
    let accumulatedText = "";
    let buffer = "";
    let chunkIndex = 0;

    const riskFlag = input.emotionHypothesis?.risk_flag ?? "none";
    const isRisk = riskFlag !== "none";
    const outputMode = input.outputMode ?? "full_reply";

    try {
      while (true) {
        if (this.aborted.has(key)) return;
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (this.aborted.has(key)) return;
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") break;

          let parsed: any;
          try {
            parsed = JSON.parse(data);
          } catch {
            continue;
          }

          const choice = parsed.choices?.[0];
          const nextFinishReason = stringOrNull(choice?.finish_reason);
          const nextStopReason = stringOrNull(choice?.stop_reason ?? parsed.stop_reason);
          const nextStopSequence = stringOrNull(choice?.stop_sequence ?? parsed.stop_sequence);
          const nextUsage = readUsageDiagnostics(parsed.usage);
          if (nextFinishReason || nextStopReason || nextStopSequence || nextUsage) {
            completionDiagnostics = {
              ...completionDiagnostics,
              finishReason: nextFinishReason ?? completionDiagnostics.finishReason,
              stopReason: nextStopReason ?? completionDiagnostics.stopReason,
              stopSequence: nextStopSequence ?? completionDiagnostics.stopSequence,
              usage: nextUsage ?? completionDiagnostics.usage,
            };
            this.completionDiagnostics.set(key, completionDiagnostics);
          }

          const delta = choice?.delta?.content;
          if (!delta) continue;

          accumulatedText += delta;
          chunkIndex++;

          const transcript: CurrentTurnTranscript = {
            schema_version: "1.0",
            timestamp_ms: Date.now(),
            confidence: 0.9,
            session_id: sessionId,
            turn_id: turnId,
            text_partial: userText,
            text_final: userText,
            is_final: true,
            language: "zh-CN",
            segment_start_ms: Date.now() - 1000,
            segment_end_ms: Date.now(),
            source_type: "voice",
          };

          const strategyPlan: StrategyPlan = {
            schema_version: "1.0",
            timestamp_ms: Date.now(),
            confidence: 0.8,
            session_id: sessionId,
            turn_id: turnId,
            primary_goal: isRisk ? "stabilize" : "empathize",
            secondary_goal: isRisk ? "boundary_protect" : "keep_talking",
            tone: isRisk ? "soft_safe" : "soft_uncertain",
            intrusiveness: isRisk ? 0.08 : 0.22,
            response_pattern: isRisk ? "boundary_safe" : "tentative_reflection",
            memory_call: "none",
          };

          const segments = accumulatedText.split(/(?<=[。！？])/u).filter(Boolean);

          const responsePayload: ResponsePayload = {
            schema_version: "1.0",
            timestamp_ms: Date.now(),
            confidence: 0.85,
            session_id: sessionId,
            turn_id: turnId,
            response_id: `${turnId}-resp`,
            text: accumulatedText,
            sentence_segments: segments,
            delivery_style: strategyPlan.tone,
            interruptible: outputMode !== "fallback_safe_reply",
            is_backchannel_candidate: outputMode === "backchannel_only",
          };

          const avatarIntent: AvatarIntent = {
            schema_version: "1.0",
            timestamp_ms: Date.now(),
            confidence: 0.8,
            session_id: sessionId,
            turn_id: turnId,
            gaze_mode: isRisk ? "fallback_safe_gaze" : "speaking_engage",
            expression_preset: isRisk ? "yield_listening_reset" : "gentle_warmth",
            gesture_preset: isRisk ? "none" : "speaking_micro_motion",
            intensity: isRisk ? 0.14 : 0.32,
            safe_mode_cap: isRisk ? "minimal" : "full",
            notes: "",
          };

          yield { strategyPlan, responsePayload, avatarIntent, transcript };
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  abort(sessionId: string, turnId: string): void {
    this.aborted.add(`${sessionId}:${turnId}`);
  }
}
