(function (root) {
  "use strict";

  var VERSION = "micro-response-audition-lab-v1";
  var ENTRY_ID = "microResponseAuditionLabEntry";
  var OPEN_BUTTON_ID = "microResponseAuditionOpenBtn";
  var FILTER_ID = "microResponseAuditionFilter";
  var STATUS_ID = "microResponseAuditionStatus";
  var SLOT_ID = "debugConsoleExtensionSlot";
  var EMPTY_ID = "microResponseAuditionLabEmptyState";

  var BATCH02_SCRIPT_URL = "/debug-console-micro-response-batch02-audition-review.js";
  var REROLL_SCRIPT_URL = "/debug-console-micro-response-batch02-reroll-audition-review.js";
  var SCRIPT_URLS = Object.freeze([BATCH02_SCRIPT_URL, REROLL_SCRIPT_URL]);

  var FILTERS = Object.freeze(["pending", "passed", "rejected", "reroll", "archived", "all"]);
  var BATCH02_STORAGE_KEY = "joi.microResponse.batch02.auditionVerdicts.v1";
  var REROLL_STORAGE_KEY = "joi.microResponse.batch02.reroll.auditionVerdicts.v1";

  var PROMOTED_PASS_IDS = Object.freeze([
    "MRX-THK-003",
    "MRX-THK-004",
    "MRX-THK-005",
    "MRX-TRN-003",
    "MRX-TRN-004",
    "MRX-TRN-005",
    "MRX-BND-003",
    "MRX-BND-004",
    "MRX-BND-005",
    "MRX-RPR-003",
    "MRX-RPR-004",
    "MRX-RPR-005",
    "MRX-EMO-004",
    "MRX-CON-004",
    "MRX-REA-004",
    "MRX-ACK-004",
    "RR-PRE-004-B_a1"
  ]);

  var STATIC_REJECTED_IDS = Object.freeze([
    "RR-PRE-004-B_a2",
    "RR-PRE-004-B_a3"
  ]);

  var STATIC_ARCHIVED_IDS = Object.freeze([
    "MRX-PRE-004"
  ]);

  var loadedScripts = Object.create(null);

  function has(list, value) {
    return list.indexOf(String(value || "")) >= 0;
  }

  function makeResult(ok, fields) {
    var result = { ok: !!ok };
    Object.keys(fields || {}).forEach(function (key) {
      result[key] = fields[key];
    });
    return Object.freeze(result);
  }

  function normalizeFilter(value) {
    var normalized = String(value || "pending").trim().toLowerCase();
    return FILTERS.indexOf(normalized) >= 0 ? normalized : "pending";
  }

  function normalizeVerdict(value) {
    var normalized = String(value || "pending").trim().toLowerCase();
    if (normalized === "passed") return "pass";
    if (normalized === "rejected") return "reject";
    return ["pending", "pass", "reject", "reroll", "blocked"].indexOf(normalized) >= 0
      ? normalized
      : "pending";
  }

  function readStoredMap(key) {
    try {
      var storage = root.localStorage;
      if (!storage || typeof storage.getItem !== "function") return {};
      var raw = storage.getItem(key);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (_err) {
      return {};
    }
  }

  function readStoredVerdicts() {
    var batch = readStoredMap(BATCH02_STORAGE_KEY);
    var reroll = readStoredMap(REROLL_STORAGE_KEY);
    var merged = {};
    Object.keys(batch).forEach(function (key) { merged[key] = batch[key]; });
    Object.keys(reroll).forEach(function (key) { merged[key] = reroll[key]; });
    return merged;
  }

  function classifyAuditionAsset(assetId, storedVerdict) {
    var id = String(assetId || "");
    var verdict = normalizeVerdict(storedVerdict);
    if (verdict === "pass") {
      return Object.freeze({ status: "passed", archived: has(PROMOTED_PASS_IDS, id), reason: "local_or_owner_pass" });
    }
    if (verdict === "reject") {
      return Object.freeze({ status: "rejected", archived: has(STATIC_REJECTED_IDS, id), reason: "local_or_owner_reject" });
    }
    if (verdict === "reroll") {
      return Object.freeze({ status: "reroll", archived: false, reason: "local_reroll" });
    }
    if (has(PROMOTED_PASS_IDS, id)) {
      return Object.freeze({ status: "passed", archived: true, reason: "registry_promoted_audition_pass" });
    }
    if (has(STATIC_REJECTED_IDS, id)) {
      return Object.freeze({ status: "rejected", archived: true, reason: "owner_rejected_attempt" });
    }
    if (has(STATIC_ARCHIVED_IDS, id)) {
      return Object.freeze({ status: "archived", archived: true, reason: "resolved_by_reroll" });
    }
    if (verdict === "blocked") {
      return Object.freeze({ status: "pending", archived: false, reason: "blocked_local_review" });
    }
    return Object.freeze({ status: "pending", archived: false, reason: "pending_owner_review" });
  }

  function statusMatchesFilter(summary, filter) {
    var normalized = normalizeFilter(filter);
    if (normalized === "all") return true;
    if (normalized === "archived") return summary.archived === true;
    return summary.status === normalized;
  }

  function summarizeAsset(asset, source, storedVerdicts) {
    var id = asset && (asset.assetId || asset.asset_id) ? String(asset.assetId || asset.asset_id) : "";
    var entry = storedVerdicts && storedVerdicts[id] && typeof storedVerdicts[id] === "object" ? storedVerdicts[id] : {};
    var verdict = normalizeVerdict(entry.verdict);
    var classification = classifyAuditionAsset(id, verdict);
    return Object.freeze({
      asset_id: id,
      source: source || "batch02",
      status: classification.status,
      archived: classification.archived,
      reason: classification.reason,
      verdict: verdict
    });
  }

  function buildReviewSummary(batchAssets, rerollAssets, storedVerdicts) {
    var verdicts = storedVerdicts || readStoredVerdicts();
    var summaries = [];
    (batchAssets || []).forEach(function (asset) {
      summaries.push(summarizeAsset(asset, "batch02", verdicts));
    });
    (rerollAssets || []).forEach(function (asset) {
      summaries.push(summarizeAsset(asset, "batch02_reroll", verdicts));
    });
    var counts = { pending: 0, passed: 0, rejected: 0, reroll: 0, archived: 0, all: summaries.length };
    summaries.forEach(function (summary) {
      if (summary.status !== "archived" && counts[summary.status] !== undefined) counts[summary.status] += 1;
      if (summary.archived) counts.archived += 1;
    });
    return Object.freeze({ assets: Object.freeze(summaries.slice()), counts: Object.freeze(counts) });
  }

  function filterAssetSummaries(summaries, filter) {
    var normalized = normalizeFilter(filter);
    return (summaries || []).filter(function (summary) {
      return statusMatchesFilter(summary, normalized);
    });
  }

  function setStatus(text) {
    var doc = root.document;
    if (!doc || typeof doc.getElementById !== "function") return;
    var node = doc.getElementById(STATUS_ID);
    if (node) node.textContent = text;
  }

  function getDocument() {
    return root.document && typeof root.document.createElement === "function" ? root.document : null;
  }

  function loadScript(url) {
    if (loadedScripts[url]) return loadedScripts[url];
    var doc = getDocument();
    if (!doc) return Promise.reject(new Error("document_unavailable"));
    loadedScripts[url] = new Promise(function (resolve, reject) {
      if (
        (url === BATCH02_SCRIPT_URL && root.__joiMicroResponseBatch02AuditionReview__) ||
        (url === REROLL_SCRIPT_URL && root.__joiMicroResponseBatch02RerollAuditionReview__)
      ) {
        resolve(url);
        return;
      }
      var script = doc.createElement("script");
      script.src = url;
      script.async = false;
      script.onload = function () { resolve(url); };
      script.onerror = function () { reject(new Error("load_failed:" + url)); };
      var parent = doc.head || doc.body || doc.documentElement;
      if (!parent || typeof parent.appendChild !== "function") {
        reject(new Error("script_parent_unavailable"));
        return;
      }
      parent.appendChild(script);
    });
    return loadedScripts[url];
  }

  function ensureReviewModulesLoaded() {
    return loadScript(BATCH02_SCRIPT_URL).then(function () {
      return loadScript(REROLL_SCRIPT_URL);
    });
  }

  function listAllAssets() {
    var batchApi = root.__joiMicroResponseBatch02AuditionReview__;
    var rerollApi = root.__joiMicroResponseBatch02RerollAuditionReview__;
    return Object.freeze({
      batch: batchApi && typeof batchApi.listAssets === "function" ? batchApi.listAssets() : [],
      reroll: rerollApi && typeof rerollApi.listAssets === "function" ? rerollApi.listAssets() : []
    });
  }

  function removeExistingEmptyState(container) {
    if (!container || typeof container.querySelector !== "function") return;
    var current = container.querySelector("#" + EMPTY_ID);
    if (current && current.parentNode && typeof current.parentNode.removeChild === "function") {
      current.parentNode.removeChild(current);
    }
  }

  function appendEmptyState(container, filter) {
    var doc = getDocument();
    if (!container || !doc || typeof doc.createElement !== "function") return;
    var empty = doc.createElement("p");
    empty.id = EMPTY_ID;
    empty.className = "empty";
    empty.textContent = "No " + normalizeFilter(filter) + " Batch 02 audition assets are visible. Use passed, rejected, archived, or all to review historical decisions.";
    container.appendChild(empty);
  }

  function applyFilterToRenderedCards(filter) {
    var doc = getDocument();
    if (!doc || typeof doc.getElementById !== "function") {
      return makeResult(false, { reason: "document_unavailable", visible: 0, total: 0 });
    }
    var container = doc.getElementById(SLOT_ID);
    if (!container || typeof container.querySelectorAll !== "function") {
      return makeResult(true, { reason: "missing_container_noop", visible: 0, total: 0 });
    }
    removeExistingEmptyState(container);
    var assets = listAllAssets();
    var summary = buildReviewSummary(assets.batch, assets.reroll, readStoredVerdicts());
    var byId = {};
    summary.assets.forEach(function (entry) { byId[entry.asset_id] = entry; });
    var cards = Array.prototype.slice.call(container.querySelectorAll("[data-asset-id]"));
    var visible = 0;
    cards.forEach(function (card) {
      var id = typeof card.getAttribute === "function" ? card.getAttribute("data-asset-id") : "";
      var entry = byId[id] || Object.freeze({ status: "pending", archived: false });
      var show = statusMatchesFilter(entry, filter);
      card.hidden = !show;
      if (typeof card.setAttribute === "function") {
        card.setAttribute("data-audition-status", entry.status);
        card.setAttribute("data-audition-archived", entry.archived ? "true" : "false");
      }
      if (show) visible += 1;
    });

    var extensionMounts = Array.prototype.slice.call(container.querySelectorAll("[data-debug-console-extension-id]"));
    extensionMounts.forEach(function (mount) {
      var visibleCards = typeof mount.querySelectorAll === "function"
        ? Array.prototype.slice.call(mount.querySelectorAll("[data-asset-id]")).filter(function (card) { return !card.hidden; })
        : [];
      mount.hidden = visibleCards.length === 0;
    });

    if (visible === 0) appendEmptyState(container, filter);
    setStatus("open · filter=" + normalizeFilter(filter) + " · visible=" + visible + " / " + cards.length + " · historical pass/promoted assets hidden by default");
    return makeResult(true, { visible: visible, total: cards.length, filter: normalizeFilter(filter), counts: summary.counts });
  }

  function renderLoadedReviewModules(filter) {
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (api && api.defaultSlot && typeof api.renderDebugConsoleExtensions === "function") {
      var container = api.defaultSlot.getContainer && api.defaultSlot.getContainer();
      if (container) {
        container.hidden = false;
        if (typeof container.removeAttribute === "function") container.removeAttribute("hidden");
      }
      api.renderDebugConsoleExtensions(api.defaultSlot, Object.freeze({
        manual_audition_only: true,
        runtime_effect: false,
        playback_started: false,
        client_event_emitted: false
      }));
    }
    return applyFilterToRenderedCards(filter);
  }

  function openAuditionLab(filter) {
    var normalized = normalizeFilter(filter);
    setStatus("loading · Batch 02 audition modules are lazy-loading");
    return ensureReviewModulesLoaded()
      .then(function () {
        return renderLoadedReviewModules(normalized);
      })
      .catch(function (err) {
        setStatus("error · " + (err && err.message ? err.message : "audition lab failed to open"));
        return makeResult(false, { reason: "load_failed" });
      });
  }

  function wireMicroResponseAuditionLab() {
    var doc = getDocument();
    if (!doc || typeof doc.getElementById !== "function") {
      return makeResult(true, { wired: false, reason: "document_unavailable" });
    }
    var entry = doc.getElementById(ENTRY_ID);
    var button = doc.getElementById(OPEN_BUTTON_ID);
    var filter = doc.getElementById(FILTER_ID);
    var slot = doc.getElementById(SLOT_ID);
    if (!entry || !button) {
      return makeResult(true, { wired: false, reason: "entry_missing_noop" });
    }
    var currentFilter = function () { return normalizeFilter(filter && filter.value); };
    if (typeof button.addEventListener === "function") {
      button.addEventListener("click", function () {
        openAuditionLab(currentFilter());
      });
    }
    if (filter && typeof filter.addEventListener === "function") {
      filter.addEventListener("change", function () {
        if (root.__joiMicroResponseBatch02AuditionReview__ || root.__joiMicroResponseBatch02RerollAuditionReview__) {
          renderLoadedReviewModules(currentFilter());
        }
      });
    }
    if (slot && typeof slot.addEventListener === "function") {
      slot.addEventListener("change", function () {
        applyFilterToRenderedCards(currentFilter());
      });
    }
    setStatus("idle · Batch 02 audition review is isolated until Owner opens the lab");
    return makeResult(true, { wired: true });
  }

  var api = Object.freeze({
    version: VERSION,
    scriptUrls: SCRIPT_URLS,
    filters: FILTERS,
    storageKeys: Object.freeze({ batch02: BATCH02_STORAGE_KEY, reroll: REROLL_STORAGE_KEY }),
    normalizeFilter: normalizeFilter,
    normalizeVerdict: normalizeVerdict,
    classifyAuditionAsset: classifyAuditionAsset,
    buildReviewSummary: buildReviewSummary,
    filterAssetSummaries: filterAssetSummaries,
    openAuditionLab: openAuditionLab,
    applyFilterToRenderedCards: applyFilterToRenderedCards,
    wireMicroResponseAuditionLab: wireMicroResponseAuditionLab
  });

  if (!root.__joiMicroResponseAuditionLab__) {
    root.__joiMicroResponseAuditionLab__ = api;
  }
  wireMicroResponseAuditionLab();
})(typeof window !== "undefined" ? window : globalThis);
