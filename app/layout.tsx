import type { Metadata } from "next";
import { Geist_Mono, Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/layout/TopNav";
import { TickerTape } from "@/components/layout/TickerTape";
import { SetupGate } from "@/components/layout/SetupGate";
import { isConfigured } from "@/lib/providers";

export const dynamic = "force-dynamic";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

export const metadata: Metadata = {
  title: "chazinvesting — Private Research Terminal",
  description: "Private stock research and portfolio analysis",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const configured = isConfigured();
  return (
    <html lang="en" className={`${geistMono.variable} ${cormorant.variable} ${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        {/* Set theme class before first paint to avoid flash */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('oak-theme');if(t==='light')document.documentElement.classList.add('light');}catch(e){}` }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground antialiased">
        {!configured ? (
          <SetupGate />
        ) : (
          <>
            <TopNav />
            <TickerTape />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-panel px-6 py-2 text-xs text-muted-foreground flex items-center justify-between">
              <span className="tracking-wide">chazinvesting — Analysis is model-generated opinion. Trades execute with <strong className="font-medium text-foreground/60">real money</strong> at your own risk.</span>
              <span className="text-terminal tracking-widest text-[10px]">LIVE</span>
            </footer>
          </>
        )}
      </body>
    </html>
  );
}
