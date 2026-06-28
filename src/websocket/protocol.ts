import { z } from "zod";
import type { AudioFrame, ClientMessage } from "../types.js";

const phase1ModeSchema = z.enum(["dev", "pilot", "demo"]);

export const heartbeatSchema = z.object({
  type: z.literal("heartbeat"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
});

export const connectionLostSchema = z.object({
  type: z.literal("connection_lost"),
  timestamp_ms: z.number().int().nonnegative(),
  session_id: z.string().min(1),
  reason: z.enum(["heartbeat_timeout", "websocket_close", "network_error", "server_shutdown"]),
});

export const audioChunkSchema = z.object({
  type: z.literal("audio_chunk"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
  payload: z.object({
    pcm16Base64: z.string(),
    sampleRate: z.number().int().positive(),
    channels: z.number().int().positive(),
    frameMs: z.number().int().positive()
  })
});

export const startSessionSchema = z.object({
  type: z.literal("start_session"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
  payload: z.object({ mode: phase1ModeSchema.optional() }).optional()
});

export const injectTextTurnSchema = z.object({
  type: z.literal("inject_text_turn"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
  payload: z.object({
    text: z.string().min(1),
    riskFlag: z.enum(["none", "self_harm", "suicide", "extreme_dependency", "over_intimacy", "minor", "other"]).optional()
  })
});

export const setModeSchema = z.object({
  type: z.literal("set_mode"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
  payload: z.object({ mode: phase1ModeSchema })
});

export const debugSnapshotSchema = z.object({
  type: z.literal("debug_snapshot"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
  payload: z.object({}).optional()
});

export const earlyTtsPlaybackTruthSchema = z.object({
  type: z.literal("early_tts_playback_truth"),
  sessionId: z.string().min(1),
  seq: z.number().int().nonnegative(),
  timestamp: z.number().int().nonnegative(),
  payload: z.object({
    parentTurnId: z.string().min(1),
    segmentId: z.string().min(1),
    lane: z.literal("early_tts"),
    playbackState: z.enum(["playback_ready", "playback_started", "playback_ended"]),
    eventAt: z.number().int().nonnegative()
  }).strict()
});

export function parseClientMessage(raw: string): ClientMessage {
  return JSON.parse(raw) as ClientMessage;
}

export function toAudioFrame(msg: z.infer<typeof audioChunkSchema>): AudioFrame {
  const buf = Buffer.from(msg.payload.pcm16Base64, "base64");
  const pcm16 = new Int16Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 2));
  return {
    sessionId: msg.sessionId,
    seq: msg.seq,
    timestamp: msg.timestamp,
    pcm16,
    sampleRate: msg.payload.sampleRate,
    channels: msg.payload.channels,
    frameMs: msg.payload.frameMs
  };
}
