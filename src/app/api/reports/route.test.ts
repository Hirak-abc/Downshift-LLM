import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const checkRateLimits = vi.fn();
const createReport = vi.fn();

vi.mock("@/lib/server/guards", () => ({ checkRateLimits, clientIp: () => "1.2.3.4", hashIp: () => "hash" }));
vi.mock("@/lib/server/reports", () => ({ createReport }));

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
  new Request("http://localhost/api/reports", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://downshift.example");
  checkRateLimits.mockResolvedValue({ ok: true });
  createReport.mockResolvedValue("AbCdE12345");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("POST /api/reports", () => {
  it("stores only the workload and returns the public link", async () => {
    const res = await POST(request({ lines: [LINE], email: "dana@example.com", company: "Acme" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, id: "AbCdE12345", url: "https://downshift.example/r/AbCdE12345" });
    const [lines, ipHash] = createReport.mock.calls[0];
    expect(lines).toEqual([LINE]);
    expect(JSON.stringify(createReport.mock.calls[0])).not.toMatch(/dana|Acme/);
    expect(ipHash).toBe("hash");
  });

  it.each([
    ["no lines", { lines: [] }],
    ["an unknown model", { lines: [{ ...LINE, modelId: "gpt-99" }] }],
    ["a malformed line", { lines: [{ ...LINE, requestsPerMonth: -5 }] }],
    ["a non-JSON body", "{oops"],
  ])("rejects %s before touching the database", async (_, body) => {
    const res = await POST(request(body));
    expect(res.status).toBe(400);
    expect(checkRateLimits).not.toHaveBeenCalled();
    expect(createReport).not.toHaveBeenCalled();
  });

  it("refuses when rate-limited", async () => {
    checkRateLimits.mockResolvedValue({ ok: false, reason: "rate_limited" });
    expect((await POST(request({ lines: [LINE] }))).status).toBe(429);
    expect(createReport).not.toHaveBeenCalled();
  });

  it("fails closed when the database is unavailable", async () => {
    createReport.mockResolvedValue(null);
    const res = await POST(request({ lines: [LINE] }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, reason: "unavailable" });
  });
});
