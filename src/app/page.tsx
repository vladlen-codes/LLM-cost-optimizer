import { Estimator } from "@/components/Estimator";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SiteHeader } from "@/components/ui/SiteHeader";

export default function Home() {
  return (
    <>
      <SiteHeader cta={{ href: "#intake-heading", label: "Check my bill" }} />
      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-20 pt-14 sm:pt-20">
        {/* Copy from LANDING_COPY.md: keep the two in step. */}
        <section className="grid items-end gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <div>
            <Eyebrow>Free LLM cost check · no signup</Eyebrow>
            <h1 className="mt-5 text-balance text-5xl font-light leading-[1.02] tracking-[-0.035em] text-ink sm:text-6xl lg:text-7xl">
              {/* Three balanced lines on desktop; natural wrapping on small screens. */}
              <span className="lg:block">What should </span>
              <span className="lg:block">your LLM bill </span>
              <span className="text-muted lg:block">actually be?</span>
            </h1>
          </div>
          <div className="lg:pb-2">
            <p className="text-lg leading-relaxed text-ink-soft sm:text-xl">
              Describe your workload in plain English. Get cheaper models that meet your quality bar, plus the caching
              and batch discounts you&apos;re missing.
            </p>
            <a
              href="#intake-heading"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-strong px-6 py-3 font-semibold text-white shadow-[0_10px_24px_-10px_rgb(254_79_2_/_0.7)] hover:bg-accent-deep"
            >
              Check my bill: free, no signup
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>

        <div className="mx-auto mt-16 max-w-4xl sm:mt-24">
          <Estimator />
        </div>
      </main>
    </>
  );
}
