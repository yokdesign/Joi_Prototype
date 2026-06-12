export type Phase1Mode = "dev" | "pilot" | "demo";

export type TechnicalProviderSelection = {
  asr: string;
  tts: string;
  llm: string;
  deployment: string;
};

export type Phase1Preset = {
  mode: Phase1Mode;
  vad: {
    rmsThreshold: number;
    minSpeechMsToStart: number;
    silenceMsToEnd: number;
    shortPauseMinMs: number;
    shortPauseMaxMs: number;
    longPauseMinMs: number;
    // DEC-115 (roadmap S2): adaptive hysteretic VAD; see src/audio/vad.ts.
    adaptive?: boolean;
    noiseFloorAlpha?: number;
    speechFactor?: number;
    endHysteresis?: number;
  };
  duplex: {
    backchannelEnabled: boolean;
    pauseFillEnabled: boolean;
    allowOverlapSurvival: boolean;
    bargeInP95TargetMs: number;
    backchannelP95TargetMs: number;
    fallbackP95TargetMs: number;
    intrusivenessBase: number;
    backchannelCooldownMs: number;
    pauseFillCooldownMs: number;
    maxBackchannelsPerTurn: number;
    maxPauseFillsPerTurn: number;
    enforceAuxiliaryMutualExclusion: boolean;
    suppressPauseFillWhenContinuing: boolean;
  };
  avatar: {
    debugLabel: string;
    listeningFocusStrength: number;
    speakingMicroMotion: number;
    nodThreshold: number;
    yieldRecoverMs: number;
  };
};

export const CONTRACT_SINGLE_SOURCE =
  "Joi Phase 1 Interface & Event Contract v0.1";

export const PERSONA_BOUNDARY_BASELINE =
  "温柔、克制、有边界，更像一个独立存在。";

export const HARD_KPIS = {
  bargeInP95Ms: 300,
  backchannelP95Ms: 250,
  fallbackP95Ms: 500
} as const;

export const TECHNICAL_SELECTION: TechnicalProviderSelection = {
  asr: "MockASRProvider（后续可替换为实时 ASR 服务）",
  tts: "MockTTSProvider（后续可替换为低延迟流式 TTS）",
  llm: "MockLLMProvider（后续可替换为策略化 LLM / Planner）",
  deployment: "Node.js + WebSocket Dev/Pilot 原型，Unity 客户端后续接入相同契约"
};

/**
 * DEC-115 (roadmap S2): adaptive hysteretic VAD is enabled by default for all
 * Phase-1 presets. It is reversible via the env kill-switch JOI_VAD_ADAPTIVE=false
 * (any other value, including unset, keeps it on). The numeric tuning fields are
 * shared across presets and consumed by `RMSVAD` (src/audio/vad.ts).
 */
const VAD_ADAPTIVE = process.env.JOI_VAD_ADAPTIVE !== "false";
const VAD_ADAPTIVE_TUNING = {
  adaptive: VAD_ADAPTIVE,
  noiseFloorAlpha: 0.05,
  speechFactor: 2.5,
  endHysteresis: 0.6
} as const;

/**
 * DEC-131 rule 9 / Doc 213 R1-B — END-side Chinese endpointing.
 *
 * The legacy 500/550ms `silenceMsToEnd` is too aggressive for natural Chinese
 * speech (mid-sentence pauses routinely exceed it), fragmenting one utterance
 * into multiple turns and minting isolated `。` turns. The formal R1-D browser
 * validation still fragmented 1.0–1.1s comma-like pauses, so dev/pilot now
 * default to the DEC-131 authorized upper bound, 1200ms. The ordering
 * `shortPauseMax < silenceMsToEnd < longPauseMin` is preserved for every
 * preset. `JOI_SILENCE_MS_TO_END=<ms>` allows a bounded live sweep (clamped to
 * [700, 1200]); the demo preset is left at its original value.
 */
export const CHINESE_ENDPOINTING_SILENCE_MS_DEFAULT = 1200 as const;
export const CHINESE_ENDPOINTING_SILENCE_MS_MIN = 700 as const;
export const CHINESE_ENDPOINTING_SILENCE_MS_MAX = 1200 as const;

export function resolveSilenceMsToEnd(
  base: number = CHINESE_ENDPOINTING_SILENCE_MS_DEFAULT,
  env: NodeJS.ProcessEnv = process.env,
): number {
  const raw = env.JOI_SILENCE_MS_TO_END;
  const candidate = raw !== undefined && raw !== "" ? Number(raw) : base;
  if (!Number.isFinite(candidate)) return base;
  return Math.min(
    CHINESE_ENDPOINTING_SILENCE_MS_MAX,
    Math.max(CHINESE_ENDPOINTING_SILENCE_MS_MIN, Math.round(candidate)),
  );
}

