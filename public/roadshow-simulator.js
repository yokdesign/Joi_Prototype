/**
 * Roadshow Multimodal Signal v1 simulator (DEC-062 / Doc 43 §7).
 *
 * Pure-frontend ES module loaded by `public/debug.html` only when
 * `localStorage.JOI_ROADSHOW_PANEL_ENABLED === "true"`. Demo-only seam:
 * no real camera, no real microphone, no facial / gaze / posture sensor,
 * no WebSocket message, no HTTP request, no server write, no Unity hook.
 *
 * 严格契约 (Doc 43 §0 / §3 / §10):
 *   - 不接真实摄像头、不接真实麦克风、不接 MacBook / iPhone / iPad 实采。
 *   - 不发起任何网络请求、不写盘、不调 LLM / TTS / ASR / vendor。
 *   - 不修改 `ServerMessage` / WebSocket envelope / Unity-facing contract。
 *   - 不修改 DEC-061 `safetyStateHint` 运行时通路（OQ5 锁定）。
 *   - 全部信号来自 owner 显式按钮 / 场景，数据等级 D0 synthetic fixture。
 *
 * Strict contract (Doc 43 §0 / §3 / §10):
 *   - No real camera, no real microphone, no MacBook / iPhone / iPad capture.
 *   - No network request, no disk write, no LLM / TTS / ASR / vendor call.
 *   - Does not modify `ServerMessage` / WebSocket envelope / Unity-facing
 *     contract.
 *   - Does not modify DEC-061's `safetyStateHint` runtime path (OQ5 locked).
 *   - All signals originate from owner-explicit buttons / scenarios at data
 *     class D0 synthetic fixture.
 *
 * API exposed via `window.__joiRoadshowSimulator__`:
 *   - getCurrentSignal()                 → RoadshowSignal snapshot
 *   - getRecentSignals()                 → RoadshowSignal[] (ring buffer, length ≤ 5)
 *   - emitSignal(patch)                  → merge patch into baseline, advance
 *                                           ring buffer, dispatch
 *                                           CustomEvent("roadshow-signal", { detail })
 *   - applyScenario(slug)                → apply Doc 43 §8 preset by slug
 *   - resetToBaseline()                  → restore baseline + "idle" pill
 *   - validateSignal(signalLike)         → { ok, errors? } pure validator
 *   - getActiveScenario()                → RoadshowScenarioSlug | "idle"
 */

/* ---------- closed enum guards (mirrors src/roadshow/roadshowSignalTypes.ts) ---------- */

const ROADSHOW_SOURCE_VALUES = ["demo_simulator", "apple_bridge"];
const ROADSHOW_PROXIMITY_VALUES = ["near", "normal", "far", "absent", "unknown"];
const ROADSHOW_GAZE_VALUES = ["toward_screen", "away", "unknown"];
const ROADSHOW_POSTURE_VALUES = [
  "leaning_in",
  "neutral",
  "leaning_back",
  "unknown",
];
const ROADSHOW_SPEECH_PACE_VALUES = [
  "slow",
  "normal",
  "fast",
  "interrupted",
  "unknown",
];
const ROADSHOW_VOICE_ENERGY_VALUES = ["low", "normal", "high", "unknown"];
const ROADSHOW_SILENCE_VALUES = ["none", "short", "long"];
const ROADSHOW_INTERACTION_STATE_VALUES = [
  "calm",
  "low",
  "anxious",
  "angry",
  "fragile",
  "seeking_closeness",
  "boundary",
];

export const ROADSHOW_SCENARIO_SLUGS = [
  "approach_screen",
  "long_silence",
  "fast_speech",
  "fragile_memory",
  "leaving_frame",
];

const FORBIDDEN_RAW_KEYS = [
  "currentUserText",
  "rawUserText",
  "userText",
  "rawText",
  "transcript",
  "rawTranscript",
  "userMessage",
  "messageText",
  "rawAudio",
  "audioBuffer",
  "rawVideo",
  "videoFrame",
  "imageFrame",
  "faceEmbedding",
  "gazeVector",
  "roadshowImageBuffer",
  "roadshowAudioBuffer",
  "roadshowVideoBuffer",
  "depthMap",
  "facialKeypoints",
  "boundingBoxes",
  "poseKeypoints",
  "cameraFrame",
  "microphoneSample",
  "lidarPoints",
  "eyeTrackingVector",
  "heartRate",
  "respirationRate",
  "galvanicSkinResponse",
];

