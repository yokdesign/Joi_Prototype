/**
 * Roadshow Multimodal Signal v1 validator（DEC-062 / Doc 43 §3-§4）。
 *
 * Roadshow Multimodal Signal v1 validator (DEC-062 / Doc 43 §3-§4).
 *
 * 严格契约：
 * Strict contract:
 *   1. `validateRoadshowSignal(input)` 先做 `FORBIDDEN_RAW_KEYS` 拒收（与
 *      value 无关、与 schema 校验无关，发现即返回结构化错误），再做 zod
 *      `.strict()` schema 校验（unknown 字段拒收）。
 *      `validateRoadshowSignal(input)` first runs `FORBIDDEN_RAW_KEYS`
 *      rejection (value-agnostic, schema-agnostic, structured error on hit),
 *      then runs zod `.strict()` schema validation (unknown fields rejected).
 *   2. 返回 discriminated union：
 *      Returns a discriminated union:
 *        { ok: true; signal: RoadshowSignal } 或
 *        { ok: false; errors: string[] }
 *   3. 任何 caller（simulator / 单元测试 / 未来的 HTTP ingest endpoint）必须
 *      消费返回值；不允许吞掉 errors。
 *      Every caller (simulator / unit tests / the future HTTP ingest
 *      endpoint) must consume the return value; swallowing errors is
 *      forbidden.
 *
 * 注意：本 validator 不读 `process.env`、不读 `localStorage`、不写盘、
 * 不发起任何网络请求、不接 vendor / LLM / TTS / ASR。
 *
 * Note: this validator does not read `process.env`, does not read
 * `localStorage`, does not write disk, does not perform any network
 * request, does not call any vendor / LLM / TTS / ASR.
 */

import { z } from "zod";

import {
  FORBIDDEN_RAW_KEYS,
  ROADSHOW_GAZE_VALUES,
  ROADSHOW_INTERACTION_STATE_VALUES,
  ROADSHOW_POSTURE_VALUES,
  ROADSHOW_PROXIMITY_VALUES,
  ROADSHOW_SILENCE_VALUES,
  ROADSHOW_SOURCE_VALUES,
  ROADSHOW_SPEECH_PACE_VALUES,
  ROADSHOW_VOICE_ENERGY_VALUES,
  type RoadshowSignal,
} from "./roadshowSignalTypes.js";

const FORBIDDEN_RAW_KEY_SET: ReadonlySet<string> = new Set(FORBIDDEN_RAW_KEYS);

/* ── zod schema (Doc 43 §3 strict) ───────────────────────────────────── */

const opaqueOptionalString = z
  .string()
  .min(1, "empty string rejected (opaque id must be non-empty)")
  .optional();

const finiteNumber = (label: string) =>
  z
    .number({ invalid_type_error: `${label} must be a number` })
    .refine((v) => Number.isFinite(v), {
      message: `${label} must be a finite number (NaN / Infinity rejected)`,
    });

