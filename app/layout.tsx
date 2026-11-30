import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "SchoolMind — AI-Powered School Intelligence Platform",
    template: "%s | SchoolMind",
  },
  description:
    "Platform kecerdasan sekolah berbasis AI. Analitik akademik, prediksi tren, asisten percakapan, dan laporan cerdas untuk SMAN 1 Prestasi Nusantara.",
  keywords: ["school management", "AI analytics", "pendidikan", "school intelligence"],
  authors: [{ name: "SchoolMind Team" }],
  robots: { index: false, follow: false }, // Private school platform — no indexing
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
