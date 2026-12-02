import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Skillo — Weekly AI Career Companion",
  description:
    "Stateful weekly AI career companion for first-year CSE/AI students: reality diagnostic, adaptive sprint re-planning, and GitHub proof verification.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
        />
      </head>
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