const RoadshowSignalSchema = z
  .object({
    source: z.enum(
      ROADSHOW_SOURCE_VALUES as readonly [string, ...string[]],
      {
        errorMap: () => ({
          message: `source must be one of ${ROADSHOW_SOURCE_VALUES.join(" / ")}`,
        }),
      },
    ),
    timestampMs: finiteNumber("timestampMs").refine((v) => v >= 0, {
      message: "timestampMs must be non-negative",
    }),
    sessionId: opaqueOptionalString,
    turnId: opaqueOptionalString,
    proximity: z.enum(
      ROADSHOW_PROXIMITY_VALUES as readonly [string, ...string[]],
      {
        errorMap: () => ({
          message: `proximity must be one of ${ROADSHOW_PROXIMITY_VALUES.join(" / ")}`,
        }),
      },
    ),
    gaze: z.enum(ROADSHOW_GAZE_VALUES as readonly [string, ...string[]], {
      errorMap: () => ({
        message: `gaze must be one of ${ROADSHOW_GAZE_VALUES.join(" / ")}`,
      }),
    }),
    posture: z.enum(
      ROADSHOW_POSTURE_VALUES as readonly [string, ...string[]],
      {
        errorMap: () => ({
          message: `posture must be one of ${ROADSHOW_POSTURE_VALUES.join(" / ")}`,
        }),
      },
    ),
    speechPace: z.enum(
      ROADSHOW_SPEECH_PACE_VALUES as readonly [string, ...string[]],
      {
        errorMap: () => ({
          message: `speechPace must be one of ${ROADSHOW_SPEECH_PACE_VALUES.join(" / ")}`,
        }),
      },
    ),
    voiceEnergy: z.enum(
      ROADSHOW_VOICE_ENERGY_VALUES as readonly [string, ...string[]],
      {
        errorMap: () => ({
          message: `voiceEnergy must be one of ${ROADSHOW_VOICE_ENERGY_VALUES.join(" / ")}`,
        }),
      },
    ),
    silence: z.enum(
      ROADSHOW_SILENCE_VALUES as readonly [string, ...string[]],
      {
        errorMap: () => ({
          message: `silence must be one of ${ROADSHOW_SILENCE_VALUES.join(" / ")}`,
        }),
      },
    ),
    interactionState: z.enum(
      ROADSHOW_INTERACTION_STATE_VALUES as readonly [string, ...string[]],
      {
        errorMap: () => ({
          message: `interactionState must be one of ${ROADSHOW_INTERACTION_STATE_VALUES.join(" / ")}`,
        }),
      },
    ),
    confidence: finiteNumber("confidence")
      .refine((v) => v >= 0, {
        message: "confidence must be >= 0",
      })
      .refine((v) => v <= 1, {
        message: "confidence must be <= 1",
      }),
  })
  .strict();

/* ── Validator return type ───────────────────────────────────────────── */

export type RoadshowSignalValidationResult =
  | { readonly ok: true; readonly signal: RoadshowSignal }
  | { readonly ok: false; readonly errors: readonly string[] };

/* ── Helpers ──────────────────────────────────────────────────────────── */

function detectForbiddenRawKeys(input: object): string[] {
  const hits: string[] = [];
  for (const key of Object.keys(input)) {
    if (FORBIDDEN_RAW_KEY_SET.has(key)) {
      hits.push(key);
    }
  }
  return hits;
}

/* ── Public API ──────────────────────────────────────────────────────── */

/**
 * Doc 43 §3 / §4 validator。
 *
 * Doc 43 §3 / §4 validator.
 *
 * 顺序保证：
 * Order guarantee:
 *   1. null / 非对象 → 立即拒收。
 *      null / non-object → immediate reject.
 *   2. `FORBIDDEN_RAW_KEYS` 拒收（每 key 一条结构化错误）。
 *      `FORBIDDEN_RAW_KEYS` rejection (one structured error per key).
 *   3. zod `.strict()` schema 校验（unknown 字段拒收 + 类型 / 枚举 / 范围
 *      校验，每个 issue 一条结构化错误）。
 *      zod `.strict()` schema validation (unknown-field rejection + type /
 *      enum / range checks, one structured error per issue).
 */
export function validateRoadshowSignal(
  input: unknown,
): RoadshowSignalValidationResult {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      errors: ["input must be a non-null, non-array object"],
    };
  }

  const forbidden = detectForbiddenRawKeys(input as object);
  if (forbidden.length > 0) {
    return {
      ok: false,
      errors: forbidden.map(
        (k) => `forbidden raw key rejected pre-schema: ${k}`,
      ),
    };
  }

  const parsed = RoadshowSignalSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? issue.path.join(".") : "<root>";
        return `${path}: ${issue.message}`;
      }),
    };
  }

  return { ok: true, signal: parsed.data as RoadshowSignal };
}
