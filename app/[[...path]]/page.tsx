import { notFound } from "next/navigation";
import Link from "next/link";
import Home from "@/components/Home";
import Reader from "@/components/Reader";
import { Browser, Saved } from "@/components/Library";
import { LearnFromAddress } from "@/components/Learn";
import { Suspense } from "react";
import Hifz from "@/components/Hifz";
import Profile from "@/components/Profile";
import InfoPage from "@/components/InfoPage";
import MeaningReader from "@/components/MeaningReader";
import type { Metadata } from "next";
import { chapters, title } from "@/lib/content";
import { bengaliMeaning } from "@/lib/bengali-translation";
import { chapter, live } from "@/lib/provider";
import { tanzilText } from "@/lib/tanzil";

// Pages are prerendered (or rendered once on first visit and cached) so they
// are served from Vercel's edge instead of running a function on every visit.
export function generateStaticParams() {
  const pages = ["", "quran", "meaning", "hifz", "learn", "about", "privacy", "terms", "saved", "profile"];
  return [
    ...pages.map((page) => ({ path: page ? [page] : [] })),
    ...chapters.map((_, index) => ({ path: ["surah", String(index + 1)] })),
  ];
}

const brand = "নূরপাঠ";
const staticTitles: Record<string, [string, string]> = {
  quran: ["সব সূরা — আরবি, বাংলা অনুবাদ ও তিলাওয়াত", "All 114 surahs with Bangla translation and recitation."],
  meaning: ["কুরআনের বাংলা অর্থ", "Bangla meaning of every ayah, with the published notes."],
  hifz: ["হিফজ — কুরআন মুখস্থ করুন", "Memorise surahs ayah by ayah with hidden text, repetition and daily review."],
  learn: ["শব্দে শব্দে আরবি শিখুন", "Practise Quranic Arabic words with Bangla meanings."],
  about: ["নূরপাঠ পরিচিতি ও উৎস", "About Noorpath and its sources."],
  privacy: ["গোপনীয়তা", "Privacy policy."],
  terms: ["ব্যবহারের শর্ত", "Terms of use."],
  saved: ["সংরক্ষিত", "Saved verses."],
  profile: ["প্রোফাইল", "Your profile."],
};

/** The first ayahs of a surah, sent with the page so reading starts at once. */
async function readerPreview(id: number) {
  const verses = await chapter(id, "7").catch(() => []);
  return verses.slice(0, 5).map((verse) => ({ ...verse, audio: { url: verse.audio.url } }));
}

