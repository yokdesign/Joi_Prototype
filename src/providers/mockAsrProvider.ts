import type { AudioFrame, CurrentTurnTranscript } from "../types.js";

export class MockASRProvider {
  private readonly buf = new Map<string, string[]>();

  pushFrame(sessionId: string, turnId: string, frame: AudioFrame): CurrentTurnTranscript {
    const token = choosePseudoToken(frame.pcm16);
    const key = `${sessionId}:${turnId}`;
    const history = this.buf.get(key) ?? [];
    history.push(token);
    this.buf.set(key, history);
    return {
      schema_version: "1.0",
      timestamp_ms: Date.now(),
      confidence: 0.78,
      session_id: sessionId,
      turn_id: turnId,
      text_partial: history.join(""),
      text_final: "",
      is_final: false,
      language: "zh-CN",
      segment_start_ms: frame.timestamp,
      segment_end_ms: Date.now(),
      source_type: "voice"
    };
  }

  flushFinal(sessionId: string, turnId: string, timestamp: number): CurrentTurnTranscript {
    const key = `${sessionId}:${turnId}`;
    const history = this.buf.get(key) ?? [];
    const text = history.join("").trim() || "你好，我在听。";
    this.buf.set(key, []);
    return {
      schema_version: "1.0",
      timestamp_ms: timestamp,
      confidence: 0.83,
      session_id: sessionId,
      turn_id: turnId,
      text_partial: text,
      text_final: text,
      is_final: true,
      language: "zh-CN",
      segment_start_ms: Math.max(0, timestamp - 1000),
      segment_end_ms: timestamp,
      source_type: "voice"
    };
  }

  reset(sessionId: string, turnId: string): void {
    this.buf.delete(`${sessionId}:${turnId}`);
  }
}

function choosePseudoToken(pcm16: Int16Array): string {
  if (pcm16.length === 0) return "嗯";
  let sum = 0;
  for (const v of pcm16) sum += Math.abs(v);
  const avg = sum / pcm16.length;
  if (avg < 1000) return "我";
  if (avg < 3000) return "在";
  return "听";
}
