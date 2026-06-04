import type {
  DebugSnapshotDiagnostics,
  DebugSnapshotPayload,
} from "../debug/debugSnapshot.js";
import type { ServerMessage } from "../types.js";
import {
  attachMicroResponseRuntimeSummaryToDebugSnapshotPayload,
  createMicroResponseRuntimeSnapshotDiagnostics,
  MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE,
} from "./microResponseRuntimeSnapshotSummaryAdapter.js";
import type {
  MicroResponseRuntimeSnapshotSummaryAdapterIssue,
} from "./microResponseRuntimeSnapshotSummaryAdapter.js";

export const MICRO_RESPONSE_PRECOMPUTED_SNAPSHOT_WIRING_VERSION =
  "micro-response-precomputed-snapshot-wiring-v1" as const;

export const MICRO_RESPONSE_SNAPSHOT_SUMMARY_ENV_GATE =
  "JOI_DEBUG_SNAPSHOT_MICRO_RESPONSE_SUMMARY" as const;

export type MicroResponsePrecomputedSnapshotWiringStatus =
  | "attached"
  | "absent"
  | "rejected";

export interface MicroResponsePrecomputedSnapshotWiringResult<T> {
  readonly ok: boolean;
  readonly status: MicroResponsePrecomputedSnapshotWiringStatus;
  readonly value: T;
  readonly issues: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[];
  readonly warnings: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[];
}

export interface MicroResponseSnapshotProvider {
  getSnapshot(sessionId: string, diagnostics?: DebugSnapshotDiagnostics): ServerMessage;
}

export interface MicroResponsePrecomputedSnapshotOptions {
  readonly diagnostics?: DebugSnapshotDiagnostics;
}

type DebugSnapshotMessage = Extract<ServerMessage, { type: "debug_snapshot" }> & {
  readonly payload: DebugSnapshotPayload;
};

function issue(
  code: string,
  path: string,
  message: string,
): MicroResponseRuntimeSnapshotSummaryAdapterIssue {
  return { source: "adapter", code, path, message };
}

function result<T>(
  ok: boolean,
  status: MicroResponsePrecomputedSnapshotWiringStatus,
  value: T,
  issues: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[] = [],
  warnings: readonly MicroResponseRuntimeSnapshotSummaryAdapterIssue[] = [],
): MicroResponsePrecomputedSnapshotWiringResult<T> {
  return { ok, status, value, issues, warnings };
}

function isSummaryMissing(summary: unknown): boolean {
  return summary == null;
}

export function isMicroResponseSnapshotSummaryWiringEnabled(
  envLike: Readonly<Record<string, string | undefined | null>> = {},
): boolean {
  return envLike[MICRO_RESPONSE_SNAPSHOT_SUMMARY_ENV_GATE] === "true";
}

export function createMicroResponsePrecomputedSnapshotDiagnostics(
  summary: unknown,
): MicroResponsePrecomputedSnapshotWiringResult<DebugSnapshotDiagnostics | null> {
  if (isSummaryMissing(summary)) {
    return result(true, "absent", null);
  }

  const diagnostics = createMicroResponseRuntimeSnapshotDiagnostics(summary);
  if (!diagnostics.ok || diagnostics.value === undefined) {
    return result(false, "rejected", null, diagnostics.issues, diagnostics.warnings);
  }

  return result(true, "attached", diagnostics.value, [], diagnostics.warnings);
}

export function attachPrecomputedMicroResponseSummaryToSnapshotPayload(
  payload: DebugSnapshotPayload,
  summary: unknown,
): MicroResponsePrecomputedSnapshotWiringResult<DebugSnapshotPayload> {
  if (isSummaryMissing(summary)) {
    return result(true, "absent", payload);
  }

  const attached = attachMicroResponseRuntimeSummaryToDebugSnapshotPayload(payload, summary);
  if (!attached.ok || attached.value === undefined) {
    return result(false, "rejected", payload, attached.issues, attached.warnings);
  }

  return result(true, "attached", attached.value, [], attached.warnings);
}

export function attachPrecomputedMicroResponseSummaryToSnapshot(
  snapshot: ServerMessage,
  summary: unknown,
): MicroResponsePrecomputedSnapshotWiringResult<ServerMessage> {
  if (snapshot.type !== "debug_snapshot") {
    return result(false, "rejected", snapshot, [
      issue(
        "PRECOMPUTED_WIRING_NOT_DEBUG_SNAPSHOT",
        "$.type",
        "Precomputed micro-response summary wiring only accepts debug_snapshot messages.",
      ),
    ]);
  }

  if (isSummaryMissing(summary)) {
    return result(true, "absent", snapshot);
  }

  const debugSnapshot = snapshot as DebugSnapshotMessage;
  const payload = attachPrecomputedMicroResponseSummaryToSnapshotPayload(
    debugSnapshot.payload,
    summary,
  );
  if (!payload.ok) {
    return result(false, "rejected", snapshot, payload.issues, payload.warnings);
  }
  if (payload.status === "absent") {
    return result(true, "absent", snapshot, [], payload.warnings);
  }

  return result(
    true,
    "attached",
    {
      ...debugSnapshot,
      payload: payload.value,
    },
    [],
    payload.warnings,
  );
}

export function getSnapshotWithPrecomputedMicroResponseSummary(
  provider: MicroResponseSnapshotProvider,
  sessionId: string,
  summary: unknown,
  options: MicroResponsePrecomputedSnapshotOptions = {},
): MicroResponsePrecomputedSnapshotWiringResult<ServerMessage> {
  const snapshot = provider.getSnapshot(sessionId, options.diagnostics);
  return attachPrecomputedMicroResponseSummaryToSnapshot(snapshot, summary);
}

export {
  MICRO_RESPONSE_RUNTIME_SNAPSHOT_DIAGNOSTICS_NAMESPACE,
};
