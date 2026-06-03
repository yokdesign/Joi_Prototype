import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  createMicroResponseProvider,
  createMicroResponseProviderFromRegistryObject,
  validateMicroResponseProvider,
} from "../../src/voice/microResponseProvider.js";
import { parseMicroResponseAssetRegistry } from "../../src/voice/microResponseAssetRegistry.js";
import type { MicroResponseAssetRegistry } from "../../src/voice/microResponseAssetRegistry.js";
import type { MicroResponseCandidate } from "../../src/voice/microResponseProvider.js";

async function loadLiveRegistry(): Promise<MicroResponseAssetRegistry> {
  const raw = await readFile(new URL("../../Docs/Voice_Assets/micro_response_asset_registry.v0.json", import.meta.url), "utf8");
  return parseMicroResponseAssetRegistry(JSON.parse(raw));
}

async function createLiveProvider() {
  return createMicroResponseProvider(await loadLiveRegistry());
}

function expectMetadataOnlyCandidate(candidate: MicroResponseCandidate): void {
  expect(candidate.runtime_enabled).toBe(false);
  expect(candidate.client_visible).toBe(false);
  expect(candidate).not.toHaveProperty("audio_base64");
  expect(candidate).not.toHaveProperty("base64_audio");
  expect(candidate).not.toHaveProperty("raw_audio");
  expect(candidate).not.toHaveProperty("audio_bytes");
}

