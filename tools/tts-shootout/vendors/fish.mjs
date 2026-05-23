/**
 * GAP-07-A — Fish Audio commercial API vendor adapter.
 *
 * Uses the public HTTP synthesis endpoint
 *   POST <FISH_AUDIO_ENDPOINT>/v1/tts
 * with a JSON body that pins a reference voice id and the target
 * format. The vendor offers a streaming chunked response when the
 * `Accept: audio/mpeg` header is set, which is what the v1 harness
 * uses for TTFA measurement.
 *
 * This file is internal to the shootout harness. It is NOT a
 * `StreamingTTSProvider` and it does NOT import anything from
 * `src/**`.
 */

const VENDOR_ID = "fish";
const DEFAULT_MODEL = "fish-speech-1.5";
const DEFAULT_VOICE = "fish-default-zh-female";
const DEFAULT_FORMAT = "mp3";
const DEFAULT_BASE_URL = "https://api.fish.audio";

function pickSecrets(env) {
  return {
    apiKey: env.FISH_AUDIO_API_KEY ?? "",
    baseUrl: env.FISH_AUDIO_ENDPOINT ?? DEFAULT_BASE_URL,
  };
}

export function getDescriptor(env) {
  const { apiKey, baseUrl } = pickSecrets(env);
  return {
    vendor_id: VENDOR_ID,
    model_id: DEFAULT_MODEL,
    voice_id: DEFAULT_VOICE,
    audio_format: DEFAULT_FORMAT,
    streaming_protocol: "chunked_http",
    streaming_supported: true,
    ssml_supported: false,
    cn_region_hosted: false,
    data_residency_cn: false,
    persona_freezable: true,
    voice_catalog_cn_voices: 6,
    has_secret: apiKey.length > 0,
    base_url: baseUrl,
  };
}

export function describeRequest(utterance, env) {
  const { baseUrl } = pickSecrets(env);
  return {
    method: "POST",
    url: `${baseUrl.replace(/\/+$/, "")}/v1/tts`,
    headers: {
      "Authorization": "Bearer <FISH_AUDIO_API_KEY>",
      "Content-Type": "application/json",
      "Accept": "audio/mpeg",
    },
    body: {
      text: utterance.text,
      reference_id: DEFAULT_VOICE,
      format: DEFAULT_FORMAT,
      latency: "normal",
      chunk_length: 200,
    },
  };
}

export async function synthesize(utterance, env, opts) {
  const { apiKey, baseUrl } = pickSecrets(env);
  if (!apiKey) {
    return {
      status: "auth_error",
      error_message: "FISH_AUDIO_API_KEY is not set; see tools/tts-shootout/README.md §4.",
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

  const url = `${baseUrl.replace(/\/+$/, "")}/v1/tts`;
  const payload = {
    text: utterance.text,
    reference_id: DEFAULT_VOICE,
    format: DEFAULT_FORMAT,
    latency: "normal",
    chunk_length: 200,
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
        "Accept": "audio/mpeg",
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
    const reader = res.body?.getReader();
    if (!reader) {
      const buf = new Uint8Array(await res.arrayBuffer());
      firstByteAt = performance.now();
      received = buf.byteLength;
      return {
        status: "ok",
        error_message: null,
        ttfa_ms: Math.round(firstByteAt - startedAt),
        total_ms: Math.round(performance.now() - startedAt),
        bytes_received: received,
        audio_buffer: buf,
        audio_format: DEFAULT_FORMAT,
        streaming: false,
        vendor_id: VENDOR_ID,
        model_id: DEFAULT_MODEL,
        voice_id: DEFAULT_VOICE,
      };
    }
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (firstByteAt === null) firstByteAt = performance.now();
      received += value.byteLength;
      chunks.push(value);
    }
    const buf = concat(chunks);
    return {
      status: "ok",
      error_message: null,
      ttfa_ms: firstByteAt === null ? null : Math.round(firstByteAt - startedAt),
      total_ms: Math.round(performance.now() - startedAt),
      bytes_received: received,
      audio_buffer: buf,
      audio_format: DEFAULT_FORMAT,
      streaming: true,
      vendor_id: VENDOR_ID,
      model_id: DEFAULT_MODEL,
      voice_id: DEFAULT_VOICE,
    };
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
