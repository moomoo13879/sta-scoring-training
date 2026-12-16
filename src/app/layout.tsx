import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "STA Scoring Training",
  description: "Sleep Testing Australia scorer training and competency platform (proof of concept)",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