describe("micro-response provider primitive", () => {
  it("validates the live registry and reports registry counts", async () => {
    const provider = await createLiveProvider();
    const status = provider.getStatus();
    const validation = validateMicroResponseProvider(provider);

    expect(status.status).toBe("ready");
    expect(status.registry_id).toBe("joi_micro_response_asset_registry");
    expect(status.active_count).toBe(8);
    expect(status.excluded_count).toBe(9);
    expect(status.caution_count).toBe(1);
    expect(status.deferred_count).toBe(2);
    expect(status.runtime_enabled).toBe(false);
    expect(status.client_visible).toBe(false);
    expect(validation.ok).toBe(true);
    expect(provider.validateRegistry().warnings.map((warning) => warning.code)).toEqual(["W_I_AM_HERE_CAUTION"]);
  });

  it("selects the default presence/listening candidate by category", async () => {
    const provider = await createLiveProvider();
    const decision = provider.requestMicroResponse({ requested_category: "presence", request_id: "presence-1" });

    expect(decision.selected).toBe(true);
    expect(decision.request_id).toBe("presence-1");
    expect(decision.reason).toBe("selected");
    expect(decision.text_label).toBe("我听着。");
    expect(decision.registry_id).toBe("micro_presence_zh_soft_002");
    expect(decision.caution).toBe(false);
    expect(decision.deferred).toBe(false);
    expect(decision.runtime_enabled).toBe(false);
    expect(decision.client_visible).toBe(false);
    expect(decision.runtime_side_effect).toBe("none");
    expect(decision.candidate).not.toBeNull();
    expectMetadataOnlyCandidate(decision.candidate as MicroResponseCandidate);
  });

  it("does not select the caution 我在。 asset by default", async () => {
    const provider = await createLiveProvider();
    const decision = provider.requestMicroResponse({ requested_category: "presence" });
    const suppressions = provider.explainSuppression({ requested_category: "presence" });
    const iAmHere = suppressions.find((entry) => entry.text_label === "我在。");

    expect(decision.text_label).not.toBe("我在。");
    expect(iAmHere?.caution).toBe(true);
    expect(iAmHere?.reasons).toEqual(expect.arrayContaining(["caution_not_allowed", "default_presence_i_am_here_blocked"]));
  });

  it("allows caution 我在。 only through explicit caution selection and marks it", async () => {
    const provider = await createLiveProvider();
    const decision = provider.requestMicroResponse({
      requested_category: "presence",
      allow_caution_assets: true,
      allowed_tiers: ["tier_c_caution_reroll_required"],
    });

    expect(decision.selected).toBe(true);
    expect(decision.text_label).toBe("我在。");
    expect(decision.registry_id).toBe("micro_presence_zh_soft_001");
    expect(decision.caution).toBe(true);
    expect(decision.selection_reason).toBe("selected_metadata_caution_reroll_required_not_default_selectable");
    expect(decision.suppression_reason).toEqual(expect.arrayContaining(["caution_reroll_required", "not_default_selectable"]));
    expect(decision.runtime_enabled).toBe(false);
    expect(decision.client_visible).toBe(false);
  });

  it("never selects rejected/problematic texts even when optional pools are allowed", async () => {
    const provider = await createLiveProvider();
    const list = provider.listAvailableMicroResponses({
      allow_caution_assets: true,
      allow_deferred_assets: true,
      max_duration_ms: 10000,
      max_self_echo_risk: "unknown",
      max_vad_risk: "unknown",
    });
    const texts = list.candidates.map((candidate) => candidate.text_label);

    expect(texts).not.toContain("嗯嗯。");
    expect(texts).not.toContain("我在听。");
    expect(list.candidates.every((candidate) => candidate.runtime_enabled === false)).toBe(true);
    expect(list.candidates.every((candidate) => candidate.client_visible === false)).toBe(true);
  });

  it("filters available candidates by maximum duration", async () => {
    const provider = await createLiveProvider();
    const list = provider.listAvailableMicroResponses({ max_duration_ms: 900 });

    expect(list.candidates.map((candidate) => candidate.text_label)).toEqual(["嗯。", "我听着。"]);
    expect(list.count).toBe(2);
  });

  it("filters available candidates by self-echo and VAD risk", async () => {
    const provider = await createLiveProvider();
    const list = provider.listAvailableMicroResponses({
      max_self_echo_risk: "low",
      max_vad_risk: "low",
    });

    expect(list.candidates.every((candidate) => candidate.self_echo_risk === "low")).toBe(true);
    expect(list.candidates.every((candidate) => candidate.vad_risk === "low")).toBe(true);
    expect(list.candidates.map((candidate) => candidate.text_label)).not.toContain("等一下。");
  });

  it("suppresses repeated acknowledgement candidates by recent and cooldown ids", async () => {
    const provider = await createLiveProvider();
    const decision = provider.requestMicroResponse({
      requested_category: "acknowledgement",
      recent_asset_ids: ["08c_r2_ack_zh_soft_001.wav"],
      cooldown_asset_ids: ["micro_ack_zh_safe_001"],
    });

    expect(decision.selected).toBe(false);
    expect(decision.reason).toBe("no_candidate");
    expect(decision.suppressed.find((entry) => entry.registry_id === "micro_ack_zh_soft_001")?.reasons).toContain("recently_used");
    expect(decision.suppressed.find((entry) => entry.registry_id === "micro_ack_zh_safe_001")?.reasons).toContain("cooldown_active");
  });

  it("returns a structured no-candidate decision without throwing", async () => {
    const provider = await createLiveProvider();
    const decision = provider.requestMicroResponse({ requested_category: "presence", max_duration_ms: 100 });

    expect(decision.selected).toBe(false);
    expect(decision.reason).toBe("no_candidate");
    expect(decision.suppression_reason).toEqual(["no_candidate"]);
    expect(decision.candidate).toBeNull();
    expect(decision.asset_id).toBeNull();
    expect(decision.suppressed.length).toBeGreaterThan(0);
    expect(decision.runtime_enabled).toBe(false);
    expect(decision.client_visible).toBe(false);
  });

  it("lists available micro-responses as metadata-only candidates", async () => {
    const provider = await createLiveProvider();
    const list = provider.listAvailableMicroResponses({ requested_category: "listening" });

    expect(list.count).toBeGreaterThan(0);
    expect(list.runtime_side_effect).toBe("none");
    expect(list.runtime_enabled).toBe(false);
    expect(list.client_visible).toBe(false);
    expect(list.candidates.every((candidate) => candidate.local_audio_path.startsWith("/data/joi-voice-lab/"))).toBe(true);
    for (const candidate of list.candidates) {
      expectMetadataOnlyCandidate(candidate);
    }
  });

  it("explains suppression with clear reasons", async () => {
    const provider = await createLiveProvider();
    const suppressions = provider.explainSuppression({ requested_category: "presence", max_duration_ms: 500 });
    const listening = suppressions.find((entry) => entry.registry_id === "micro_presence_zh_soft_002");
    const pause = suppressions.find((entry) => entry.registry_id === "micro_pause_zh_soft_001");

    expect(listening?.reasons).toContain("duration_too_long");
    expect(pause?.reasons).toEqual(expect.arrayContaining(["category_mismatch", "duration_too_long"]));
    expect(suppressions.every((entry) => entry.runtime_enabled === false)).toBe(true);
    expect(suppressions.every((entry) => entry.client_visible === false)).toBe(true);
  });

  it("returns structured validation failure for an invalid registry object", () => {
    const provider = createMicroResponseProviderFromRegistryObject({
      registry_id: "bad_registry",
      version: "0",
      status: "bad",
      runtime_enabled_default: true,
      client_visible_default: false,
      entries: [],
    });
    const status = provider.getStatus();
    const decision = provider.requestMicroResponse({ requested_category: "presence" });

    expect(status.status).toBe("invalid");
    expect(status.validation.ok).toBe(false);
    expect(decision.selected).toBe(false);
    expect(decision.reason).toBe("registry_invalid");
    expect(decision.validation.errors.length).toBeGreaterThan(0);
    expect(provider.listAvailableMicroResponses().candidates).toEqual([]);
  });

  it("returns structured parse failure for non-object registry input", () => {
    const provider = createMicroResponseProviderFromRegistryObject(null);
    const decision = provider.requestMicroResponse();

    expect(provider.getStatus().status).toBe("invalid");
    expect(decision.reason).toBe("registry_invalid");
    expect(decision.validation.errors.map((error) => error.code)).toEqual(["E_REGISTRY_PARSE_FAILED"]);
  });

  it("keeps provider implementation internal and avoids audio, OPC, endpoint, schema, and runtime wiring", async () => {
    const moduleSource = await readFile(new URL("../../src/voice/microResponseProvider.ts", import.meta.url), "utf8");
    const registrySource = await readFile(new URL("../../src/voice/microResponseAssetRegistry.ts", import.meta.url), "utf8");
    const providerInterface = await readFile(new URL("../../src/providers/interfaces.ts", import.meta.url), "utf8");
    const serverTypes = await readFile(new URL("../../src/types.ts", import.meta.url), "utf8");
    const websocketServer = await readFile(new URL("../../src/websocket/server.ts", import.meta.url), "utf8");
    const debugConsole = await readFile(new URL("../../public/debug.html", import.meta.url), "utf8");

    expect(moduleSource).not.toContain("node:fs");
    expect(moduleSource).not.toContain("readFile");
    expect(moduleSource).not.toContain("fetch(");
    expect(moduleSource).not.toContain("/data/joi-voice-lab");
    expect(moduleSource).not.toContain("8897");
    expect(moduleSource).not.toContain("synthesize");
    expect(registrySource).not.toContain("node:fs");
    expect(providerInterface).not.toContain("MicroResponse");
    expect(providerInterface).not.toContain("micro_response");
    expect(serverTypes).not.toContain("micro_response");
    expect(serverTypes).not.toContain("MicroResponse");
    expect(websocketServer).not.toContain("/api/micro-response");
    expect(debugConsole).not.toContain("/api/micro-response");
  });
});
