import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://skillo.vercel.app";
  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date("2026-12-03"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/opportunities`,
      lastModified: new Date("2026-12-03"),
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];
}
