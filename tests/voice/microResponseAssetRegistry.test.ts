import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  explainMicroResponseSuppression,
  filterMicroResponseCandidates,
  listActiveMicroResponseAssets,
  listDeferredMicroResponseAssets,
  listExcludedMicroResponseAssets,
  parseMicroResponseAssetRegistry,
  selectMicroResponseCandidate,
  validateMicroResponseAssetEntry,
  validateMicroResponseAssetRegistry,
} from "../../src/voice/microResponseAssetRegistry.js";
import type {
  MicroResponseAssetEntry,
  MicroResponseAssetRegistry,
  MicroResponseSelectionContext,
} from "../../src/voice/microResponseAssetRegistry.js";

async function loadLiveRegistry(): Promise<MicroResponseAssetRegistry> {
  const raw = await readFile(new URL("../../Docs/Voice_Assets/micro_response_asset_registry.v0.json", import.meta.url), "utf8");
  return parseMicroResponseAssetRegistry(JSON.parse(raw));
}

function cloneEntry(overrides: Partial<MicroResponseAssetEntry> = {}): MicroResponseAssetEntry {
  return {
    registry_id: "micro_test_001",
    asset_id: "test.wav",
    category: "acknowledgement",
    text_label: "嗯。",
    text_hash: "hash",
    source_wp: "WP-TEST",
    source_mtr: "Docs/Manual_Test_Records/test.md",
    source_eval_status: "candidate",
    owner_listening_status: "OWNER_ACCEPTED_CANDIDATE",
    registry_tier: "tier_a_metadata_candidate",
    registry_status: "registry_candidate",
    local_audio_path: "/data/joi-voice-lab/assets/micro-response/test.wav",
    audio_sha256: "sha",
    metrics_sha256: "metrics",
    duration_ms: 600,
    sample_rate: 24000,
    channels: 1,
    audio_format: "wav_pcm16",
    provider: "metadata-test-provider",
    generation_route: "metadata-only test",
    safety_label: "synthetic_text_only_safe_short_label",
    self_echo_risk: "low",
    vad_risk: "low",
    recommended_gain: "-9 dB",
    ducking_need: "forbid_overlap_until_mixer_dec",
    trigger_context: ["test"],
    suppression_context: ["main_voice_playing_without_mixer"],
    min_cooldown_ms: 8000,
    runtime_enabled: false,
    client_visible: false,
    registry_dec: "DEC-081",
    notes: "test entry",
    ...overrides,
  };
}

