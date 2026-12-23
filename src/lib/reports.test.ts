import { afterEach, describe, expect, it, vi } from "vitest";
import { newReportId, ReportIdSchema, reportUrl } from "./reports";

describe("newReportId", () => {
  it("makes 10-character base-62 ids that the schema and the database check accept", () => {
    for (let i = 0; i < 200; i++) {
      const id = newReportId();
      expect(id).toMatch(/^[A-Za-z0-9]{10}$/);
      expect(ReportIdSchema.safeParse(id).success).toBe(true);
    }
  });

  it("does not repeat across many draws", () => {
    const ids = new Set(Array.from({ length: 5000 }, newReportId));
    expect(ids.size).toBe(5000);
  });

  it("uses every character of the alphabet (no modulo bias cutting any out)", () => {
    const seen = new Set(Array.from({ length: 2000 }, newReportId).join(""));
    expect(seen.size).toBe(62);
  });
});

describe("ReportIdSchema", () => {
  it.each(["short", "abcdefghijk", "abc-efghij", "../../etc/", ""])("rejects %j", (id) => {
    expect(ReportIdSchema.safeParse(id).success).toBe(false);
  });
});

describe("reportUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("joins the site URL and path without a double slash", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://downshift.example/");
    expect(reportUrl("AbCdE12345")).toBe("https://downshift.example/r/AbCdE12345");
  });
});
