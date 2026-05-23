/**
 * GAP-07-A — OpenAI baseline vendor adapter (via OpenRouter).
 *
 * Reuses the same model identifier that the runtime probe at
 * `src/providers/openRouterTtsProbeProvider.ts` ships with
 * (`openai/gpt-4o-mini-tts-2025-12-15`) so the shootout measures
 * the same provider configuration that is currently live in the
 * Joi runtime baseline.
 *
 * This file is internal to the shootout harness. It is NOT a
 * `StreamingTTSProvider` and it does NOT import anything from
 * `src/**`. It conforms only to the harness-internal vendor
 * interface defined in `shootout.mjs`.
 */

const VENDOR_ID = "openai";
const DEFAULT_MODEL = "openai/gpt-4o-mini-tts-2025-12-15";
const DEFAULT_VOICE = "shimmer";
const DEFAULT_FORMAT = "mp3";
const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

function pickSecrets(env) {
  return {
    apiKey: env.OPENROUTER_API_KEY ?? "",
    baseUrl: env.OPENROUTER_BASE_URL ?? DEFAULT_BASE_URL,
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
    voice_catalog_cn_voices: 1,
    has_secret: apiKey.length > 0,
    base_url: baseUrl,
  };
}

export function describeRequest(utterance, env) {
  const { baseUrl } = pickSecrets(env);
  return {
    method: "POST",
    url: `${baseUrl.replace(/\/+$/, "")}/audio/speech`,
    headers: {
      "Authorization": "Bearer <OPENROUTER_API_KEY>",
      "Content-Type": "application/json",
    },
    body: {
      model: DEFAULT_MODEL,
      voice: DEFAULT_VOICE,
      input: utterance.text,
      format: DEFAULT_FORMAT,
    },
  };
}

export async function synthesize(utterance, env, opts) {
  const { apiKey, baseUrl } = pickSecrets(env);
  if (!apiKey) {
    return {
      status: "auth_error",
      error_message: "OPENROUTER_API_KEY is not set; see tools/tts-shootout/README.md §4.",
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

  const url = `${baseUrl.replace(/\/+$/, "")}/audio/speech`;
  const payload = {
    model: DEFAULT_MODEL,
    voice: DEFAULT_VOICE,
    input: utterance.text,
    format: DEFAULT_FORMAT,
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
