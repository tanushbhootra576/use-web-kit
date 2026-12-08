import type { Metadata } from "next";
import "./globals.css";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LoadingScreen from "@/components/LoadingScreen";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = "https://tanushbhootra576.github.io/use-web-kit";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "use-web-kit | 36 Zero-Cost React 19 & Next.js 15 Hooks",
    template: "%s | use-web-kit",
  },
  description:
    "36 zero-dependency React 19 hooks in 12KB brotli: O(1) global singletons, RAF-batched updates, WebMCP, Browser AI, OPFS locking, and strict SSR hydration.",
  keywords: [
    "react 19 hooks",
    "nextjs 15 hooks",
    "use-web-kit",
    "zero dependency react hooks",
    "intersection observer singleton",
    "webmcp react",
    "browser ai react",
    "opfs storage react",
    "useSyncExternalStore",
    "react performance",
  ],
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "use-web-kit — Zero-Cost React 19 & Next.js 15 Performance Toolkit",
    description:
      "36 zero-dependency React 19 hooks with O(1) global observer singletons, RAF batching, WebMCP, Browser AI, and strict SSR hydration.",
    siteName: "use-web-kit",
  },
  twitter: {
    card: "summary_large_image",
    title: "use-web-kit — 36 Zero-Cost React 19 Hooks",
    description:
      "Bypass React render cascades with O(1) global singletons, RAF batching, WebMCP, and Browser AI. 0 dependencies, 12KB brotli.",
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <LoadingScreen exitDelay={1400} />
        <div className="flex flex-col min-h-screen">
          <Header />
          <main className="flex-1 flex flex-col w-full">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
