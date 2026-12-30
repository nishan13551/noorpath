"use client";
import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import { useUI } from "../store";

type Source = { name: string; href: string; note?: string };
type Group = { bn: string; en: string; sources: Source[] };

/** Every source Noorpath shows content from. The About page has the full notes and licences. */
const groups: Group[] = [
  { bn: "আরবি পাঠ", en: "Arabic text", sources: [
    { name: "Tanzil Project (Uthmani 1.1)", href: "https://tanzil.net/docs/text_license" },
    { name: "quran-json 3.1.2 · Risan Bagja Pradana", href: "https://github.com/risan/quran-json", note: "CC BY-SA 4.0" },
  ] },
  { bn: "অনুবাদ", en: "Translations", sources: [
    { name: "ড. আবু বকর মুহাম্মাদ যাকারিয়া · QuranEnc.com", href: "https://quranenc.com/en/browse/bengali_zakaria" },
    { name: "মুহিউদ্দীন খান · Tanzil", href: "https://tanzil.net/trans/" },
    { name: "M. Pickthall (English) · Quran.com", href: "https://quran.com/" },
  ] },
  { bn: "তাফসির", en: "Tafsir", sources: [
    { name: "Tafsir API · Quranic Universal Library", href: "https://github.com/spa5k/tafsir_api", note: "Ahsanul Bayaan, Zakaria, Al-Mukhtasar, Ibn Kathir, Fathul Majid" },
  ] },
  { bn: "শব্দার্থ ও উচ্চারণ", en: "Word meanings & pronunciation", sources: [
    { name: "Khalid Hassan / al_quran", href: "https://github.com/Khalidhassan3011/al_quran", note: "MIT" },
    { name: "Quran411 · Al Quran Cloud", href: "https://alquran.cloud/api" },
    { name: "Quranic Arabic Corpus", href: "https://corpus.quran.com/" },
    { name: "About Tajweed", href: "https://www.abouttajweed.com/" },
    { name: "Quran.com (tajweed colours, word audio)", href: "https://quran.com/" },
  ] },
  { bn: "তিলাওয়াত", en: "Recitations", sources: [
    { name: "QuranicAudio", href: "https://quranicaudio.com/" },
    { name: "Quran.com", href: "https://quran.com/" },
    { name: "EveryAyah", href: "https://everyayah.com/" },
  ] },
  { bn: "হাদিস", en: "Hadith", sources: [
    { name: "hadith-api · Fawaz Ahmed", href: "https://github.com/fawazahmed0/hadith-api" },
    { name: "sunnah.com (numbering)", href: "https://sunnah.com/" },
  ] },
  { bn: "সময় ও তারিখ", en: "Times & dates", sources: [
    { name: "Adhan (prayer times)", href: "https://github.com/batoulapps/adhan-js", note: "MIT" },
    { name: "Umm al-Qura calendar (Hijri)", href: "https://en.wikipedia.org/wiki/Islamic_calendar#Saudi_Arabia's_Umm_al-Qura_calendar" },
  ] },
  { bn: "ফন্ট ও আইকন", en: "Fonts & icons", sources: [
    { name: "Amiri Quran · Hind Siliguri (Google Fonts)", href: "https://fonts.google.com/", note: "OFL" },
    { name: "Lucide icons", href: "https://lucide.dev/", note: "ISC" },
  ] },
];

export default function Credits() {
  const { t } = useUI();
  return (
    <details className="credits">
      <summary>
        <span>{t("কৃতজ্ঞতা ও উৎস", "Credits & sources")}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <p className="credits-intro">{t("নূরপাঠের সব কনটেন্ট এই প্রকাশিত উৎসগুলো থেকে নেওয়া, কোনো পরিবর্তন ছাড়া। সবার প্রতি কৃতজ্ঞতা।", "All of Noorpath's content comes unchanged from these published sources. Our thanks to all of them.")}</p>
      {groups.map((group) => (
        <section key={group.en}>
          <h3>{t(group.bn, group.en)}</h3>
          <ul>
            {group.sources.map((source) => (
              <li key={source.name}>
                <a href={source.href} target="_blank" rel="noopener noreferrer">{source.name}<ExternalLink size={12} aria-hidden="true" /></a>
                {source.note && <small>{source.note}</small>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Link href="/about" className="credits-more">{t("বিস্তারিত ও লাইসেন্স →", "Full details and licences →")}</Link>
    </details>
  );
}
