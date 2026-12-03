import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://skillo.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/opportunities"],
        disallow: ["/api/", "/progress", "/ask-skillo", "/ai-help"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
