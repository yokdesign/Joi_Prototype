(function (root) {
  "use strict";

  // Dev-only manual audition review UI for Batch 02 micro-response assets.
  // No runtime playback. No autoplay. No programmatic play. No backend writes.
  // Verdict stays local (localStorage) until the Owner exports it for a record WP.

  var VERSION = "micro-response-batch02-audition-review-v1";
  var EXTENSION_ID = "micro_response_batch02_audition_review";
  var ROUTE_PREFIX = "/audio/tts-audio/micro_response_dev/";
  var STORAGE_KEY = "joi.microResponse.batch02.auditionVerdicts.v1";
  var SOURCE_GENERATION_DOC = "Docs/163_JOI_Voice_Micro_Response_Batch02_Audio_Generation_Record_zh.md";
  var SAFE_WAV_RE = /^[A-Za-z0-9_-]{3,96}\.wav$/;

  var VERDICT_STATES = Object.freeze(["pending", "pass", "reject", "reroll", "blocked"]);
  var REVIEW_TAGS = Object.freeze([
    "too_robotic",
    "too_flat",
    "too_intimate",
    "too_therapeutic",
    "needs_shorter",
    "needs_warmer"
  ]);

  // The 17 Batch 02 text-accepted candidates (Docs/161) generated in Docs/163.
  // asset_id === candidate_id === planned_asset_id (DEC-123 §10).
  var ASSET_SOURCE = Object.freeze([
    Object.freeze({ id: "MRX-THK-003", text: "我在想怎么回应你", category: "thinking", intensity: "low", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-THK-004", text: "我捋一下", category: "thinking", intensity: "low", lengthTier: "short" }),
    Object.freeze({ id: "MRX-THK-005", text: "我很认真在想你说的", category: "thinking", intensity: "warm-high", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-TRN-003", text: "我们换个角度看看", category: "soft_transition", intensity: "medium", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-TRN-004", text: "要不先记下来", category: "soft_transition", intensity: "low", lengthTier: "short" }),
    Object.freeze({ id: "MRX-TRN-005", text: "这段我陪你一起理", category: "soft_transition", intensity: "warm-high", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-BND-003", text: "今天先到这里好吗", category: "gentle_boundary", intensity: "medium", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-BND-004", text: "这部分改天再说", category: "gentle_boundary", intensity: "low", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-BND-005", text: "我想替你留点力气", category: "gentle_boundary", intensity: "warm-high", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-RPR-003", text: "我刚刚理解偏了", category: "repair", intensity: "medium", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-RPR-004", text: "我们重新来过", category: "repair", intensity: "medium", lengthTier: "short" }),
    Object.freeze({ id: "MRX-RPR-005", text: "我很在意有没有真的懂你", category: "repair", intensity: "warm-high", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-EMO-004", text: "我能想象", category: "emotional_holding", intensity: "medium", lengthTier: "short" }),
    Object.freeze({ id: "MRX-PRE-004", text: "我没走开", category: "presence", intensity: "low", lengthTier: "short" }),
    Object.freeze({ id: "MRX-CON-004", text: "然后呢", category: "continue", intensity: "low", lengthTier: "micro" }),
    Object.freeze({ id: "MRX-REA-004", text: "这不是你的错", category: "reassurance", intensity: "medium", lengthTier: "medium" }),
    Object.freeze({ id: "MRX-ACK-004", text: "好的", category: "acknowledgement", intensity: "low", lengthTier: "micro" })
  ]);

  function issue(code, path, message) {
    return Object.freeze({ code: code, path: path || "$", message: message });
  }

  function decodeForSafety(value) {
    try {
      return decodeURIComponent(value);
    } catch (_err) {
      return value;
    }
  }

  function validatePlaybackUrl(value) {
    var issues = [];
    var url = typeof value === "string" ? value.trim() : "";
    var lower = url.toLowerCase();
    var decoded = decodeForSafety(url).toLowerCase();
    if (!url) {
      issues.push(issue("playback_url_missing", "$.playbackUrl", "Playback URL is missing."));
      return issues;
    }
    if (url.indexOf(ROUTE_PREFIX) !== 0) {
      issues.push(issue("playback_url_bad_prefix", "$.playbackUrl", "Playback URL must use the micro_response_dev route prefix."));
    }
    if (
      url.indexOf("..") >= 0 ||
      url.indexOf("\\") >= 0 ||
      decoded.indexOf("..") >= 0 ||
      decoded.indexOf("\\") >= 0 ||
      lower.indexOf("%2e") >= 0 ||
      lower.indexOf("%2f") >= 0 ||
      lower.indexOf("%5c") >= 0 ||
      lower.indexOf("%00") >= 0 ||
      lower.indexOf("http://") >= 0 ||
      lower.indexOf("https://") >= 0 ||
      lower.indexOf("file://") >= 0 ||
      lower.indexOf("data:") >= 0 ||
      lower.indexOf("/data") >= 0 ||
      /^[a-z]:\\/i.test(url)
    ) {
      issues.push(issue("playback_url_unsafe", "$.playbackUrl", "Playback URL contains unsafe path or protocol markers."));
    }
    var tail = url.slice(ROUTE_PREFIX.length);
    if (!SAFE_WAV_RE.test(tail)) {
      issues.push(issue("playback_url_filename_unsafe", "$.playbackUrl", "Playback URL filename is not a safe wav filename."));
    }
    return issues;
  }

  function listAssets() {
    return ASSET_SOURCE.map(function (asset) {
      var playbackUrl = ROUTE_PREFIX + asset.id + ".wav";
      var urlIssues = validatePlaybackUrl(playbackUrl);
      return Object.freeze({
        assetId: asset.id,
        candidateId: asset.id,
        plannedAssetId: asset.id,
        text: asset.text,
        category: asset.category,
        intensity: asset.intensity,
        lengthTier: asset.lengthTier,
        playbackUrl: playbackUrl,
        urlSafe: urlIssues.length === 0,
        urlIssues: Object.freeze(urlIssues)
      });
    });
  }

  function normalizeVerdict(value) {
    var verdict = typeof value === "string" ? value.trim() : "";
    return VERDICT_STATES.indexOf(verdict) >= 0 ? verdict : "pending";
  }

  function normalizeTags(value) {
    if (!Array.isArray(value)) return [];
    var out = [];
    value.forEach(function (tag) {
      if (REVIEW_TAGS.indexOf(tag) >= 0 && out.indexOf(tag) < 0) out.push(tag);
    });
    return out;
  }

  function normalizeNote(value) {
    var note = typeof value === "string" ? value : "";
    if (note.length > 500) note = note.slice(0, 500);
    return note;
  }

  function buildExportPayload(verdictMap, nowMs) {
    var map = verdictMap && typeof verdictMap === "object" ? verdictMap : {};
    var assets = listAssets().map(function (asset) {
      var entry = map[asset.assetId] && typeof map[asset.assetId] === "object" ? map[asset.assetId] : {};
      return {
        asset_id: asset.assetId,
        candidate_id: asset.candidateId,
        text: asset.text,
        category: asset.category,
        intensity: asset.intensity,
        length_tier: asset.lengthTier,
        verdict: normalizeVerdict(entry.verdict),
        tags: normalizeTags(entry.tags),
        note: normalizeNote(entry.note)
      };
    });
    var counts = { pending: 0, pass: 0, reject: 0, reroll: 0, blocked: 0 };
    assets.forEach(function (a) { counts[a.verdict] = (counts[a.verdict] || 0) + 1; });
    return {
      wp: "WP-VOICE-MICRO-RESPONSE-BATCH02-AUDIO-AUDITION-STAGING-AND-REVIEW-UI",
      source_generation_doc: SOURCE_GENERATION_DOC,
      scope: "dev-only manual audition; not Owner verdict of record; no registry mutation; no runtime playback",
      count: assets.length,
      counts: counts,
      exported_at_ms: typeof nowMs === "number" && isFinite(nowMs) ? nowMs : null,
      assets: assets
    };
  }

  function readStoredVerdicts() {
    try {
      var storage = root.localStorage;
      if (!storage || typeof storage.getItem !== "function") return {};
      var raw = storage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_err) {
      return {};
    }
  }

  function writeStoredVerdicts(map) {
    try {
      var storage = root.localStorage;
      if (!storage || typeof storage.setItem !== "function") return false;
      storage.setItem(STORAGE_KEY, JSON.stringify(map || {}));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function createElement(doc, tagName, className, text) {
    var node = doc.createElement(tagName);
    if (className) node.className = className;
    if (typeof text !== "undefined") node.textContent = String(text);
    return node;
  }

  function clearElement(element) {
    if (!element) return;
    if (typeof element.replaceChildren === "function") {
      element.replaceChildren();
      return;
    }
    while (element.firstChild && typeof element.removeChild === "function") {
      element.removeChild(element.firstChild);
    }
  }

  function renderAssetCard(doc, asset, verdicts, onChange) {
    var card = createElement(doc, "section", "card micro-response-batch02-audition-card");
    card.setAttribute("data-asset-id", asset.assetId);

    var head = createElement(doc, "div", "card-head");
    var titleWrap = createElement(doc, "div", "");
    titleWrap.appendChild(createElement(doc, "h3", "", asset.assetId));
    titleWrap.appendChild(createElement(doc, "p", "summary-meta", asset.text));
    head.appendChild(titleWrap);
    card.appendChild(head);

    var meta = createElement(doc, "div", "toolbar");
    meta.appendChild(createElement(doc, "span", "pill", asset.category));
    meta.appendChild(createElement(doc, "span", "pill", "intensity=" + asset.intensity));
    meta.appendChild(createElement(doc, "span", "pill", "length=" + asset.lengthTier));
    card.appendChild(meta);

    if (!asset.urlSafe) {
      card.appendChild(createElement(doc, "p", "notice warn", "blocked; unsafe playback URL was not rendered."));
      return card;
    }

    card.appendChild(createElement(doc, "div", "summary-meta", "Safe URL: " + asset.playbackUrl));
    var media = doc.createElement("audio");
    media.setAttribute("controls", "controls");
    media.setAttribute("preload", "none");
    media.setAttribute("src", asset.playbackUrl);
    media.setAttribute("aria-label", "Manual Batch 02 micro-response audition control for " + asset.assetId);
    card.appendChild(media);

    var entry = verdicts[asset.assetId] && typeof verdicts[asset.assetId] === "object" ? verdicts[asset.assetId] : {};

    var verdictRow = createElement(doc, "div", "summary");
    verdictRow.appendChild(createElement(doc, "div", "label", "Verdict"));
    var select = doc.createElement("select");
    select.setAttribute("data-role", "verdict");
    select.setAttribute("data-asset-id", asset.assetId);
    VERDICT_STATES.forEach(function (stateValue) {
      var option = doc.createElement("option");
      option.setAttribute("value", stateValue);
      option.textContent = stateValue;
      if (normalizeVerdict(entry.verdict) === stateValue) option.setAttribute("selected", "selected");
      select.appendChild(option);
    });
    if (typeof select.addEventListener === "function") {
      select.addEventListener("change", function (ev) {
        var value = ev && ev.target ? ev.target.value : "pending";
        onChange(asset.assetId, "verdict", normalizeVerdict(value));
      });
    }
    verdictRow.appendChild(select);
    card.appendChild(verdictRow);

    var tagRow = createElement(doc, "div", "summary");
    tagRow.appendChild(createElement(doc, "div", "label", "Tags (optional)"));
    var storedTags = normalizeTags(entry.tags);
    REVIEW_TAGS.forEach(function (tag) {
      var labelEl = createElement(doc, "label", "pill-checkbox");
      var box = doc.createElement("input");
      box.setAttribute("type", "checkbox");
      box.setAttribute("data-role", "tag");
      box.setAttribute("data-asset-id", asset.assetId);
      box.setAttribute("data-tag", tag);
      if (storedTags.indexOf(tag) >= 0) box.setAttribute("checked", "checked");
      if (typeof box.addEventListener === "function") {
        box.addEventListener("change", function (ev) {
          var checked = ev && ev.target ? ev.target.checked : false;
          var current = normalizeTags((verdicts[asset.assetId] || {}).tags);
          var next = current.filter(function (t) { return t !== tag; });
          if (checked) next.push(tag);
          onChange(asset.assetId, "tags", normalizeTags(next));
        });
      }
      labelEl.appendChild(box);
      labelEl.appendChild(createElement(doc, "span", "", " " + tag));
      tagRow.appendChild(labelEl);
    });
    card.appendChild(tagRow);

    var noteRow = createElement(doc, "div", "summary");
    noteRow.appendChild(createElement(doc, "div", "label", "Note / reason / rewrite (optional)"));
    var note = doc.createElement("textarea");
    note.setAttribute("data-role", "note");
    note.setAttribute("data-asset-id", asset.assetId);
    note.setAttribute("rows", "2");
    note.value = normalizeNote(entry.note);
    if (typeof note.addEventListener === "function") {
      note.addEventListener("input", function (ev) {
        var value = ev && ev.target ? ev.target.value : "";
        onChange(asset.assetId, "note", normalizeNote(value));
      });
    }
    noteRow.appendChild(note);
    card.appendChild(noteRow);

    return card;
  }

  function renderBatch02AuditionReview(container, providedDoc) {
    if (!container) return Object.freeze({ ok: true, rendered: false, reason: "missing_container_noop" });
    var doc = providedDoc || container.ownerDocument || root.document;
    if (!doc || typeof doc.createElement !== "function") {
      return Object.freeze({ ok: false, rendered: false, reason: "document_unavailable" });
    }
    clearElement(container);

    var verdicts = readStoredVerdicts();
    function onChange(assetId, field, value) {
      var current = readStoredVerdicts();
      var entry = current[assetId] && typeof current[assetId] === "object" ? current[assetId] : {};
      entry[field] = value;
      current[assetId] = entry;
      writeStoredVerdicts(current);
      verdicts = current;
    }

    var card = createElement(doc, "section", "card micro-response-batch02-audition-review");
    card.setAttribute("data-micro-response-batch02-audition-review", "true");

    var head = createElement(doc, "div", "card-head");
    var titleWrap = createElement(doc, "div", "");
    titleWrap.appendChild(createElement(doc, "h2", "", "Batch 02 micro-response audition review"));
    titleWrap.appendChild(createElement(doc, "p", "summary-meta", "Dev-only / Manual audition / No runtime playback"));
    head.appendChild(titleWrap);
    card.appendChild(head);

    var pills = createElement(doc, "div", "toolbar");
    pills.appendChild(createElement(doc, "span", "pill", "Dev-only"));
    pills.appendChild(createElement(doc, "span", "pill", "Manual audition"));
    pills.appendChild(createElement(doc, "span", "pill", "No runtime playback"));
    pills.appendChild(createElement(doc, "span", "pill", "No autoplay"));
    pills.appendChild(createElement(doc, "span", "pill", "Verdict not of record"));
    card.appendChild(pills);

    var assets = listAssets();
    var list = createElement(doc, "div", "grid");
    assets.forEach(function (asset) {
      list.appendChild(renderAssetCard(doc, asset, verdicts, onChange));
    });
    card.appendChild(list);

    var exportWrap = createElement(doc, "div", "summary");
    exportWrap.appendChild(createElement(doc, "div", "label", "Export Owner review result (JSON)"));
    var exportArea = doc.createElement("textarea");
    exportArea.setAttribute("data-role", "export");
    exportArea.setAttribute("rows", "8");
    exportArea.setAttribute("readonly", "readonly");

    function refreshExport() {
      var now = (root.Date && typeof root.Date.now === "function") ? root.Date.now() : null;
      exportArea.value = JSON.stringify(buildExportPayload(readStoredVerdicts(), now), null, 2);
    }

    var exportBtn = doc.createElement("button");
    exportBtn.setAttribute("type", "button");
    exportBtn.setAttribute("data-role", "export-build");
    exportBtn.textContent = "Build / refresh export JSON";
    if (typeof exportBtn.addEventListener === "function") {
      exportBtn.addEventListener("click", refreshExport);
    }

    var copyBtn = doc.createElement("button");
    copyBtn.setAttribute("type", "button");
    copyBtn.setAttribute("data-role", "export-copy");
    copyBtn.textContent = "Copy export JSON";
    if (typeof copyBtn.addEventListener === "function") {
      copyBtn.addEventListener("click", function () {
        refreshExport();
        try {
          if (root.navigator && root.navigator.clipboard && typeof root.navigator.clipboard.writeText === "function") {
            root.navigator.clipboard.writeText(exportArea.value);
          }
        } catch (_err) { /* clipboard optional; textarea remains copyable */ }
      });
    }

    exportWrap.appendChild(exportBtn);
    exportWrap.appendChild(copyBtn);
    exportWrap.appendChild(exportArea);
    refreshExport();
    card.appendChild(exportWrap);

    container.appendChild(card);
    return Object.freeze({ ok: true, rendered: true, asset_count: assets.length });
  }

  function prepareSlotContainer(api) {
    if (!api || !api.defaultSlot || typeof api.defaultSlot.getContainer !== "function") return null;
    var container = api.defaultSlot.getContainer();
    if (!container) return null;
    container.hidden = false;
    if (typeof container.removeAttribute === "function") container.removeAttribute("hidden");
    if (typeof container.className === "string" && container.className.indexOf("developer-zone") < 0) {
      container.className = (container.className ? container.className + " " : "") + "grid developer-zone";
    }
    return container;
  }

  function registerBatch02AuditionReview() {
    var api = root.__joiDebugConsoleExtensionSlot__;
    if (!api || !api.defaultSlot || typeof api.registerDebugConsoleExtension !== "function") {
      return Object.freeze({ ok: false, reason: "extension_slot_unavailable" });
    }
    var result = api.registerDebugConsoleExtension(api.defaultSlot, {
      id: EXTENSION_ID,
      label: "Batch 02 micro-response audition review",
      category: "debug-console",
      description: "Dev-only manual audition review / No runtime playback",
      version: VERSION,
      render: function (mount) {
        renderBatch02AuditionReview(mount);
      }
    });
    if (result.ok || result.reason === "duplicate_extension_id") {
      prepareSlotContainer(api);
      if (typeof api.renderDebugConsoleExtensions === "function") {
        api.renderDebugConsoleExtensions(api.defaultSlot, Object.freeze({
          manual_audition_only: true,
          runtime_effect: false,
          playback_started: false,
          client_event_emitted: false
        }));
      }
      return Object.freeze({ ok: true, reason: result.reason || "registered", registered: result.ok === true });
    }
    return result;
  }

  var reviewApi = Object.freeze({
    version: VERSION,
    extensionId: EXTENSION_ID,
    routePrefix: ROUTE_PREFIX,
    storageKey: STORAGE_KEY,
    verdictStates: VERDICT_STATES,
    reviewTags: REVIEW_TAGS,
    listAssets: listAssets,
    validatePlaybackUrl: validatePlaybackUrl,
    buildExportPayload: buildExportPayload,
    renderBatch02AuditionReview: renderBatch02AuditionReview,
    registerBatch02AuditionReview: registerBatch02AuditionReview
  });

  if (!root.__joiMicroResponseBatch02AuditionReview__) {
    root.__joiMicroResponseBatch02AuditionReview__ = reviewApi;
  }
  registerBatch02AuditionReview();
})(typeof window !== "undefined" ? window : globalThis);
