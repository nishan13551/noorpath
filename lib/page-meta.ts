import type { Metadata } from "next";
import { chapters, title } from "@/lib/content";
import { chapter } from "@/lib/provider";

const brand = "নূরপাঠ";
const staticTitles: Record<string, [string, string]> = {
  quran: ["সব সূরা — আরবি, বাংলা অনুবাদ ও তিলাওয়াত", "All 114 surahs with Bangla translation and recitation."],
  meaning: ["কুরআনের বাংলা অর্থ", "Bangla meaning of every ayah, with the published notes."],
  hifz: ["হিফজ — কুরআন মুখস্থ করুন", "Memorise surahs ayah by ayah with hidden text, repetition and daily review."],
  today: ["আজকের আমল — হিজরি তারিখ, আয়াত, হাদিস ও করণীয়", "Today in the Islamic calendar for Bangladesh: what to do, what to avoid, verses and hadith with references."],
  ramadan: ["রমজান — সাহরি, ইফতার ও খতম", "Sehri and iftar times for Bangladesh, a one-juz-a-day khatm plan and Ramadan duas."],
  learn: ["শব্দে শব্দে আরবি শিখুন", "Practise Quranic Arabic words with Bangla meanings."],
  about: ["নূরপাঠ পরিচিতি ও উৎস", "About Noorpath and its sources."],
  privacy: ["গোপনীয়তা", "Privacy policy."],
  terms: ["ব্যবহারের শর্ত", "Terms of use."],
  saved: ["সংরক্ষিত", "Saved verses."],
  profile: ["প্রোফাইল", "Your profile."],
};

/** The first ayahs of a surah, sent with the page so reading starts at once. */
export async function readerPreview(id: number) {
  const verses = await chapter(id, "7").catch(() => []);
  return verses.slice(0, 5).map((verse) => ({ ...verse, audio: { url: verse.audio.url } }));
}

export function metadataFor(path: string[]): Metadata {
  const page = path.join("/");
  const surah = /^(?:surah|meaning)\/(\d+)(?:\/(\d+))?$/.exec(page);
  if (surah) {
    const id = Number(surah[1]);
    const info = chapters[id - 1];
    if (!info) return {};
    const ayah = surah[2] ? Number(surah[2]) : undefined;
    const name = `সূরা ${title(id)} (${info.en})`;
    const meaning = page.startsWith("meaning");
    const heading = meaning
      ? `${name}${ayah ? ` ${id}:${ayah}` : ""} — বাংলা অর্থ`
      : `${name} — আরবি, বাংলা অনুবাদ, শব্দার্থ ও তিলাওয়াত`;
    const description = meaning
      ? `Surah ${info.en} ${ayah ? `${id}:${ayah} ` : ""}Bangla meaning with the translator's notes. ${info.count} ayahs.`
      : `Surah ${info.en} (${info.ar}) — ${info.count} ayahs. Arabic text, Bangla translation, word-by-word meanings, Bangla pronunciation and recitation.`;
    // A picture with the surah's Arabic and Bangla names, made by scripts/og-images.mjs.
    const images = [{ url: `/og/${id}.jpg`, width: 1200, height: 630, alt: `সূরা ${title(id)} — ${info.ar}` }];
    return {
      title: `${heading} | ${brand}`,
      description,
      openGraph: { title: heading, description, siteName: "নূরপাঠ · Noorpath", locale: "bn_BD", type: "website", images },
      twitter: { card: "summary_large_image", title: heading, description, images },
      alternates: { canonical: ayah && ayah > 1 ? `/${page}` : `/${path[0]}/${id}` },
    };
  }
  const known = staticTitles[page];
  if (!known) return page ? {} : { alternates: { canonical: "/" } };
  return {
    title: `${known[0]} | ${brand}`,
    description: known[1],
    alternates: { canonical: `/${page}` },
    ...(page === "saved" || page === "profile" ? { robots: { index: false } } : {}),
  };
}

