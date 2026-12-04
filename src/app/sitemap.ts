import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { SERVICES } from "@/lib/services-content";
import { SIGNATURE_EVENTS } from "@/lib/events-data";
import { DESTINATIONS } from "@/lib/destinations";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.appUrl;
  const now = new Date();
  const staticRoutes = ["", "/about", "/contact"];
  return [
    ...staticRoutes.map((r) => ({
      url: `${base}${r}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: r === "" ? 1 : 0.8,
    })),
    ...SERVICES.map((s) => ({
      url: `${base}/services/${s.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...SIGNATURE_EVENTS.map((e) => ({
      url: `${base}/events/${e.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...DESTINATIONS.map((d) => ({
      url: `${base}/destinations/${d.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
