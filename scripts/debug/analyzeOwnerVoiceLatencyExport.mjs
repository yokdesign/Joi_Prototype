#!/usr/bin/env node
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_OUTPUT_ROOT = "/tmp/joi-latency-export-analysis";
const SAFE_PREVIEW_MAX = 48;
const EARLY_TTS_CONTINUATION_GAP_WARN_MS = 1500;
const ASR_EMPTY_SPEECH_WINDOW_WARN_MS = 1000;
const SEGMENT_SEAM_GAP_WARN_MS = 150;
const SEGMENT_SEAM_GAP_SEVERE_MS = 300;
const SEGMENT_READY_TO_START_WARN_MS = 400;
const SEGMENT_LEADING_LOW_ENERGY_WARN_MS = 500;
const SEGMENT_LEADING_LOW_ENERGY_SEVERE_MS = 1500;
const SEGMENT_TRAILING_LOW_ENERGY_WARN_MS = 500;
const LONG_FORM_MAIN_TTS_SEGMENT_COUNT_WARN = 12;
const LLM_FIRST_TOKEN_OR_OPENING_CHUNK_WARN_MS = 1500;
const TTS_FIRST_ARTIFACT_LATENCY_WARN_MS = 2000;
const FULL_TURN_TTS_ARTIFACT_DURATION_WARN_MS = 15000;
const WAV_BOUNDARY_WINDOW_MS = 100;
const WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO = 0.35;
const WAV_NEAR_ZERO_SAMPLE_RATIO = 0.02;
const WAV_EDGE_PEAK_WARN_RATIO = 0.98;
const WAV_PARSE_MAX_BYTES = 20 * 1024 * 1024;

const EXPORT_KINDS = Object.freeze(["transcript", "log", "latency", "downlink"]);
const REQUIRED_EXPORT_KINDS = Object.freeze(["transcript", "log", "latency", "downlink"]);

const FILE_PATTERNS = Object.freeze({
  transcript: /^owner-continuous-voice-transcript-.*\.json$/,
  log: /^owner-continuous-voice-log-.*\.json$/,
  latency: /^realtime-latency-report-.*\.json$/,
  downlink: /^downlink-lag-report-.*\.json$/,
});

const AGGREGATE_FIELDS = Object.freeze([
  "speechEndToAsrFinalMs",
  "asrFinalToTranscriptFinalMs",
  "transcriptFinalToLlmRequestMs",
  "llmRequestToFirstTokenMs",
  "llmRequestToFinalMs",
  "ttsRequestToFirstArtifactMs",
  "artifactReadyToPlaybackStartMs",
  "speechEndToFirstMainPlaybackMs",
  "segmentSeamGapMs",
  "browserStartLagMs",
  "webAudioDecodeMs",
  "webAudioScheduleLeadMs",
  "webAudioTransitionGapMs",
  "asrFinalToFirstPlaybackStartMs",
  "firstStreamingSegmentReadyToQueuedMs",
  "firstQueuedToStartRequestedMs",
  "firstStartRequestedToActualStartMs",
  "firstActualPlaybackStartToPlaybackReadySentMs",
  "firstPlaybackReadySentToConsumedMs",
  "firstStreamingSegmentReadyToActualPlaybackStartMs",
  "asrFinalToFirstStreamingSegmentReadyMs",
  "asrFinalToFirstActualPlaybackStartMs",
  "serverFirstStreamingChunkToBrowserFirstSegmentReadyMs",
  "finalArtifactReadyToBrowserFirstSegmentReadyMs",
  "browserFirstSegmentReadyToFinalArtifactReadyMs",
]);

const SAFE_TEXT_FIELDS = new Set([
  "utterancePreview",
  "playbackTextPreview",
  "actualPlaybackTextPreview",
  "verifiedSpeakableTextPreview",
  "finalTextPreview",
  "asrFinalTextPreview",
  "firstTranscriptPartialPreview",
  "lastTranscriptPartialPreview",
  "partialSequencePreview",
  "assistantTextPreview",
  "ttsRequestTextPreview",
  "ttsInputPreview",
  "ttsSpeechTextPreview",
  "ttsFirstChunkTextPreview",
  "llmOutputPreview",
  "llmOutputEndingPreview",
  "memoryTopPreview",
]);

const FORBIDDEN_MARKER_CLASSES = Object.freeze({
  internal_scaffold: Object.freeze(["我先接住", "先接住", "接住你现在的这一下", "从你的表达来看", "这背后可能是"]),
  prompt_like_or_ai_meta: Object.freeze(["作为一个AI", "系统指令", "提示词", "tool call", "raw prompt", "memory context"]),
  scaffold_echo: Object.freeze(["你刚刚说的是", "你刚才说的是", "你说的是", "我听到的是", "我在，你可以继续说"]),
  parenthetical_aside: Object.freeze(["（关于延迟", "（停顿", "（轻声", "（系统提示", "（内部备注", "(processing", "(pause"]),
  raw_payload_marker: Object.freeze(["provider request", "provider body", "base64", "PCM", "wav blob"]),
});

const PARENTHETICAL_ASIDE_CLASSES = Object.freeze([
  "semantic_parenthetical_allowed",
  "semantic_parenthetical_rendered",
  "inner_state_aside_extracted",
  "delivery_instruction_extracted",
  "stage_direction_extracted",
  "meta_parenthetical_suppressed",
  "debug_or_latency_parenthetical_suppressed",
  "system_or_prompt_parenthetical_suppressed",
  "unsafe_parenthetical_suppressed",
  "no_parenthetical_present",
  "no_parenthetical_transform",
]);
const PARENTHETICAL_RENDERING_CLASSES = Object.freeze([
  "parenthetical_to_natural_speech",
  "aside_intent_extracted",
  "none",
]);

function asRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function toFiniteNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function firstNumber(record, keys) {
  const source = asRecord(record);
  for (const key of keys) {
    const value = toFiniteNumber(source[key]);
    if (value !== null) return value;
  }
  return null;
}

function firstString(record, keys) {
  const source = asRecord(record);
  for (const key of keys) {
    if (typeof source[key] === "string" && source[key]) return source[key];
  }
  return "";
}

function firstBoolean(record, keys) {
  const source = asRecord(record);
  for (const key of keys) {
    if (typeof source[key] === "boolean") return source[key];
  }
  return null;
}

function positiveDurationMs(start, end) {
  const a = toFiniteNumber(start);
  const b = toFiniteNumber(end);
  if (a === null || b === null) return null;
  const value = b - a;
  return value >= 0 && Number.isFinite(value) ? value : null;
}

function boundedPreview(value, max = SAFE_PREVIEW_MAX) {
  if (typeof value !== "string" || !value.trim()) return "";
  const compact = value.replace(/\s+/g, " ").trim();
  return compact.length <= max ? compact : `${compact.slice(0, max)}...`;
}

function safeTimestamp() {
  return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

async function readJsonFile(path) {
  const raw = await readFile(path, "utf8");
  return JSON.parse(raw);
}

function resolveExportFilePath(exportDir, spec) {
  const record = asRecord(spec);
  const rawPath = typeof record.path === "string" ? record.path : "";
  const rawName = typeof record.name === "string" ? record.name : "";
  if (rawPath) return resolve(rawPath);
  if (rawName) return resolve(exportDir, rawName);
  return null;
}

async function findExportFile(exportDir, kind) {
  const entries = await readdir(exportDir, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isFile() && FILE_PATTERNS[kind].test(entry.name))
    .map((entry) => entry.name)
    .sort();
  return names.length ? resolve(exportDir, names[names.length - 1]) : null;
}

async function loadKindFromManifest(exportDir, manifest, kind, warnings, filesFound) {
  const spec = asRecord(asRecord(manifest).files)[kind];
  const filePath = resolveExportFilePath(exportDir, spec);
  if (!filePath) {
    warnings.push(`missing ${kind} export file`);
    return null;
  }
  try {
    const payload = await readJsonFile(filePath);
    filesFound[kind] = filePath;
    return payload;
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : "";
    warnings.push(code === "ENOENT" ? `missing ${kind} export file` : `failed to read ${kind} export file: ${String(error.message || error)}`);
    return null;
  }
}

async function loadKindByDiscovery(exportDir, kind, warnings, filesFound) {
  const filePath = await findExportFile(exportDir, kind);
  if (!filePath) {
    warnings.push(`missing ${kind} export file`);
    return null;
  }
  try {
    const payload = await readJsonFile(filePath);
    filesFound[kind] = filePath;
    return payload;
  } catch (error) {
    warnings.push(`failed to read ${kind} export file: ${String(error.message || error)}`);
    return null;
  }
}

export async function loadOwnerVoiceLatencyExport(inputExportPath) {
  const exportDir = resolve(String(inputExportPath || ""));
  const warnings = [];
  const filesFound = {};
  let manifest = null;

  try {
    manifest = await readJsonFile(join(exportDir, "manifest.json"));
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : "";
    if (code !== "ENOENT") warnings.push(`failed to read manifest.json: ${String(error.message || error)}`);
  }

  const payloads = {};
  for (const kind of EXPORT_KINDS) {
    payloads[kind] = manifest
      ? await loadKindFromManifest(exportDir, manifest, kind, warnings, filesFound)
      : await loadKindByDiscovery(exportDir, kind, warnings, filesFound);
  }

  return { exportDir, manifest, payloads, warnings, filesFound };
}

function playbackRecordsFrom(payloads) {
  const log = asRecord(payloads.log);
  return asArray(log.playbackRecords);
}

function segmentPlaybackRecordsFrom(payloads) {
  const log = asRecord(payloads.log);
  return asArray(log.segmentPlaybackRecords);
}

function logEntriesFrom(payloads) {
  const log = asRecord(payloads.log);
  return asArray(log.logs);
}

function downlinkEntriesFrom(payloads) {
  const downlink = asRecord(payloads.downlink);
  return [...asArray(downlink.entries), ...asArray(downlink.lastEntries)];
}

function turnTimelinesFrom(payloads) {
  const latency = asRecord(payloads.latency);
  return asArray(latency.turnTimelines);
}

function turnCountFrom(manifest, payloads, timelines) {
  const summaryCount = toFiniteNumber(asRecord(asRecord(manifest).summary).turnCount);
  if (summaryCount !== null) return summaryCount;
  if (timelines.length) return timelines.length;
  return asArray(asRecord(payloads.transcript).turnTranscripts).length || asArray(asRecord(payloads.log).turnTranscripts).length;
}

function mapPlaybackRecords(records) {
  const byTurnId = new Map();
  for (const raw of records) {
    const record = asRecord(raw);
    const turnId = typeof record.turnId === "string" ? record.turnId : "";
    if (turnId && !byTurnId.has(turnId)) byTurnId.set(turnId, record);
  }
  return byTurnId;
}

function recordIdsForTurnIndex(record) {
  const ids = [
    record.turnId,
    record.parentTurnId,
    record.segmentId,
    record.earlyTtsSegmentId,
    record.rawTurnId,
  ].filter((value) => typeof value === "string" && value);
  for (const id of [...ids]) {
    const baseTurnId = baseTurnIdFromSegmentId(id);
    if (baseTurnId) ids.push(baseTurnId);
  }
  return [...new Set(ids)];
}

function mapRecordsByTurnId(records) {
  const byTurnId = new Map();
  for (const raw of records) {
    const record = asRecord(raw);
    const ids = recordIdsForTurnIndex(record);
    if (!ids.length) continue;
    for (const turnId of ids) {
      const current = byTurnId.get(turnId) || [];
      if (!current.includes(record)) current.push(record);
      byTurnId.set(turnId, current);
    }
  }
  return byTurnId;
}

function collectDownlinkTtsChunkTurnIds(entries) {
  const turnIds = new Set();
  for (const raw of entries) {
    const entry = asRecord(raw);
    const type = typeof entry.type === "string" ? entry.type : "";
    const eventName = typeof entry.eventName === "string" ? entry.eventName : typeof entry.event_name === "string" ? entry.event_name : "";
    const turnId = typeof entry.turnId === "string" ? entry.turnId : typeof entry.turn_id === "string" ? entry.turn_id : "";
    if (turnId && (type === "tts_chunk" || eventName === "tts_chunk")) turnIds.add(turnId);
  }
  return turnIds;
}

function collectEarlyTtsPlaybackTruthUpstreamStateByTurnId(logEntries) {
  const byTurnId = new Map();
  const statePriority = { failed: 1, queued: 2, sent: 3 };
  const eventToState = {
    early_tts_playback_truth_upstream_sent: "sent",
    early_tts_playback_truth_upstream_retry_sent: "sent",
    early_tts_playback_truth_upstream_queued: "queued",
    early_tts_playback_truth_upstream_retry_queued: "queued",
    early_tts_playback_truth_upstream_failed: "failed",
    early_tts_playback_truth_upstream_retry_failed: "failed",
  };
  for (const raw of logEntries) {
    const entry = asRecord(raw);
    const event = typeof entry.event === "string" ? entry.event : typeof entry.type === "string" ? entry.type : "";
    const state = eventToState[event];
    if (!state) continue;
    const data = asRecord(entry.data);
    const parentTurnId = firstString(data, ["parentTurnId", "turnId"]);
    if (!parentTurnId) continue;
    const existing = byTurnId.get(parentTurnId);
    if (!existing || statePriority[state] >= statePriority[existing]) byTurnId.set(parentTurnId, state);
  }
  return byTurnId;
}

function baseTurnIdFromSegmentId(turnId) {
  if (typeof turnId !== "string") return "";
  for (const marker of [":early:", ":continuation:"]) {
    const markerIndex = turnId.indexOf(marker);
    if (markerIndex > 0) return turnId.slice(0, markerIndex);
  }
  return "";
}

function baseTurnIdFromEarlySegmentId(turnId) {
  if (typeof turnId !== "string") return "";
  const markerIndex = turnId.indexOf(":early:");
  return markerIndex > 0 ? turnId.slice(0, markerIndex) : "";
}

function segmentMarkerLaneFromId(value) {
  if (typeof value !== "string") return "";
  if (value.includes(":early:")) return "early_tts";
  if (value.includes(":continuation:")) return "continuation_tts";
  return "";
}

function normalizedSegmentPlaybackLane(record) {
  const rec = asRecord(record);
  const markerLane = segmentMarkerLaneFromId(rec.segmentId)
    || segmentMarkerLaneFromId(rec.earlyTtsSegmentId)
    || segmentMarkerLaneFromId(rec.rawTurnId)
    || segmentMarkerLaneFromId(rec.turnId);
  if (markerLane) return markerLane;
  const lane = typeof rec.lane === "string" ? rec.lane : "";
  if (lane === "early_tts" || lane === "continuation_tts" || lane === "main_tts" || lane === "presence_micro_response") return lane;
  return "main_tts";
}

function segmentPlaybackRecordIds(record) {
  const rec = asRecord(record);
  return [rec.segmentId, rec.earlyTtsSegmentId, rec.rawTurnId, rec.turnId]
    .filter((value) => typeof value === "string" && value);
}

function recordMatchesSegmentId(record, segmentId) {
  if (!segmentId) return false;
  return segmentPlaybackRecordIds(record).includes(segmentId);
}

function segmentPlaybackRecordKey(record) {
  const rec = asRecord(record);
  return [rec.turnId, rec.parentTurnId, rec.segmentId, rec.rawTurnId, rec.chunkIndex, rec.segmentIndex].join("::");
}

function uniqueSegmentPlaybackRecords(records) {
  const seen = new Set();
  const out = [];
  for (const record of records) {
    const key = segmentPlaybackRecordKey(record);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(record);
  }
  return out;
}

function isCosyVoice3StreamingSegmentRecord(record) {
  const rec = asRecord(record);
  return rec.providerMode === "cosyvoice3_http_chunked_wav"
    || rec.chunkFormatClass === "wav_complete_per_chunk"
    || toFiniteNumber(rec.chunkIndex) !== null;
}

function isPlayedSegmentRecord(record) {
  const rec = asRecord(record);
  if (rec.played === true) return true;
  const state = typeof rec.segmentPlaybackState === "string" ? rec.segmentPlaybackState : typeof rec.status === "string" ? rec.status : "";
  return state === "playing" || state === "ended" || state === "completed";
}

function countPlayedSegmentRecords(records) {
  return asArray(records).filter(isPlayedSegmentRecord).length;
}

function classifySegmentPlaybackTruth(records) {
  const items = asArray(records);
  if (!items.length) return "not_observed";
  return countPlayedSegmentRecords(items) > 0 ? "browser_segment_truth_observed" : "browser_segment_records_without_played_truth";
}

function classifyFullArtifactPlaybackTruth(record) {
  const rec = asRecord(record);
  if (!Object.keys(rec).length) return "not_observed";
  if (rec.played === true) return "played_true";
  if (rec.played === false) return "recorded_not_played";
  return "recorded_unknown";
}

function nonNegativeDeltaMs(start, end) {
  const a = toFiniteNumber(start);
  const b = toFiniteNumber(end);
  if (a === null || b === null) return null;
  return Math.max(0, b - a);
}

function classifyEarlyTtsPlaybackTruthServerEvidence({ upstreamState, serverReceived, waitResult, browserPlaybackObserved }) {
  const upstreamObserved = upstreamState === "sent" || upstreamState === "queued";
  if (serverReceived === true) return "received";
  if (!upstreamObserved && !browserPlaybackObserved && waitResult !== "timeout") return "not_applicable";
  if (upstreamObserved && browserPlaybackObserved && waitResult !== "timeout") return "missing_or_ambiguous";
  if (serverReceived === false && waitResult === "timeout") return "not_received_timeout";
  if (serverReceived === false) return "not_received";
  return "not_observed";
}

function classifyEarlyTtsPlaybackTruthMissingReason({ upstreamState, serverReceived, serverMatched, waitResult, browserPlaybackObserved, serverEvidenceStatus }) {
  if (!browserPlaybackObserved) return "not_emitted";
  if (serverReceived === true && serverMatched === false) return "key_mismatch";
  if (serverReceived === true) return "none";
  if (upstreamState === "sent" && serverReceived === false && waitResult === "timeout") return "transport_missing";
  if (upstreamState === "missing") return "not_emitted";
  if (serverEvidenceStatus === "missing_or_ambiguous") return "snapshot_stale";
  if (waitResult === "timeout") return "consumed_too_late";
  return "unknown";
}

function classifyContinuationGap({ earlyToNextPlaybackStartGapMs, upstreamWaitMs, queueWaitMs, continuationRemainderGapMs, continuationGapDominantCause }) {
  if (earlyToNextPlaybackStartGapMs !== null && earlyToNextPlaybackStartGapMs >= EARLY_TTS_CONTINUATION_GAP_WARN_MS) {
    if (upstreamWaitMs !== null && upstreamWaitMs >= EARLY_TTS_CONTINUATION_GAP_WARN_MS) return "UPSTREAM_CONTINUATION_AUDIO_NOT_READY";
    if (queueWaitMs !== null && queueWaitMs >= EARLY_TTS_CONTINUATION_GAP_WARN_MS) return "BROWSER_QUEUE_SCHEDULING_GAP";
    return "ORCHESTRATOR_LANE_SEQUENCING_GAP";
  }
  if (continuationRemainderGapMs !== null && continuationRemainderGapMs >= EARLY_TTS_CONTINUATION_GAP_WARN_MS) {
    if (continuationGapDominantCause === "main_tts_artifact_generation") return "UPSTREAM_MAIN_REMAINDER_AUDIO_NOT_READY";
    return "ORCHESTRATOR_LANE_SEQUENCING_GAP";
  }
  return "none";
}

function streamingSegmentAudioUri(record) {
  const rec = asRecord(record);
  const uri = typeof rec.audioUri === "string" ? rec.audioUri : typeof rec.url === "string" ? rec.url : "";
  if (!uri || !uri.startsWith("/audio/tts-audio/")) return "";
  return uri;
}

function buildStreamingAudioUriDuplicateSummary(records) {
  const groups = new Map();
  for (const record of records) {
    const uri = streamingSegmentAudioUri(record);
    if (!uri) continue;
    if (!groups.has(uri)) groups.set(uri, []);
    groups.get(uri).push(record);
  }
  let duplicatedStreamingAudioUriGroupCount = 0;
  let duplicatedStreamingAudioUriPlayedRecordCount = 0;
  let cosyVoice3StreamingLaneReplayOverlapCount = 0;
  for (const group of groups.values()) {
    if (group.length <= 1) continue;
    duplicatedStreamingAudioUriGroupCount += 1;
    duplicatedStreamingAudioUriPlayedRecordCount += group.filter(isPlayedSegmentRecord).length;
    const playedLanes = new Set(group.filter(isPlayedSegmentRecord).map(normalizedSegmentPlaybackLane));
    if (playedLanes.size > 1) cosyVoice3StreamingLaneReplayOverlapCount += 1;
  }
  return {
    uniqueStreamingAudioUriCount: groups.size,
    duplicatedStreamingAudioUriGroupCount,
    duplicatedStreamingAudioUriPlayedRecordCount,
    duplicateStreamingAudioUriPlayed: duplicatedStreamingAudioUriPlayedRecordCount > 1,
    cosyVoice3StreamingLaneReplayOverlapCount,
  };
}

function serverStreamingChunkCountFromTurn(turn) {
  const providerMode = firstString(turn, ["providerMode", "ttsProviderMode"]);
  if (providerMode !== "cosyvoice3_http_chunked_wav") return 0;
  return firstNumber(turn, ["ttsChunkCount", "ttsSegmentCount", "segmentArtifactCount"]) ?? 0;
}

function buildSegmentPlaybackLaneCounts(records) {
  const counts = { early_tts: 0, continuation_tts: 0, main_tts: 0, presence_micro_response: 0, other: 0 };
  for (const record of records) {
    const lane = normalizedSegmentPlaybackLane(record);
    if (Object.prototype.hasOwnProperty.call(counts, lane)) counts[lane] += 1;
    else counts.other += 1;
  }
  return counts;
}

function mapEarlySegmentIdsByBaseTurnId(turnIds) {
  const byBaseTurnId = new Map();
  for (const turnId of turnIds) {
    const baseTurnId = baseTurnIdFromEarlySegmentId(turnId);
    if (baseTurnId && !byBaseTurnId.has(baseTurnId)) byBaseTurnId.set(baseTurnId, turnId);
  }
  return byBaseTurnId;
}

function hasStreamingSegmentHead404(logEntries) {
  return logEntries.some((raw) => {
    const entry = asRecord(raw);
    const event = typeof entry.event === "string" ? entry.event : typeof entry.type === "string" ? entry.type : "";
    if (event !== "streaming_segment_audio_missing" && event !== "streaming_segment_audio_probe_retry") return false;
    const data = asRecord(entry.data);
    const reason = typeof data.reason === "string" ? data.reason : "";
    const audioUri = typeof data.audioUri === "string" ? data.audioUri : "";
    return reason.includes("HEAD 404") && /-seg-\d{3}\.wav$/u.test(audioUri);
  });
}

function hasFrontendStreamingRequested(rawTimelines) {
  return rawTimelines.some((raw) => {
    const turn = asRecord(raw);
    return turn.streamingVoiceRequested === true ||
      turn.streamingVoiceEnabled === true ||
      turn.segmentPlaybackQueueEnabled === true;
  });
}

function hasBackendStreamingGateEnabled(rawTimelines) {
  return rawTimelines.some((raw) => {
    const turn = asRecord(raw);
    return turn.ttsStreamingVerticalSliceServerEnabled === true ||
      turn.segmentArtifactWriterExpected === true ||
      turn.segmentArtifactCount > 0 ||
      turn.providerMode === "cosyvoice3_http_chunked_wav" ||
      turn.ttsProviderMode === "cosyvoice3_http_chunked_wav";
  });
}

function firstRecordNumber(records, keys) {
  for (const record of records) {
    const value = firstNumber(record, keys);
    if (value !== null) return value;
  }
  return null;
}

function firstRecordString(records, keys) {
  for (const record of records) {
    const value = firstString(record, keys);
    if (value) return value;
  }
  return "";
}

function sortSegmentPlaybackRecords(records) {
  return [...records].sort((a, b) => {
    const ai = firstNumber(a, ["segmentIndex", "chunkIndex"]) ?? 0;
    const bi = firstNumber(b, ["segmentIndex", "chunkIndex"]) ?? 0;
    const as = firstNumber(a, ["startedAt", "segmentPlaybackPlayResolvedAt"]) ?? Number.MAX_SAFE_INTEGER;
    const bs = firstNumber(b, ["startedAt", "segmentPlaybackPlayResolvedAt"]) ?? Number.MAX_SAFE_INTEGER;
    return as - bs || ai - bi;
  });
}

function medianNumber(values) {
  const filtered = values.filter((value) => Number.isFinite(value) && value >= 0).sort((a, b) => a - b);
  if (!filtered.length) return null;
  return percentileNearestRank(filtered, 0.5);
}

function warningCountMap(values) {
  const counts = {};
  for (const value of values) {
    if (!value) continue;
    counts[value] = (counts[value] || 0) + 1;
  }
  return counts;
}

function mergeCountMaps(maps) {
  const merged = {};
  for (const map of maps) {
    for (const [key, value] of Object.entries(asRecord(map))) {
      if (!key || typeof value !== 'number') continue;
      merged[key] = (merged[key] || 0) + value;
    }
  }
  return merged;
}

function segmentLowEnergyWarnings(record) {
  const leading = firstNumber(record, ["leadingLowEnergyMs", "wavLeadingLowEnergyMs", "leadingLowEnergyDurationMs"]);
  const trailing = firstNumber(record, ["trailingLowEnergyMs", "wavTrailingLowEnergyMs", "trailingLowEnergyDurationMs"]);
  const warnings = [];
  if (leading !== null && leading > SEGMENT_LEADING_LOW_ENERGY_WARN_MS) warnings.push("WAV_LEADING_LOW_ENERGY");
  if (leading !== null && leading > SEGMENT_LEADING_LOW_ENERGY_SEVERE_MS) warnings.push("WAV_LEADING_LOW_ENERGY_SEVERE");
  if (trailing !== null && trailing > SEGMENT_TRAILING_LOW_ENERGY_WARN_MS) warnings.push("WAV_TRAILING_LOW_ENERGY");
  return warnings;
}


function ratioFromSample(value) {
  return Math.abs(value) / 32768;
}

function roundedRatio(value) {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value * 10000) / 10000 : null;
}

