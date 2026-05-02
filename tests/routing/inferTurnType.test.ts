/**
 * inferTurnType unit tests
 */

import { describe, it, expect } from "vitest";
import { inferTurnType } from "../../src/routing/inferTurnType.js";

describe("inferTurnType", () => {
  it("maps backchannel_only to backchannel", () => {
    expect(inferTurnType("backchannel_only", 0)).toBe("backchannel");
  });

  it("maps pause_fill_only to pause_fill", () => {
    expect(inferTurnType("pause_fill_only", 0)).toBe("pause_fill");
  });

  it("maps fallback_safe_reply to critical_boundary", () => {
    expect(inferTurnType("fallback_safe_reply", 0)).toBe("critical_boundary");
  });

  it("maps concise_safe_reply with high risk to critical_boundary", () => {
    expect(inferTurnType("concise_safe_reply", 2)).toBe("critical_boundary");
    expect(inferTurnType("concise_safe_reply", 3)).toBe("critical_boundary");
  });

  it("maps concise_safe_reply with low risk to affective_ack", () => {
    expect(inferTurnType("concise_safe_reply", 0)).toBe("affective_ack");
    expect(inferTurnType("concise_safe_reply", 1)).toBe("affective_ack");
  });

  it("defaults to everyday for normal output", () => {
    expect(inferTurnType("full_response", 0)).toBe("everyday");
    expect(inferTurnType("normal", 0)).toBe("everyday");
    expect(inferTurnType("", 0)).toBe("everyday");
  });
});