const CHINESE_ENDPOINTING_SILENCE_MS = resolveSilenceMsToEnd();

export const PHASE1_PRESETS: Record<Phase1Mode, Phase1Preset> = {
  dev: {
    mode: "dev",
    vad: {
      rmsThreshold: 550,
      minSpeechMsToStart: 120,
      silenceMsToEnd: CHINESE_ENDPOINTING_SILENCE_MS,
      shortPauseMinMs: 250,
      shortPauseMaxMs: 700,
      longPauseMinMs: 1500,
      ...VAD_ADAPTIVE_TUNING
    },
    duplex: {
      backchannelEnabled: true,
      pauseFillEnabled: true,
      allowOverlapSurvival: true,
      bargeInP95TargetMs: HARD_KPIS.bargeInP95Ms,
      backchannelP95TargetMs: HARD_KPIS.backchannelP95Ms,
      fallbackP95TargetMs: HARD_KPIS.fallbackP95Ms,
      intrusivenessBase: 0.25,
      backchannelCooldownMs: 450,
      pauseFillCooldownMs: 1200,
      maxBackchannelsPerTurn: 1,
      maxPauseFillsPerTurn: 1,
      enforceAuxiliaryMutualExclusion: true,
      suppressPauseFillWhenContinuing: true
    },
    avatar: {
      debugLabel: "Dev Preset",
      listeningFocusStrength: 0.7,
      speakingMicroMotion: 0.35,
      nodThreshold: 0.45,
      yieldRecoverMs: 220
    }
  },
  pilot: {
    mode: "pilot",
    vad: {
      rmsThreshold: 600,
      minSpeechMsToStart: 140,
      silenceMsToEnd: CHINESE_ENDPOINTING_SILENCE_MS,
      shortPauseMinMs: 280,
      shortPauseMaxMs: 680,
      longPauseMinMs: 1400,
      ...VAD_ADAPTIVE_TUNING
    },
    duplex: {
      backchannelEnabled: true,
      pauseFillEnabled: true,
      allowOverlapSurvival: true,
      bargeInP95TargetMs: HARD_KPIS.bargeInP95Ms,
      backchannelP95TargetMs: HARD_KPIS.backchannelP95Ms,
      fallbackP95TargetMs: HARD_KPIS.fallbackP95Ms,
      intrusivenessBase: 0.18,
      backchannelCooldownMs: 520,
      pauseFillCooldownMs: 1400,
      maxBackchannelsPerTurn: 1,
      maxPauseFillsPerTurn: 1,
      enforceAuxiliaryMutualExclusion: true,
      suppressPauseFillWhenContinuing: true
    },
    avatar: {
      debugLabel: "Pilot Preset",
      listeningFocusStrength: 0.62,
      speakingMicroMotion: 0.22,
      nodThreshold: 0.52,
      yieldRecoverMs: 180
    }
  },
  demo: {
    mode: "demo",
    vad: {
      rmsThreshold: 520,
      minSpeechMsToStart: 100,
      silenceMsToEnd: 450,
      shortPauseMinMs: 220,
      shortPauseMaxMs: 720,
      longPauseMinMs: 1100,
      ...VAD_ADAPTIVE_TUNING
    },
    duplex: {
      backchannelEnabled: true,
      pauseFillEnabled: true,
      allowOverlapSurvival: true,
      bargeInP95TargetMs: HARD_KPIS.bargeInP95Ms,
      backchannelP95TargetMs: HARD_KPIS.backchannelP95Ms,
      fallbackP95TargetMs: HARD_KPIS.fallbackP95Ms,
      intrusivenessBase: 0.3,
      backchannelCooldownMs: 420,
      pauseFillCooldownMs: 1100,
      maxBackchannelsPerTurn: 1,
      maxPauseFillsPerTurn: 1,
      enforceAuxiliaryMutualExclusion: true,
      suppressPauseFillWhenContinuing: true
    },
    avatar: {
      debugLabel: "Demo Preset",
      listeningFocusStrength: 0.78,
      speakingMicroMotion: 0.42,
      nodThreshold: 0.4,
      yieldRecoverMs: 240
    }
  }
};

export function resolvePhase1Mode(input?: string): Phase1Mode {
  if (input === "demo" || input === "pilot" || input === "dev") return input;
  return "pilot";
}

export function summarizeFrozenDecisions(mode: Phase1Mode): Record<string, unknown> {
  return {
    contractSingleSource: CONTRACT_SINGLE_SOURCE,
    targetMode: mode,
    personaBoundaryBaseline: PERSONA_BOUNDARY_BASELINE,
    hardKpis: HARD_KPIS,
    technicalSelection: TECHNICAL_SELECTION,
    preset: PHASE1_PRESETS[mode]
  };
}
