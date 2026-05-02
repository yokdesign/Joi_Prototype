import type { StreamingLLMProvider, StreamingTTSProvider, LLMReplyInput, LLMReplyChunk, ResponseOutputMode } from "../providers/interfaces.js";

export class ResponsePipeline {
  constructor(
    private readonly llm: StreamingLLMProvider,
    private readonly tts: StreamingTTSProvider
  ) {}

  streamReply(input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    return this.streamReplyWith(this.llm, input);
  }

  streamReplyWith(llm: StreamingLLMProvider, input: LLMReplyInput): AsyncGenerator<LLMReplyChunk> {
    return llm.streamReply({
      ...input,
      outputMode: resolveOutputMode(input)
    });
  }

  async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void
  ): Promise<void> {
    await this.tts.streamSpeak(sessionId, turnId, text, onChunk);
  }

  abort(sessionId: string, turnId: string): void {
    this.llm.abort(sessionId, turnId);
    this.tts.stop(sessionId, turnId);
  }

  abortWith(llm: StreamingLLMProvider, sessionId: string, turnId: string): void {
    llm.abort(sessionId, turnId);
    this.tts.stop(sessionId, turnId);
  }

  stopPlayback(sessionId: string, turnId: string): void {
    this.tts.stop(sessionId, turnId);
  }
}

function resolveOutputMode(input: LLMReplyInput): ResponseOutputMode {
  const envMode = process.env.MOCK_OUTPUT_MODE as ResponseOutputMode | undefined;
  if (envMode) return envMode;
  if (input.outputMode) return input.outputMode;
  return "full_reply";
}