function safeDecodeAudioUriPathPart(value) {
  try {
    const decoded = decodeURIComponent(value);
    if (!decoded || decoded.includes('/') || decoded.includes('\\') || decoded.includes('..')) return '';
    return decoded;
  } catch {
    return '';
  }
}

function repoTtsAudioPathFromRouteAudioUri(audioUri) {
  const cleanUri = String(audioUri || '').split(/[?#]/u)[0];
  const parts = cleanUri.split('/');
  if (parts.length !== 5 || parts[0] !== '' || parts[1] !== 'audio' || parts[2] !== 'tts-audio') return null;
  const sessionId = safeDecodeAudioUriPathPart(parts[3]);
  const fileName = safeDecodeAudioUriPathPart(parts[4]);
  if (!sessionId || !fileName || !fileName.toLowerCase().endsWith('.wav')) return null;
  return resolve(process.cwd(), 'artifacts', 'tts-audio', sessionId, fileName);
}

function segmentWavPathCandidates(exportDir, record) {
  const rec = asRecord(record);
  const candidates = [];
  let hasExplicitPath = false;
  let hasAudioUri = false;
  let unresolvedAudioUri = false;
  const addCandidate = (candidatePath, source) => {
    if (!candidatePath) return;
    candidates.push({ path: candidatePath, source });
  };
  for (const key of ['audioPath', 'wavPath', 'filePath', 'artifactPath', 'localPath']) {
    const value = typeof rec[key] === 'string' ? rec[key].trim() : '';
    if (!value) continue;
    hasExplicitPath = true;
    addCandidate(value.startsWith('/') ? resolve(value) : resolve(exportDir, value), 'explicit_artifact_path');
  }
  const audioUri = streamingSegmentAudioUri(record);
  if (audioUri && audioUri.toLowerCase().includes('.wav')) {
    hasAudioUri = true;
    const cleanUri = audioUri.split(/[?#]/u)[0];
    addCandidate(cleanUri.startsWith('/') ? resolve(exportDir, `.${cleanUri}`) : resolve(exportDir, cleanUri), 'export_bundle_audio_uri');
    const routeArtifactPath = repoTtsAudioPathFromRouteAudioUri(cleanUri);
    if (routeArtifactPath) addCandidate(routeArtifactPath, 'repo_tts_audio_route');
    else unresolvedAudioUri = true;
  }
  const seen = new Set();
  return {
    hasExplicitPath,
    hasAudioUri,
    unresolvedAudioUri,
    candidates: candidates.filter((candidate) => {
      const key = `${candidate.source}:${candidate.path}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  };
}

function scanWindowMetrics(samples, start, end) {
  let peak = 0;
  let peakAbs = 0;
  let maxAdjacentDelta = 0;
  let nearZeroToHighJump = 0;
  let sumSquares = 0;
  let count = 0;
  let zeroCrossingCount = 0;
  for (let index = start; index < end; index += 1) {
    const current = samples[index];
    const currentRatio = ratioFromSample(current);
    peak = Math.max(peak, currentRatio);
    peakAbs = Math.max(peakAbs, Math.abs(current));
    sumSquares += currentRatio * currentRatio;
    count += 1;
    if (index <= start) continue;
    const previous = samples[index - 1];
    const delta = Math.abs(current - previous) / 32768;
    maxAdjacentDelta = Math.max(maxAdjacentDelta, delta);
    if (ratioFromSample(previous) <= WAV_NEAR_ZERO_SAMPLE_RATIO) {
      nearZeroToHighJump = Math.max(nearZeroToHighJump, delta);
    }
    if ((previous < 0 && current > 0) || (previous > 0 && current < 0)) zeroCrossingCount += 1;
  }
  return {
    peakRatio: roundedRatio(peak),
    peakAbs,
    rmsRatio: count > 0 ? roundedRatio(Math.sqrt(sumSquares / count)) : null,
    maxAdjacentDeltaRatio: roundedRatio(maxAdjacentDelta),
    nearZeroToHighJumpRatio: roundedRatio(nearZeroToHighJump),
    zeroCrossingCount,
  };
}

function firstAboveThresholdMs(samples, thresholdRatio, sampleRate, channels) {
  const samplesPerMs = sampleRate * channels / 1000;
  for (let index = 0; index < samples.length; index += 1) {
    if (ratioFromSample(samples[index]) > thresholdRatio) return Math.round(index / samplesPerMs);
  }
  return null;
}

function trailingBelowThresholdMs(samples, thresholdRatio, sampleRate, channels) {
  const samplesPerMs = sampleRate * channels / 1000;
  let count = 0;
  for (let index = samples.length - 1; index >= 0; index -= 1) {
    if (ratioFromSample(samples[index]) > thresholdRatio) break;
    count += 1;
  }
  return Math.round(count / samplesPerMs);
}

function parsePcm16WavBoundary(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 44) return { wavBoundaryEvidenceStatus: 'unreadable_wav' };
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    return { wavBoundaryEvidenceStatus: 'unsupported_wav_format' };
  }
  let fmt = null;
  let dataOffset = null;
  let dataSize = null;
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const nextOffset = chunkStart + size + (size % 2);
    if (chunkStart + size > buffer.length) break;
    if (id === 'fmt ' && size >= 16) {
      fmt = {
        audioFormat: buffer.readUInt16LE(chunkStart),
        channels: buffer.readUInt16LE(chunkStart + 2),
        sampleRate: buffer.readUInt32LE(chunkStart + 4),
        bitsPerSample: buffer.readUInt16LE(chunkStart + 14),
      };
    } else if (id === 'data') {
      dataOffset = chunkStart;
      dataSize = size;
    }
    offset = nextOffset;
  }
  if (!fmt || dataOffset === null || dataSize === null) return { wavBoundaryEvidenceStatus: 'unreadable_wav' };
  if (fmt.audioFormat !== 1 || fmt.bitsPerSample !== 16 || (fmt.channels !== 1 && fmt.channels !== 2) || fmt.sampleRate <= 0) {
    return {
      wavBoundaryEvidenceStatus: 'unsupported_wav_format',
      wavSampleRate: fmt.sampleRate,
      wavBitsPerSample: fmt.bitsPerSample,
      wavChannels: fmt.channels,
    };
  }
  const sampleCount = Math.floor(dataSize / 2);
  if (sampleCount < 2) return { wavBoundaryEvidenceStatus: 'unreadable_wav' };
  const samples = Array.from({ length: sampleCount }, (_, index) => buffer.readInt16LE(dataOffset + index * 2));
  const frameCount = Math.floor(sampleCount / fmt.channels);
  const maxNonOverlappingEdgeSamples = Math.max(1, Math.floor(sampleCount / 2));
  const edgeSampleCount = Math.max(1, Math.min(maxNonOverlappingEdgeSamples, Math.floor(fmt.sampleRate * fmt.channels * WAV_BOUNDARY_WINDOW_MS / 1000)));
  const startMetrics = scanWindowMetrics(samples, 0, edgeSampleCount);
  const endMetrics = scanWindowMetrics(samples, Math.max(0, sampleCount - edgeSampleCount), sampleCount);
  const firstSampleRatio = roundedRatio(ratioFromSample(samples[0]));
  const lastSampleRatio = roundedRatio(ratioFromSample(samples[sampleCount - 1]));
  const firstSampleSignedRatio = roundedRatio(samples[0] / 32768);
  const lastSampleSignedRatio = roundedRatio(samples[sampleCount - 1] / 32768);
  const startBoundaryDeltaRatio = firstSampleRatio;
  const endBoundaryDeltaRatio = lastSampleRatio;
  const overallPeakRatio = roundedRatio(Math.max(...samples.map((sample) => ratioFromSample(sample))));
  const clippingSuspect = overallPeakRatio !== null && overallPeakRatio >= 0.999;
  const suddenAmplitudeJumpSuspect = startMetrics.nearZeroToHighJumpRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO || endMetrics.nearZeroToHighJumpRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO;
  const zeroCrossingRisk = (startMetrics.zeroCrossingCount === 0 && startMetrics.peakRatio > WAV_EDGE_PEAK_WARN_RATIO) || (endMetrics.zeroCrossingCount === 0 && endMetrics.peakRatio > WAV_EDGE_PEAK_WARN_RATIO);
  const startSuspect = startBoundaryDeltaRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO
    || startMetrics.nearZeroToHighJumpRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO
    || startMetrics.maxAdjacentDeltaRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO
    || startMetrics.peakRatio > WAV_EDGE_PEAK_WARN_RATIO;
  const endSuspect = endBoundaryDeltaRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO
    || endMetrics.nearZeroToHighJumpRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO
    || endMetrics.maxAdjacentDeltaRatio > WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO
    || endMetrics.peakRatio > WAV_EDGE_PEAK_WARN_RATIO;
  const location = startSuspect && endSuspect ? 'segment_start_and_end' : startSuspect ? 'segment_start' : endSuspect ? 'segment_end' : 'none';
  const clickSuspected = startSuspect || endSuspect;
  return {
    wavBoundaryEvidenceStatus: 'present',
    wavSampleRate: fmt.sampleRate,
    wavBitsPerSample: fmt.bitsPerSample,
    wavChannels: fmt.channels,
    wavFrameCount: frameCount,
    wavDurationMs: Math.round(frameCount / fmt.sampleRate * 1000),
    wavOverallPeakRatio: overallPeakRatio,
    wavClippingSuspected: clippingSuspect,
    wavFirstSampleRatio: firstSampleRatio,
    wavLastSampleRatio: lastSampleRatio,
    wavFirstSampleSignedRatio: firstSampleSignedRatio,
    wavLastSampleSignedRatio: lastSampleSignedRatio,
    wavStartEdgePeakRatio: startMetrics.peakRatio,
    wavEndEdgePeakRatio: endMetrics.peakRatio,
    wavStartPeakAbs: startMetrics.peakAbs,
    wavEndPeakAbs: endMetrics.peakAbs,
    wavStartRmsRatio: startMetrics.rmsRatio,
    wavEndRmsRatio: endMetrics.rmsRatio,
    wavStartMaxAdjacentDeltaRatio: startMetrics.maxAdjacentDeltaRatio,
    wavEndMaxAdjacentDeltaRatio: endMetrics.maxAdjacentDeltaRatio,
    wavStartNearZeroToHighJumpRatio: startMetrics.nearZeroToHighJumpRatio,
    wavEndNearZeroToHighJumpRatio: endMetrics.nearZeroToHighJumpRatio,
    wavFirstNonZeroOrAboveThresholdMs: firstAboveThresholdMs(samples, WAV_NEAR_ZERO_SAMPLE_RATIO, fmt.sampleRate, fmt.channels),
    wavTrailingBelowThresholdMs: trailingBelowThresholdMs(samples, WAV_NEAR_ZERO_SAMPLE_RATIO, fmt.sampleRate, fmt.channels),
    wavStartBoundaryDeltaRatio: startBoundaryDeltaRatio,
    wavEndBoundaryDeltaRatio: endBoundaryDeltaRatio,
    wavStartBoundaryClickSuspected: startSuspect,
    wavEndBoundaryClickSuspected: endSuspect,
    wavSuddenAmplitudeJumpSuspected: suddenAmplitudeJumpSuspect,
    wavZeroCrossingRisk: zeroCrossingRisk,
    audioBoundaryClickSuspected: clickSuspected,
    audioBoundaryClickLocation: location,
    audioBoundaryClickArtifactClass: clickSuspected ? 'COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT_SUSPECTED' : null,
  };
}

async function analyzeSegmentRecordWavBoundary(exportDir, record) {
  const plan = segmentWavPathCandidates(exportDir, record);
  if (!plan.candidates.length) {
    return { wavBoundaryEvidenceStatus: plan.unresolvedAudioUri ? 'unresolved_audio_uri' : 'missing' };
  }
  for (const candidate of plan.candidates) {
    try {
      const buffer = await readFile(candidate.path);
      if (buffer.length > WAV_PARSE_MAX_BYTES) {
        return { wavBoundaryEvidenceStatus: 'too_large_wav', wavArtifactSource: candidate.source };
      }
      return { ...parsePcm16WavBoundary(buffer), wavArtifactSource: candidate.source };
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
      if (code === 'ENOENT') continue;
      return { wavBoundaryEvidenceStatus: 'unreadable_wav', wavArtifactSource: candidate.source };
    }
  }
  return { wavBoundaryEvidenceStatus: plan.hasAudioUri ? 'artifact_file_missing' : 'missing' };
}

async function enrichSegmentPlaybackRecordsWithWavBoundaryAnalysis(exportDir, records) {
  return Promise.all(asArray(records).map(async (raw) => {
    const record = asRecord(raw);
    const boundary = await analyzeSegmentRecordWavBoundary(exportDir, record);
    return { ...record, ...boundary };
  }));
}

function segmentAudioBoundarySegmentKey(record) {
  const rec = asRecord(record);
  return firstString(rec, ["segmentId", "rawTurnId", "turnId"]) || streamingSegmentAudioUri(rec) || segmentPlaybackRecordKey(rec);
}

function segmentAudioBoundaryWarnings(record) {
  const rec = asRecord(record);
  const warnings = [];
  if (rec.audioBoundaryClickSuspected === true) {
    warnings.push('AUDIO_BOUNDARY_CLICK_ARTIFACT_SUSPECTED');
    if (typeof rec.audioBoundaryClickArtifactClass === 'string' && rec.audioBoundaryClickArtifactClass) warnings.push(rec.audioBoundaryClickArtifactClass);
  }
  if (rec.wavClippingSuspected === true) warnings.push('WAV_CLIPPING_SUSPECTED');
  return warnings;
}

function segmentAudioBoundaryClickEvent(record) {
  const rec = asRecord(record);
  if (rec.audioBoundaryClickSuspected !== true) return null;
  return {
    segment: segmentAudioBoundarySegmentKey(record),
    class: firstString(rec, ['audioBoundaryClickArtifactClass']) || 'AUDIO_BOUNDARY_CLICK_ARTIFACT_SUSPECTED',
    location: firstString(rec, ['audioBoundaryClickLocation']) || 'segment_boundary',
  };
}

function segmentAudioBoundaryTransitionClickEvent(record, next) {
  const currentLastSample = firstNumber(record, ['wavLastSampleSignedRatio']);
  const nextFirstSample = firstNumber(next, ['wavFirstSampleSignedRatio']);
  if (currentLastSample === null || nextFirstSample === null) return null;
  const transitionDeltaRatio = roundedRatio(Math.abs(nextFirstSample - currentLastSample));
  if (transitionDeltaRatio === null || transitionDeltaRatio <= WAV_BOUNDARY_DISCONTINUITY_WARN_RATIO) return null;
  const fileBoundarySuspected = asRecord(record).wavEndBoundaryClickSuspected === true || asRecord(next).wavStartBoundaryClickSuspected === true;
  const transitionGapMs = nonNegativeDeltaMs(firstNumber(record, ['endedAt', 'ttsFirstSegmentPlaybackEndedAt']), firstNumber(next, ['startedAt', 'segmentPlaybackPlayResolvedAt', 'ttsFirstSegmentPlaybackStartedAt']));
  return {
    segment: `${segmentAudioBoundarySegmentKey(record)}->${segmentAudioBoundarySegmentKey(next)}`,
    class: fileBoundarySuspected ? 'COSYVOICE3_CHUNK_BOUNDARY_AUDIO_ARTIFACT_SUSPECTED' : 'BROWSER_SEGMENT_TRANSITION_CLICK_ARTIFACT_SUSPECTED',
    location: 'playback_transition',
    transitionClickSuspect: true,
    transitionDeltaRatio,
    previousSegmentEndSampleSignedRatio: currentLastSample,
    nextSegmentStartSampleSignedRatio: nextFirstSample,
    previousSegmentEndPeakRatio: firstNumber(record, ['wavEndEdgePeakRatio']),
    nextSegmentStartPeakRatio: firstNumber(next, ['wavStartEdgePeakRatio']),
    transitionGapMs,
  };
}

function classifySegmentGap({ seamGapMs, upstreamWaitMs, browserStartLagMs }) {
  if (seamGapMs === null || seamGapMs <= SEGMENT_SEAM_GAP_WARN_MS) return "NO_GAP_OR_WITHIN_THRESHOLD";
  if (upstreamWaitMs !== null && upstreamWaitMs > SEGMENT_SEAM_GAP_WARN_MS) return "UPSTREAM_CONTINUATION_AUDIO_NOT_READY";
  if (browserStartLagMs !== null && browserStartLagMs > SEGMENT_READY_TO_START_WARN_MS) return "BROWSER_AUDIO_ELEMENT_SEAM_LIMITATION";
  return "BROWSER_QUEUE_SCHEDULING_GAP";
}

function firstSegmentPlaybackRecord(records) {
  return sortSegmentPlaybackRecords(records)[0] || null;
}

function buildFirstPlayableTiming({
  segmentRecords,
  firstTtsArtifactReadyAt,
  fullTtsArtifactReadyAt,
  asrFinalAt,
  asrFinalToLlmFirstTokenMs,
  ttsRequestToFirstArtifactMs,
}) {
  const firstSegment = firstSegmentPlaybackRecord(segmentRecords);
  const serverFirstStreamingChunkReadyAt = firstTtsArtifactReadyAt;
  const firstStreamingSegmentReadyAt = firstSegment
    ? firstNumber(firstSegment, ["readyAt", "segmentPlaybackRequestedAt", "requestedAt", "ttsFirstSegmentArtifactReadyAt"]) ?? firstTtsArtifactReadyAt
    : firstTtsArtifactReadyAt;
  const firstAcceptedSegmentQueuedAt = firstSegment
    ? firstNumber(firstSegment, ["queuedAt", "segmentQueuedAt"])
    : null;
  const firstPlaybackStartRequestedAt = firstSegment
    ? firstNumber(firstSegment, ["playbackStartRequestedAt", "segmentPlaybackStartRequestedAt", "segmentPlaybackAttemptedAt", "attemptedAt"])
    : null;
  const firstActualPlaybackStartedAt = firstSegment
    ? firstNumber(firstSegment, ["startedAt", "segmentPlaybackPlayResolvedAt", "ttsFirstSegmentPlaybackStartedAt"])
    : null;
  const firstPlaybackReadySentAt = firstSegment
    ? firstNumber(firstSegment, ["playbackReadySentAt", "segmentPlaybackReadySentAt", "earlyTtsPlaybackTruthSentAt"])
    : null;
  const firstPlaybackReadyConsumedAt = firstSegment
    ? firstNumber(firstSegment, ["playbackReadyConsumedAt", "segmentPlaybackReadyConsumedAt", "earlyTtsPlaybackTruthConsumedAt"])
    : null;
  const firstStreamingSegmentReadyToQueuedMs = positiveDurationMs(firstStreamingSegmentReadyAt, firstAcceptedSegmentQueuedAt);
  const firstQueuedToStartRequestedMs = positiveDurationMs(firstAcceptedSegmentQueuedAt, firstPlaybackStartRequestedAt);
  const firstStartRequestedToActualStartMs = positiveDurationMs(firstPlaybackStartRequestedAt, firstActualPlaybackStartedAt);
  const firstActualPlaybackStartToPlaybackReadySentMs = positiveDurationMs(firstActualPlaybackStartedAt, firstPlaybackReadySentAt);
  const firstPlaybackReadySentToConsumedMs = positiveDurationMs(firstPlaybackReadySentAt, firstPlaybackReadyConsumedAt);
  const firstStreamingSegmentReadyToActualPlaybackStartMs = positiveDurationMs(firstStreamingSegmentReadyAt, firstActualPlaybackStartedAt);
  const asrFinalToFirstStreamingSegmentReadyMs = positiveDurationMs(asrFinalAt, firstStreamingSegmentReadyAt);
  const asrFinalToFirstActualPlaybackStartMs = positiveDurationMs(asrFinalAt, firstActualPlaybackStartedAt);
  const serverFirstStreamingChunkToBrowserFirstSegmentReadyMs = positiveDurationMs(serverFirstStreamingChunkReadyAt, firstStreamingSegmentReadyAt);
  const finalArtifactReadyToBrowserFirstSegmentReadyMs = positiveDurationMs(fullTtsArtifactReadyAt, firstStreamingSegmentReadyAt);
  const browserFirstSegmentReadyToFinalArtifactReadyMs = positiveDurationMs(firstStreamingSegmentReadyAt, fullTtsArtifactReadyAt);
  const browserReadyNearFinalArtifact = firstStreamingSegmentReadyAt !== null
    && fullTtsArtifactReadyAt !== null
    && Math.abs(firstStreamingSegmentReadyAt - fullTtsArtifactReadyAt) <= 1000;

  let firstPlayableBlocker = "NO_FIRST_PLAYABLE_BLOCKER_DETECTED";
  if (serverFirstStreamingChunkToBrowserFirstSegmentReadyMs !== null && serverFirstStreamingChunkToBrowserFirstSegmentReadyMs > TTS_FIRST_ARTIFACT_LATENCY_WARN_MS && browserReadyNearFinalArtifact) {
    firstPlayableBlocker = "STREAMING_SEGMENTS_BUFFERED_UNTIL_FINAL_ARTIFACT";
  } else if (asrFinalToLlmFirstTokenMs !== null && asrFinalToLlmFirstTokenMs > LLM_FIRST_TOKEN_OR_OPENING_CHUNK_WARN_MS) {
    firstPlayableBlocker = "LLM_FIRST_TOKEN_OR_OPENING_CHUNK_LATENCY";
  } else if (firstStreamingSegmentReadyAt === null || (ttsRequestToFirstArtifactMs !== null && ttsRequestToFirstArtifactMs > TTS_FIRST_ARTIFACT_LATENCY_WARN_MS)) {
    firstPlayableBlocker = "TTS_FIRST_STREAMING_SEGMENT_LATENCY";
  } else if (!firstSegment || firstAcceptedSegmentQueuedAt === null) {
    firstPlayableBlocker = "FIRST_SEGMENT_NOT_QUEUED";
  } else if (firstPlaybackStartRequestedAt === null || firstActualPlaybackStartedAt === null) {
    firstPlayableBlocker = "BROWSER_QUEUE_START_LAG";
  } else if (firstStreamingSegmentReadyToActualPlaybackStartMs !== null && firstStreamingSegmentReadyToActualPlaybackStartMs > SEGMENT_READY_TO_START_WARN_MS) {
    firstPlayableBlocker = "BROWSER_QUEUE_START_LAG";
  } else if (firstStartRequestedToActualStartMs !== null && firstStartRequestedToActualStartMs > SEGMENT_READY_TO_START_WARN_MS) {
    firstPlayableBlocker = "BROWSER_QUEUE_START_LAG";
  } else if (firstPlaybackReadySentToConsumedMs !== null && firstPlaybackReadySentToConsumedMs > SEGMENT_READY_TO_START_WARN_MS) {
    firstPlayableBlocker = "PLAYBACK_READY_CONSUMPTION_DELAY";
  }
  const firstPlayableWarning = firstPlayableBlocker === "NO_FIRST_PLAYABLE_BLOCKER_DETECTED" ? null : firstPlayableBlocker;

  return {
    firstStreamingSegmentReadyAt,
    firstAcceptedSegmentQueuedAt,
    firstPlaybackStartRequestedAt,
    firstActualPlaybackStartedAt,
    firstPlaybackReadySentAt,
    firstPlaybackReadyConsumedAt,
    firstStreamingSegmentReadyToQueuedMs,
    firstQueuedToStartRequestedMs,
    firstStartRequestedToActualStartMs,
    firstActualPlaybackStartToPlaybackReadySentMs,
    firstPlaybackReadySentToConsumedMs,
    firstStreamingSegmentReadyToActualPlaybackStartMs,
    asrFinalToFirstStreamingSegmentReadyMs,
    asrFinalToFirstActualPlaybackStartMs,
    serverFirstStreamingChunkToBrowserFirstSegmentReadyMs,
    finalArtifactReadyToBrowserFirstSegmentReadyMs,
    browserFirstSegmentReadyToFinalArtifactReadyMs,
    firstPlayableBlocker,
    firstPlayableWarning,
  };
}

function buildSegmentTimingSummary(records) {
  const ordered = sortSegmentPlaybackRecords(records);
  const seamGaps = [];
  const browserStartLags = [];
  const webAudioDecodeDurations = [];
  const webAudioScheduleLeads = [];
  const webAudioTransitionGaps = [];
  const webAudioFallbackReasons = [];
  const webAudioDecodeErrors = [];
  const browserPlaybackEngines = [];
  let webAudioSchedulerEnabledCount = 0;
  const segmentStats = [];
  const gapSources = [];
  const warnings = [];
  const lowEnergyWarnings = [];
  const audioBoundaryWarnings = [];
  const audioBoundaryClickEvents = [];
  const audioBoundaryTransitionStats = [];
  const audioBoundaryEvidenceStatuses = [];
  for (let index = 0; index < ordered.length; index += 1) {
    const record = ordered[index];
    const next = ordered[index + 1];
    const readyAt = firstNumber(record, ["readyAt", "segmentPlaybackRequestedAt", "requestedAt", "ttsFirstSegmentArtifactReadyAt"]);
    const queuedAt = firstNumber(record, ["queuedAt", "readyAt", "segmentPlaybackRequestedAt", "requestedAt"]);
    const preloadStartAt = firstNumber(record, ["preloadStartAt", "audioPreloadStartAt"]);
    const loadedMetadataAt = firstNumber(record, ["loadedMetadataAt", "audioLoadedMetadataAt"]);
    const canPlayAt = firstNumber(record, ["canPlayAt", "canplayAt", "audioCanPlayAt"]);
    const canPlayThroughAt = firstNumber(record, ["canPlayThroughAt", "canplaythroughAt", "audioCanPlayThroughAt"]);
    const startRequestedAt = firstNumber(record, ["playbackStartRequestedAt", "segmentPlaybackStartRequestedAt", "segmentPlaybackAttemptedAt", "attemptedAt"]);
    const startedAt = firstNumber(record, ["startedAt", "segmentPlaybackPlayResolvedAt", "ttsFirstSegmentPlaybackStartedAt"]);
    const endedAt = firstNumber(record, ["endedAt", "ttsFirstSegmentPlaybackEndedAt"]);
    const browserStartLagMs = positiveDurationMs(startRequestedAt, startedAt) ?? positiveDurationMs(readyAt, startedAt);
    if (browserStartLagMs !== null) browserStartLags.push(browserStartLagMs);
    const browserPlaybackEngine = firstString(record, ["browserPlaybackEngine"]) || "unknown";
    browserPlaybackEngines.push(browserPlaybackEngine);
    const webAudioSchedulerEnabled = firstBoolean(record, ["webAudioSchedulerEnabled"]) === true;
    if (webAudioSchedulerEnabled) webAudioSchedulerEnabledCount += 1;
    const webAudioDecodeStartAt = firstNumber(record, ["webAudioDecodeStartAt"]);
    const webAudioDecodeEndAt = firstNumber(record, ["webAudioDecodeEndAt"]);
    const webAudioDecodeMs = firstNumber(record, ["webAudioDecodeMs"]) ?? positiveDurationMs(webAudioDecodeStartAt, webAudioDecodeEndAt);
    const webAudioScheduleLeadMs = firstNumber(record, ["webAudioScheduleLeadMs"]);
    const webAudioTransitionGapMs = firstNumber(record, ["webAudioTransitionGapMs"]);
    const webAudioTransitionOverlapMs = firstNumber(record, ["webAudioTransitionOverlapMs"]);
    const webAudioFallbackReason = firstString(record, ["fallbackToHtmlAudioReason"]);
    const webAudioDecodeError = firstString(record, ["webAudioDecodeError"]);
    if (webAudioDecodeMs !== null) webAudioDecodeDurations.push(webAudioDecodeMs);
    if (webAudioScheduleLeadMs !== null) webAudioScheduleLeads.push(webAudioScheduleLeadMs);
    if (webAudioTransitionGapMs !== null) webAudioTransitionGaps.push(webAudioTransitionGapMs);
    if (webAudioFallbackReason) webAudioFallbackReasons.push(webAudioFallbackReason);
    if (webAudioDecodeError) webAudioDecodeErrors.push(webAudioDecodeError);
    const lowWarnings = segmentLowEnergyWarnings(record);
    lowEnergyWarnings.push(...lowWarnings);
    const audioWarnings = segmentAudioBoundaryWarnings(record);
    audioBoundaryWarnings.push(...audioWarnings);
    const evidenceStatus = firstString(record, ["wavBoundaryEvidenceStatus"]);
    if (evidenceStatus) audioBoundaryEvidenceStatuses.push(evidenceStatus);
    const fileBoundaryClickEvent = segmentAudioBoundaryClickEvent(record);
    if (fileBoundaryClickEvent) audioBoundaryClickEvents.push(fileBoundaryClickEvent);
    let seamGapMs = null;
    let nextReadyGapMs = null;
    let upstreamWaitMs = null;
    let queueWaitMs = null;
    let gapSource = "NO_GAP_OR_WITHIN_THRESHOLD";
    if (next) {
      const nextReadyAt = firstNumber(next, ["readyAt", "segmentPlaybackRequestedAt", "requestedAt", "ttsFirstSegmentArtifactReadyAt"]);
      const nextStartRequestedAt = firstNumber(next, ["playbackStartRequestedAt", "segmentPlaybackStartRequestedAt", "segmentPlaybackAttemptedAt", "attemptedAt"]);
      const nextStartedAt = firstNumber(next, ["startedAt", "segmentPlaybackPlayResolvedAt", "ttsFirstSegmentPlaybackStartedAt"]);
      seamGapMs = nonNegativeDeltaMs(endedAt, nextStartedAt);
      nextReadyGapMs = nonNegativeDeltaMs(endedAt, nextReadyAt);
      upstreamWaitMs = endedAt !== null && nextReadyAt !== null ? Math.max(0, nextReadyAt - endedAt) : null;
      const queueWaitStartAt = endedAt !== null && nextReadyAt !== null ? Math.max(endedAt, nextReadyAt) : nextReadyAt;
      queueWaitMs = positiveDurationMs(queueWaitStartAt, nextStartedAt);
      const nextBrowserStartLagMs = positiveDurationMs(nextStartRequestedAt, nextStartedAt) ?? positiveDurationMs(nextReadyAt, nextStartedAt);
      gapSource = classifySegmentGap({ seamGapMs, upstreamWaitMs, browserStartLagMs: nextBrowserStartLagMs });
      if (seamGapMs !== null) seamGaps.push(seamGapMs);
      if (gapSource !== "NO_GAP_OR_WITHIN_THRESHOLD") gapSources.push(gapSource);
      if (seamGapMs !== null && seamGapMs > SEGMENT_SEAM_GAP_WARN_MS) warnings.push("segment_seam_gap_warn");
      if (seamGapMs !== null && seamGapMs > SEGMENT_SEAM_GAP_SEVERE_MS) warnings.push("segment_seam_gap_severe");
      const transitionClickEvent = segmentAudioBoundaryTransitionClickEvent(record, next);
      if (transitionClickEvent) {
        audioBoundaryClickEvents.push(transitionClickEvent);
        audioBoundaryTransitionStats.push(transitionClickEvent);
        audioBoundaryWarnings.push('AUDIO_BOUNDARY_CLICK_ARTIFACT_SUSPECTED', transitionClickEvent.class);
      }
    }
    segmentStats.push({
      turnId: firstString(record, ["turnId"]),
      lane: normalizedSegmentPlaybackLane(record),
      segmentIndex: firstNumber(record, ["segmentIndex"]),
      chunkIndex: firstNumber(record, ["chunkIndex"]),
      segmentId: firstString(record, ["segmentId"]),
      audioUri: streamingSegmentAudioUri(record),
      textPreview: boundedPreview(firstString(record, ["textPreview", "ttsTextPreview", "text"])),
      readyAt,
      queuedAt,
      preloadStartAt,
      loadedMetadataAt,
      canPlayAt,
      canPlayThroughAt,
      playbackStartRequestedAt: startRequestedAt,
      playbackStartedAt: startedAt,
      playbackEndedAt: endedAt,
      durationMs: firstNumber(record, ["durationMs"]) ?? positiveDurationMs(startedAt, endedAt),
      browserStartLagMs,
      browserPlaybackEngine,
      webAudioSchedulerEnabled,
      webAudioDecodeStartAt,
      webAudioDecodeEndAt,
      webAudioDecodeMs,
      webAudioScheduledStartAt: firstNumber(record, ["webAudioScheduledStartAt"]),
      webAudioActualStartAt: firstNumber(record, ["webAudioActualStartAt"]),
      webAudioEndedAt: firstNumber(record, ["webAudioEndedAt"]),
      webAudioScheduleLeadMs,
      webAudioBoundaryRampMs: firstNumber(record, ["webAudioBoundaryRampMs"]),
      webAudioTransitionGapMs,
      webAudioTransitionOverlapMs,
      fallbackToHtmlAudioReason: webAudioFallbackReason || null,
      webAudioDecodeError: webAudioDecodeError || null,
      segmentSeamGapMs: seamGapMs,
      segmentToNextReadyGapMs: nextReadyGapMs,
      queueWaitMs,
      upstreamWaitMs,
      gapSource,
      leadingLowEnergyMs: firstNumber(record, ["leadingLowEnergyMs", "wavLeadingLowEnergyMs", "leadingLowEnergyDurationMs"]),
      trailingLowEnergyMs: firstNumber(record, ["trailingLowEnergyMs", "wavTrailingLowEnergyMs", "trailingLowEnergyDurationMs"]),
      rmsSampleRatio: firstNumber(record, ["rmsSampleRatio", "rmsRatio"]),
      peakSampleRatio: firstNumber(record, ["peakSampleRatio", "peakRatio"]),
      zeroishSampleRatio: firstNumber(record, ["zeroishSampleRatio", "zeroLikeSampleRatio"]),
      wavSampleRate: firstNumber(record, ["wavSampleRate", "sampleRate"]),
      wavBitsPerSample: firstNumber(record, ["wavBitsPerSample", "bitsPerSample"]),
      wavChannels: firstNumber(record, ["wavChannels", "channels"]),
      wavBoundaryEvidenceStatus: firstString(record, ["wavBoundaryEvidenceStatus"]) || null,
      wavArtifactSource: firstString(record, ["wavArtifactSource"]) || null,
      wavDurationMs: firstNumber(record, ["wavDurationMs"]),
      wavFrameCount: firstNumber(record, ["wavFrameCount"]),
      wavOverallPeakRatio: firstNumber(record, ["wavOverallPeakRatio"]),
      wavClippingSuspected: firstBoolean(record, ["wavClippingSuspected"]),
      wavFirstSampleRatio: firstNumber(record, ["wavFirstSampleRatio"]),
      wavLastSampleRatio: firstNumber(record, ["wavLastSampleRatio"]),
      wavFirstSampleSignedRatio: firstNumber(record, ["wavFirstSampleSignedRatio"]),
      wavLastSampleSignedRatio: firstNumber(record, ["wavLastSampleSignedRatio"]),
      wavStartEdgePeakRatio: firstNumber(record, ["wavStartEdgePeakRatio"]),
      wavEndEdgePeakRatio: firstNumber(record, ["wavEndEdgePeakRatio"]),
      wavStartPeakAbs: firstNumber(record, ["wavStartPeakAbs"]),
      wavEndPeakAbs: firstNumber(record, ["wavEndPeakAbs"]),
      wavStartRmsRatio: firstNumber(record, ["wavStartRmsRatio"]),
      wavEndRmsRatio: firstNumber(record, ["wavEndRmsRatio"]),
      wavStartMaxAdjacentDeltaRatio: firstNumber(record, ["wavStartMaxAdjacentDeltaRatio"]),
      wavEndMaxAdjacentDeltaRatio: firstNumber(record, ["wavEndMaxAdjacentDeltaRatio"]),
      wavStartNearZeroToHighJumpRatio: firstNumber(record, ["wavStartNearZeroToHighJumpRatio"]),
      wavEndNearZeroToHighJumpRatio: firstNumber(record, ["wavEndNearZeroToHighJumpRatio"]),
      wavFirstNonZeroOrAboveThresholdMs: firstNumber(record, ["wavFirstNonZeroOrAboveThresholdMs"]),
      wavTrailingBelowThresholdMs: firstNumber(record, ["wavTrailingBelowThresholdMs"]),
      wavStartBoundaryDeltaRatio: firstNumber(record, ["wavStartBoundaryDeltaRatio"]),
      wavEndBoundaryDeltaRatio: firstNumber(record, ["wavEndBoundaryDeltaRatio"]),
      wavStartBoundaryClickSuspected: firstBoolean(record, ["wavStartBoundaryClickSuspected"]),
      wavEndBoundaryClickSuspected: firstBoolean(record, ["wavEndBoundaryClickSuspected"]),
      wavSuddenAmplitudeJumpSuspected: firstBoolean(record, ["wavSuddenAmplitudeJumpSuspected"]),
      wavZeroCrossingRisk: firstBoolean(record, ["wavZeroCrossingRisk"]),
      audioBoundaryClickSuspected: firstBoolean(record, ["audioBoundaryClickSuspected"]),
      audioBoundaryClickLocation: firstString(record, ["audioBoundaryClickLocation"]) || null,
      audioBoundaryClickArtifactClass: firstString(record, ["audioBoundaryClickArtifactClass"]) || null,
      lowEnergyWarnings: lowWarnings,
    });
  }
  return {
    ordered,
    segmentStats,
    segmentSeamGapMs: medianNumber(seamGaps),
    segmentSeamGapP95Ms: percentileNearestRank(seamGaps, 0.95),
    segmentSeamGapMaxMs: seamGaps.length ? Math.max(...seamGaps) : null,
    segmentSeamGapOver150Count: seamGaps.filter((value) => value > SEGMENT_SEAM_GAP_WARN_MS).length,
    segmentSeamGapOver300Count: seamGaps.filter((value) => value > SEGMENT_SEAM_GAP_SEVERE_MS).length,
    browserStartLagMs: medianNumber(browserStartLags),
    browserStartLagP95Ms: percentileNearestRank(browserStartLags, 0.95),
    browserStartLagMaxMs: browserStartLags.length ? Math.max(...browserStartLags) : null,
    browserPlaybackEngineCounts: warningCountMap(browserPlaybackEngines),
    webAudioSchedulerEnabledCount,
    webAudioDecodeMs: medianNumber(webAudioDecodeDurations),
    webAudioDecodeP95Ms: percentileNearestRank(webAudioDecodeDurations, 0.95),
    webAudioDecodeMaxMs: webAudioDecodeDurations.length ? Math.max(...webAudioDecodeDurations) : null,
    webAudioScheduleLeadMs: medianNumber(webAudioScheduleLeads),
    webAudioScheduleLeadP95Ms: percentileNearestRank(webAudioScheduleLeads, 0.95),
    webAudioScheduleLeadMaxMs: webAudioScheduleLeads.length ? Math.max(...webAudioScheduleLeads) : null,
    webAudioTransitionGapMs: medianNumber(webAudioTransitionGaps),
    webAudioTransitionGapP95Ms: percentileNearestRank(webAudioTransitionGaps, 0.95),
    webAudioTransitionGapMaxMs: webAudioTransitionGaps.length ? Math.max(...webAudioTransitionGaps) : null,
    webAudioFallbackCount: webAudioFallbackReasons.length,
    webAudioFallbackReasonCounts: warningCountMap(webAudioFallbackReasons),
    webAudioDecodeErrorCount: webAudioDecodeErrors.length,
    segmentGapSourceCounts: warningCountMap(gapSources),
    segmentLowEnergyWarningCounts: warningCountMap(lowEnergyWarnings),
    audioBoundaryClickSuspectCount: audioBoundaryClickEvents.length,
    audioBoundaryClickSuspectSegments: audioBoundaryClickEvents.map((event) => event.segment).filter(Boolean).slice(0, 64),
    audioBoundaryClickClassCounts: warningCountMap(audioBoundaryClickEvents.map((event) => event.class).filter(Boolean)),
    audioBoundaryClickLocationCounts: warningCountMap(audioBoundaryClickEvents.map((event) => event.location).filter(Boolean)),
    audioBoundaryTransitionStats,
    audioBoundaryEvidenceStatusCounts: warningCountMap(audioBoundaryEvidenceStatuses),
    segmentGapWarnings: [...new Set([...warnings, ...gapSources, ...lowEnergyWarnings, ...audioBoundaryWarnings])],
  };
}

function collectOwnerProsodyArtifactNotesByTurnId(logEntries) {
  const byTurnId = new Map();
  for (const raw of logEntries) {
    const entry = asRecord(raw);
    const event = firstString(entry, ["event", "type"]);
    if (event !== "owner_audible_note" && event !== "owner_ux_note" && event !== "owner_voice_note") continue;
    const data = asRecord(entry.data);
    const turnId = firstString(data, ["turnId", "parentTurnId"]);
    const noteClass = firstString(data, ["noteClass", "classification", "class"]);
    const notePreview = firstString(data, ["notePreview", "note", "summary"]);
    const haystack = `${noteClass} ${notePreview}`.toLowerCase();
    if (!turnId) continue;
    if (haystack.includes("laugh") || haystack.includes("boundary") || haystack.includes("artifact") || haystack.includes("笑")) {
      byTurnId.set(turnId, true);
    }
  }
  return byTurnId;
}

function hasConfirmedEarlyPlayback(status) {
  return status === "playback_ready" || status === "playback_started" || status === "playback_ended";
}

function isFinalPrefixReconciled(turn) {
  return turn.finalTtsReconciliationDecision === "prefix_removed_from_final_tts" ||
    turn.finalTtsReconciliationDecision === "final_tts_suppressed_empty_after_prefix";
}

function compactSpeakableText(value) {
  return typeof value === "string" ? value.replace(/\s+/g, "").trim() : "";
}

function sentenceBoundaryCount(value) {
  return (typeof value === "string" ? value.match(/[。！？!?；;]/gu) : null)?.length ?? 0;
}

function textLengthClass(value) {
  const length = typeof value === "string" ? value.trim().length : 0;
  if (length <= 0) return "none";
  if (length <= 24) return "short";
  if (length <= 80) return "medium";
  return "long";
}

function hasExactRepeatedEarlyPrefix(finalText, earlyText) {
  const finalValue = compactSpeakableText(finalText);
  const earlyValue = compactSpeakableText(earlyText);
  return Boolean(finalValue && earlyValue && finalValue.startsWith(earlyValue));
}

function classifyEarlyTtsFinalDuplicateType(finalText, earlyText, assistantText) {
  const finalValue = compactSpeakableText(finalText);
  const earlyValue = compactSpeakableText(earlyText);
  const assistantValue = compactSpeakableText(assistantText);
  if (!finalValue || !earlyValue || !finalValue.startsWith(earlyValue)) return "none";
  if (finalValue === earlyValue) return "whole_turn_replay";
  if (assistantValue && assistantValue === finalValue && assistantValue.startsWith(earlyValue)) return "whole_turn_replay";
  return sentenceBoundaryCount(earlyText) >= 2 ? "multi_sentence_prefix" : "exact_prefix";
}

function durationFromFields(turn, durationKeys, startKeys, endKeys) {
  const direct = firstNumber(turn, durationKeys);
  if (direct !== null && direct >= 0) return direct;
  return positiveDurationMs(firstNumber(turn, startKeys), firstNumber(turn, endKeys));
}

function normalizeAsrErrorClass(value) {
  return value === "abort" || value === "timeout" || value === "failed" ? value : null;
}

function asrEmptyReasonFromErrorClass(errorClass) {
  if (errorClass === "timeout") return "asr_timeout_empty";
  if (errorClass === "abort") return "asr_abort_empty";
  if (errorClass === "failed") return "asr_failed_empty";
  return null;
}

function classifyAsrEmptyTurn({
  minContentSuppressed,
  minContentSuppressionReason,
  asrErrorClass,
  asrEmptyAfterFailure,
  speechWindowMs,
  asrRequestStarted,
  asrFinalAt,
  partialCount,
}) {
  if (!minContentSuppressed) return { asrEmptyTurnClass: null, emptyTurnReason: null };
  const failureReason = asrEmptyReasonFromErrorClass(asrErrorClass);
  if (failureReason && asrEmptyAfterFailure === true) {
    return {
      asrEmptyTurnClass: `asr_${asrErrorClass}_empty_turn`,
      emptyTurnReason: failureReason,
    };
  }
  if (speechWindowMs !== null && speechWindowMs >= ASR_EMPTY_SPEECH_WINDOW_WARN_MS && !asrRequestStarted && asrFinalAt === null && partialCount === 0) {
    return {
      asrEmptyTurnClass: "speech_window_without_asr_request",
      emptyTurnReason: "speech_window_without_asr_request",
    };
  }
  if ((minContentSuppressionReason || "empty") === "empty" && speechWindowMs === null) {
    return { asrEmptyTurnClass: "true_empty_turn", emptyTurnReason: "empty" };
  }
  return {
    asrEmptyTurnClass: "min_content_empty_turn",
    emptyTurnReason: minContentSuppressionReason || "empty",
  };
}

function buildAsrEmptyTurnClassCounts(turns) {
  const counts = {};
  for (const turn of turns) {
    if (typeof turn.asrEmptyTurnClass !== "string" || !turn.asrEmptyTurnClass) continue;
    counts[turn.asrEmptyTurnClass] = (counts[turn.asrEmptyTurnClass] || 0) + 1;
  }
  return counts;
}

function normalizeTurnTimeline(raw, playbackByTurnId, earlyEvidence = {}) {
  const turn = asRecord(raw);
  const turnId = typeof turn.turnId === "string" && turn.turnId ? turn.turnId : "unknown-turn";
  const playback = playbackByTurnId.get(turnId) || {};
  const playbackStartedAt = firstNumber(turn, ["playbackStartedAt", "ttsFirstSegmentPlaybackStartedAt"])
    ?? firstNumber(playback, ["startedAt", "playbackStartedAt"]);
  const audioArtifactReadyAt = firstNumber(turn, ["audioArtifactReadyAt", "serverAudioArtifactReadyAt", "ttsFirstSegmentArtifactReadyAt"]);
  const speechStartedAt = firstNumber(turn, ["speechStartedAt", "speechStartAt"]);
  const speechEndedAt = firstNumber(turn, ["speechEndedAt", "speechEndAt"]);
  const speechWindowMs = durationFromFields(turn, ["speechWindowMs"], ["speechStartedAt", "speechStartAt"], ["speechEndedAt", "speechEndAt"]);
  const asrRequestStartedAt = firstNumber(turn, ["asrRequestStartedAt"]);
  const asrRequestEndedAt = firstNumber(turn, ["asrRequestEndedAt"]);
  const asrFinalAt = firstNumber(turn, ["asrFinalReceivedAt", "asrFinalAt"]);
  const transcriptFinalAt = firstNumber(turn, ["transcriptFinalActionReceivedAt", "transcriptFinalAt", "transcriptFinalMergedAt"]);
  const llmRequestStartedAt = firstNumber(turn, ["llmRequestStartedAt"]);
  const llmFirstTokenAt = firstNumber(turn, ["llmFirstTokenAt"]);
  const llmFinalAt = firstNumber(turn, ["llmRequestEndedAt", "llmCompletedAt"]);
  const ttsRequestStartedAt = firstNumber(turn, ["ttsRequestStartedAt"]);
  const explicitEarlyTtsSegmentId = typeof turn.earlyTtsSegmentId === "string" ? turn.earlyTtsSegmentId : null;
  const derivedEarlyTtsSegmentId = earlyEvidence.downlinkEarlySegmentIdByBaseTurnId && earlyEvidence.downlinkEarlySegmentIdByBaseTurnId.get(turnId);
  const earlyTtsSegmentId = explicitEarlyTtsSegmentId || derivedEarlyTtsSegmentId || null;
  const parentSegmentRecords = asArray(earlyEvidence.segmentPlaybackByTurnId && earlyEvidence.segmentPlaybackByTurnId.get(turnId));
  const earlySegmentRecords = earlyTtsSegmentId
    ? asArray(earlyEvidence.segmentPlaybackByTurnId && earlyEvidence.segmentPlaybackByTurnId.get(earlyTtsSegmentId))
      .filter((record) => normalizedSegmentPlaybackLane(record) === "early_tts" || recordMatchesSegmentId(record, earlyTtsSegmentId))
    : [];
  const explicitContinuationFirstSegmentId = typeof turn.continuationFirstSegmentId === "string" ? turn.continuationFirstSegmentId : null;
  const continuationSegmentRecords = explicitContinuationFirstSegmentId
    ? asArray(earlyEvidence.segmentPlaybackByTurnId && earlyEvidence.segmentPlaybackByTurnId.get(explicitContinuationFirstSegmentId))
      .filter((record) => normalizedSegmentPlaybackLane(record) === "continuation_tts" || recordMatchesSegmentId(record, explicitContinuationFirstSegmentId))
    : parentSegmentRecords.filter((record) => normalizedSegmentPlaybackLane(record) === "continuation_tts");
  const continuationSegmentIds = new Set(continuationSegmentRecords
    .flatMap((record) => segmentPlaybackRecordIds(record))
    .filter((recordId) => segmentMarkerLaneFromId(recordId) === "continuation_tts" || recordId === explicitContinuationFirstSegmentId));
  const mainSegmentRecords = parentSegmentRecords.filter((record) => {
    const lane = normalizedSegmentPlaybackLane(record);
    if (lane === "early_tts" || (earlyTtsSegmentId && recordMatchesSegmentId(record, earlyTtsSegmentId))) return false;
    if (lane === "continuation_tts" || segmentPlaybackRecordIds(record).some((recordId) => continuationSegmentIds.has(recordId))) return false;
    return true;
  });
  const allTurnSegmentRecords = uniqueSegmentPlaybackRecords([
    ...parentSegmentRecords,
    ...earlySegmentRecords,
    ...continuationSegmentRecords,
  ]);
  const serverStreamingChunkCount = serverStreamingChunkCountFromTurn(turn);
  const browserStreamingChunkRecords = allTurnSegmentRecords.filter(isCosyVoice3StreamingSegmentRecord);
  const mainStreamingChunkRecords = mainSegmentRecords.filter(isCosyVoice3StreamingSegmentRecord);
  const mainStreamingTimingSummary = buildSegmentTimingSummary(mainStreamingChunkRecords);
  const browserStreamingChunkPlaybackCount = countPlayedSegmentRecords(browserStreamingChunkRecords);
  const browserSegmentPlayedTrueCount = countPlayedSegmentRecords(allTurnSegmentRecords);
  const browserSegmentPlaybackTruthStatus = classifySegmentPlaybackTruth(allTurnSegmentRecords);
  const streamingSegmentPlaybackTruthStatus = classifySegmentPlaybackTruth(browserStreamingChunkRecords);
  const streamingSegmentPlayedTrueCount = countPlayedSegmentRecords(browserStreamingChunkRecords);
  const fullArtifactPlaybackTruthStatus = classifyFullArtifactPlaybackTruth(playback);
  const streamingAudioUriDuplicateSummary = buildStreamingAudioUriDuplicateSummary(browserStreamingChunkRecords);
  const earlyTtsDownlinkDelivered = earlyTtsSegmentId
    ? Boolean(earlyEvidence.downlinkTtsChunkTurnIds && earlyEvidence.downlinkTtsChunkTurnIds.has(earlyTtsSegmentId))
    : false;
  const earlyTtsPlaybackReadyAt = firstNumber(turn, ["earlyTtsPlaybackReadyAt"])
    ?? firstRecordNumber(earlySegmentRecords, ["readyAt", "requestedAt", "segmentPlaybackRequestedAt", "ttsFirstSegmentArtifactReadyAt"]);
  const earlyTtsPlaybackStartedAt = firstRecordNumber(earlySegmentRecords, ["startedAt", "segmentPlaybackPlayResolvedAt", "ttsFirstSegmentPlaybackStartedAt"]);
  const earlyTtsPlaybackEndedAt = firstRecordNumber(earlySegmentRecords, ["endedAt", "ttsFirstSegmentPlaybackEndedAt"]);
  const mainTtsPlaybackStartedAt = firstRecordNumber(mainSegmentRecords, ["startedAt", "segmentPlaybackPlayResolvedAt", "ttsFirstSegmentPlaybackStartedAt"]);
  const continuationFirstSegmentPlaybackStartedAt = firstRecordNumber(continuationSegmentRecords, ["startedAt", "segmentPlaybackPlayResolvedAt", "ttsFirstSegmentPlaybackStartedAt"]);
  const continuationFirstSegmentPlaybackEndedAt = firstRecordNumber(continuationSegmentRecords, ["endedAt", "ttsFirstSegmentPlaybackEndedAt"]);
  const nextSegmentRecords = continuationSegmentRecords.length ? continuationSegmentRecords : mainSegmentRecords;
  const nextAudioReadyAt = firstRecordNumber(nextSegmentRecords, ["readyAt", "requestedAt", "segmentPlaybackRequestedAt", "ttsFirstSegmentArtifactReadyAt"]);
  const nextPlaybackStartedAt = continuationFirstSegmentPlaybackStartedAt ?? mainTtsPlaybackStartedAt;
  const earlyTtsPlaybackEndToContinuationFirstSegmentPlaybackStartMs = positiveDurationMs(earlyTtsPlaybackEndedAt, continuationFirstSegmentPlaybackStartedAt);
  const continuationFirstSegmentEndToMainPlaybackStartMs = positiveDurationMs(continuationFirstSegmentPlaybackEndedAt, mainTtsPlaybackStartedAt);
  const longFormNarrativeHandoffWarnings = asArray(turn.longFormNarrativeHandoffWarnings)
    .filter((value) => typeof value === "string" && value)
    .slice(0, 16);
  const earlyTtsPlaybackEndToMainPlaybackStartMs = positiveDurationMs(earlyTtsPlaybackEndedAt, continuationFirstSegmentPlaybackStartedAt ?? mainTtsPlaybackStartedAt);
  const earlyToNextAudioReadyGapMs = nonNegativeDeltaMs(earlyTtsPlaybackEndedAt, nextAudioReadyAt);
  const earlyToNextPlaybackStartGapMs = nonNegativeDeltaMs(earlyTtsPlaybackEndedAt, nextPlaybackStartedAt);
  const upstreamWaitMs = earlyTtsPlaybackEndedAt !== null && nextAudioReadyAt !== null
    ? Math.max(0, nextAudioReadyAt - earlyTtsPlaybackEndedAt)
    : null;
  const queueWaitStartAt = earlyTtsPlaybackEndedAt !== null && nextAudioReadyAt !== null
    ? Math.max(earlyTtsPlaybackEndedAt, nextAudioReadyAt)
    : nextAudioReadyAt;
  const queueWaitMs = earlyTtsPlaybackEndedAt !== null ? positiveDurationMs(queueWaitStartAt, nextPlaybackStartedAt) : null;
  const rawEarlyPlaybackTruthStatus = typeof turn.earlyTtsPlaybackTruthStatus === "string" ? turn.earlyTtsPlaybackTruthStatus : "";
  const serverEarlyTtsPlaybackTruthStatus = rawEarlyPlaybackTruthStatus || null;
  const upstreamStateFromLog = earlyEvidence.upstreamStateByTurnId && earlyEvidence.upstreamStateByTurnId.get(turnId);
  const earlyTtsPlaybackTruthUpstreamState = upstreamStateFromLog || (earlySegmentRecords.length > 0 ? "missing" : "unknown");
  const serverTruthFromStatus = rawEarlyPlaybackTruthStatus ? hasConfirmedEarlyPlayback(rawEarlyPlaybackTruthStatus) : null;
  const earlyTtsPlaybackTruthServerReceived = typeof turn.earlyTtsPlaybackTruthServerReceived === "boolean"
    ? turn.earlyTtsPlaybackTruthServerReceived
    : typeof turn.earlyTtsPlaybackTruthReceived === "boolean"
      ? turn.earlyTtsPlaybackTruthReceived
      : serverTruthFromStatus;
  const earlyTtsPlaybackTruthServerMatched = typeof turn.earlyTtsPlaybackTruthServerMatched === "boolean"
    ? turn.earlyTtsPlaybackTruthServerMatched
    : typeof turn.earlyTtsPlaybackTruthMatched === "boolean"
      ? turn.earlyTtsPlaybackTruthMatched
      : serverTruthFromStatus;
  const earlyTtsPlaybackTruthWaitResult = typeof turn.earlyTtsPlaybackTruthWaitResult === "string" ? turn.earlyTtsPlaybackTruthWaitResult : null;
  const earlyTtsServerCompleted = typeof turn.earlyTtsServerCompleted === "boolean" ? turn.earlyTtsServerCompleted : null;
  const earlyTtsChunkEmitted = typeof turn.earlyTtsChunkEmitted === "boolean" ? turn.earlyTtsChunkEmitted : null;
  const earlyTtsPlaybackTruthStatus = earlyTtsPlaybackEndedAt !== null
    ? "playback_ended"
    : earlyTtsPlaybackStartedAt !== null
      ? "playback_started"
      : rawEarlyPlaybackTruthStatus || (earlyTtsSegmentId && (earlyTtsServerCompleted === true || earlyTtsChunkEmitted === true || earlyTtsDownlinkDelivered)
        ? "playback_truth_missing"
        : null);
  const earlyTtsBrowserPlaybackObserved = hasConfirmedEarlyPlayback(earlyTtsPlaybackTruthStatus);
  const earlyTtsPlaybackTruthServerEvidenceStatus = classifyEarlyTtsPlaybackTruthServerEvidence({
    upstreamState: earlyTtsPlaybackTruthUpstreamState,
    serverReceived: earlyTtsPlaybackTruthServerReceived,
    waitResult: earlyTtsPlaybackTruthWaitResult,
    browserPlaybackObserved: earlyTtsBrowserPlaybackObserved,
  });
  const earlyTtsPlaybackTruthMissingReason = classifyEarlyTtsPlaybackTruthMissingReason({
    upstreamState: earlyTtsPlaybackTruthUpstreamState,
    serverReceived: earlyTtsPlaybackTruthServerReceived,
    serverMatched: earlyTtsPlaybackTruthServerMatched,
    waitResult: earlyTtsPlaybackTruthWaitResult,
    browserPlaybackObserved: earlyTtsBrowserPlaybackObserved,
    serverEvidenceStatus: earlyTtsPlaybackTruthServerEvidenceStatus,
  });
  const earlyTtsPlaybackTextRaw = firstRecordString(earlySegmentRecords, ["textPreview", "ttsTextPreview", "text"]);
  const mainTtsPlaybackTextRaw = firstRecordString(mainSegmentRecords, ["textPreview", "ttsTextPreview", "text"]);
  const finalTtsRequestTextRaw = firstString(turn, ["ttsRequestTextPreview", "ttsSpeechTextPreview", "actualPlaybackTextPreview", "verifiedSpeakableTextPreview", "ttsInputPreview"]) || mainTtsPlaybackTextRaw;
  const assistantTextRaw = firstString(turn, ["assistantTextPreview", "actualPlaybackTextPreview", "verifiedSpeakableTextPreview"]);
  const earlyTtsPlaybackTextPreview = boundedPreview(earlyTtsPlaybackTextRaw);
  const mainTtsPlaybackTextPreview = boundedPreview(mainTtsPlaybackTextRaw);
  const finalTtsRequestTextPreview = boundedPreview(finalTtsRequestTextRaw);
  const earlyTtsFinalDuplicateType = hasConfirmedEarlyPlayback(earlyTtsPlaybackTruthStatus) && !isFinalPrefixReconciled(turn)
    ? classifyEarlyTtsFinalDuplicateType(finalTtsRequestTextRaw, earlyTtsPlaybackTextRaw, assistantTextRaw)
    : "none";
  const earlyTtsFinalPrefixDuplicate = earlyTtsFinalDuplicateType !== "none" &&
    hasExactRepeatedEarlyPrefix(finalTtsRequestTextRaw, earlyTtsPlaybackTextRaw);
  const continuationRemainderGap = continuationFirstSegmentEndToMainPlaybackStartMs;
  const earlyTtsFinalContinuationGap = continuationRemainderGap !== null
    ? continuationRemainderGap >= EARLY_TTS_CONTINUATION_GAP_WARN_MS
    : earlyTtsPlaybackEndToMainPlaybackStartMs !== null &&
      earlyTtsPlaybackEndToMainPlaybackStartMs >= EARLY_TTS_CONTINUATION_GAP_WARN_MS;
  const continuationGapDominantCause = continuationFirstSegmentPlaybackStartedAt !== null
    ? (continuationRemainderGap !== null && continuationRemainderGap >= EARLY_TTS_CONTINUATION_GAP_WARN_MS
      ? "main_tts_artifact_generation"
      : earlyTtsPlaybackEndToContinuationFirstSegmentPlaybackStartMs !== null && earlyTtsPlaybackEndToContinuationFirstSegmentPlaybackStartMs >= EARLY_TTS_CONTINUATION_GAP_WARN_MS
        ? "continuation_tts_artifact_generation"
        : "unknown")
    : null;
  const gapSource = classifyContinuationGap({
    earlyToNextPlaybackStartGapMs,
    upstreamWaitMs,
    queueWaitMs,
    continuationRemainderGapMs: continuationRemainderGap,
    continuationGapDominantCause,
  });
  const gapWarning = earlyToNextPlaybackStartGapMs !== null && earlyToNextPlaybackStartGapMs >= EARLY_TTS_CONTINUATION_GAP_WARN_MS
    ? "early_to_next_playback_start_gap"
    : continuationRemainderGap !== null && continuationRemainderGap >= EARLY_TTS_CONTINUATION_GAP_WARN_MS
      ? "continuation_to_main_playback_start_gap"
      : null;

  const ttsRequestToFirstArtifactMs = durationFromFields(
    turn,
    ["ttsRequestToFirstArtifactMs", "ttsRequestToFirstChunkCompleteMs", "ttsRequestToFirstChunkMs"],
    ["ttsRequestStartedAt"],
    ["ttsFirstChunkCompletedAt", "ttsFirstSegmentArtifactReadyAt", "audioArtifactReadyAt"],
  );
  const ttsRequestToFinalArtifactMs = durationFromFields(
    turn,
    ["ttsRequestToFinalArtifactMs", "ttsRequestToArtifactReadyMs"],
    ["ttsRequestStartedAt"],
    ["audioArtifactReadyAt", "serverAudioArtifactReadyAt"],
  );
  const partialCount = firstNumber(turn, ["partialCount", "partialCountAtFinal"]) ?? 0;
  const minContentSuppressed = firstBoolean(turn, ["minContentSuppressed", "min_content_suppressed"]) === true;
  const minContentSuppressionReason = firstString(turn, ["minContentSuppressionReason", "min_content_reason"]) || null;
  const asrErrorClass = normalizeAsrErrorClass(firstString(turn, ["asrErrorClass", "asr_error_class"]));
  const asrRequestStarted = firstBoolean(turn, ["asrRequestStarted", "asr_request_started"]) ?? (asrRequestStartedAt !== null);
  const asrRequestCompleted = firstBoolean(turn, ["asrRequestCompleted", "asr_request_completed"]) ?? (asrRequestEndedAt !== null || firstString(turn, ["asrRequestTimingStatus"]) === "observed");
  const asrAttempted = firstBoolean(turn, ["asrAttempted", "asr_attempted"]) ?? (asrRequestStarted || asrRequestCompleted || !!asrErrorClass);
  const asrAbortDetected = firstBoolean(turn, ["asrAbortDetected", "asr_abort_detected"]) ?? (asrErrorClass === "abort" || asrErrorClass === "timeout");
  const asrTimeoutDetected = firstBoolean(turn, ["asrTimeoutDetected", "asr_timeout_detected"]) ?? (asrErrorClass === "timeout");
  const asrEmptyAfterFailure = firstBoolean(turn, ["asrEmptyAfterFailure", "asr_empty_after_failure"]) ?? Boolean(asrErrorClass && minContentSuppressed);
  const asrFailureSuppressedAsEmpty = firstBoolean(turn, ["asrFailureSuppressedAsEmpty", "asr_failure_suppressed_as_empty"]) ?? Boolean(minContentSuppressed && asrErrorClass && asrEmptyAfterFailure);
  const asrEmptyClassification = classifyAsrEmptyTurn({
    minContentSuppressed,
    minContentSuppressionReason,
    asrErrorClass,
    asrEmptyAfterFailure,
    speechWindowMs,
    asrRequestStarted,
    asrFinalAt,
    partialCount,
  });
  const artifactReadyToPlaybackStartMs = durationFromFields(
    turn,
    ["artifactReadyToPlaybackStartMs", "audioArtifactReadyToPlaybackStartMs", "ttsFirstSegmentReadyToPlaybackStartMs"],
    ["audioArtifactReadyAt", "serverAudioArtifactReadyAt", "ttsFirstSegmentArtifactReadyAt"],
    ["playbackStartedAt", "ttsFirstSegmentPlaybackStartedAt"],
  ) ?? positiveDurationMs(audioArtifactReadyAt, playbackStartedAt);
  const firstTtsArtifactReadyAt = firstNumber(turn, ["ttsFirstChunkCompletedAt", "ttsFirstSegmentArtifactReadyAt", "ttsFirstPlayableAt", "audioArtifactReadyAt", "serverAudioArtifactReadyAt"]);
  const firstStreamingPlaybackStartedAt = firstRecordNumber(browserStreamingChunkRecords, ["startedAt", "segmentPlaybackPlayResolvedAt", "ttsFirstSegmentPlaybackStartedAt"]);
  const firstPlaybackStartedAt = firstStreamingPlaybackStartedAt ?? playbackStartedAt;
  const asrFinalToLlmFirstTokenMs = positiveDurationMs(asrFinalAt, llmFirstTokenAt);
  const firstPlayableTiming = buildFirstPlayableTiming({
    segmentRecords: browserStreamingChunkRecords,
    firstTtsArtifactReadyAt,
    fullTtsArtifactReadyAt: audioArtifactReadyAt,
    asrFinalAt,
    asrFinalToLlmFirstTokenMs,
    ttsRequestToFirstArtifactMs,
  });
  const llmFirstTokenToFirstTtsArtifactReadyMs = positiveDurationMs(llmFirstTokenAt, firstTtsArtifactReadyAt);
  const firstTtsArtifactReadyToPlaybackStartMs = positiveDurationMs(firstTtsArtifactReadyAt, firstPlaybackStartedAt);
  const asrFinalToFirstPlaybackStartMs = firstPlayableTiming.asrFinalToFirstActualPlaybackStartMs ?? positiveDurationMs(asrFinalAt, firstPlaybackStartedAt);
  const fullTurnTtsArtifactDurationMs = ttsRequestToFinalArtifactMs ?? positiveDurationMs(ttsRequestStartedAt, audioArtifactReadyAt);
  const longFormMainTtsSegmentCount = mainStreamingChunkRecords.length;
  const longFormTurnDetected = longFormMainTtsSegmentCount >= LONG_FORM_MAIN_TTS_SEGMENT_COUNT_WARN;
  const longFormTtsSegmentationSeamRisk = longFormTurnDetected && fullTurnTtsArtifactDurationMs !== null && fullTurnTtsArtifactDurationMs > FULL_TURN_TTS_ARTIFACT_DURATION_WARN_MS;
  const openingChunkLatencyWarning = asrFinalToLlmFirstTokenMs !== null && asrFinalToLlmFirstTokenMs > LLM_FIRST_TOKEN_OR_OPENING_CHUNK_WARN_MS
    ? "LLM_FIRST_TOKEN_OR_OPENING_CHUNK_LATENCY"
    : ttsRequestToFirstArtifactMs !== null && ttsRequestToFirstArtifactMs > TTS_FIRST_ARTIFACT_LATENCY_WARN_MS
      ? "TTS_FIRST_ARTIFACT_LATENCY"
      : firstTtsArtifactReadyToPlaybackStartMs !== null && firstTtsArtifactReadyToPlaybackStartMs > SEGMENT_READY_TO_START_WARN_MS
        ? "BROWSER_QUEUE_SCHEDULING_GAP"
        : null;
  const ownerProsodyArtifactSuspected = earlyEvidence.ownerProsodyArtifactNotesByTurnId && earlyEvidence.ownerProsodyArtifactNotesByTurnId.get(turnId) === true;
  const segmentGapWarnings = [...mainStreamingTimingSummary.segmentGapWarnings];
  if (longFormMainTtsSegmentCount >= LONG_FORM_MAIN_TTS_SEGMENT_COUNT_WARN) segmentGapWarnings.push("long_form_main_tts_segment_count_high");
  if (ownerProsodyArtifactSuspected) segmentGapWarnings.push("COSYVOICE3_PROSODY_OR_BOUNDARY_ARTIFACT_SUSPECTED_BY_OWNER_NOTE");

  return {
    turnId,
    speechStartedAt,
    speechWindowMs,
    partialCount,
    minContentSuppressed,
    minContentSuppressionReason,
    asrEmptyTurnClass: asrEmptyClassification.asrEmptyTurnClass,
    emptyTurnReason: asrEmptyClassification.emptyTurnReason,
    asrAttempted,
    asrRequestStarted,
    asrRequestCompleted,
    asrErrorClass,
    asrAbortDetected,
    asrTimeoutDetected,
    asrEmptyAfterFailure,
    asrFailureSuppressedAsEmpty,
    utterancePreview: boundedPreview(firstString(turn, ["finalTextPreview", "asrFinalTextPreview", "firstTranscriptPartialPreview"])),
    playbackTextPreview: boundedPreview(firstString(turn, ["ttsSpeechTextPreview", "ttsRequestTextPreview", "actualPlaybackTextPreview", "verifiedSpeakableTextPreview", "ttsInputPreview"])),
    speechEndToAsrFinalMs: durationFromFields(
      turn,
      ["speechEndToAsrFinalMs", "serverSpeechEndToAsrFinalMs", "clientSpeechEndToAsrFinalMs"],
      ["speechEndedAt", "speechEndAt"],
      ["asrFinalReceivedAt", "asrFinalAt"],
    ),
    asrFinalToTranscriptFinalMs: durationFromFields(
      turn,
      ["asrFinalToTranscriptFinalMs"],
      ["asrFinalReceivedAt", "asrFinalAt"],
      ["transcriptFinalActionReceivedAt", "transcriptFinalAt", "transcriptFinalMergedAt"],
    ),
    transcriptFinalToLlmRequestMs: durationFromFields(
      turn,
      ["transcriptFinalToLlmRequestMs"],
      ["transcriptFinalActionReceivedAt", "transcriptFinalAt", "transcriptFinalMergedAt"],
      ["llmRequestStartedAt"],
    ),
    llmRequestToFirstTokenMs: durationFromFields(
      turn,
      ["llmRequestToFirstTokenMs", "llmStartToFirstTokenMs"],
      ["llmRequestStartedAt"],
      ["llmFirstTokenAt"],
    ),
    asrFinalToLlmFirstTokenMs,
    llmFirstTokenToFirstTtsArtifactReadyMs,
    firstTtsArtifactReadyToPlaybackStartMs,
    asrFinalToFirstPlaybackStartMs,
    firstStreamingSegmentReadyToQueuedMs: firstPlayableTiming.firstStreamingSegmentReadyToQueuedMs,
    firstQueuedToStartRequestedMs: firstPlayableTiming.firstQueuedToStartRequestedMs,
    firstStartRequestedToActualStartMs: firstPlayableTiming.firstStartRequestedToActualStartMs,
    firstActualPlaybackStartToPlaybackReadySentMs: firstPlayableTiming.firstActualPlaybackStartToPlaybackReadySentMs,
    firstPlaybackReadySentToConsumedMs: firstPlayableTiming.firstPlaybackReadySentToConsumedMs,
    firstStreamingSegmentReadyToActualPlaybackStartMs: firstPlayableTiming.firstStreamingSegmentReadyToActualPlaybackStartMs,
    asrFinalToFirstStreamingSegmentReadyMs: firstPlayableTiming.asrFinalToFirstStreamingSegmentReadyMs,
    asrFinalToFirstActualPlaybackStartMs: firstPlayableTiming.asrFinalToFirstActualPlaybackStartMs,
    serverFirstStreamingChunkToBrowserFirstSegmentReadyMs: firstPlayableTiming.serverFirstStreamingChunkToBrowserFirstSegmentReadyMs,
    finalArtifactReadyToBrowserFirstSegmentReadyMs: firstPlayableTiming.finalArtifactReadyToBrowserFirstSegmentReadyMs,
    browserFirstSegmentReadyToFinalArtifactReadyMs: firstPlayableTiming.browserFirstSegmentReadyToFinalArtifactReadyMs,
    firstPlayableBlocker: firstPlayableTiming.firstPlayableBlocker,
    firstPlayableWarning: firstPlayableTiming.firstPlayableWarning,
    fullTurnTtsArtifactDurationMs,
    llmRequestToFinalMs: durationFromFields(
      turn,
      ["llmRequestToFinalMs", "llmRequestDurationMs", "llmDurationMs"],
      ["llmRequestStartedAt"],
      ["llmRequestEndedAt", "llmCompletedAt"],
    ),
    llmFinalToTtsRequestMs: durationFromFields(
      turn,
      ["llmFinalToTtsRequestMs", "llmCompleteToTtsRequestStartMs"],
      ["llmRequestEndedAt", "llmCompletedAt"],
      ["ttsRequestStartedAt"],
    ),
    ttsRequestToFirstArtifactMs,
    ttsRequestToFinalArtifactMs,
    artifactReadyToPlaybackStartMs,
    speechEndToFirstMainPlaybackMs: durationFromFields(
      turn,
      ["speechEndToFirstMainPlaybackMs"],
      ["speechEndedAt", "speechEndAt"],
      ["playbackStartedAt", "ttsFirstSegmentPlaybackStartedAt"],
    ) ?? positiveDurationMs(speechEndedAt, playbackStartedAt),
    transcriptFinalToFirstMainPlaybackMs: durationFromFields(
      turn,
      ["transcriptFinalToFirstMainPlaybackMs"],
      ["transcriptFinalActionReceivedAt", "transcriptFinalAt", "transcriptFinalMergedAt"],
      ["playbackStartedAt", "ttsFirstSegmentPlaybackStartedAt"],
    ) ?? positiveDurationMs(transcriptFinalAt, playbackStartedAt),
    firstSpeakableChunkDetectedAt: firstNumber(turn, ["firstSpeakableChunkDetectedAt"]),
    earlyTtsRequestedAt: firstNumber(turn, ["earlyTtsRequestedAt", "earlyTtsRequestStartedAt"]),
    earlyTtsBeforeFinalPayload: typeof turn.earlyTtsBeforeFinalPayload === "boolean" ? turn.earlyTtsBeforeFinalPayload : null,
    earlyTtsSegmentId,
    earlyTtsServerCompleted,
    earlyTtsChunkEmitted,
    earlyTtsDownlinkDelivered,
    earlyTtsBrowserPlaybackRecordCount: earlySegmentRecords.length,
    earlyTtsPlaybackTruthStatus,
    serverEarlyTtsPlaybackTruthStatus,
    earlyTtsPlaybackTruthReceived: typeof turn.earlyTtsPlaybackTruthReceived === "boolean" ? turn.earlyTtsPlaybackTruthReceived : null,
    earlyTtsPlaybackTruthMatched: typeof turn.earlyTtsPlaybackTruthMatched === "boolean" ? turn.earlyTtsPlaybackTruthMatched : null,
    earlyTtsPlaybackTruthUpstreamState,
    earlyTtsPlaybackTruthUpstreamEmitted: earlyTtsPlaybackTruthUpstreamState === "sent",
    earlyTtsPlaybackTruthServerReceived,
    earlyTtsPlaybackTruthServerMatched,
    earlyTtsPlaybackTruthServerEvidenceStatus,
    earlyTtsPlaybackTruthMissingReason,
    earlyTtsPlaybackTruthKey: typeof turn.earlyTtsPlaybackTruthKey === "string" ? turn.earlyTtsPlaybackTruthKey : null,
    earlyTtsPlaybackTruthWaitMs: firstNumber(turn, ["earlyTtsPlaybackTruthWaitMs"]),
    earlyTtsPlaybackTruthWaitResult,
    earlyTtsPlaybackReadyAt,
    earlyTtsPlaybackStartedAt,
    earlyTtsPlaybackEndedAt,
    earlyTtsPlaybackTextPreview,
    earlyTtsPlaybackTextCharLength: earlyTtsPlaybackTextRaw.length || null,
    earlyTtsPlaybackTextLengthClass: textLengthClass(earlyTtsPlaybackTextRaw),
    mainTtsPlaybackStartedAt,
    mainTtsPlaybackTextPreview,
    finalTtsRequestTextPreview,
    finalMainTtsRequestTextCharLength: finalTtsRequestTextRaw.length || null,
    finalMainTtsRequestTextLengthClass: textLengthClass(finalTtsRequestTextRaw),
    providerMode: firstString(turn, ["providerMode", "ttsProviderMode"]) || null,
    ttsProviderMode: firstString(turn, ["ttsProviderMode", "providerMode"]) || null,
    cosyVoice3StreamingVerticalSliceEnabled: firstBoolean(turn, ["cosyVoice3StreamingVerticalSliceEnabled"]) === true,
    cosyVoice3StreamingUrlConfigured: firstBoolean(turn, ["cosyVoice3StreamingUrlConfigured"]) === true,
    ttsFirstByteAt: firstNumber(turn, ["ttsFirstByteAt"]),
    ttsFirstChunkAt: firstNumber(turn, ["ttsFirstChunkAt"]),
    ttsFirstPlayableAt: firstNumber(turn, ["ttsFirstPlayableAt"]),
    streamResponseCompletedAt: firstNumber(turn, ["streamResponseCompletedAt"]),
    ttsRequestToFirstByteMs: durationFromFields(turn, ["ttsRequestToFirstByteMs"], ["ttsRequestStartedAt"], ["ttsFirstByteAt"]),
    ttsRequestToFirstPlayableMs: durationFromFields(turn, ["ttsRequestToFirstPlayableMs"], ["ttsRequestStartedAt"], ["ttsFirstPlayableAt"]),
    firstPlayableBeforeFullResponse: serverStreamingChunkCount > 0
      ? browserStreamingChunkPlaybackCount > 0 && firstBoolean(turn, ["firstPlayableBeforeFullResponse"]) === true
      : firstBoolean(turn, ["firstPlayableBeforeFullResponse"]),
    chunkFormatClass: firstString(turn, ["chunkFormatClass"]) || null,
    chunkSizeClasses: asArray(turn.chunkSizeClasses).filter((value) => typeof value === "string").slice(0, 16),
    playbackUnderrunCount: firstNumber(turn, ["playbackUnderrunCount"]),
    segmentQueueGapMs: firstNumber(turn, ["segmentQueueGapMs"]),
    artifactRouteUsed: firstBoolean(turn, ["artifactRouteUsed"]),
    cosyVoice3StreamingFallbackUsed: firstBoolean(turn, ["cosyVoice3StreamingFallbackUsed"]) === true,
    cosyVoice3StreamingFallbackReason: firstString(turn, ["cosyVoice3StreamingFallbackReason"]) || null,
    cosyVoice3StreamingErrorClass: firstString(turn, ["cosyVoice3StreamingErrorClass"]) || null,
    streamingFallbackUsed: firstBoolean(turn, ["streamingFallbackUsed"]) === true,
    fullArtifactPlaybackTruthStatus,
    browserSegmentPlaybackTruthStatus,
    browserSegmentPlayedTrueCount,
    serverStreamingChunkCount,
    browserStreamingChunkPlaybackCount,
    browserStreamingChunkRecordCount: browserStreamingChunkRecords.length,
    streamingSegmentPlayedTrueCount,
    streamingSegmentPlaybackTruthStatus,
    uniqueStreamingAudioUriCount: streamingAudioUriDuplicateSummary.uniqueStreamingAudioUriCount,
    duplicatedStreamingAudioUriGroupCount: streamingAudioUriDuplicateSummary.duplicatedStreamingAudioUriGroupCount,
    duplicatedStreamingAudioUriPlayedRecordCount: streamingAudioUriDuplicateSummary.duplicatedStreamingAudioUriPlayedRecordCount,
    duplicateStreamingAudioUriPlayed: streamingAudioUriDuplicateSummary.duplicateStreamingAudioUriPlayed,
    cosyVoice3StreamingLaneReplayOverlapCount: streamingAudioUriDuplicateSummary.cosyVoice3StreamingLaneReplayOverlapCount,
    segmentPlaybackRecordCount: allTurnSegmentRecords.length,
    longFormTurnDetected,
    longFormNarrativeHandoffEvalEnabled: firstBoolean(turn, ["longFormNarrativeHandoffEvalEnabled"]) === true,
    longFormNarrativeHandoffPolicyStatus: firstString(turn, ["longFormNarrativeHandoffPolicyStatus"]) || null,
    longFormNarrativeHandoffMode: firstString(turn, ["longFormNarrativeHandoffMode"]) || null,
    longFormNarrativeHandoffPolicyVersion: firstString(turn, ["longFormNarrativeHandoffPolicyVersion"]) || null,
    storyConversationalHandoffPresent: firstBoolean(turn, ["storyConversationalHandoffPresent"]),
    longFormRelationalReentryPresent: firstBoolean(turn, ["longFormRelationalReentryPresent"]),
    endingReturnsToUser: firstBoolean(turn, ["endingReturnsToUser"]),
    genericAssistantEndingDetected: firstBoolean(turn, ["genericAssistantEndingDetected"]),
    articleLikeStructureDetected: firstBoolean(turn, ["articleLikeStructureDetected"]),
    taskCompletionEndingDetected: firstBoolean(turn, ["taskCompletionEndingDetected"]),
    ownerUxFeelsLikeReadingRisk: firstBoolean(turn, ["ownerUxFeelsLikeReadingRisk"]),
    ownerUxFeelsConversationalSignal: firstBoolean(turn, ["ownerUxFeelsConversationalSignal"]),
    maxContinuousMonologueSentenceCount: firstNumber(turn, ["maxContinuousMonologueSentenceCount"]),
    speakableSentenceLengthP95: firstNumber(turn, ["speakableSentenceLengthP95"]),
    longFormNarrativeHandoffWarnings,
    longFormNarrativeHandoffShapingEnabled: firstBoolean(turn, ["longFormNarrativeHandoffShapingEnabled"]) === true,
    longFormNarrativeHandoffShapingCandidatePresent: firstBoolean(turn, ["longFormNarrativeHandoffShapingCandidatePresent"]) === true,
    longFormNarrativeHandoffShapingMode: firstString(turn, ["longFormNarrativeHandoffShapingMode"]) || null,
    longFormNarrativeHandoffShapingReason: firstString(turn, ["longFormNarrativeHandoffShapingReason"]) || null,
    longFormNarrativeHandoffOriginalTextHash: firstString(turn, ["longFormNarrativeHandoffOriginalTextHash"]) || null,
    longFormNarrativeHandoffProposedEndingKind: firstString(turn, ["longFormNarrativeHandoffProposedEndingKind"]) || null,
    longFormNarrativeHandoffProposedAction: firstString(turn, ["longFormNarrativeHandoffProposedAction"]) || null,
    longFormNarrativeHandoffCandidateTone: firstString(turn, ["longFormNarrativeHandoffCandidateTone"]) || null,
    longFormNarrativeHandoffCandidateRisk: firstString(turn, ["longFormNarrativeHandoffCandidateRisk"]) || null,
    longFormNarrativeHandoffWouldRewrite: firstBoolean(turn, ["longFormNarrativeHandoffWouldRewrite"]) === true,
    longFormNarrativeHandoffRewriteApplied: firstBoolean(turn, ["longFormNarrativeHandoffRewriteApplied"]) === true,
    longFormNarrativeDebugReviewEnabled: firstBoolean(turn, ["longFormNarrativeDebugReviewEnabled"]) === true,
    longFormNarrativeDebugReviewCandidatePresent: firstBoolean(turn, ["longFormNarrativeDebugReviewCandidatePresent"]) === true,
    longFormNarrativeDebugReviewPreviewOnly: firstBoolean(turn, ["longFormNarrativeDebugReviewPreviewOnly"]) === true,
    longFormNarrativeDebugReviewSource: firstString(turn, ["longFormNarrativeDebugReviewSource"]) || null,
    longFormNarrativeDebugReviewOriginalHash: firstString(turn, ["longFormNarrativeDebugReviewOriginalHash"]) || null,
    longFormNarrativeDebugReviewCandidateHash: firstString(turn, ["longFormNarrativeDebugReviewCandidateHash"]) || null,
    longFormNarrativeDebugReviewCandidateTextPreview: firstString(turn, ["longFormNarrativeDebugReviewCandidateTextPreview"]) || null,
    longFormNarrativeDebugReviewReason: firstString(turn, ["longFormNarrativeDebugReviewReason"]) || null,
    longFormNarrativeDebugReviewAntiRepetitionRisk: firstString(turn, ["longFormNarrativeDebugReviewAntiRepetitionRisk"]) || null,
    longFormNarrativeDebugReviewGuardBlocked: firstBoolean(turn, ["longFormNarrativeDebugReviewGuardBlocked"]) === true,
    longFormNarrativeDebugReviewBlockedReason: firstString(turn, ["longFormNarrativeDebugReviewBlockedReason"]) || null,
    longFormNarrativeDebugReviewOwnerDecision: firstString(turn, ["longFormNarrativeDebugReviewOwnerDecision"]) || null,
    longFormNarrativeDebugReviewWouldApply: firstBoolean(turn, ["longFormNarrativeDebugReviewWouldApply"]) === true,
    longFormNarrativeDebugReviewApplied: firstBoolean(turn, ["longFormNarrativeDebugReviewApplied"]) === true,
    longFormNarrativeDebugReviewRewriteApplied: firstBoolean(turn, ["longFormNarrativeDebugReviewRewriteApplied"]) === true,
    longFormNarrativeDebugReviewRewriteApplyEnabled: firstBoolean(turn, ["longFormNarrativeDebugReviewRewriteApplyEnabled"]) === true,
    longFormNarrativeDebugReviewSpeakableRewriteEnabled: firstBoolean(turn, ["longFormNarrativeDebugReviewSpeakableRewriteEnabled"]) === true,
    longFormNarrativeDebugReviewTtsRewriteEnabled: firstBoolean(turn, ["longFormNarrativeDebugReviewTtsRewriteEnabled"]) === true,
    longFormMainTtsSegmentCount,
    longFormTtsSegmentationSeamRisk,
    openingChunkLatencyWarning,
    streamingSegmentStats: mainStreamingTimingSummary.segmentStats,
    segmentSeamGapMs: mainStreamingTimingSummary.segmentSeamGapMs,
    segmentSeamGapP95Ms: mainStreamingTimingSummary.segmentSeamGapP95Ms,
    segmentSeamGapMaxMs: mainStreamingTimingSummary.segmentSeamGapMaxMs,
    segmentSeamGapOver150Count: mainStreamingTimingSummary.segmentSeamGapOver150Count,
    segmentSeamGapOver300Count: mainStreamingTimingSummary.segmentSeamGapOver300Count,
    browserStartLagMs: mainStreamingTimingSummary.browserStartLagMs,
    browserStartLagP95Ms: mainStreamingTimingSummary.browserStartLagP95Ms,
    browserStartLagMaxMs: mainStreamingTimingSummary.browserStartLagMaxMs,
    browserPlaybackEngineCounts: mainStreamingTimingSummary.browserPlaybackEngineCounts,
    webAudioSchedulerEnabledCount: mainStreamingTimingSummary.webAudioSchedulerEnabledCount,
    webAudioDecodeMs: mainStreamingTimingSummary.webAudioDecodeMs,
    webAudioDecodeP95Ms: mainStreamingTimingSummary.webAudioDecodeP95Ms,
    webAudioDecodeMaxMs: mainStreamingTimingSummary.webAudioDecodeMaxMs,
    webAudioScheduleLeadMs: mainStreamingTimingSummary.webAudioScheduleLeadMs,
    webAudioScheduleLeadP95Ms: mainStreamingTimingSummary.webAudioScheduleLeadP95Ms,
    webAudioScheduleLeadMaxMs: mainStreamingTimingSummary.webAudioScheduleLeadMaxMs,
    webAudioTransitionGapMs: mainStreamingTimingSummary.webAudioTransitionGapMs,
    webAudioTransitionGapP95Ms: mainStreamingTimingSummary.webAudioTransitionGapP95Ms,
    webAudioTransitionGapMaxMs: mainStreamingTimingSummary.webAudioTransitionGapMaxMs,
    webAudioFallbackCount: mainStreamingTimingSummary.webAudioFallbackCount,
    webAudioFallbackReasonCounts: mainStreamingTimingSummary.webAudioFallbackReasonCounts,
    webAudioDecodeErrorCount: mainStreamingTimingSummary.webAudioDecodeErrorCount,
    segmentGapSourceCounts: mainStreamingTimingSummary.segmentGapSourceCounts,
    segmentLowEnergyWarningCounts: mainStreamingTimingSummary.segmentLowEnergyWarningCounts,
    audioBoundaryClickSuspectCount: mainStreamingTimingSummary.audioBoundaryClickSuspectCount,
    audioBoundaryClickSuspectSegments: mainStreamingTimingSummary.audioBoundaryClickSuspectSegments,
    audioBoundaryClickClassCounts: mainStreamingTimingSummary.audioBoundaryClickClassCounts,
    audioBoundaryClickLocationCounts: mainStreamingTimingSummary.audioBoundaryClickLocationCounts,
    audioBoundaryTransitionStats: mainStreamingTimingSummary.audioBoundaryTransitionStats,
    audioBoundaryEvidenceStatusCounts: mainStreamingTimingSummary.audioBoundaryEvidenceStatusCounts,
    segmentGapWarnings: [...new Set(segmentGapWarnings)],
    cosyVoice3ProsodyOrBoundaryArtifactSuspectedByOwnerNote: ownerProsodyArtifactSuspected === true,
    earlyTtsFinalDuplicateType,
    earlyTtsFinalPrefixDuplicate,
    earlyTtsPlaybackEndToMainPlaybackStartMs,
    continuationFirstSegmentRequested: typeof turn.continuationFirstSegmentRequested === "boolean" ? turn.continuationFirstSegmentRequested : continuationSegmentRecords.length > 0,
    continuationFirstSegmentId: explicitContinuationFirstSegmentId,
    continuationFirstSegmentPlaybackStarted: continuationFirstSegmentPlaybackStartedAt !== null,
    earlyTtsPlaybackEndToContinuationFirstSegmentPlaybackStartMs,
    continuationFirstSegmentEndToMainPlaybackStartMs,
    earlyToNextAudioReadyGapMs,
    earlyToNextPlaybackStartGapMs,
    queueWaitMs,
    upstreamWaitMs,
    gapSource,
    gapWarning,
    continuationGapDominantCause,
    continuationGapReductionDecision: typeof turn.continuationGapReductionDecision === "string" ? turn.continuationGapReductionDecision : null,
    continuationGapReductionReason: typeof turn.continuationGapReductionReason === "string" ? turn.continuationGapReductionReason : null,
    continuationMainRemainderSkippedOrNoop: typeof turn.continuationMainRemainderSkippedOrNoop === "boolean" ? turn.continuationMainRemainderSkippedOrNoop : null,
    earlyTtsFinalContinuationGap,
    finalTtsReconciliationDecision: typeof turn.finalTtsReconciliationDecision === "string" ? turn.finalTtsReconciliationDecision : null,
    finalTtsReconciliationReason: typeof turn.finalTtsReconciliationReason === "string" ? turn.finalTtsReconciliationReason : null,
    finalTtsPrefixRemovalAllowed: typeof turn.finalTtsPrefixRemovalAllowed === "boolean" ? turn.finalTtsPrefixRemovalAllowed : null,
    finalTtsPrefixRemovalApplied: typeof turn.finalTtsPrefixRemovalApplied === "boolean" ? turn.finalTtsPrefixRemovalApplied : null,
    finalTtsPrefixRemovalReason: typeof turn.finalTtsPrefixRemovalReason === "string" ? turn.finalTtsPrefixRemovalReason : null,
    finalTtsPrefixDuplicateRisk: typeof turn.finalTtsPrefixDuplicateRisk === "boolean" ? turn.finalTtsPrefixDuplicateRisk : null,
    dominantBottleneck: "insufficient_data",
    _timingAnchors: {
      asrFinalAt,
      transcriptFinalAt,
      llmRequestStartedAt,
      llmFinalAt,
      ttsRequestStartedAt,
      audioArtifactReadyAt,
      playbackStartedAt,
    },
  };
}

function classifyTurnBottleneck(turn) {
  const candidates = [
    ["endpointing_or_asr", turn.speechEndToAsrFinalMs],
    ["post_asr_handoff_or_grace", Math.max(turn.asrFinalToTranscriptFinalMs ?? -1, turn.transcriptFinalToLlmRequestMs ?? -1)],
    ["llm_first_token", turn.llmRequestToFirstTokenMs],
    ["full_llm_final_wait", turn.llmRequestToFinalMs],
    ["tts_artifact_generation", Math.max(turn.ttsRequestToFirstArtifactMs ?? -1, turn.ttsRequestToFinalArtifactMs ?? -1)],
    ["browser_playback_startup", turn.artifactReadyToPlaybackStartMs],
  ]
    .map(([bucket, value]) => ({ bucket, value: toFiniteNumber(value) }))
    .filter((entry) => entry.value !== null && entry.value >= 0);

  if (!candidates.length) return "insufficient_data";
  candidates.sort((a, b) => b.value - a.value);
  return candidates[0].bucket;
}

function classifyOverall(turns, incomplete) {
  if (incomplete) return "export_missing_or_incomplete";
  const buckets = turns.map((turn) => turn.dominantBottleneck).filter((bucket) => bucket && bucket !== "insufficient_data");
  if (!buckets.length) return "insufficient_data";
  const counts = new Map();
  for (const bucket of buckets) counts.set(bucket, (counts.get(bucket) || 0) + 1);
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (ranked.length === 1 || ranked[0][1] > ranked[1][1]) return ranked[0][0];
  return "mixed";
}

function percentileNearestRank(values, q) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.max(0, Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1));
  return sorted[index];
}

function aggregateField(turns, field) {
  const values = turns.map((turn) => toFiniteNumber(turn[field])).filter((value) => value !== null && value >= 0);
  if (!values.length) return { count: 0, min: null, p50: null, p90: null, max: null };
  const sorted = [...values].sort((a, b) => a - b);
  return {
    count: sorted.length,
    min: sorted[0],
    p50: percentileNearestRank(sorted, 0.5),
    p90: sorted.length >= 3 ? percentileNearestRank(sorted, 0.9) : null,
    max: sorted[sorted.length - 1],
  };
}

function buildAggregate(turns) {
  const aggregate = {};
  for (const field of AGGREGATE_FIELDS) {
    aggregate[field] = aggregateField(turns, field);
  }
  return aggregate;
}

function scanTextValue(value, turnId, fieldName, matchesByKey) {
  if (typeof value !== "string" || !value) return;
  for (const [markerClass, markers] of Object.entries(FORBIDDEN_MARKER_CLASSES)) {
    for (const marker of markers) {
      if (!value.includes(marker)) continue;
      const key = `${markerClass}\u0000${turnId}\u0000${fieldName}`;
      const existing = matchesByKey.get(key) || { markerClass, turnId, fieldName, count: 0 };
      existing.count += 1;
      matchesByKey.set(key, existing);
    }
  }
}

function scanForbiddenMarkers(rawTimelines, normalizedTurns) {
  const matchesByKey = new Map();
  for (let index = 0; index < rawTimelines.length; index += 1) {
    const raw = asRecord(rawTimelines[index]);
    const normalized = normalizedTurns[index] || {};
    const turnId = normalized.turnId || (typeof raw.turnId === "string" ? raw.turnId : "unknown-turn");
    for (const [fieldName, value] of Object.entries(raw)) {
      if (!SAFE_TEXT_FIELDS.has(fieldName)) continue;
      if (Array.isArray(value)) {
        value.slice(0, 8).forEach((entry) => scanTextValue(String(entry), turnId, fieldName, matchesByKey));
      } else {
        scanTextValue(value, turnId, fieldName, matchesByKey);
      }
    }
  }

  const matches = [...matchesByKey.values()].sort((a, b) => (
    a.markerClass.localeCompare(b.markerClass) || a.turnId.localeCompare(b.turnId) || a.fieldName.localeCompare(b.fieldName)
  ));
  const countsByClass = {};
  for (const match of matches) countsByClass[match.markerClass] = (countsByClass[match.markerClass] || 0) + match.count;
  return { matches, countsByClass };
}

function countBoundedTimelineValues(rawTimelines, fieldName, allowedValues) {
  const allowed = new Set(allowedValues);
  const counts = {};
  for (const turn of rawTimelines) {
    const value = asRecord(turn)[fieldName];
    if (typeof value !== "string" || !allowed.has(value)) continue;
    counts[value] = (counts[value] || 0) + 1;
  }
  return counts;
}

function stripPrivateInternals(turn) {
  const out = { ...turn };
  delete out._timingAnchors;
  return out;
}

function ensureOutputRoot(path) {
  const resolved = resolve(path || DEFAULT_OUTPUT_ROOT);
  if (!resolved.startsWith("/tmp/joi-")) {
    throw new Error("analysis output root must be under /tmp/joi-*");
  }
  return resolved;
}

async function maybeWriteAnalysisJson(analysis, options) {
  if (options.writeJson === false) return null;
  const outputRoot = ensureOutputRoot(options.outputRoot || DEFAULT_OUTPUT_ROOT);
  const timestamp = options.timestamp || safeTimestamp();
  const outputDir = join(outputRoot, timestamp);
  await mkdir(outputDir, { recursive: true });
  const outputPath = join(outputDir, "analysis.json");
  await writeFile(outputPath, JSON.stringify({ ...analysis, analysisJsonPath: outputPath }, null, 2) + "\n", "utf8");
  return outputPath;
}

export async function analyzeOwnerVoiceLatencyExport(inputExportPath, options = {}) {
  const loaded = await loadOwnerVoiceLatencyExport(inputExportPath);
  const playbackRecords = playbackRecordsFrom(loaded.payloads);
  const rawSegmentPlaybackRecords = segmentPlaybackRecordsFrom(loaded.payloads);
  const segmentPlaybackRecords = await enrichSegmentPlaybackRecordsWithWavBoundaryAnalysis(loaded.exportDir, rawSegmentPlaybackRecords);
  const logEntries = logEntriesFrom(loaded.payloads);
  const playbackByTurnId = mapPlaybackRecords(playbackRecords);
  const segmentPlaybackByTurnId = mapRecordsByTurnId(segmentPlaybackRecords);
  const downlinkTtsChunkTurnIds = collectDownlinkTtsChunkTurnIds(downlinkEntriesFrom(loaded.payloads));
  const downlinkEarlySegmentIdByBaseTurnId = mapEarlySegmentIdsByBaseTurnId(downlinkTtsChunkTurnIds);
  const upstreamStateByTurnId = collectEarlyTtsPlaybackTruthUpstreamStateByTurnId(logEntries);
  const ownerProsodyArtifactNotesByTurnId = collectOwnerProsodyArtifactNotesByTurnId(logEntries);
  const rawTimelines = turnTimelinesFrom(loaded.payloads);
  const normalizedTurns = rawTimelines.map((turn) => normalizeTurnTimeline(turn, playbackByTurnId, {
    segmentPlaybackByTurnId,
    downlinkTtsChunkTurnIds,
    downlinkEarlySegmentIdByBaseTurnId,
    upstreamStateByTurnId,
    ownerProsodyArtifactNotesByTurnId,
  }));
  for (const turn of normalizedTurns) {
    turn.dominantBottleneck = classifyTurnBottleneck(turn);
  }
  const turns = normalizedTurns.map(stripPrivateInternals);
  const missingKinds = REQUIRED_EXPORT_KINDS.filter((kind) => !loaded.payloads[kind]);
  const incomplete = missingKinds.length > 0;
  const forbiddenMarkerScan = scanForbiddenMarkers(rawTimelines, turns);
  const parentheticalAsideClassCounts = countBoundedTimelineValues(rawTimelines, "parentheticalAsideClass", PARENTHETICAL_ASIDE_CLASSES);
  const speakableRenderingClassCounts = countBoundedTimelineValues(rawTimelines, "speakableRenderingClass", PARENTHETICAL_RENDERING_CLASSES);
  const asrEmptyTurnClassCounts = buildAsrEmptyTurnClassCounts(turns);
  const longFormNarrativeHandoffWarnings = turns.flatMap((turn) => asArray(turn.longFormNarrativeHandoffWarnings)
    .filter((value) => typeof value === "string" && value));
  const longFormNarrativeHandoffShapingActions = turns
    .filter((turn) => turn.longFormNarrativeHandoffShapingCandidatePresent === true)
    .map((turn) => turn.longFormNarrativeHandoffProposedAction)
    .filter((value) => typeof value === "string" && value && value !== "none" && value !== "preserve_as_is");
  const longFormNarrativeDebugReviewOwnerDecisions = turns
    .map((turn) => turn.longFormNarrativeDebugReviewOwnerDecision)
    .filter((value) => typeof value === "string" && value);
  const warnings = new Set(loaded.warnings);
  for (const warning of longFormNarrativeHandoffWarnings) warnings.add(warning);
  if (turns.some((turn) => turn.longFormNarrativeHandoffPolicyStatus === "warning") || longFormNarrativeHandoffWarnings.length > 0) {
    warnings.add("long_form_narrative_handoff_warning");
  }
  if (turns.some((turn) => turn.longFormNarrativeHandoffShapingCandidatePresent === true)) {
    warnings.add("long_form_narrative_handoff_shaping_candidate");
  }
  if (turns.some((turn) => turn.longFormNarrativeDebugReviewCandidatePresent === true)) {
    warnings.add("long_form_narrative_debug_review_candidate");
  }
  if (turns.some((turn) => turn.longFormNarrativeDebugReviewGuardBlocked === true)) {
    warnings.add("long_form_narrative_debug_review_guard_blocked");
  }
  if (turns.some((turn) =>
    turn.longFormNarrativeDebugReviewGuardBlocked === true &&
    turn.longFormNarrativeDebugReviewAntiRepetitionRisk === "high"
  )) {
    warnings.add("long_form_narrative_debug_review_anti_repetition_high_risk_blocked");
  }
  const earlyTtsPlaybackTruthMissing = turns.some((turn) =>
    turn.earlyTtsSegmentId &&
    (turn.earlyTtsServerCompleted === true || turn.earlyTtsChunkEmitted === true || turn.earlyTtsDownlinkDelivered === true) &&
    turn.earlyTtsBrowserPlaybackRecordCount === 0 &&
    turn.earlyTtsPlaybackTruthStatus === "playback_truth_missing"
  );
  if (
    earlyTtsPlaybackTruthMissing &&
    hasFrontendStreamingRequested(rawTimelines) &&
    !hasBackendStreamingGateEnabled(rawTimelines) &&
    segmentPlaybackRecords.length === 0 &&
    hasStreamingSegmentHead404(logEntries)
  ) {
    warnings.add("early_tts_backend_streaming_gate_missing");
  }
  for (const turn of turns) {
    if (
      turn.earlyTtsSegmentId &&
      (turn.earlyTtsServerCompleted === true || turn.earlyTtsChunkEmitted === true || turn.earlyTtsDownlinkDelivered === true) &&
      turn.earlyTtsBrowserPlaybackRecordCount === 0 &&
      turn.earlyTtsPlaybackTruthStatus === "playback_truth_missing"
    ) {
      warnings.add("early_tts_playback_truth_missing");
    }
    if (turn.earlyTtsFinalContinuationGap === true) {
      warnings.add("early_tts_final_continuation_gap");
    }
    if (turn.ttsProviderMode === "cosyvoice3_http_chunked_wav" || turn.providerMode === "cosyvoice3_http_chunked_wav") {
      if (turn.ttsFirstChunkAt === null) warnings.add("cosyvoice3_streaming_first_chunk_missing");
      if (turn.cosyVoice3StreamingFallbackUsed === true || turn.streamingFallbackUsed === true) {
        warnings.add("cosyvoice3_streaming_fallback_to_artifact");
      }
      if (turn.chunkFormatClass !== "wav_complete_per_chunk") {
        warnings.add("cosyvoice3_streaming_chunk_format_unknown");
      }
      if (turn.serverStreamingChunkCount > 0 && turn.browserStreamingChunkPlaybackCount === 0) {
        warnings.add("cosyvoice3_streaming_server_chunks_without_browser_playback");
      }
      if (turn.segmentPlaybackRecordCount === 0 || turn.browserStreamingChunkPlaybackCount === 0) {
        warnings.add("cosyvoice3_streaming_playback_truth_missing");
        warnings.add("streaming_segment_playback_truth_missing");
      }
    }
    if (turn.duplicatedStreamingAudioUriGroupCount > 0 && turn.duplicateStreamingAudioUriPlayed === true) {
      warnings.add("cosyvoice3_streaming_duplicate_audio_uri_played");
    }
    if (turn.cosyVoice3StreamingLaneReplayOverlapCount > 0) {
      warnings.add("cosyvoice3_streaming_lane_replay_overlap");
    }
    if (turn.earlyTtsPlaybackTruthServerEvidenceStatus === "not_received_timeout") {
      warnings.add("early_tts_playback_truth_not_received_by_server");
    }
    if (turn.earlyTtsPlaybackTruthMissingReason === "transport_missing") {
      warnings.add("early_tts_playback_truth_transport_missing");
    }
    if (turn.earlyTtsPlaybackTruthServerEvidenceStatus === "missing_or_ambiguous") {
      warnings.add("early_tts_playback_truth_server_evidence_missing");
    }
    if (turn.earlyTtsPlaybackTruthServerReceived === true && turn.earlyTtsPlaybackTruthServerMatched === false) {
      warnings.add("early_tts_playback_truth_key_mismatch");
    }
    if (turn.asrEmptyTurnClass === "asr_abort_empty_turn") warnings.add("asr_abort_empty_turn");
    if (turn.asrEmptyTurnClass === "asr_timeout_empty_turn") warnings.add("asr_timeout_empty_turn");
    if (turn.asrEmptyTurnClass === "asr_failed_empty_turn") warnings.add("asr_failed_empty_turn");
    if (turn.asrEmptyTurnClass === "speech_window_without_asr_request") warnings.add("asr_speech_window_without_asr_request");
    if (turn.asrFailureSuppressedAsEmpty === true) warnings.add("asr_failure_suppressed_as_empty");
    if (turn.longFormTtsSegmentationSeamRisk === true) warnings.add("long_form_tts_segmentation_seam_risk");
    if (turn.openingChunkLatencyWarning) warnings.add(turn.openingChunkLatencyWarning);
    if (turn.firstPlayableWarning) warnings.add(turn.firstPlayableWarning);
    for (const warning of asArray(turn.segmentGapWarnings)) {
      if (warning === "segment_seam_gap_warn" || warning === "segment_seam_gap_severe" || /^[A-Z0-9_]+$/u.test(warning)) warnings.add(warning);
    }
    if (turn.earlyTtsFinalPrefixDuplicate === true) {
      warnings.add("early_tts_final_prefix_duplicate");
      if (turn.earlyTtsFinalDuplicateType === "multi_sentence_prefix") {
        warnings.add("early_tts_final_multi_sentence_duplicate");
      }
      if (turn.earlyTtsFinalDuplicateType === "whole_turn_replay") {
        warnings.add("early_tts_final_whole_turn_replay");
      }
      if (!hasConfirmedEarlyPlayback(turn.serverEarlyTtsPlaybackTruthStatus)) {
        warnings.add("early_tts_playback_truth_not_consumed_by_server");
      }
      if (turn.earlyTtsPlaybackTruthUpstreamState === "missing") {
        warnings.add("early_tts_playback_truth_upstream_missing");
      }
      if (turn.earlyTtsPlaybackTruthWaitResult === "timeout") {
        warnings.add("early_tts_truth_wait_timeout");
      }
    }
  }

  const streamingSegmentRecords = segmentPlaybackRecords.filter(isCosyVoice3StreamingSegmentRecord);
  const analysis = {
    inputExportPath: loaded.exportDir,
    sessionId: typeof asRecord(loaded.manifest).sessionId === "string" ? loaded.manifest.sessionId : null,
    turnCount: turnCountFrom(loaded.manifest, loaded.payloads, rawTimelines),
    playbackRecordCount: playbackRecords.length,
    segmentPlaybackRecordCount: segmentPlaybackRecords.length,
    segmentPlayedTrueCount: countPlayedSegmentRecords(segmentPlaybackRecords),
    segmentPlaybackLaneCounts: buildSegmentPlaybackLaneCounts(segmentPlaybackRecords),
    streamingSegmentPlaybackRecordCount: streamingSegmentRecords.length,
    streamingSegmentPlayedTrueCount: countPlayedSegmentRecords(streamingSegmentRecords),
    streamingSegmentPlaybackTruthStatus: classifySegmentPlaybackTruth(streamingSegmentRecords),
    browserPlaybackEngineCounts: warningCountMap(streamingSegmentRecords.map((record) => firstString(record, ["browserPlaybackEngine"]) || "unknown")),
    webAudioSchedulerEnabledCount: streamingSegmentRecords.filter((record) => firstBoolean(record, ["webAudioSchedulerEnabled"]) === true).length,
    webAudioFallbackCount: streamingSegmentRecords.filter((record) => !!firstString(record, ["fallbackToHtmlAudioReason"])).length,
    webAudioDecodeErrorCount: streamingSegmentRecords.filter((record) => !!firstString(record, ["webAudioDecodeError"])).length,
    audioBoundaryEvidenceStatusCounts: warningCountMap(streamingSegmentRecords.map((record) => firstString(record, ["wavBoundaryEvidenceStatus"]))),
    audioBoundaryClickClassCounts: mergeCountMaps(turns.map((turn) => turn.audioBoundaryClickClassCounts)),
    audioBoundaryClickLocationCounts: mergeCountMaps(turns.map((turn) => turn.audioBoundaryClickLocationCounts)),
    audioBoundaryClickSuspectCount: turns.reduce((sum, turn) => sum + (typeof turn.audioBoundaryClickSuspectCount === 'number' ? turn.audioBoundaryClickSuspectCount : 0), 0),
    playedTrueCount: playbackRecords.filter((record) => asRecord(record).played === true).length,
    turns,
    aggregate: buildAggregate(turns),
    bottleneckClassification: classifyOverall(turns, incomplete),
    warnings: [...warnings],
    forbiddenMarkerScan,
    parentheticalAsideClassCounts,
    speakableRenderingClassCounts,
    asrEmptyTurnClassCounts,
    longFormNarrativeHandoffWarningCounts: warningCountMap(longFormNarrativeHandoffWarnings),
    longFormNarrativeHandoffWarningTurnCount: turns.filter((turn) => turn.longFormNarrativeHandoffPolicyStatus === "warning").length,
    longFormNarrativeHandoffShapingCandidateTurnCount: turns.filter((turn) => turn.longFormNarrativeHandoffShapingCandidatePresent === true).length,
    longFormNarrativeHandoffShapingActionCounts: warningCountMap(longFormNarrativeHandoffShapingActions),
    longFormNarrativeDebugReviewCandidateTurnCount: turns.filter((turn) => turn.longFormNarrativeDebugReviewCandidatePresent === true).length,
    longFormNarrativeDebugReviewGuardBlockedTurnCount: turns.filter((turn) => turn.longFormNarrativeDebugReviewGuardBlocked === true).length,
    longFormNarrativeDebugReviewAntiRepetitionHighRiskBlockedTurnCount: turns.filter((turn) =>
      turn.longFormNarrativeDebugReviewGuardBlocked === true && turn.longFormNarrativeDebugReviewAntiRepetitionRisk === "high"
    ).length,
    longFormNarrativeDebugReviewOwnerDecisionCounts: warningCountMap(longFormNarrativeDebugReviewOwnerDecisions),
    noRawPayloadPrinted: true,
    analysisJsonPath: null,
  };

  const outputPath = await maybeWriteAnalysisJson(analysis, options);
  if (outputPath) analysis.analysisJsonPath = outputPath;
  return analysis;
}

function formatMaybeNumber(value) {
  const number = toFiniteNumber(value);
  return number === null ? "-" : String(Math.round(number));
}

function formatClassCounts(countsInput) {
  const counts = asRecord(countsInput);
  const entries = Object.keys(counts).sort().map((key) => `${key}:${counts[key]}`);
  return entries.length ? entries.join(",") : "none";
}

function formatForbiddenCounts(scan) {
  return formatClassCounts(asRecord(scan.countsByClass));
}

export function renderOwnerVoiceLatencyAnalysis(analysis) {
  const lines = [
    `EXPORT_PATH=${analysis.inputExportPath}`,
    `SESSION_ID=${analysis.sessionId || "unknown"}`,
    `TURN_COUNT=${analysis.turnCount}`,
    `PLAYBACK_RECORD_COUNT=${analysis.playbackRecordCount}`,
    `SEGMENT_PLAYBACK_RECORD_COUNT=${analysis.segmentPlaybackRecordCount || 0}`,
    `SEGMENT_PLAYED_TRUE_COUNT=${analysis.segmentPlayedTrueCount || 0}`,
    `STREAMING_SEGMENT_PLAYED_TRUE_COUNT=${analysis.streamingSegmentPlayedTrueCount || 0}`,
    `STREAMING_SEGMENT_PLAYBACK_TRUTH_STATUS=${analysis.streamingSegmentPlaybackTruthStatus || "unknown"}`,
    `PLAYED_TRUE_COUNT=${analysis.playedTrueCount}`,
    `DOMINANT_BOTTLENECK=${analysis.bottleneckClassification}`,
    `FORBIDDEN_MARKERS=${formatForbiddenCounts(analysis.forbiddenMarkerScan)}`,
    `PARENTHETICAL_ASIDES=${formatClassCounts(analysis.parentheticalAsideClassCounts)}`,
    `PARENTHETICAL_RENDERING=${formatClassCounts(analysis.speakableRenderingClassCounts)}`,
    `LONG_FORM_DEBUG_REVIEW_CANDIDATES=${analysis.longFormNarrativeDebugReviewCandidateTurnCount || 0}`,
    `LONG_FORM_DEBUG_REVIEW_OWNER_DECISIONS=${formatClassCounts(analysis.longFormNarrativeDebugReviewOwnerDecisionCounts)}`,
    `ANALYSIS_JSON=${analysis.analysisJsonPath || "not_written"}`,
    "PER_TURN=turnId|speechEndToFirstMainPlaybackMs|speechEndToAsrFinalMs|llmRequestToFirstTokenMs|ttsRequestToFirstArtifactMs|artifactReadyToPlaybackStartMs|serverFirstStreamingChunkToBrowserFirstSegmentReadyMs|browserFirstSegmentReadyToFinalArtifactReadyMs|firstStreamingSegmentReadyToActualPlaybackStartMs|firstPlayableBlocker|segmentSeamGapMs|browserStartLagMs|longFormMainTtsSegmentCount|dominantBottleneck",
  ];
  for (const turn of analysis.turns) {
    lines.push([
      turn.turnId,
      formatMaybeNumber(turn.speechEndToFirstMainPlaybackMs),
      formatMaybeNumber(turn.speechEndToAsrFinalMs),
      formatMaybeNumber(turn.llmRequestToFirstTokenMs),
      formatMaybeNumber(turn.ttsRequestToFirstArtifactMs),
      formatMaybeNumber(turn.artifactReadyToPlaybackStartMs),
      formatMaybeNumber(turn.serverFirstStreamingChunkToBrowserFirstSegmentReadyMs),
      formatMaybeNumber(turn.browserFirstSegmentReadyToFinalArtifactReadyMs),
      formatMaybeNumber(turn.firstStreamingSegmentReadyToActualPlaybackStartMs),
      turn.firstPlayableBlocker || "unknown",
      formatMaybeNumber(turn.segmentSeamGapMs),
      formatMaybeNumber(turn.browserStartLagMs),
      formatMaybeNumber(turn.longFormMainTtsSegmentCount),
      turn.dominantBottleneck,
    ].join("|"));
  }
  lines.push(`WARNINGS=${analysis.warnings.length ? analysis.warnings.join(";") : "none"}`);
  return lines.join("\n");
}

function usage() {
  return [
    "Usage:",
    "  node scripts/debug/analyzeOwnerVoiceLatencyExport.mjs <export_bundle_dir> [--no-write] [--output-root /tmp/joi-*|--out /tmp/joi-*] [--timestamp 20260621T101010Z]",
    "",
    "Reads Owner Continuous five-piece JSON exports and bounded local WAV segment edge samples when present. Does not print raw audio blobs or raw payloads.",
  ].join("\n");
}

function parseCliArgs(argv) {
  const positionals = [];
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--no-write") options.writeJson = false;
    else if (arg === "--output-root" || arg === "--out") options.outputRoot = argv[++index];
    else if (arg === "--timestamp") options.timestamp = argv[++index];
    else if (arg.startsWith("--")) throw new Error(`unknown option: ${arg}`);
    else positionals.push(arg);
  }
  return { positionals, options };
}

export async function runOwnerVoiceLatencyExportAnalyzerCli(argv = process.argv.slice(2), io = console) {
  try {
    const { positionals, options } = parseCliArgs(argv);
    if (options.help) {
      io.log(usage());
      return 0;
    }
    if (positionals.length !== 1) throw new Error("export_bundle_dir is required");
    const analysis = await analyzeOwnerVoiceLatencyExport(positionals[0], options);
    io.log(renderOwnerVoiceLatencyAnalysis(analysis));
    return 0;
  } catch (error) {
    io.error(String(error && error.message ? error.message : error));
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const code = await runOwnerVoiceLatencyExportAnalyzerCli();
  process.exitCode = code;
}
