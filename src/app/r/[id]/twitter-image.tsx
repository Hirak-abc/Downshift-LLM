// Same card as Open Graph; X reads twitter:image first.
import { evaluateWorkload } from "@/lib/engine/engine";
import { genericCard, OG_CONTENT_TYPE, OG_SIZE, savingsCard } from "@/lib/og/cards";
import { getReport } from "@/lib/server/reports";

export const alt = "How much this LLM workload could save each month";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = await getReport(id);
  if (!stored) return genericCard();
  const { totals } = evaluateWorkload(stored.lines);
  return savingsCard(totals);
}
