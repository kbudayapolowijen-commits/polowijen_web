import type { Metadata } from "next";
import {
  Inter,
  Cormorant_Garamond,
  JetBrains_Mono,
  Syne,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import Script from "next/script";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Parallax } from "@/components/Parallax";
import { SharedImageTransition } from "@/components/SharedImageTransition";
import { SectionCurtainTransition } from "@/components/SectionCurtainTransition";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-admin-display",
  weight: ["600", "700", "800"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-admin-body",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kampung Budaya Polowijen | Arsip Hidup Topeng Malangan & Reservasi Kunjungan",
  description:
    "Platform profil budaya dan reservasi kunjungan edukasi grup (10-30 orang, eksklusif 1 grup/hari) di Kampung Budaya Polowijen, Malang. Jelajahi Topeng Malangan, Situs Sumur Windu, dan 6 paket layanan budaya.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${inter.variable} ${cormorant.variable} ${jetbrainsMono.variable} ${syne.variable} ${jakarta.variable}`}
    >
      <body className="antialiased selection:bg-[var(--accent)] selection:text-[#fbf8f6]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-[2px] focus:bg-[#fbf8f6] focus:px-3 focus:py-1.5 focus:text-xs focus:font-medium focus:text-[#373f1d]"
        >
          Lewati ke konten utama
        </a>
        <Script id="kbp-entry-flag" strategy="beforeInteractive">
          {`try{if(sessionStorage.getItem("kbp-entry")==="1")document.documentElement.dataset.entry="seen"}catch(e){}`}
        </Script>
        <SmoothScroll>{children}</SmoothScroll>
        <Parallax />
        <SharedImageTransition />
        <SectionCurtainTransition />
      </body>
    </html>
  );
}
