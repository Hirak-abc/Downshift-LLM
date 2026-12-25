/**
 * Social share cards (Open Graph and Twitter/X), rendered by next/og's ImageResponse.
 * ImageResponse supports a subset of CSS: every element with several children needs
 * display: flex, and styles must be inline.
 */
import { ImageResponse } from "next/og";
import { formatUsd } from "@/lib/format";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const INK = "#10131a";
const MUTED = "#525252";
const ACCENT = "#0b4f8a";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "#ffffff",
        color: INK,
        fontFamily: "sans-serif",
        borderTop: `16px solid ${ACCENT}`,
      }}
    >
      <div style={{ display: "flex", fontSize: 30, fontWeight: 700, letterSpacing: 4, color: ACCENT }}>DOWNSHIFT</div>
      {children}
      <div style={{ display: "flex", fontSize: 26, color: MUTED }}>
        Cheaper models, prompt caching and batch pricing. Every price linked to its source.
      </div>
    </div>
  );
}

export interface SavingsCardInput {
  monthlySavings: number;
  currentMonthly: number;
  optimisedMonthly: number;
}

/** The card for a shared report: the savings figure is the headline. */
export function savingsCard({ monthlySavings, currentMonthly, optimisedMonthly }: SavingsCardInput): ImageResponse {
  const share = currentMonthly > 0 ? Math.round((monthlySavings / currentMonthly) * 100) : 0;
  const hasSavings = monthlySavings >= 0.005;
  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 40, color: MUTED }}>
            {hasSavings ? "This LLM workload could save" : "This LLM workload is already efficient"}
          </div>
          {hasSavings && (
            <div style={{ display: "flex", alignItems: "baseline", marginTop: 8 }}>
              <span style={{ fontSize: 150, fontWeight: 800, color: ACCENT, letterSpacing: -4 }}>{formatUsd(monthlySavings)}</span>
              <span style={{ fontSize: 56, color: INK, marginLeft: 16 }}>a month</span>
            </div>
          )}
          <div style={{ display: "flex", fontSize: 36, color: INK, marginTop: 16 }}>
            {`${formatUsd(currentMonthly)}/mo → ${formatUsd(optimisedMonthly)}/mo${hasSavings ? ` (−${share}%)` : ""}`}
          </div>
        </div>
      </Frame>
    ),
    OG_SIZE,
  );
}

/** The card for the home page and for reports that can't be found. */
export function genericCard(): ImageResponse {
  return new ImageResponse(
    (
      <Frame>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05 }}>
            You&apos;re probably overpaying for LLM tokens.
          </div>
          <div style={{ display: "flex", fontSize: 38, color: MUTED, marginTop: 24 }}>
            Find out what your API bill should be. Free, no login.
          </div>
        </div>
      </Frame>
    ),
    OG_SIZE,
  );
}
