import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { evaluateWorkload } from "@/lib/engine/engine";

const checkRateLimits = vi.fn();
const insertLead = vi.fn();

vi.mock("@/lib/server/guards", () => ({ checkRateLimits, clientIp: () => "1.2.3.4", hashIp: () => "hash" }));
vi.mock("@/lib/server/leads", () => ({ insertLead }));

const { POST } = await import("./route");

const LINE = {
  id: "l1",
  label: "Support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 100_000,
  inputTokens: 3000,
  outputTokens: 400,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.5,
  batchableShare: 0.2,
} as const;

const request = (body: unknown) =>
  new Request("http://localhost/api/leads", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

const valid = (overrides: Record<string, unknown> = {}) => ({
  kind: "meterline",
  email: "  Dana@Example.COM ",
  company: "Acme",
  role: "eng_lead",
  spendBand: "",
  lines: [LINE],
  ...overrides,
});

beforeEach(() => {
  checkRateLimits.mockResolvedValue({ ok: true });
  insertLead.mockResolvedValue(true);
});
afterEach(() => vi.clearAllMocks());

describe("POST /api/leads", () => {
  it("stores a lead with savings recomputed by the server, not sent by the client", async () => {
    const res = await POST(request(valid({ monthlySavings: 999_999 })));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    const row = insertLead.mock.calls[0][0];
    const { totals } = evaluateWorkload([{ ...LINE }]);
    expect(row).toMatchObject({
      kind: "meterline",
      email: "dana@example.com",
      company: "Acme",
      role: "eng_lead",
      spend_band: null,
      ip_hash: "hash",
    });
    expect(row.monthly_savings).toBeCloseTo(totals.monthlySavings, 6);
    expect(row.current_monthly).toBeCloseTo(totals.currentMonthly, 6);
  });

  it("accepts an email-only price alert", async () => {
    const res = await POST(request({ kind: "price_alert", email: "a@b.co", lines: [LINE] }));
    expect(res.status).toBe(200);
    expect(insertLead.mock.calls[0][0]).toMatchObject({ kind: "price_alert", company: null, role: null });
  });

  it.each([
    ["a bad email", valid({ email: "not-an-email" })],
    ["an unknown kind", valid({ kind: "newsletter" })],
    ["no workload", valid({ lines: [] })],
    ["an unknown model", valid({ lines: [{ ...LINE, modelId: "gpt-99" }] })],
    ["an unknown role", valid({ role: "ceo-of-everything" })],
    ["a non-JSON body", "{oops"],
  ])("rejects %s without touching the database", async (_, body) => {
    const res = await POST(request(body));
    expect(res.status).toBe(400);
    expect(checkRateLimits).not.toHaveBeenCalled();
    expect(insertLead).not.toHaveBeenCalled();
  });

  it("pretends to succeed for bots that fill the honeypot, and stores nothing", async () => {
    const res = await POST(request(valid({ website: "http://spam.example" })));
    expect(await res.json()).toEqual({ ok: true });
    expect(insertLead).not.toHaveBeenCalled();
  });

  it("refuses when rate-limited", async () => {
    checkRateLimits.mockResolvedValue({ ok: false, reason: "rate_limited" });
    const res = await POST(request(valid()));
    expect(res.status).toBe(429);
    expect(insertLead).not.toHaveBeenCalled();
  });

  it("fails closed when the database is unavailable", async () => {
    checkRateLimits.mockResolvedValue({ ok: false, reason: "unavailable" });
    expect((await POST(request(valid()))).status).toBe(503);

    checkRateLimits.mockResolvedValue({ ok: true });
    insertLead.mockResolvedValue(false);
    const res = await POST(request(valid()));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, reason: "unavailable" });
  });
});
