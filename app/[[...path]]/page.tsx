import { notFound } from "next/navigation";
import Link from "next/link";
import Home from "@/components/Home";
import { Browser, Saved } from "@/components/Library";
import InfoPage from "@/components/InfoPage";
import type { Metadata } from "next";
import { chapter, live } from "@/lib/provider";
import { dailyAyahs, dhakaDay } from "@/lib/daily";
import { dailyPick } from "@/lib/progress";
import { metadataFor } from "@/lib/page-meta";

// Pages are prerendered (or rendered once on first visit and cached) so they
// are served from Vercel's edge instead of running a function on every visit.
export function generateStaticParams() {
  // Surah, meaning, hifz, learn and profile have their own routes (app/surah and
  // so on), so each page only downloads its own code.
  const pages = ["", "quran", "meaning", "about", "privacy", "terms", "saved"];
  return pages.map((page) => ({ path: page ? [page] : [] }));
}

// Rebuilt at most hourly, so the home page carries the day's verse ready to show.
export const revalidate = 3600;

/** The verse of the day for Bangladesh's date, without word data (the home page shows none). */
async function todaysVerse() {
  const [id, number] = dailyPick(dailyAyahs, dhakaDay()).split(":").map(Number);
  const verse = (await chapter(id, "7").catch(() => []))[number - 1];
  return verse ? { ...verse, words: [] } : undefined;
}

export async function generateMetadata({ params }: { params: Promise<{ path?: string[] }> }): Promise<Metadata> {
  return metadataFor((await params).path || []);
}

export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path || [];
  const page = path.join("/");

  if (!page) return <Home demo={!live} daily={await todaysVerse()} />;
  if (page === "quran") return <Browser />;
  if (page === "meaning") return <Browser meaning />;
  if (page === "saved") return <Saved />;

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
          <p><Link href="/today" className="link">আজ</Link> পাতার হাদিসগুলো বুখারি, মুসলিম, আবু দাউদ, তিরমিজি, নাসাঈ ও ইবনে মাজাহর প্রকাশিত পাঠ থেকে হুবহু কাটা অংশ (<a className="link" href="https://github.com/fawazahmed0/hadith-api">hadith-api</a> থেকে); নম্বর <a className="link" href="https://sunnah.com/">sunnah.com</a>-এর, আর প্রতিটির মান সাথে দেওয়া আছে। ব্যতিক্রম: জুমার দিনে সূরা কাহফের হাদিসটি (হাকিম ৩৩৯২) আলাদাভাবে নেওয়া, অনুবাদ নূরপাঠের। কাজের সংক্ষিপ্ত বর্ণনা নূরপাঠের নিজের ভাষায়।</p>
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
          <p>Hadith on the <Link href="/today" className="link">Today</Link> page are passages cut unchanged from the published texts of al-Bukhari, Muslim, Abu Dawud, at-Tirmidhi, an-Nasa&apos;i and Ibn Majah (via <a className="link" href="https://github.com/fawazahmed0/hadith-api">hadith-api</a>), numbered as on <a className="link" href="https://sunnah.com/">sunnah.com</a>, each with its grade. The one exception is the report on reciting Al-Kahf on Friday (al-Hakim 3392), added separately with our own translation. The short task descriptions are Noorpath&apos;s own words.</p>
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
