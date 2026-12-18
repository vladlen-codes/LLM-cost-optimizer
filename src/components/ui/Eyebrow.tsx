import type { ReactNode } from "react";

/** Small label above a heading, marked with an orange dot. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`flex items-center gap-2 text-sm font-medium text-ink-soft ${className}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
      {children}
    </p>
  );
}
