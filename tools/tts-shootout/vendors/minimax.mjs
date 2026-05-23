/**
 * GAP-07-A — MiniMax Speech vendor adapter.
 *
 * Uses the synchronous REST T2A endpoint as the v1 probe path; the
 * streaming WebSocket variant is a future enhancement (TODO below)
 * and is intentionally NOT pretended-to-be-implemented in this
 * slice. If the owner enables streaming in a later run, this file
 * is the only place that changes.
 *
 * This file is internal to the shootout harness. It is NOT a
 * `StreamingTTSProvider` and it does NOT import anything from
 * `src/**`.
 *
 * Endpoint reference (vendor-public; pinned at run time via env):
 *   POST https://api.minimax.chat/v1/t2a_v2?GroupId=<MINIMAX_GROUP_ID>
 *   Headers: Authorization: Bearer <MINIMAX_API_KEY>
 *   Body:    { model, text, voice_setting{ voice_id, speed, vol, pitch },
 *              audio_setting{ sample_rate, bitrate, format } }
 */

const VENDOR_ID = "minimax";
const DEFAULT_MODEL = "speech-02-hd";
const DEFAULT_VOICE = "female-tianmei";
const DEFAULT_FORMAT = "mp3";
const DEFAULT_BASE_URL = "https://api.minimax.chat";

function pickSecrets(env) {
  return {
    apiKey: env.MINIMAX_API_KEY ?? "",
    groupId: env.MINIMAX_GROUP_ID ?? "",
    baseUrl: env.MINIMAX_BASE_URL ?? DEFAULT_BASE_URL,
  };
}

export function getDescriptor(env) {
  const { apiKey, groupId, baseUrl } = pickSecrets(env);
  return {
    vendor_id: VENDOR_ID,
    model_id: DEFAULT_MODEL,
    voice_id: DEFAULT_VOICE,
    audio_format: DEFAULT_FORMAT,
    streaming_protocol: "chunked_http",
    streaming_supported: true,
    ssml_supported: true,
    cn_region_hosted: true,
    data_residency_cn: true,
    persona_freezable: true,
    voice_catalog_cn_voices: 20,
    has_secret: apiKey.length > 0 && groupId.length > 0,
    base_url: baseUrl,
  };
}

export function describeRequest(utterance, env) {
  const { baseUrl } = pickSecrets(env);
  return {
    method: "POST",
    url: `${baseUrl.replace(/\/+$/, "")}/v1/t2a_v2?GroupId=<MINIMAX_GROUP_ID>`,
    headers: {
      "Authorization": "Bearer <MINIMAX_API_KEY>",
      "Content-Type": "application/json",
    },
    body: {
      model: DEFAULT_MODEL,
      text: utterance.text,
      voice_setting: {
        voice_id: DEFAULT_VOICE,
        speed: 1.0,
        vol: 1.0,
        pitch: 0,
      },
      audio_setting: {
        sample_rate: 32000,
        bitrate: 128000,
        format: DEFAULT_FORMAT,
      },
    },
  };
}

export async function synthesize(utterance, env, opts) {
  const { apiKey, groupId, baseUrl } = pickSecrets(env);
  if (!apiKey || !groupId) {
    return {
      status: "auth_error",
      error_message:
        "MINIMAX_API_KEY and/or MINIMAX_GROUP_ID is not set; see tools/tts-shootout/README.md §4.",
      ttfa_ms: null,
      total_ms: 0,
      bytes_received: 0,
      audio_buffer: null,
      audio_format: DEFAULT_FORMAT,
      streaming: false,
      vendor_id: VENDOR_ID,
      model_id: DEFAULT_MODEL,
      voice_id: DEFAULT_VOICE,
    };
  }

  const url = `${baseUrl.replace(/\/+$/, "")}/v1/t2a_v2?GroupId=${encodeURIComponent(groupId)}`;
  const payload = {
    model: DEFAULT_MODEL,
    text: utterance.text,
    voice_setting: { voice_id: DEFAULT_VOICE, speed: 1.0, vol: 1.0, pitch: 0 },
    audio_setting: { sample_rate: 32000, bitrate: 128000, format: DEFAULT_FORMAT },
  };

  const startedAt = performance.now();
  let firstByteAt = null;
  let received = 0;
  const chunks = [];

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: opts?.signal,
    });
    if (!res.ok) {
      return {
        status: res.status === 401 || res.status === 403 ? "auth_error" : "http_error",
        error_message: `HTTP ${res.status} from ${VENDOR_ID}`,
        ttfa_ms: null,
        total_ms: Math.round(performance.now() - startedAt),
        bytes_received: 0,
        audio_buffer: null,
        audio_format: DEFAULT_FORMAT,
        streaming: false,
        vendor_id: VENDOR_ID,
        model_id: DEFAULT_MODEL,
        voice_id: DEFAULT_VOICE,
      };
    }

    // MiniMax v2 sync endpoint can return either a JSON envelope
    // (with `data.audio` as a base64 / hex blob) or a streamed
    // audio body, depending on account configuration. We probe the
    // content-type and route accordingly. Either way TTFA is the
    // first byte read off the network.
    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    const reader = res.body?.getReader();
    if (!reader) {
      const buf = new Uint8Array(await res.arrayBuffer());
      firstByteAt = performance.now();
      received = buf.byteLength;
      return finalize({
        startedAt,
        firstByteAt,
        received,
        buf,
        contentType,
        streaming: false,
      });
    }
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (firstByteAt === null) firstByteAt = performance.now();
      received += value.byteLength;
      chunks.push(value);
    }
    const buf = concat(chunks);
    return finalize({
      startedAt,
      firstByteAt,
      received,
      buf,
      contentType,
      streaming: true,
    });
  } catch (err) {
    return {
      status: err?.name === "AbortError" ? "timeout" : "stream_drop",
      error_message: String(err?.message ?? err),
      ttfa_ms: firstByteAt === null ? null : Math.round(firstByteAt - startedAt),
      total_ms: Math.round(performance.now() - startedAt),
      bytes_received: received,
      audio_buffer: null,
      audio_format: DEFAULT_FORMAT,
      streaming: true,
      vendor_id: VENDOR_ID,
      model_id: DEFAULT_MODEL,
      voice_id: DEFAULT_VOICE,
    };
  }
}

// TODO (GAP-07-A follow-up): wire the MiniMax WebSocket
// `/ws/v1/t2a_v2` streaming variant for finer-grained chunk
// TTFA measurement. The harness's `streaming` flag remains
// truthful in v1 because the HTTP chunked-transfer path is itself
// streamed.

function finalize({ startedAt, firstByteAt, received, buf, contentType, streaming }) {
  // If the server returned a JSON envelope, the audio is inside
  // `data.audio` (vendor-documented). We pass the raw response
  // buffer through and leave decoding to the report stage; the
  // harness records `audio_format` as the negotiated wire format,
  // not the inner decoded format. For mp3 streaming responses the
  // buffer is directly playable.
  const audio_format = contentType.includes("json")
    ? "minimax_json_envelope"
    : DEFAULT_FORMAT;
  return {
    status: "ok",
    error_message: null,
    ttfa_ms: firstByteAt === null ? null : Math.round(firstByteAt - startedAt),
    total_ms: Math.round(performance.now() - startedAt),
    bytes_received: received,
    audio_buffer: buf,
    audio_format,
    streaming,
    vendor_id: VENDOR_ID,
    model_id: DEFAULT_MODEL,
    voice_id: DEFAULT_VOICE,
  };
}

function concat(chunks) {
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}
