import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "My Progress",
  description:
    "Track your weighted weekly progress across learning, shipped projects, internships, hackathons, streaks, and quiz history.",
  robots: { index: false, follow: false },
};

export default function ProgressLayout({ children }: { children: ReactNode }) {
  return children;
}
