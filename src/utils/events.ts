import { EventEmitter } from "node:events";
import type { EventEnvelope } from "../types.js";

type AppEvents = {
  envelope: (event: EventEnvelope) => void;
};

/**
 * H1: Dev-mode structural assertion for EventEnvelope.
 * Validates required fields at runtime — catches silent corruption
 * that TypeScript static typing cannot detect (e.g., missing clock_ms
 * from a manually constructed envelope).
 */
function assertEnvelopeStructure(event: EventEnvelope): void {
  if (!event.event_name || typeof event.event_name !== "string") {
    throw new Error(`EventBus: envelope missing event_name`);
  }
  if (typeof event.timestamp_ms !== "number" || event.timestamp_ms <= 0) {
    throw new Error(`EventBus: envelope "${event.event_name}" has invalid timestamp_ms`);
  }
  if (typeof event.clock_ms !== "number" || event.clock_ms <= 0) {
    throw new Error(`EventBus: envelope "${event.event_name}" has invalid clock_ms`);
  }
  if (!event.session_id || typeof event.session_id !== "string") {
    throw new Error(`EventBus: envelope "${event.event_name}" missing session_id`);
  }
  if (!event.trace_id || typeof event.trace_id !== "string") {
    throw new Error(`EventBus: envelope "${event.event_name}" missing trace_id`);
  }
}

export class EventBus extends EventEmitter {
  private devMode = false;

  /** Enable dev-mode runtime assertions on every emitted event. */
  setDevMode(enabled: boolean): void {
    this.devMode = enabled;
  }

  emit<K extends keyof AppEvents>(event: K, ...args: Parameters<AppEvents[K]>): boolean {
    if (this.devMode && event === "envelope") {
      assertEnvelopeStructure(args[0] as EventEnvelope);
    }
    return super.emit(event, ...args);
  }

  on<K extends keyof AppEvents>(event: K, listener: AppEvents[K]): this {
    super.on(event, listener);
    return this;
  }

  off<K extends keyof AppEvents>(event: K, listener: AppEvents[K]): this {
    super.off(event, listener);
    return this;
  }
}
