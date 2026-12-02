import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CompassOS — Weekly AI Career Companion",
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
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
