export class MockTTSProvider {
  private readonly active = new Map<string, AbortController>();

  async streamSpeak(
    sessionId: string,
    turnId: string,
    text: string,
    onChunk: (chunk: string, isFinal: boolean, timestamp: number) => void
  ): Promise<void> {
    const key = `${sessionId}:${turnId}`;
    const controller = new AbortController();
    this.active.set(key, controller);
    const chunks = chunkText(text, 8);
    for (let i = 0; i < chunks.length; i += 1) {
      if (controller.signal.aborted) return;
      const isFinal = i === chunks.length - 1;
      onChunk(chunks[i], isFinal, Date.now());
      await sleep(45);
      if (controller.signal.aborted) return;
    }
    this.active.delete(key);
  }

  stop(sessionId: string, turnId: string): void {
    const key = `${sessionId}:${turnId}`;
    const controller = this.active.get(key);
    if (controller) {
      controller.abort();
      this.active.delete(key);
    }
  }
}

function chunkText(input: string, size: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < input.length; i += size) out.push(input.slice(i, i + size));
  return out.length ? out : [""];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
