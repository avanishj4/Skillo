import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { CompassProvider } from "@/components/CompassProvider";
import { TopBar } from "@/components/TopBar";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans-google",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Skillo",
  description:
    "Your weekly career mission, proven by what you ship. Built for engineering students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${inter.variable}`}>
      <body className="antialiased min-h-screen flex flex-col bg-bg-canvas text-text-primary">
        <CompassProvider>
          <TopBar />
          <div className="flex-1 flex flex-col">{children}</div>
        </CompassProvider>
      </body>
    </html>
  );
}