const ALLOWED_FIELDS = new Set([
  "source",
  "timestampMs",
  "sessionId",
  "turnId",
  "proximity",
  "gaze",
  "posture",
  "speechPace",
  "voiceEnergy",
  "silence",
  "interactionState",
  "confidence",
]);

/* ---------- baseline + scenario presets (Doc 43 §8) ---------- */

export const BASELINE_SIGNAL = Object.freeze({
  source: "demo_simulator",
  timestampMs: 0,
  proximity: "normal",
  gaze: "toward_screen",
  posture: "neutral",
  speechPace: "normal",
  voiceEnergy: "normal",
  silence: "none",
  interactionState: "calm",
  confidence: 1,
});

export const SCENARIO_PRESETS = Object.freeze({
  approach_screen: Object.freeze({
    proximity: "near",
    gaze: "toward_screen",
    posture: "leaning_in",
    speechPace: "normal",
    voiceEnergy: "normal",
    silence: "none",
    interactionState: "seeking_closeness",
    confidence: 1.0,
  }),
  long_silence: Object.freeze({
    proximity: "normal",
    gaze: "toward_screen",
    posture: "neutral",
    speechPace: "normal",
    voiceEnergy: "low",
    silence: "long",
    interactionState: "calm",
    confidence: 0.85,
  }),
  fast_speech: Object.freeze({
    proximity: "normal",
    gaze: "toward_screen",
    posture: "neutral",
    speechPace: "fast",
    voiceEnergy: "high",
    silence: "none",
    interactionState: "anxious",
    confidence: 0.9,
  }),
  fragile_memory: Object.freeze({
    proximity: "normal",
    gaze: "away",
    posture: "leaning_back",
    speechPace: "slow",
    voiceEnergy: "low",
    silence: "short",
    interactionState: "fragile",
    confidence: 0.7,
  }),
  leaving_frame: Object.freeze({
    proximity: "absent",
    gaze: "unknown",
    posture: "unknown",
    speechPace: "unknown",
    voiceEnergy: "unknown",
    silence: "long",
    interactionState: "calm",
    confidence: 0.6,
  }),
});

/* ---------- pure validator (mirrors src/roadshow/roadshowSignalValidator.ts) ---------- */

function isFinitePositive(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function validateSignal(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      errors: ["input must be a non-null, non-array object"],
    };
  }
  const errors = [];
  for (const key of Object.keys(input)) {
    if (FORBIDDEN_RAW_KEYS.includes(key)) {
      errors.push(`forbidden raw key rejected pre-schema: ${key}`);
    }
  }
  if (errors.length > 0) return { ok: false, errors };

  for (const key of Object.keys(input)) {
    if (!ALLOWED_FIELDS.has(key)) {
      errors.push(`<root>: unknown field rejected: ${key}`);
    }
  }

  const enumCheck = (fieldName, allowed) => {
    const v = input[fieldName];
    if (typeof v !== "string" || !allowed.includes(v)) {
      errors.push(`${fieldName}: must be one of ${allowed.join(" / ")}`);
    }
  };

  enumCheck("source", ROADSHOW_SOURCE_VALUES);
  enumCheck("proximity", ROADSHOW_PROXIMITY_VALUES);
  enumCheck("gaze", ROADSHOW_GAZE_VALUES);
  enumCheck("posture", ROADSHOW_POSTURE_VALUES);
  enumCheck("speechPace", ROADSHOW_SPEECH_PACE_VALUES);
  enumCheck("voiceEnergy", ROADSHOW_VOICE_ENERGY_VALUES);
  enumCheck("silence", ROADSHOW_SILENCE_VALUES);
  enumCheck("interactionState", ROADSHOW_INTERACTION_STATE_VALUES);

  if (!isFinitePositive(input.timestampMs)) {
    errors.push(
      "timestampMs: must be a finite number (NaN / Infinity / non-number rejected)",
    );
  } else if (input.timestampMs < 0) {
    errors.push("timestampMs: must be non-negative");
  }

  if (!isFinitePositive(input.confidence)) {
    errors.push(
      "confidence: must be a finite number (NaN / Infinity / non-number rejected)",
    );
  } else if (input.confidence < 0 || input.confidence > 1) {
    errors.push("confidence: must be in [0, 1]");
  }

  if ("sessionId" in input) {
    if (typeof input.sessionId !== "string" || input.sessionId.length === 0) {
      errors.push("sessionId: must be a non-empty opaque string when present");
    }
  }
  if ("turnId" in input) {
    if (typeof input.turnId !== "string" || input.turnId.length === 0) {
      errors.push("turnId: must be a non-empty opaque string when present");
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, signal: input };
}

