import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROVIDERS } from "@/lib/domain";
import { PRICES_CHECKED_ON, PRICING_SOURCE_URLS } from "./sources";

describe("pricing sources", () => {
  const doc = readFileSync(new URL("../../../PRICING_SOURCES.md", import.meta.url), "utf8");

  it("links every provider to the same official page PRICING_SOURCES.md cites", () => {
    for (const p of PROVIDERS) {
      const url = PRICING_SOURCE_URLS[p];
      expect(url, p).toMatch(/^https:\/\//);
      expect(doc, `${p} source missing from PRICING_SOURCES.md`).toContain(url);
    }
  });

  it("uses the check date PRICING_SOURCES.md states", () => {
    expect(doc).toContain(`read on ${PRICES_CHECKED_ON}`);
  });
});
