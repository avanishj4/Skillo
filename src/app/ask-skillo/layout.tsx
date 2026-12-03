import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Ask Skillo",
  description:
    "Your context-aware study and career-prep companion grounded in your weekly plan and progress.",
  robots: { index: false, follow: false },
};

export default function AskSkilloLayout({ children }: { children: ReactNode }) {
  return children;
}
