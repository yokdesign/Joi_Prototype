/**
 * GAP-07-A — Volcengine TTS vendor adapter (v1 skeleton).
 *
 * Volcengine's streaming TTS uses a binary WebSocket framing with
 * signed `X-Api-App-Key` / `X-Api-Access-Key` / `X-Api-Resource-Id`
 * / `X-Api-Request-Id` headers and a custom version + header-size
 * + serialization-method + compression-type byte prefix on every
 * frame. Implementing that protocol correctly is out of scope for
 * the v1 shootout slice; doing it badly would produce subtly wrong
 * audio and corrupt the listener scoring.
 *
 * Therefore v1 of this adapter:
 *
 *   1. Reports its descriptor honestly so `corpus list` and
 *      `--help` still work.
 *   2. Honours `--dry-run` end-to-end (prints the framing intent
 *      without contacting the network).
 *   3. In real mode, returns `status: "not_implemented_v1"` with
 *      a clear error message. The CLI does NOT pretend the run
 *      succeeded; it does NOT write an audio file; it records the
 *      vendor as failed in `metrics.jsonl`.
 *
 * The follow-up GAP-07-A-v2 (or a separate GAP-07-D) will land the
 * full WS-binary signer in this file ONLY. No other file moves.
 *
 * This file is internal to the shootout harness. It is NOT a
 * `StreamingTTSProvider` and it does NOT import anything from
 * `src/**`.
 */

const VENDOR_ID = "volcengine";
const DEFAULT_MODEL = "bigtts";
const DEFAULT_VOICE = "BV700_streaming";
const DEFAULT_FORMAT = "mp3";
const DEFAULT_HOST = "openspeech.bytedance.com";

function pickSecrets(env) {
  return {
    appId: env.VOLCENGINE_APP_ID ?? "",
    accessKey: env.VOLCENGINE_ACCESS_KEY ?? "",
    cluster: env.VOLCENGINE_CLUSTER ?? "volcano_tts",
    host: env.VOLCENGINE_HOST ?? DEFAULT_HOST,
  };
}

export function getDescriptor(env) {
  const { appId, accessKey, host } = pickSecrets(env);
  return {
    vendor_id: VENDOR_ID,
    model_id: DEFAULT_MODEL,
    voice_id: DEFAULT_VOICE,
    audio_format: DEFAULT_FORMAT,
    streaming_protocol: "ws_binary_v1",
    streaming_supported: true,
    ssml_supported: true,
    cn_region_hosted: true,
    data_residency_cn: true,
    persona_freezable: true,
    voice_catalog_cn_voices: 100,
    has_secret: appId.length > 0 && accessKey.length > 0,
    base_url: `wss://${host}/api/v1/tts/ws_binary`,
  };
}

export function describeRequest(utterance, env) {
  const { host, cluster } = pickSecrets(env);
  return {
    method: "WSS",
    url: `wss://${host}/api/v1/tts/ws_binary`,
    headers: {
      "X-Api-App-Key": "<VOLCENGINE_APP_ID>",
      "X-Api-Access-Key": "<VOLCENGINE_ACCESS_KEY>",
      "X-Api-Resource-Id": "volc.service_type.10029",
      "X-Api-Request-Id": "<uuid-v4>",
    },
    framing: {
      version_byte: "0x11",
      header_size_byte: "0x10",
      serialization: "JSON",
      compression: "NONE",
      payload: {
        app: { appid: "<VOLCENGINE_APP_ID>", token: "<VOLCENGINE_ACCESS_KEY>", cluster },
        user: { uid: "tts-shootout-harness" },
        audio: { voice_type: DEFAULT_VOICE, encoding: DEFAULT_FORMAT, rate: 24000 },
        request: { reqid: "<uuid-v4>", text: utterance.text, operation: "submit" },
      },
    },
    note:
      "v1 of the shootout harness does NOT execute this request in real mode; see comments in tools/tts-shootout/vendors/volcengine.mjs.",
  };
}

export async function synthesize(utterance, env, opts) {
  const { appId, accessKey } = pickSecrets(env);
  if (!appId || !accessKey) {
    return {
      status: "auth_error",
      error_message:
        "VOLCENGINE_APP_ID and/or VOLCENGINE_ACCESS_KEY is not set; see tools/tts-shootout/README.md §4.",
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

  // v1 explicitly does NOT implement the WS-binary framing.
  // The CLI must NOT pretend this call succeeded.
  return {
    status: "not_implemented_v1",
    error_message:
      "Volcengine WS-binary streaming framing is not implemented in v1 of the shootout harness. " +
      "Re-run with --dry-run to see the intended request shape, or wait for the follow-up adapter slice.",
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
