import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Research Oracle — Evidence-Backed AI Research",
  description: "Ask any research question. Get evidence-backed answers with citations, confidence scores, and images powered by Context.dev web intelligence.",
  keywords: ["research", "AI", "web scraping", "evidence", "citations", "data intelligence"],
  authors: [{ name: "Research Oracle" }],
  openGraph: {
    title: "Research Oracle",
    description: "Evidence-backed AI research agent powered by Context.dev",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {/* Background */}
        <div className="bg-gradient-animated" />
        <div className="bg-grid" />

        {/* Floating orbs */}
        <div className="orb orb-purple" />
        <div className="orb orb-cyan" />
        <div className="orb orb-pink" />

        {children}
      </body>
    </html>
  );
}
