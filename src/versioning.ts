/**
 * Schema Versioning — ES-06 compliance.
 *
 * Centralizes schema_version constants and provides a migration-check utility
 * for detecting version drift across message envelopes.
 */

export const SCHEMA_VERSIONS = {
  ENVELOPE: "1.1" as const,
  ENVELOPE_LEGACY: "1.0" as const,

  DUPLEX_STATE: "1.0" as const,
  EMOTION_HYPOTHESIS: "1.0" as const,
  SAFETY_FALLBACK: "1.0" as const,
  USER_STATE_VECTOR: "1.0" as const,
  SESSION_SUMMARY: "1.0" as const,
  STRATEGY_PLAN: "1.0" as const,
  AVATAR_CONTROL: "1.0" as const,
  LOCAL_FEEDBACK: "1.0" as const,
  TURN_METRICS: "1.0" as const,
} as const;

export type EnvelopeSchemaVersion = typeof SCHEMA_VERSIONS.ENVELOPE | typeof SCHEMA_VERSIONS.ENVELOPE_LEGACY;

export function isSchemaVersionSupported(version: string): version is EnvelopeSchemaVersion {
  return version === SCHEMA_VERSIONS.ENVELOPE || version === SCHEMA_VERSIONS.ENVELOPE_LEGACY;
}

/**
 * Check if a schema_version field needs migration.
 * Returns the target version if migration is needed, null otherwise.
 */
export function checkSchemaMigration(
  currentVersion: string,
  domain: keyof typeof SCHEMA_VERSIONS
): string | null {
  const target = SCHEMA_VERSIONS[domain];
  if (currentVersion === target) return null;
  return target;
}
