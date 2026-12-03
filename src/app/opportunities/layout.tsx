import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Opportunities",
  description:
    "Explore hackathons and student internships matched to your level, with verified deadlines and weekly prep actions.",
  alternates: { canonical: "/opportunities" },
  openGraph: {
    title: "Opportunities | Skillo",
    description:
      "Explore hackathons and student internships matched to your level.",
    url: "/opportunities",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Opportunities | Skillo",
    description:
      "Explore hackathons and student internships matched to your level.",
  },
};

export default function OpportunitiesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
