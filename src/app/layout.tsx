import type { Metadata, Viewport } from "next";
import { Geist_Mono, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import SessionProviderWrapper from "@/components/SessionProviderWrapper";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MobileDock from "@/components/MobileDock";
import SmoothScroll from "@/components/SmoothScroll";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const playfairSerif = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#141414",
};

export const metadata: Metadata = {
  title: {
    default: "bookme.com — Luxury Resorts & Curated Stays",
    template: "%s | bookme.com",
  },
  description:
    "Discover and book world-class luxury resorts. From tropical overwater villas to alpine retreats, experience quiet luxury and seamless hospitality at bookme.com.",
  keywords: [
    "luxury resort",
    "resort booking",
    "hotel booking",
    "overwater villa",
    "tropical getaway",
    "premium hospitality",
  ],
  authors: [{ name: "bookme.com" }],
  openGraph: {
    title: "bookme.com — Luxury Resorts & Curated Stays",
    description:
      "Discover and book world-class luxury resorts with bookme.com.",
    type: "website",
    locale: "en_US",
    siteName: "bookme.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "bookme.com — Luxury Resorts & Curated Stays",
    description:
      "Discover and book world-class luxury resorts with bookme.com.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakartaSans.variable} ${playfairSerif.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://server.arcgisonline.com" />
        <link rel="dns-prefetch" href="https://tile.openstreetmap.org" />
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="" />
      </head>
      <body
        className="font-sans min-h-full flex flex-col bg-[#141414] text-[#E5E5E5] selection:bg-[#B9784F]/30 selection:text-white"
        suppressHydrationWarning
      >
        <SessionProviderWrapper>
          <SmoothScroll />
          <Navbar />
          <main className="flex-1 w-full flex flex-col">{children}</main>
          <Footer />
          <MobileDock />
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
