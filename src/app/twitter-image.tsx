import { genericCard, OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/cards";

export const alt = "Downshift: find out what your LLM bill should be";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return genericCard();
}
