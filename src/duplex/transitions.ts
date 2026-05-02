import type { DuplexStateName } from "../types.js";

export const allowedTransitions: Record<DuplexStateName, DuplexStateName[]> = {
  listening: ["thinking", "backchannel", "speaking", "yield", "fallback", "silent_presence", "recovering"],
  thinking: ["speaking", "backchannel", "yield", "fallback", "listening", "recovering"],
  speaking: ["yield", "fallback", "listening", "backchannel", "interrupted", "speaking_yielding"],
  speaking_yielding: ["interrupted", "speaking", "listening", "fallback"],
  backchannel: ["listening", "thinking", "yield", "fallback", "speaking"],
  yield: ["listening", "thinking", "backchannel", "fallback", "speaking"],
  fallback: ["listening", "thinking", "speaking", "yield", "backchannel", "recovering"],
  interrupted: ["recovering", "listening", "fallback"],
  recovering: ["listening", "speaking", "thinking", "fallback"],
  silent_presence: ["listening", "thinking", "speaking", "fallback", "recovering"]
};
