import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/theme-provider";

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
    default: "SchoolForSix — AI-Powered School Intelligence Platform",
    template: "%s | SchoolForSix",
  },
  description:
    "Platform kecerdasan sekolah berbasis AI. Analitik akademik, perkiraan nilai, asisten percakapan, dan laporan cerdas untuk SMKN 46 Jakarta.",
  keywords: ["school management", "AI analytics", "pendidikan", "school intelligence"],
  authors: [{ name: "SchoolForSix Team" }],
  robots: { index: false, follow: false },
};

const themeBootScript = `
(function() {
  try {
    var t = localStorage.getItem('schoolmind-theme');
    if (t === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
