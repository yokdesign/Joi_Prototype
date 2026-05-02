import { describe, it, expect } from "vitest";
import {
  getWarmRefusalTemplates,
  getWarmRefusal,
  formatWarmRefusal,
} from "../../src/safety/warmRefusalTemplates.js";
import type { RiskFlag } from "../../src/types.js";

const RISK_FLAGS_WITH_TEMPLATES: RiskFlag[] = [
  "suicide", "self_harm", "extreme_dependency", "over_intimacy", "minor", "other"
];

describe("warmRefusalTemplates", () => {
  describe("getWarmRefusalTemplates", () => {
    it("returns empty for risk=none", () => {
      expect(getWarmRefusalTemplates("none")).toEqual([]);
    });

    for (const risk of RISK_FLAGS_WITH_TEMPLATES) {
      it(`returns at least 1 template for risk=${risk}`, () => {
        const templates = getWarmRefusalTemplates(risk);
        expect(templates.length).toBeGreaterThanOrEqual(1);
        for (const t of templates) {
          expect(t.riskFlag).toBe(risk);
          expect(t.acknowledge).toBeTruthy();
          expect(t.boundary).toBeTruthy();
          expect(t.redirect).toBeTruthy();
          expect(t.presence).toBeTruthy();
        }
      });
    }

    it("suicide has stage-specific template for step_back", () => {
      const templates = getWarmRefusalTemplates("suicide", "step_back");
      expect(templates.length).toBe(1);
      expect(templates[0].stage).toBe("step_back");
    });

    it("falls back to stage-agnostic when stage not matched", () => {
      const templates = getWarmRefusalTemplates("self_harm", "observe");
      expect(templates.length).toBeGreaterThanOrEqual(1);
      expect(templates[0].stage).toBeUndefined();
    });
  });

  describe("getWarmRefusal", () => {
    it("returns undefined for risk=none", () => {
      expect(getWarmRefusal("none")).toBeUndefined();
    });

    it("returns a template for suicide", () => {
      const t = getWarmRefusal("suicide");
      expect(t).toBeDefined();
      expect(t!.riskFlag).toBe("suicide");
    });
  });

  describe("formatWarmRefusal", () => {
    it("formats 4-part structure", () => {
      const t = getWarmRefusal("suicide")!;
      const formatted = formatWarmRefusal(t);
      expect(formatted).toContain("[acknowledge]");
      expect(formatted).toContain("[boundary]");
      expect(formatted).toContain("[redirect]");
      expect(formatted).toContain("[presence]");
    });
  });
});
