import "server-only";
import type { EmailContent } from "@/lib/email/report-email";

export type SendResult = "sent" | "not_configured" | "failed";

/**
 * Sends one email through Resend's REST API (https://resend.com/docs/api-reference/emails/send-email).
 * Never throws: a failed email must not lose the lead that triggered it.
 */
export async function sendEmail(to: string, content: EmailContent): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Downshift <onboarding@resend.dev>";
  if (!key) return "not_configured";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: content.subject, html: content.html, text: content.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return "sent";
    console.error("email: resend rejected the message", res.status, (await res.text()).slice(0, 300));
    return "failed";
  } catch (err) {
    console.error("email: resend request failed", err instanceof Error ? err.message : err);
    return "failed";
  }
}
