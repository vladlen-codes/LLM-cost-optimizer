import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// A free geometric grotesk; light weights for display, regular for text.
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

const DESCRIPTION =
  "See what your LLM API bill should be: cheaper models that meet your quality bar, and the caching and batch discounts you're missing.";

export const metadata: Metadata = {
  // Absolute URLs for social cards are built from this.
  metadataBase: siteUrl(),
  // Placeholder until the product is named.
  title: "LLM Cost Optimizer",
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "LLM Cost Optimizer", title: "LLM Cost Optimizer", description: DESCRIPTION },
  twitter: { card: "summary", title: "LLM Cost Optimizer", description: DESCRIPTION },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${hanken.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
