import type { AudioFrame, UserTurnState } from "../types.js";

export type VADConfig = {
  rmsThreshold: number;
  silenceMsToEnd: number;
  minSpeechMsToStart: number;
  shortPauseMinMs: number;
  shortPauseMaxMs: number;
  longPauseMinMs: number;
};

type InternalState = {
  inSpeech: boolean;
  speechMs: number;
  silenceMs: number;
  lastRms: number;
  emittedShortPause: boolean;
  emittedLongPause: boolean;
};

export type TurnDetection = {
  state: UserTurnState["state"];
  rms: number;
  pauseDurationMs: number;
  isSpeechStart: boolean;
  isSpeechEnd: boolean;
  isShortPause: boolean;
  isLongPause: boolean;
};

const DEFAULT_CONFIG: VADConfig = {
  rmsThreshold: 550,
  silenceMsToEnd: 500,
  minSpeechMsToStart: 120,
  shortPauseMinMs: 250,
  shortPauseMaxMs: 700,
  longPauseMinMs: 1200
};

export class RMSVAD {
  private readonly config: VADConfig;
  private readonly sessionState = new Map<string, InternalState>();

  constructor(config?: Partial<VADConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  evaluate(frame: AudioFrame): TurnDetection {
    const st = this.sessionState.get(frame.sessionId) ?? {
      inSpeech: false,
      speechMs: 0,
      silenceMs: 0,
      lastRms: 0,
      emittedShortPause: false,
      emittedLongPause: false
    };

    const rms = this.computeRMS(frame.pcm16);
    const speaking = rms > this.config.rmsThreshold;
    let isSpeechStart = false;
    let isSpeechEnd = false;
    let isShortPause = false;
    let isLongPause = false;

    if (speaking) {
      st.speechMs += frame.frameMs;
      st.silenceMs = 0;
      st.emittedShortPause = false;
      st.emittedLongPause = false;
      if (!st.inSpeech && st.speechMs >= this.config.minSpeechMsToStart) {
        st.inSpeech = true;
        isSpeechStart = true;
      }
    } else {
      st.silenceMs += frame.frameMs;
      st.speechMs = 0;
      if (!st.emittedShortPause && st.silenceMs >= this.config.shortPauseMinMs && st.silenceMs <= this.config.shortPauseMaxMs) {
        st.emittedShortPause = true;
        isShortPause = true;
      }
      if (!st.emittedLongPause && st.silenceMs >= this.config.longPauseMinMs) {
        st.emittedLongPause = true;
        isLongPause = true;
      }
      if (st.inSpeech && st.silenceMs >= this.config.silenceMsToEnd) {
        st.inSpeech = false;
        isSpeechEnd = true;
      }
    }

    st.lastRms = rms;
    this.sessionState.set(frame.sessionId, st);

    let state: UserTurnState["state"] = "silent";
    if (st.inSpeech) state = "speech_active";
    else if (isLongPause) state = "long_pause";
    else if (isShortPause) state = "short_pause";
    else if (isSpeechEnd) state = "turn_ended";

    return {
      state,
      rms,
      pauseDurationMs: st.silenceMs,
      isSpeechStart,
      isSpeechEnd,
      isShortPause,
      isLongPause
    };
  }

  private computeRMS(buffer: Int16Array): number {
    if (buffer.length === 0) return 0;
    let acc = 0;
    for (const value of buffer) acc += value * value;
    return Math.sqrt(acc / buffer.length);
  }
}
