import type { Metadata } from "next";
import { Inter, Poppins, Cormorant_Garamond } from "next/font/google";
import "flag-icons/css/flag-icons.min.css";
import "./globals.css";
import { env } from "@/lib/env";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Geometric, heavy display face for headings (Bookinglane-style)
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

// Elegant serif for the MIBLANE brand lockup
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-logo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: "MiB Lane — Luxury Transportation Across The Bay Area",
    template: "%s · MiB Lane",
  },
  description:
    "MiB Lane provides ultra-premium chauffeured transportation across the Bay Area — SFO, OAK & SJC airport transfers, executive travel, events, and Napa & Sonoma wine tours. Fixed pricing. Pre-scheduled. Impeccable.",
  keywords: [
    "Bay Area chauffeur",
    "SFO car service",
    "luxury transportation San Francisco",
    "executive car service",
    "Napa wine tour transportation",
    "airport transfer SFO OAK SJC",
  ],
  openGraph: {
    title: "MiB Lane — Luxury Transportation Across The Bay Area",
    description:
      "Ultra-premium chauffeured transportation across the Bay Area. Airport transfers, executive travel, events & wine tours.",
    type: "website",
    locale: "en_US",
    siteName: "MiB Lane",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} ${cormorant.variable}`}>
      <body className="min-h-screen bg-background font-sans">{children}</body>
    </html>
  );
}
