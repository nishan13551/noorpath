"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowRight, BookOpen, Bookmark, Play } from "lucide-react";
import { bn, chapters, featured, title, plain, Verse } from "@/lib/content";
import { useApp, useChapter } from "./store";

export function SurahCard({ id }: { id: number }) {
  const c = chapters[id - 1];
  const { p } = useApp();
  const n = p.studied.filter((k) => +k.split(":")[0] === id).length;
  return (
    <Link href={`/surah/${id}`} className="surah-card" prefetch={false}>
      <span className="surah-number">{bn(String(id))}</span>
      <div className="surah-info">
        <span className="surah-name-bn">{title(id)}</span>
        <p className="surah-meta">
          {c.place === "makkah" ? "মাক্কী" : "মাদানী"} · {bn(c.count)} আয়াত
          {n > 0 && ` · ${bn(n)} পড়া`}
        </p>
      </div>
      <span className="surah-name-ar arabic" lang="ar" dir="rtl">{c.ar}</span>
    </Link>
  );
}

export default function Home({ seed, demo }: { seed: Verse[]; demo: boolean }) {
  const { p, ready, play, toggle } = useApp();
  const [dailyIndex, setIndex] = useState(2);

  useEffect(() => {
    const d = new Date();
    const shortAyahs = [2, 3, 5];
    setIndex(shortAyahs[d.getDate() % shortAyahs.length]);
  }, []);

  const id = +p.last.split(":")[0];
  const num = +p.last.split(":")[1];
  const { data: alternate } = useChapter(ready ? 1 : null, p.reciter);
  const audioVerses = alternate ?? (p.reciter === "7" ? seed : undefined);
  const v = (alternate ?? seed)[dailyIndex];
  const studied = p.studied.filter((k) => k.startsWith(`${id}:`)).length;
  const count = chapters[id - 1]?.count || 7;
  const progressPct = count > 0 ? Math.round((studied / count) * 100) : 0;

  return (
    <div className="container home-page">
      <section className="home-intro">
        <div>
          <h1>কুরআন পড়ুন,<br /> শব্দে শব্দে বুঝুন</h1>
          <p>বাংলা অর্থের সঙ্গে আয়াত পড়ুন, তিলাওয়াত শুনুন আর কুরআনের আরবি শব্দ অনুশীলন করুন।</p>
          <div className="home-actions">
            <Link href="/surah/1" className="btn btn-primary"><BookOpen size={18} /> শুরু করুন</Link>
            <Link href="/quran" className="btn btn-ghost">সূরা সংগ্রহ <ArrowRight size={16} /></Link>
          </div>
        </div>
        {v && (
          <figure className="daily-excerpt">
            <figcaption>
              <span>আজকের আয়াত</span>
              <div>
                <button className="icon-btn" aria-label="আজকের আয়াত শুনুন" disabled={!ready || !audioVerses?.[dailyIndex]} onClick={() => audioVerses && play(audioVerses, dailyIndex, false, p.reciter)}>
                  <Play size={18} />
                </button>
                <button className="icon-btn" aria-label={p.bookmarks.includes(v.verse_key) ? "বুকমার্ক সরান" : "বুকমার্ক করুন"} aria-pressed={p.bookmarks.includes(v.verse_key)} onClick={() => toggle("bookmarks", v.verse_key)}>
                  <Bookmark size={18} />
                </button>
              </div>
            </figcaption>
            <p className="daily-verse arabic" lang="ar" dir="rtl">{v.text_uthmani}</p>
            <p className="daily-translation">{plain(v.translations[0].text)}</p>
            <Link className="daily-ref" href={`/surah/1#a${v.verse_number}`}>
              আল-ফাতিহা · {bn(v.verse_key)} · {demo ? "মুহিউদ্দীন খান" : "তাইসিরুল কুরআন"}
            </Link>
          </figure>
        )}
      </section>

      <section className="home-continue" aria-label="পাঠ ও অনুশীলন">
        <div>
          <h2>শেষ পাঠ</h2>
          <p>{title(id)} · আয়াত {bn(num)} · {bn(progressPct)}% পড়া হয়েছে</p>
          <Link href={`/surah/${id}#a${num}`} className="view-all">পাঠে ফিরুন <ArrowRight size={15} /></Link>
        </div>
        <div>
          <h2>শব্দ অনুশীলন</h2>
          <p>{bn(p.learned.length)}টি শব্দ শিখেছেন। আজ আরও পাঁচটি দেখুন।</p>
          <Link href="/learn" className="view-all">অনুশীলনে যান <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2>শুরু করার মতো সূরা</h2>
          <Link href="/quran" className="view-all">সকল সূরা →</Link>
        </div>
        <div className="surah-grid">
          {featured.map((id) => (
            <SurahCard key={id} id={id} />
          ))}
        </div>
      </section>

    </div>
  );
}
