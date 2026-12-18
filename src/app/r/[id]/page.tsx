import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultsView } from "@/components/results/ResultsView";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { formatUsd } from "@/lib/format";
import { loadReport } from "@/server/reports";

/**
 * Public, read-only report. It shows only what the engine produced from the
 * workload: no email, company or anything else a visitor typed into the lead form.
 * Not indexed: a shared link is meant for the people it's sent to.
 */

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const stored = await loadReport(id);
  if (!stored) return { title: "Report not found · LLM Cost Optimizer", robots: { index: false } };

  const r = stored.report;
  const title =
    r.monthlySavings >= 1
      ? `Save ${formatUsd(r.annualSavings)} a year on LLM costs`
      : "This LLM setup is already efficient";
  const description = `Monthly LLM bill: ${formatUsd(r.currentMonthly)} today, ${formatUsd(r.optimisedMonthly)} after switching models, routing, caching and batching.`;
  return {
    title: `${title} · LLM Cost Optimizer`,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: `/r/${id}` },
    // Images come from opengraph-image.tsx and twitter-image.tsx in this folder.
    openGraph: { type: "article", title, description, url: `/r/${id}`, siteName: "LLM Cost Optimizer" },
    twitter: { card: "summary_large_image", title, description },
  };
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function SharedReportPage({ params }: PageProps<"/r/[id]">) {
  return (
    <>
      <SiteHeader cta={{ href: "/", label: "Check your own bill", shortLabel: "Check yours" }} />
      <main className="mx-auto w-full min-w-0 max-w-4xl px-4 pb-20 pt-12 sm:pt-16">
        {/* params are only known at request time, so the report streams in behind this fallback. */}
        <Suspense fallback={<p className="text-muted">Loading report…</p>}>
          {params.then(({ id }) => (
            <SharedReport id={id} />
          ))}
        </Suspense>
      </main>
    </>
  );
}

async function SharedReport({ id }: { id: string }) {
  const stored = await loadReport(id);
  if (!stored) notFound();

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-sm text-muted">
        Shared report, created {dateFormat.format(new Date(stored.createdAt))}. Prices as checked on{" "}
        {dateFormat.format(new Date(stored.pricesCheckedOn))}; they may have changed since.
      </p>
      <ResultsView
        report={stored.report}
        title="An LLM bill, optimised"
        actions={
          <p className="text-ink-soft">
            Want these numbers for your own workloads?{" "}
            <Link href="/" className="font-semibold text-accent-ink underline underline-offset-4">
              Run the free estimate
            </Link>
            .
          </p>
        }
      />
    </div>
  );
}
