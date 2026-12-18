import { OG_ALT, OG_SIZE, renderReportImage } from "@/reports/og";
import { loadReport } from "@/server/reports";

// Same card as opengraph-image; X reads twitter:image first.
export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = await loadReport(id);
  return renderReportImage(stored?.report ?? null);
}
