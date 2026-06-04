import type { SessionRecord } from "../types.js";

type JsonPrimitive = string | number | boolean | null;

export type RedactionSafeDebugPayload =
  | JsonPrimitive
  | readonly RedactionSafeDebugPayload[]
  | { readonly [key: string]: RedactionSafeDebugPayload };

export type DebugSnapshotDiagnostics = Readonly<Record<string, RedactionSafeDebugPayload>>;

export type DebugSnapshotPayload = {
  session: SessionRecord;
  /**
   * Dev/debug-only diagnostics envelope. Entries are read-only summaries, not
   * client commands, runtime decisions, provider calls, or playback signals.
   * Feature-specific namespaces must pass their own validators before insertion.
   */
  diagnostics?: DebugSnapshotDiagnostics;
};

export type DebugSnapshotValidationIssue = {
  path: string;
  reason:
    | "forbidden_key"
    | "forbidden_value"
    | "invalid_namespace"
    | "not_json_safe";
  detail: string;
};

export type DebugSnapshotDiagnosticsValidation = {
  ok: boolean;
  issues: DebugSnapshotValidationIssue[];
  diagnostics?: DebugSnapshotDiagnostics;
};

const SAFE_NAMESPACE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/u;

const FORBIDDEN_KEY_COMPACTS = new Set([
  "rawtranscript",
  "transcript",
  "rawusertext",
  "audiobase64",
  "base64audio",
  "rawaudio",
  "audiobytes",
  "localaudiopath",
  "promptwav",
  "referenceaudio",
]);

const FORBIDDEN_VALUE_MARKERS = [
  "/data/joi-voice-lab/",
  "audio_base64",
  "base64_audio",
  "raw_audio",
  "audio_bytes",
  "prompt_wav",
  "reference_audio",
  "-----begin",
  "sk-",
  "ghp_",
  "gho_",
  "ghs_",
  "ghu_",
  "ghr_",
] as const;

function compactKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/gu, "");
}

function issue(
  path: string,
  reason: DebugSnapshotValidationIssue["reason"],
  detail: string,
): DebugSnapshotValidationIssue {
  return { path, reason, detail };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value == null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isForbiddenKey(key: string): boolean {
  return FORBIDDEN_KEY_COMPACTS.has(compactKey(key));
}

function forbiddenValueMarker(value: string): string | null {
  const lower = value.toLowerCase();
  return FORBIDDEN_VALUE_MARKERS.find((marker) => lower.includes(marker)) ?? null;
}

function sanitizeValue(
  value: unknown,
  path: string,
  issues: DebugSnapshotValidationIssue[],
): RedactionSafeDebugPayload | undefined {
  if (value === null) return null;

  if (typeof value === "string") {
    const marker = forbiddenValueMarker(value);
    if (marker != null) {
      issues.push(issue(path, "forbidden_value", `contains forbidden marker: ${marker}`));
      return undefined;
    }
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      issues.push(issue(path, "not_json_safe", "number must be finite"));
      return undefined;
    }
    return value;
  }

  if (typeof value === "boolean") return value;

  if (Array.isArray(value)) {
    const next: RedactionSafeDebugPayload[] = [];
    value.forEach((item, index) => {
      const sanitized = sanitizeValue(item, `${path}[${index}]`, issues);
      if (sanitized !== undefined) next.push(sanitized);
    });
    return next;
  }

  if (isPlainObject(value)) {
    const next: Record<string, RedactionSafeDebugPayload> = {};
    for (const [key, child] of Object.entries(value)) {
      const childPath = `${path}.${key}`;
      if (isForbiddenKey(key)) {
        issues.push(issue(childPath, "forbidden_key", `forbidden diagnostics field: ${key}`));
        continue;
      }
      const sanitized = sanitizeValue(child, childPath, issues);
      if (sanitized !== undefined) next[key] = sanitized;
    }
    return next;
  }

  issues.push(issue(path, "not_json_safe", `unsupported value type: ${typeof value}`));
  return undefined;
}

export function sanitizeDebugSnapshotDiagnostics(
  diagnostics: unknown,
): DebugSnapshotDiagnosticsValidation {
  const issues: DebugSnapshotValidationIssue[] = [];

  if (diagnostics === undefined) {
    return { ok: true, issues };
  }

  if (!isPlainObject(diagnostics)) {
    return {
      ok: false,
      issues: [issue("diagnostics", "not_json_safe", "diagnostics must be a plain object")],
    };
  }

  const sanitized: Record<string, RedactionSafeDebugPayload> = {};
  for (const [namespace, payload] of Object.entries(diagnostics)) {
    const namespacePath = `diagnostics.${namespace}`;
    if (!SAFE_NAMESPACE_PATTERN.test(namespace)) {
      issues.push(issue(namespacePath, "invalid_namespace", "namespace must match /^[a-z][a-z0-9_]{0,63}$/"));
      continue;
    }
    if (isForbiddenKey(namespace)) {
      issues.push(issue(namespacePath, "forbidden_key", `forbidden diagnostics namespace: ${namespace}`));
      continue;
    }
    const namespacePayload = sanitizeValue(payload, namespacePath, issues);
    if (namespacePayload !== undefined) sanitized[namespace] = namespacePayload;
  }

  return {
    ok: issues.length === 0,
    issues,
    diagnostics: sanitized,
  };
}

export function validateDebugSnapshotDiagnostics(diagnostics: unknown): DebugSnapshotDiagnosticsValidation {
  return sanitizeDebugSnapshotDiagnostics(diagnostics);
}

export function createDebugSnapshotPayload(
  session: SessionRecord,
  diagnostics?: unknown,
): DebugSnapshotPayload {
  const payload: DebugSnapshotPayload = { session };
  if (diagnostics !== undefined) {
    payload.diagnostics = sanitizeDebugSnapshotDiagnostics(diagnostics).diagnostics ?? {};
  }
  return payload;
}
