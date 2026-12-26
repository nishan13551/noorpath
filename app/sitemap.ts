import type { MetadataRoute } from "next";
import { chapters } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${siteUrl}${path}`,
    changeFrequency: "monthly",
    priority,
  });
  return [
    page("", 1),
    page("/quran", 0.9),
    page("/meaning", 0.9),
    page("/today", 0.8),
    page("/ramadan", 0.7),
    page("/hifz", 0.6),
    page("/learn", 0.6),
    page("/about", 0.3),
    page("/privacy", 0.2),
    page("/terms", 0.2),
    ...chapters.map(({ id }) => page(`/surah/${id}`, 0.8)),
    // Each ayah's meaning page is rendered on the server with its own text.
    ...chapters.flatMap(({ id, count }) =>
      Array.from({ length: count }, (_, i) => page(i ? `/meaning/${id}/${i + 1}` : `/meaning/${id}`, i ? 0.4 : 0.7)),
    ),
  ];
}
