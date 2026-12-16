import type { Metadata } from "next";
import { Public_Sans } from "next/font/google";
import "./globals.css";

// One typeface doing everything, sized with confidence.
const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Dispatchly | Field-service dispatch for plumbing, HVAC and maintenance",
  description:
    "Live dispatch board, technician mobile status view, conflict checks, and scoped customer ETA links for small service teams.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={publicSans.variable}>
      <body className="min-h-screen bg-[#eef1f4] text-[#182a3d]">
        {children}
      </body>
    </html>
  );
}
