import Link from "next/link";

/** Floating pill header: wordmark on the left, the one call to action on the right. */
export function SiteHeader({ cta }: { cta: { href: string; label: string; shortLabel?: string } }) {
  return (
    <header className="sticky top-3 z-30 mx-auto w-full max-w-3xl px-4">
      <nav
        aria-label="Main"
        className="flex items-center justify-between gap-3 rounded-full border border-white/70 bg-white/80 py-2 pl-5 pr-2 shadow-[0_8px_30px_-12px_rgb(0_0_0_/_0.18)] backdrop-blur"
      >
        <Link href="/" className="flex items-baseline gap-2 text-ink">
          {/* Working name: rename in one place once the product is named. */}
          <span className="whitespace-nowrap text-base font-semibold tracking-tight sm:text-lg">LLM Cost Optimizer</span>
          <span className="hidden text-xs text-muted sm:inline">by Meterline</span>
        </Link>
        <Link
          href={cta.href}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-accent-strong px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(254_79_2_/_0.7)] hover:bg-accent-deep"
        >
          {cta.shortLabel ? (
            <>
              <span className="sm:hidden">{cta.shortLabel}</span>
              <span className="hidden sm:inline">{cta.label}</span>
            </>
          ) : (
            cta.label
          )}
          <span aria-hidden="true">→</span>
        </Link>
      </nav>
    </header>
  );
}