describe("micro-response asset registry primitives", () => {
  it("parses and validates the live metadata registry JSON", async () => {
    const registry = await loadLiveRegistry();
    const validation = validateMicroResponseAssetRegistry(registry);

    expect(registry.registry_id).toBe("joi_micro_response_asset_registry");
    expect(registry.runtime_enabled_default).toBe(false);
    expect(registry.client_visible_default).toBe(false);
    expect(validation.errors).toEqual([]);
    expect(validation.warnings.map((warning) => warning.code)).toEqual(["W_I_AM_HERE_CAUTION"]);
  });

  it("lists live active, excluded, and deferred assets with the expected counts", async () => {
    const registry = await loadLiveRegistry();

    expect(listActiveMicroResponseAssets(registry)).toHaveLength(8);
    expect(listExcludedMicroResponseAssets(registry)).toHaveLength(9);
    expect(listDeferredMicroResponseAssets(registry)).toHaveLength(2);
  });

  it("keeps all live active and caution entries runtime-disabled and client-invisible", async () => {
    const registry = await loadLiveRegistry();
    const allEntries = [...registry.entries, ...(registry.caution_entries ?? [])];

    expect(allEntries.every((entry) => entry.runtime_enabled === false)).toBe(true);
    expect(allEntries.every((entry) => entry.client_visible === false)).toBe(true);
  });

  it("keeps rejected owner-listening assets out of active candidates", async () => {
    const registry = await loadLiveRegistry();
    const activeTexts = registry.entries.map((entry) => entry.text_label);
    const excludedTexts = (registry.excluded_assets ?? []).map((entry) => entry.text_label);

    expect(activeTexts).not.toContain("嗯嗯。");
    expect(activeTexts).not.toContain("我在听。");
    expect(excludedTexts).toContain("嗯嗯。");
    expect(excludedTexts).toContain("我在听。");
  });

  it("does not select 我在。 by default", async () => {
    const registry = await loadLiveRegistry();
    const result = selectMicroResponseCandidate(registry, { requested_category: "presence" });

    expect(result.selected?.text_label).toBe("我听着。");
    expect(result.selected?.text_label).not.toBe("我在。");
    expect(result.caution).toBe(false);
  });

  it("allows 我在。 only through explicit caution selection and marks the result", async () => {
    const registry = await loadLiveRegistry();
    const result = selectMicroResponseCandidate(registry, {
      requested_category: "presence",
      allow_caution_assets: true,
      allowed_tiers: ["tier_c_caution_reroll_required"],
    });

    expect(result.selected?.text_label).toBe("我在。");
    expect(result.caution).toBe(true);
    expect(result.selected?.runtime_enabled).toBe(false);
  });

  it("finds missing text_hash, source_mtr, self_echo_risk, and vad_risk", () => {
    const result = validateMicroResponseAssetEntry(
      cloneEntry({
        text_hash: "",
        source_mtr: "",
        self_echo_risk: "",
        vad_risk: "",
      }),
    );

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.path)).toEqual(
      expect.arrayContaining(["$.entry.text_hash", "$.entry.source_mtr", "$.entry.self_echo_risk", "$.entry.vad_risk"]),
    );
  });

  it("detects forbidden embedded audio payload fields", () => {
    const result = validateMicroResponseAssetEntry({
      ...cloneEntry(),
      audio_base64: "not allowed",
      nested: { raw_audio: "also not allowed" },
    });

    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.code)).toEqual(
      expect.arrayContaining(["E_FORBIDDEN_AUDIO_PAYLOAD_FIELD", "E_FORBIDDEN_AUDIO_PAYLOAD_FIELD"]),
    );
  });

  it("selects a presence/listening candidate by category", async () => {
    const registry = await loadLiveRegistry();
    const result = selectMicroResponseCandidate(registry, { requested_category: "listening" });

    expect(result.selected?.text_label).toBe("我听着。");
    expect(result.runtime_side_effect).toBe("none");
  });

  it("filters candidates by maximum duration", async () => {
    const registry = await loadLiveRegistry();
    const candidates = filterMicroResponseCandidates(registry, { max_duration_ms: 900 });

    expect(candidates.map((entry) => entry.text_label)).toEqual(["嗯。", "我听着。"]);
  });

  it("filters candidates by self-echo and VAD risk", async () => {
    const registry = await loadLiveRegistry();
    const candidates = filterMicroResponseCandidates(registry, {
      max_self_echo_risk: "low",
      max_vad_risk: "low",
    });

    expect(candidates.every((entry) => entry.self_echo_risk === "low")).toBe(true);
    expect(candidates.every((entry) => entry.vad_risk === "low")).toBe(true);
    expect(candidates.map((entry) => entry.text_label)).not.toContain("等一下。");
  });

  it("suppresses recent and cooldown asset ids", async () => {
    const registry = await loadLiveRegistry();
    const context: MicroResponseSelectionContext = {
      requested_category: "acknowledgement",
      recent_asset_ids: ["08c_r2_ack_zh_soft_001.wav"],
      cooldown_asset_ids: ["micro_ack_zh_safe_001"],
    };
    const result = selectMicroResponseCandidate(registry, context);

    expect(result.selected?.registry_id).not.toBe("micro_ack_zh_soft_001");
    expect(result.selected?.registry_id).not.toBe("micro_ack_zh_safe_001");
    expect(result.suppressed.find((entry) => entry.registry_id === "micro_ack_zh_soft_001")?.reasons).toContain("recently_used");
    expect(result.suppressed.find((entry) => entry.registry_id === "micro_ack_zh_safe_001")?.reasons).toContain("cooldown_active");
  });

  it("returns suppression explanations without playback behavior", () => {
    const entry = cloneEntry({ duration_ms: 3000, self_echo_risk: "high", vad_risk: "high" });
    const reasons = explainMicroResponseSuppression(entry, {
      max_duration_ms: 1000,
      max_self_echo_risk: "medium",
      max_vad_risk: "medium",
    });

    expect(reasons).toEqual(expect.arrayContaining(["duration_too_long", "self_echo_risk_too_high", "vad_risk_too_high"]));
  });

  it("keeps registry primitives internal and avoids audio, OPC, endpoint, schema, and provider wiring", async () => {
    const moduleSource = await readFile(new URL("../../src/voice/microResponseAssetRegistry.ts", import.meta.url), "utf8");
    const providerInterface = await readFile(new URL("../../src/providers/interfaces.ts", import.meta.url), "utf8");
    const serverTypes = await readFile(new URL("../../src/types.ts", import.meta.url), "utf8");
    const websocketServer = await readFile(new URL("../../src/websocket/server.ts", import.meta.url), "utf8");

    expect(moduleSource).not.toContain("node:fs");
    expect(moduleSource).not.toContain("readFile");
    expect(moduleSource).not.toContain("fetch(");
    expect(moduleSource).not.toContain("/data/joi-voice-lab");
    expect(moduleSource).not.toContain("8897");
    expect(moduleSource).not.toContain("synthesize");
    expect(providerInterface).not.toContain("MicroResponse");
    expect(providerInterface).not.toContain("micro_response");
    expect(serverTypes).not.toContain("micro_response");
    expect(serverTypes).not.toContain("MicroResponse");
    expect(websocketServer).not.toContain("/api/micro-response");
  });
});
