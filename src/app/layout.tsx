import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Meridian — Roadmap & Frise Projets",
  description:
    "Suivi local de roadmaps multi-projets avec frise chronologique interactive et API dédiée pour agents IA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans bg-[#0A0B0E] text-[#F3F4F6] antialiased selection:bg-[#5E6AD2]/35 selection:text-white`}
      >
        {children}
      </body>
    </html>
  );
}
