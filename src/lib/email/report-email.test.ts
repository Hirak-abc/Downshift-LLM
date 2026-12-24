import { describe, expect, it } from "vitest";
import { LEAD_KINDS } from "@/lib/leads";
import { buildReportEmail } from "./report-email";

const input = {
  reportUrl: "https://downshift.example/r/AbCdE12345",
  currentMonthly: 2400,
  optimisedMonthly: 900,
  monthlySavings: 1500,
};

describe("buildReportEmail", () => {
  it.each(LEAD_KINDS)("puts the report link and the figures in both the HTML and text of a %s email", (kind) => {
    const email = buildReportEmail({ ...input, kind });
    expect(email.subject.length).toBeGreaterThan(10);
    for (const body of [email.html, email.text]) {
      expect(body).toContain(input.reportUrl);
      expect(body).toContain("$2,400");
      expect(body).toContain("$900");
      expect(body).toContain("$1,500");
    }
  });

  it("leads with the savings figure for an emailed report", () => {
    expect(buildReportEmail({ ...input, kind: "report" }).subject).toBe("Your LLM cost report: save $1,500 a month");
  });

  it("escapes the link in HTML, so even a hostile URL can't break out of the attribute", () => {
    const email = buildReportEmail({ ...input, kind: "report", reportUrl: 'https://x.example/r/a"><script>alert(1)</script>' });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&quot;&gt;&lt;script&gt;");
  });

  it("does not promise a sales call in a price-alert email", () => {
    expect(buildReportEmail({ ...input, kind: "price_alert" }).text).toContain("no sales calls");
  });
});
