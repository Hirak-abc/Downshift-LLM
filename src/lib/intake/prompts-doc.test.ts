import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "./prompt";

describe("PROMPTS.md", () => {
  it("contains the exact system prompt the code sends", () => {
    const doc = readFileSync(new URL("../../../PROMPTS.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    expect(doc).toContain(buildSystemPrompt());
  });
});
