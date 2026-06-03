(function (root) {
  "use strict";

  var VERSION = "debug-console-extension-slot-v1";
  var DEFAULT_CONTAINER_ID = "debugConsoleExtensionSlot";
  var EXTENSION_ID_PATTERN = /^[a-z][a-z0-9_-]{2,63}$/;
  var MAX_SCAN_DEPTH = 6;

  var FORBIDDEN_PAYLOAD_KEYS = Object.freeze([
    "audio",
    "audio_blob",
    "audio_bytes",
    "audio_base64",
    "base64_audio",
    "raw_audio",
    "pcm",
    "wav",
    "opus",
    "mp3",
    "source_wav",
    "prompt_wav",
    "reference_audio",
    "raw_transcript",
    "opc_path",
    "local_audio_path",
    "client_message",
    "server_message",
    "ws_payload",
    "endpoint"
  ]);

  var FORBIDDEN_TRUTHY_KEYS = Object.freeze([
    "playback_started",
    "client_event_emitted",
    "runtime_effect",
    "network_request_started",
    "ws_event_sent"
  ]);

  var FORBIDDEN_WORDING = Object.freeze([
    "played",
    "spoken",
    "sent to client",
    "heard by user",
    "runtime emitted",
    "micro-response triggered"
  ]);

  function hasOwn(value, key) {
    return Object.prototype.hasOwnProperty.call(value, key);
  }

  function isRecord(value) {
    return value !== null && typeof value === "object";
  }

  function issue(path, reason) {
    return Object.freeze({ path: path || "$", reason: reason });
  }

  function makeResult(ok, fields) {
    var result = { ok: !!ok };
    Object.keys(fields || {}).forEach(function (key) {
      result[key] = fields[key];
    });
    return Object.freeze(result);
  }

  function toSafeText(value, fallback) {
    var text = typeof value === "string" ? value.trim() : "";
    return text || fallback || "";
  }

  function validateDebugConsoleExtensionPayload(payload) {
    var issues = [];
    var seen = [];

    function scan(value, path, key, depth) {
      var normalizedKey = String(key || "").toLowerCase();
      if (normalizedKey && FORBIDDEN_PAYLOAD_KEYS.indexOf(normalizedKey) >= 0) {
        issues.push(issue(path, "forbidden_payload_key"));
      }
      if (
        normalizedKey &&
        FORBIDDEN_TRUTHY_KEYS.indexOf(normalizedKey) >= 0 &&
        value === true
      ) {
        issues.push(issue(path, "forbidden_truthy_side_effect_flag"));
      }
      if (typeof value === "string") {
        var lower = value.toLowerCase();
        FORBIDDEN_WORDING.forEach(function (word) {
          if (lower.indexOf(word) >= 0) {
            issues.push(issue(path, "forbidden_runtime_effect_wording"));
          }
        });
        if (lower.indexOf("/data/joi-voice-lab/") >= 0) {
          issues.push(issue(path, "forbidden_opc_local_path"));
        }
      }
      if (!isRecord(value) || depth >= MAX_SCAN_DEPTH) return;
      if (seen.indexOf(value) >= 0) return;
      seen.push(value);
      if (Array.isArray(value)) {
        value.forEach(function (item, index) {
          scan(item, path + "[" + index + "]", index, depth + 1);
        });
        return;
      }
      Object.keys(value).forEach(function (childKey) {
        scan(value[childKey], path + "." + childKey, childKey, depth + 1);
      });
    }

    scan(payload, "$", "", 0);
    return makeResult(issues.length === 0, { issues: Object.freeze(issues.slice()) });
  }

  function validateExtension(extension) {
    var issues = [];
    if (!isRecord(extension) || Array.isArray(extension)) {
      return makeResult(false, { issues: Object.freeze([issue("$", "extension_must_be_object")]) });
    }
    var id = toSafeText(extension.id);
    if (!EXTENSION_ID_PATTERN.test(id)) {
      issues.push(issue("$.id", "invalid_extension_id"));
    }
    if (hasOwn(extension, "render") && typeof extension.render !== "function") {
      issues.push(issue("$.render", "render_must_be_function"));
    }
    var metadataPayload = {
      id: id,
      label: toSafeText(extension.label, id),
      description: toSafeText(extension.description),
      category: toSafeText(extension.category, "debug-console"),
      version: toSafeText(extension.version, "v1")
    };
    var payloadResult = validateDebugConsoleExtensionPayload(metadataPayload);
    if (!payloadResult.ok) {
      payloadResult.issues.forEach(function (payloadIssue) {
        issues.push(payloadIssue);
      });
    }
    if (issues.length > 0) {
      return makeResult(false, { issues: Object.freeze(issues.slice()) });
    }
    return makeResult(true, {
      metadata: Object.freeze(metadataPayload),
      issues: Object.freeze([])
    });
  }

  function resolveContainer(options) {
    if (options && hasOwn(options, "container")) {
      return options.container || null;
    }
    var doc = options && options.document ? options.document : root.document;
    var containerId = options && options.containerId ? options.containerId : DEFAULT_CONTAINER_ID;
    if (!doc || typeof doc.getElementById !== "function") return null;
    return doc.getElementById(containerId);
  }

  function createDebugConsoleExtensionSlot(options) {
    var opts = options || {};
    var state = {
      container: resolveContainer(opts),
      registry: [],
      ids: Object.create(null)
    };
    var slot = {
      version: VERSION,
      slotId: toSafeText(opts.slotId, DEFAULT_CONTAINER_ID),
      hasContainer: function () {
        return !!state.container;
      },
      getContainer: function () {
        return state.container || null;
      },
      listExtensions: function () {
        return state.registry.map(function (entry) {
          return entry.metadata;
        });
      },
      getExtension: function (id) {
        var entry = state.ids[String(id || "")];
        return entry ? entry.metadata : null;
      }
    };
    Object.defineProperty(slot, "__debugConsoleExtensionSlotState", {
      enumerable: false,
      value: state
    });
    return Object.freeze(slot);
  }

  function stateFor(slot) {
    if (!slot || !slot.__debugConsoleExtensionSlotState) return null;
    return slot.__debugConsoleExtensionSlotState;
  }

  function registerDebugConsoleExtension(slot, extension) {
    var state = stateFor(slot);
    if (!state) {
      return makeResult(false, { reason: "invalid_slot" });
    }
    var validation = validateExtension(extension);
    if (!validation.ok) {
      return makeResult(false, { reason: "invalid_extension", issues: validation.issues });
    }
    var id = validation.metadata.id;
    if (state.ids[id]) {
      return makeResult(false, { reason: "duplicate_extension_id", id: id });
    }
    var entry = Object.freeze({
      metadata: validation.metadata,
      render: typeof extension.render === "function" ? extension.render : null
    });
    state.registry.push(entry);
    state.ids[id] = entry;
    return makeResult(true, { id: id, registered: true });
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

  function createMount(container, metadata) {
    var doc = container.ownerDocument || root.document;
    if (!doc || typeof doc.createElement !== "function") return null;
    var mount = doc.createElement("section");
    mount.className = "debug-console-extension";
    mount.setAttribute("data-debug-console-extension-id", metadata.id);
    mount.setAttribute("aria-label", metadata.label);
    var heading = doc.createElement("div");
    heading.className = "debug-console-extension-title";
    heading.textContent = metadata.label;
    mount.appendChild(heading);
    return mount;
  }

  function renderDebugConsoleExtensions(slot, payload) {
    var state = stateFor(slot);
    if (!state) {
      return makeResult(false, { reason: "invalid_slot", rendered: 0 });
    }
    var payloadResult = validateDebugConsoleExtensionPayload(payload || {});
    if (!payloadResult.ok) {
      return makeResult(false, {
        reason: "invalid_payload",
        rendered: 0,
        issues: payloadResult.issues
      });
    }
    if (!state.container) {
      return makeResult(true, {
        reason: "missing_container_noop",
        rendered: 0,
        skipped: true
      });
    }
    clearElement(state.container);
    var rendered = 0;
    var errors = [];
    state.registry.forEach(function (entry) {
      var mount = createMount(state.container, entry.metadata);
      if (!mount) {
        errors.push(issue(entry.metadata.id, "mount_create_failed"));
        return;
      }
      try {
        if (entry.render) {
          var returned = entry.render(mount, Object.freeze({
            metadata: entry.metadata,
            payload: Object.freeze(payload || {})
          }));
          if (returned && typeof mount.appendChild === "function") {
            mount.appendChild(returned);
          }
        }
        state.container.appendChild(mount);
        rendered += 1;
      } catch (_err) {
        errors.push(issue(entry.metadata.id, "extension_render_failed"));
      }
    });
    return makeResult(errors.length === 0, {
      rendered: rendered,
      errors: Object.freeze(errors.slice())
    });
  }

  var defaultSlot = createDebugConsoleExtensionSlot({ containerId: DEFAULT_CONTAINER_ID });
  var api = Object.freeze({
    version: VERSION,
    defaultSlot: defaultSlot,
    createDebugConsoleExtensionSlot: createDebugConsoleExtensionSlot,
    registerDebugConsoleExtension: registerDebugConsoleExtension,
    renderDebugConsoleExtensions: renderDebugConsoleExtensions,
    validateDebugConsoleExtensionPayload: validateDebugConsoleExtensionPayload
  });

  if (!root.__joiDebugConsoleExtensionSlot__) {
    root.__joiDebugConsoleExtensionSlot__ = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
