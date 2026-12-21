import { describe, expect, it } from "vitest";
import { PROVIDERS } from "@/lib/domain";
import { MODELS, tierFromIndex, tiersFromBase } from "./catalog";

describe("catalog", () => {
  it("covers every provider with a flagship and a small current model", () => {
    for (const p of PROVIDERS) {
      const current = MODELS.filter((m) => m.provider === p && !m.legacy);
      expect(current.some((m) => m.class === "flagship"), `${p} flagship`).toBe(true);
      expect(current.some((m) => m.class === "small"), `${p} small`).toBe(true);
    }
  });

  it("has unique ids and sane prices (cache reads cheaper than input)", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    for (const m of MODELS) {
      expect(m.pricing.input).toBeGreaterThan(0);
      expect(m.pricing.output).toBeGreaterThan(0);
      if (m.pricing.cacheRead !== null) expect(m.pricing.cacheRead).toBeLessThan(m.pricing.input);
    }
  });

  it("backs every tier with a benchmark score or a written note", () => {
    for (const m of MODELS) {
      const e = m.evidence;
      expect(e.aaIndex !== undefined || Boolean(e.note), m.id).toBe(true);
    }
  });
});

describe("tiers", () => {
  it("maps Intelligence Index scores onto three tiers", () => {
    expect(tierFromIndex(62)).toBe(1);
    expect(tierFromIndex(50)).toBe(1);
    expect(tierFromIndex(49)).toBe(2);
    expect(tierFromIndex(33)).toBe(2);
    expect(tierFromIndex(32)).toBe(3);
  });

  it("promotes classification and summarisation by one tier, never past tier 1", () => {
    const t = tiersFromBase(2);
    expect(t.classification).toBe(1);
    expect(t.summarisation).toBe(1);
    expect(t.agentic).toBe(2);
    expect(tiersFromBase(1).classification).toBe(1);
  });
});
