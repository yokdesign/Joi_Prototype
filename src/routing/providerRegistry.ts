/**
 * DefaultProviderRegistry — implements ProviderRegistry (§17 §9).
 *
 * Responsibilities:
 *   - Register ModelProvider instances by role
 *   - Track per-provider health state (healthy → degraded → down)
 *   - Resolve a healthy provider for a given role (with fallback ordering)
 *   - Cooldown management for down providers
 *   - Failure/recovery reporting with reason audit trail
 *   - Health state change callback for event emission
 */

import type {
  ModelProvider,
  ProviderFailureReason,
  ProviderHealthConfig,
  ProviderHealthState,
  ProviderRegistry,
  RoutedModelRole,
} from "./routingTypes.js";

const DEFAULT_HEALTH_CONFIG: ProviderHealthConfig = {
  failuresToDegraded: 2,
  failuresToDown: 5,
  successesToRecover: 3,
  cooldownMs: 30_000,
};

interface ProviderEntry {
  provider: ModelProvider;
  health: ProviderHealthState;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  lastFailureAt: number;
  lastFailureReason: ProviderFailureReason | null;
  downSince: number | null;
}

/** Callback when a provider's health state changes */
export type HealthChangeCallback = (
  providerId: string,
  role: RoutedModelRole,
  previousHealth: ProviderHealthState,
  currentHealth: ProviderHealthState,
  consecutiveFailures: number,
  reason: ProviderFailureReason,
) => void;

export class DefaultProviderRegistry implements ProviderRegistry {
  private readonly providers = new Map<string, ProviderEntry>();
  private readonly roleIndex = new Map<RoutedModelRole, string[]>();
  private readonly config: ProviderHealthConfig;
  private readonly onHealthChange: HealthChangeCallback | null;

  constructor(
    config: Partial<ProviderHealthConfig> = {},
    onHealthChange?: HealthChangeCallback,
  ) {
    this.config = { ...DEFAULT_HEALTH_CONFIG, ...config };
    this.onHealthChange = onHealthChange ?? null;
  }

  register(provider: ModelProvider): void {
    const entry: ProviderEntry = {
      provider,
      health: "healthy",
      consecutiveFailures: 0,
      consecutiveSuccesses: 0,
      lastFailureAt: 0,
      lastFailureReason: null,
      downSince: null,
    };
    this.providers.set(provider.providerId, entry);

    const roleList = this.roleIndex.get(provider.role) ?? [];
    if (!roleList.includes(provider.providerId)) {
      roleList.push(provider.providerId);
    }
    this.roleIndex.set(provider.role, roleList);
  }

  getProvidersByRole(role: RoutedModelRole): ModelProvider[] {
    const ids = this.roleIndex.get(role) ?? [];
    return ids
      .map((id) => this.providers.get(id)?.provider)
      .filter((p): p is ModelProvider => p !== undefined);
  }

  getProviderById(id: string): ModelProvider | undefined {
    return this.providers.get(id)?.provider;
  }

  /** §17 §9: getHealth(role?) → Record<providerId, ProviderHealthState> */
  getHealth(role?: RoutedModelRole): Record<string, ProviderHealthState> {
    const result: Record<string, ProviderHealthState> = {};
    if (role) {
      const ids = this.roleIndex.get(role) ?? [];
      for (const id of ids) {
        const entry = this.providers.get(id);
        if (entry) result[id] = entry.health;
      }
    } else {
      for (const [id, entry] of this.providers) {
        result[id] = entry.health;
      }
    }
    return result;
  }

  /** Convenience: single provider health lookup */
  getHealthById(providerId: string): ProviderHealthState {
    return this.providers.get(providerId)?.health ?? "down";
  }

  resolveHealthyProvider(role: RoutedModelRole): ModelProvider | undefined {
    const ids = this.roleIndex.get(role) ?? [];
    const now = Date.now();

    // Priority 1: healthy providers
    for (const id of ids) {
      const entry = this.providers.get(id);
      if (entry && entry.health === "healthy") return entry.provider;
    }

    // Priority 2: degraded providers
    for (const id of ids) {
      const entry = this.providers.get(id);
      if (entry && entry.health === "degraded") return entry.provider;
    }

    // Priority 3: down providers past cooldown
    for (const id of ids) {
      const entry = this.providers.get(id);
      if (
        entry &&
        entry.health === "down" &&
        entry.downSince !== null &&
        now - entry.downSince >= this.config.cooldownMs
      ) {
        // Promote to degraded for retry
        entry.health = "degraded";
        entry.consecutiveFailures = this.config.failuresToDegraded;
        entry.downSince = null;
        return entry.provider;
      }
    }

    return undefined;
  }

  /** §17 §9: reason is required for audit trail */
  reportProviderFailure(providerId: string, reason: ProviderFailureReason): void {
    const entry = this.providers.get(providerId);
    if (!entry) return;

    const previousHealth = entry.health;
    entry.consecutiveFailures++;
    entry.consecutiveSuccesses = 0;
    entry.lastFailureAt = Date.now();
    entry.lastFailureReason = reason;

    if (entry.consecutiveFailures >= this.config.failuresToDown) {
      entry.health = "down";
      entry.downSince = Date.now();
    } else if (entry.consecutiveFailures >= this.config.failuresToDegraded) {
      entry.health = "degraded";
    }

    // Emit health change event when state transitions
    if (entry.health !== previousHealth && this.onHealthChange) {
      this.onHealthChange(
        providerId,
        entry.provider.role,
        previousHealth,
        entry.health,
        entry.consecutiveFailures,
        reason,
      );
    }
  }

  reportProviderRecovery(providerId: string): void {
    const entry = this.providers.get(providerId);
    if (!entry) return;

    entry.consecutiveSuccesses++;
    entry.consecutiveFailures = 0;

    if (entry.consecutiveSuccesses >= this.config.successesToRecover) {
      entry.health = "healthy";
      entry.downSince = null;
    }
  }

  /** Snapshot for debugging / observability */
  snapshot(): Record<string, { health: ProviderHealthState; failures: number; successes: number }> {
    const result: Record<string, { health: ProviderHealthState; failures: number; successes: number }> = {};
    for (const [id, entry] of this.providers) {
      result[id] = {
        health: entry.health,
        failures: entry.consecutiveFailures,
        successes: entry.consecutiveSuccesses,
      };
    }
    return result;
  }
}
