import type { Metadata } from "next";
import { Barlow, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  variable: "--font-cond",
  weight: ["500", "600", "700"],
  fallback: ["Arial Narrow", "Liberation Sans Narrow", "Arial", "sans-serif"],
});

const barlow = Barlow({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Dispatchly | Field-Service Dispatch for Plumbing, HVAC & Maintenance",
  description:
    "Live dispatch board, technician mobile status view, conflict checks, and scoped customer ETA links for small service teams.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${barlowCondensed.variable} ${barlow.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#dde5ec] text-[#0d2138]">
        {children}
      </body>
    </html>
  );
}