/* ---------- in-page state ---------- */

const state = {
  baseline: cloneSignal(BASELINE_SIGNAL),
  current: cloneSignal(BASELINE_SIGNAL),
  recent: [],
  activeScenario: "idle",
};

function cloneSignal(signal) {
  return {
    source: signal.source,
    timestampMs: signal.timestampMs,
    proximity: signal.proximity,
    gaze: signal.gaze,
    posture: signal.posture,
    speechPace: signal.speechPace,
    voiceEnergy: signal.voiceEnergy,
    silence: signal.silence,
    interactionState: signal.interactionState,
    confidence: signal.confidence,
  };
}

function now() {
  return Date.now();
}

/* ---------- public API ---------- */

export function getCurrentSignal() {
  return cloneSignal(state.current);
}

export function getRecentSignals() {
  return state.recent.map(cloneSignal);
}

export function getActiveScenario() {
  return state.activeScenario;
}

/**
 * Merge a partial patch into the current baseline, refresh timestampMs,
 * advance the FIFO ring buffer (length ≤ 5), and fire a CustomEvent.
 */
export function emitSignal(patch) {
  if (patch === undefined || patch === null) {
    patch = {};
  }
  if (typeof patch !== "object" || Array.isArray(patch)) {
    throw new TypeError("emitSignal: patch must be a plain object");
  }
  for (const key of Object.keys(patch)) {
    if (FORBIDDEN_RAW_KEYS.includes(key)) {
      throw new Error(`emitSignal: forbidden raw key rejected: ${key}`);
    }
    if (!ALLOWED_FIELDS.has(key)) {
      throw new Error(`emitSignal: unknown field rejected: ${key}`);
    }
  }

  const next = cloneSignal(state.current);
  for (const key of Object.keys(patch)) {
    next[key] = patch[key];
  }
  next.timestampMs = now();

  const v = validateSignal(next);
  if (!v.ok) {
    throw new Error(
      `emitSignal: produced invalid signal — ${v.errors.join("; ")}`,
    );
  }

  state.current = next;
  state.recent.unshift(cloneSignal(next));
  if (state.recent.length > 5) {
    state.recent.length = 5;
  }

  if (typeof window !== "undefined" && typeof CustomEvent === "function") {
    window.dispatchEvent(
      new CustomEvent("roadshow-signal", { detail: cloneSignal(next) }),
    );
  }
  return cloneSignal(next);
}

export function applyScenario(slug) {
  if (!ROADSHOW_SCENARIO_SLUGS.includes(slug)) {
    throw new Error(`applyScenario: unknown scenario slug: ${slug}`);
  }
  const preset = SCENARIO_PRESETS[slug];
  state.activeScenario = slug;
  return emitSignal(preset);
}

export function resetToBaseline() {
  state.current = cloneSignal(state.baseline);
  state.activeScenario = "idle";
  return emitSignal({});
}

/* ---------- browser bootstrap ---------- */

function attachToWindow() {
  if (typeof window === "undefined") return;
  // Idempotent: never overwrite if owner reloads simulator module twice.
  if (window.__joiRoadshowSimulator__) return;

  window.__joiRoadshowSimulator__ = Object.freeze({
    getCurrentSignal,
    getRecentSignals,
    emitSignal,
    applyScenario,
    resetToBaseline,
    validateSignal,
    getActiveScenario,
    SCENARIO_SLUGS: Object.freeze([...ROADSHOW_SCENARIO_SLUGS]),
  });

  try {
    console.warn(
      "JOI roadshow simulator is demo-only: no real sensor, no production claim.",
    );
  } catch (_err) {
    /* console may be unavailable in headless contexts; ignore */
  }
}

attachToWindow();