export async function generateMetadata({ params }: { params: Promise<{ path?: string[] }> }): Promise<Metadata> {
  const path = (await params).path || [];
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
    return {
      title: `${heading} | ${brand}`,
      description,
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

export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path || [];
  const page = path.join("/");

  if (!page) return <Home demo={!live} seed={await chapter(1, "7").catch(() => [])} />;
  if (page === "quran") return <Browser />;
  if (page === "meaning") return <Browser meaning />;
  if (/^meaning\/[1-9]\d*(?:\/[1-9]\d*)?$/.test(page)) {
    const id = Number(path[1]);
    const ayah = Number(path[2] ?? 1);
    const surah = chapters[id - 1];
    if (!surah || ayah > surah.count) notFound();
    const [arabic, passage] = await Promise.all([tanzilText(id), bengaliMeaning(id, ayah)]);
    return <MeaningReader id={id} ayah={ayah} arabic={arabic[ayah - 1].text_uthmani} passage={passage} />;
  }
  if (page === "learn")
    return (
      <Suspense>
        <LearnFromAddress />
      </Suspense>
    );
  if (page === "hifz") return <Hifz />;
  if (page === "saved") return <Saved />;
  if (page === "profile") return <Profile />;
  if (/^surah\/\d+$/.test(page) && +path[1] >= 1 && +path[1] <= 114)
    return <Reader key={path[1]} id={+path[1]} demo={!live} preview={await readerPreview(+path[1])} />;

  const pages: Record<string, { title: [string, string]; content: React.ReactNode; english: React.ReactNode }> = {
    about: {
      title: ["নূরপাঠ পরিচিতি", "About Noorpath"],
      content: (
        <div className="prose">
          <h2>কুরআন পড়তে পড়তেই কুরআনিক আরবি শিখুন।</h2>
          <p>নূরপাঠ বাংলা ভাষাভাষী পাঠকদের জন্য স্বাধীন একটি শিক্ষামূলক উদ্যোগ। শব্দের আক্ষরিক অর্থ ও আয়াতের সাবলীল অনুবাদ আলাদা করে দেখানো হয়।</p>
          <h2>উৎস ও স্বীকৃতি</h2>
          <p><Link href="/meaning" className="link">বাংলা অর্থ</Link> বিভাগে সব ১১৪টি সূরার আয়াতভিত্তিক অনুবাদ ও প্রকাশিত টীকা রয়েছে। প্রতিটি আয়াতের নিচে পাঁচটি প্রকাশিত বাংলা তাফসীর থেকে বেছে পড়া যায় (আহসানুল বায়ান, আবু বকর যাকারিয়া, আল-মুখতাসার, ইবনে কাসীর, ফাতহুল মাজীদ), যা <a className="link" href="https://github.com/spa5k/tafsir_api">Tafsir API</a> ও <a className="link" href="https://qul.tarteel.ai/">Quranic Universal Library</a>-এর মাধ্যমে হুবহু দেখানো হয়। অনুবাদক: ড. আবু বকর মুহাম্মাদ যাকারিয়া। প্রকাশক ও উৎস: <a className="link" href="https://quranenc.com/en/browse/bengali_zakaria">Encyclopedia of the Noble Quran (QuranEnc.com)</a>, সংস্করণ ১.১.১।</p>
          {live ? (
            <p>
              Quran data provided by <a href="https://quran.foundation/" className="link">Quran Foundation</a>। উসমানি আরবি পাঠ, বাংলা শব্দার্থ, সূরার তথ্য, লাতিন উচ্চারণ ও অডিও তাঁদের কনটেন্ট এপিআই থেকে নেওয়া।
            </p>
          ) : (
            <p>
              ডেমো পাঠ: <a href="https://github.com/risan/quran-json" className="link">Risan Bagja Pradana / quran-json 3.1.2</a> (CC BY-SA 4.0)। আরবি পাঠ: Noble Qur&apos;an Encyclopedia। অনুবাদ: মুহিউদ্দীন খান, তানযিল থেকে সংগৃহীত। বাংলা শব্দার্থ ও লাতিন উচ্চারণ: Khalid Hassan / al_quran।
            </p>
          )}
          <p>
            {live ? "বাংলা অনুবাদ: তাইসিরুল কুরআন, তাওহীদ পাবলিকেশন (১৬১)। " : ""}
            তিলাওয়াত ও শব্দের সময়সূচি: <a href="https://quran.com/" className="link">Quran.com</a> ও <a href="https://quranicaudio.com/" className="link">QuranicAudio</a>।
            বিকল্প তিলাওয়াত: <a href="https://everyayah.com/" className="link">EveryAyah</a>।
          </p>
          <p>আয়াত শেষে থামার (ওয়াকফ) উচ্চারণ-সংকেত: <a className="link" href="https://www.abouttajweed.com/tajweed-rules/61-stopping-on-the-ends-of-words/152-stopping-on-the-ends-of-words">About Tajweed</a>। যেমন, ১:২-এ থামলে ‘আল-আলামীন’; না থেমে পড়লে ‘আল-আলামীনা’।</p>
          <p>
            আয়াতের বাংলা উচ্চারণ: <a href="https://github.com/Khalidhassan3011/al_quran" className="link">Khalid Hassan / al_quran</a>। শব্দের মূল ও ধরন: <a href="https://corpus.quran.com/" className="link">Quranic Arabic Corpus</a>। শব্দের বাংলা উচ্চারণ-সংকেত আরবি হরফ থেকে নিয়মভিত্তিকভাবে তৈরি (কৃত্রিম বুদ্ধিমত্তা নয়); এটি কেবল সহায়ক, শুদ্ধ উচ্চারণ ও তাজবীদের জন্য তিলাওয়াত শুনুন।
          </p>
          <p>
            {live ? "লাইভ কনটেন্ট সংযোগ সক্রিয়।" : <>সব ১১৪টি সূরায় আরবি পাঠ, তিলাওয়াত, বাংলা অনুবাদ, শব্দে শব্দে অর্থ ও আয়াতের বাংলা উচ্চারণ আছে। যে ১০টি আয়াতে উৎসের শব্দ মেলেনি, সেখানে শব্দার্থ দেখানো হয় না। সূরার শুরুর বিসমিল্লাহ <a className="link" href="https://tanzil.net/">Tanzil Project</a> থেকে নেওয়া।</>}
          </p>
        </div>
      ),
      english: (
        <div className="prose">
          <h2>Read and learn Quranic Arabic</h2>
          <p>Noorpath is an independent learning app. The language switch changes the interface. Quran text remains Arabic and the translations and word meanings remain Bengali.</p>
          <h2>Sources</h2>
          <p><Link href="/meaning" className="link">Quran meanings in Bangla</Link> uses the published Bengali translation and notes by Dr. Abu Bakr Muhammad Zakaria for all 114 surahs. Publisher and source: <a className="link" href="https://quranenc.com/en/browse/bengali_zakaria">Encyclopedia of the Noble Quran (QuranEnc.com)</a>, version 1.1.1. Each ayah also offers five published Bengali tafsirs (Ahsanul Bayaan, Abu Bakr Zakaria, Al-Mukhtasar, Ibn Kathir, Fathul Majid), quoted unchanged via the <a className="link" href="https://github.com/spa5k/tafsir_api">Tafsir API</a> ({`v1.2.3`}) from the <a className="link" href="https://qul.tarteel.ai/">Quranic Universal Library</a>.</p>
          {live ? (
            <p>Quran data provided by <a href="https://quran.foundation/" className="link">Quran Foundation</a>. Bengali translation: Taisirul Quran, Tawheed Publication (161).</p>
          ) : (
            <p>All 114 surahs use <a href="https://github.com/risan/quran-json" className="link">quran-json 3.1.2</a> with Arabic from Noble Qur’an Encyclopedia and Bengali translation by Muhiuddin Khan via Tanzil. The basmala heading each surah is the verbatim Uthmani text from the <a className="link" href="https://tanzil.net/">Tanzil Project</a> (<a className="link" href="https://tanzil.net/docs/text_license">text license</a>).</p>
          )}
          <p>Recitation and word timing: <a className="link" href="https://quran.com/">Quran.com</a> and <a className="link" href="https://quranicaudio.com/">QuranicAudio</a>. Verse audio fallback: <a className="link" href="https://everyayah.com/">EveryAyah</a>.</p>
          <p>Word-by-word Bengali meanings, Latin transliteration and Bengali verse pronunciation for all 114 surahs: <a className="link" href="https://github.com/Khalidhassan3011/al_quran">Khalid Hassan / al_quran</a>. Morphology: <a className="link" href="https://corpus.quran.com/">Quranic Arabic Corpus</a>.</p>
          <p>Verse-ending hints follow the usual full stop (<em>waqf</em>) described by <a className="link" href="https://www.abouttajweed.com/tajweed-rules/61-stopping-on-the-ends-of-words/152-stopping-on-the-ends-of-words">About Tajweed</a>. At 1:2, stop on <em>al-ʿālamīn</em>; when reading through, the written ending is <em>al-ʿālamīna</em>. Listen to the verse for the pronunciation and length.</p>
        </div>
      ),
    },
    privacy: {
      title: ["গোপনীয়তা", "Privacy"],
      content: (
        <div className="prose">
          <h2>আপনার পাঠের তথ্য</h2>
          <p>অতিথির বুকমার্ক, শেখা শব্দ, পাঠের অবস্থান, অনুশীলনের ফল ও পছন্দ এই ব্রাউজারের স্থানীয় স্টোরেজে থাকে। ব্রাউজারের সাইট ডেটা মুছলে এগুলোও মুছে যাবে। ভাগাভাগি করা ডিভাইসে অন্য ব্যবহারকারী এই তথ্য দেখতে পারেন।</p>
          <h2>ঐচ্ছিক সিঙ্ক</h2>
          <p>সাইন-ইন চালু থাকলে ইমেইল ও অ্যাকাউন্ট Supabase পরিচালনা করে। নিজে অনলাইনে রাখার বোতাম চাপলে অগ্রগতির একটি কপি আপনার অ্যাকাউন্টে রাখা হয়। অডিও শুনলে অডিও সরবরাহকারীর কাছে সংযোগের জন্য আইপি ঠিকানা যায়। কোনো বিজ্ঞাপন বা বিশ্লেষণ ট্র্যাকার নেই।</p>
        </div>
      ),
      english: (
        <div className="prose">
          <h2>Your reading data</h2>
          <p>Guest bookmarks, learned words, reading position, practice results, and preferences are stored in this browser. Clearing site data deletes them. Other users of a shared device may be able to view this data.</p>
          <h2>Optional sync</h2>
          <p>When sign-in is enabled, Supabase manages your email and account. Choosing to back up saves a copy of your progress to your account. Audio providers receive your IP address when you stream their recordings. Noorpath has no advertising or analytics trackers.</p>
        </div>
      ),
    },
    terms: {
      title: ["ব্যবহারের শর্তাবলি", "Terms of use"],
      content: (
        <div className="prose">
          <h2>শিক্ষার উদ্দেশ্যে</h2>
          <p>নূরপাঠ শব্দ শেখা ও তিলাওয়াত শোনার সহায়ক। এটি ফতোয়া বা ব্যক্তিগত ধর্মীয় পরামর্শের সেবা নয়। যে তাফসীর দেখানো হয়, তা প্রকাশিত গ্রন্থ থেকে হুবহু নেওয়া; নূরপাঠ নিজে কোনো তাফসীর লেখে না।</p>
          <h2>উৎসের অধিকার</h2>
          <p>অনুবাদ, তাফসীর ও অডিওর অধিকার সংশ্লিষ্ট প্রকাশক ও উৎসের। এখানে শোনার সুযোগ পুনঃপ্রকাশের অনুমতি নয়। শব্দের অর্থ ব্যবহৃত আয়াতের প্রসঙ্গে পড়ুন। <Link href="/about" className="link">উৎস ও স্বীকৃতি দেখুন।</Link></p>
        </div>
      ),
      english: (
        <div className="prose">
          <h2>For learning</h2>
          <p>Noorpath is a reading and listening aid. It does not provide fatwas or personal religious advice. Tafsir shown in the app is quoted as published from the named works; Noorpath does not write its own.</p>
          <h2>Source rights</h2>
          <p>Translations, tafsir and recordings belong to their respective publishers and sources. Streaming access does not grant permission to republish them. Read word meanings in the context of the verse. <Link href="/about" className="link">See sources.</Link></p>
        </div>
      ),
    },
  };

  const info = Object.hasOwn(pages, page) ? pages[page] : undefined;
  if (info) return <InfoPage title={info.title} bengali={info.content} english={info.english} />;

  notFound();
}
