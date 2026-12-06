"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowRight, BookOpen, Bookmark, Play } from "lucide-react";
import { chapters, featured, plain, Verse } from "@/lib/content";
import { useApp, useChapter, useUI } from "./store";

export function SurahCard({ id }: { id: number }) {
  const c = chapters[id - 1];
  const { p } = useApp();
  const { t, number, surah } = useUI();
  const n = p.studied.filter((k) => +k.split(":")[0] === id).length;
  return (
    <Link href={`/surah/${id}`} className="surah-card" prefetch={false}>
      <span className="surah-number">{number(id)}</span>
      <div className="surah-info">
        <span className="surah-name-bn">{surah(id)}</span>
        <p className="surah-meta">
          {c.place === "makkah" ? t("মাক্কী", "Meccan") : t("মাদানী", "Medinan")} · {number(c.count)} {t("আয়াত", "verses")}
          {n > 0 && ` · ${number(n)} ${t("পড়া", "read")}`}
        </p>
      </div>
      <span className="surah-name-ar arabic" lang="ar" dir="rtl">{c.ar}</span>
    </Link>
  );
}

export default function Home({ seed, demo }: { seed: Verse[]; demo: boolean }) {
  const { p, ready, play, toggle } = useApp();
  const { t, number, surah } = useUI();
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
          <h1>{t("কুরআন পড়ুন,", "Read the Quran,")}<br />{t("শব্দে শব্দে বুঝুন", "word by word")}</h1>
          <p>{t("বাংলা অর্থের সঙ্গে আয়াত পড়ুন, তিলাওয়াত শুনুন আর কুরআনের আরবি শব্দ অনুশীলন করুন।", "Read with Bengali meanings, listen to recitation, and practice Quranic Arabic.")}</p>
          <div className="home-actions">
            <Link href="/surah/1" className="btn btn-primary"><BookOpen size={18} /> {t("শুরু করুন", "Start reading")}</Link>
            <Link href="/quran" className="btn btn-secondary">{t("সূরা সংগ্রহ", "Browse surahs")} <ArrowRight size={16} /></Link>
          </div>
        </div>
        {v && (
          <figure className="daily-excerpt">
            <figcaption>
              <span>{t("আজকের আয়াত", "Verse of the day")}</span>
              <div>
                <button className="icon-btn" aria-label={t("আজকের আয়াত শুনুন", "Play today’s verse")} disabled={!ready || !audioVerses?.[dailyIndex]} onClick={() => audioVerses && play(audioVerses, dailyIndex, false, p.reciter)}>
                  <Play size={18} />
                </button>
                <button className="icon-btn" aria-label={p.bookmarks.includes(v.verse_key) ? t("বুকমার্ক সরান", "Remove bookmark") : t("বুকমার্ক করুন", "Bookmark verse")} aria-pressed={p.bookmarks.includes(v.verse_key)} onClick={() => toggle("bookmarks", v.verse_key)}>
                  <Bookmark size={18} />
                </button>
              </div>
            </figcaption>
            <p className="daily-verse arabic" lang="ar" dir="rtl">{v.text_uthmani}</p>
            {v.translations[0] && <p className="daily-translation" lang="bn">{plain(v.translations[0].text)}</p>}
            <Link className="daily-ref" href={`/surah/1#a${v.verse_number}`}>
              {surah(1)} · {number(v.verse_key)} · {demo ? t("মুহিউদ্দীন খান", "Muhiuddin Khan") : t("তাইসিরুল কুরআন", "Taisirul Quran")}
            </Link>
          </figure>
        )}
      </section>

      <section className="home-continue" aria-label={t("পাঠ ও অনুশীলন", "Reading and practice")}>
        <div>
          <h2>{t("শেষ পাঠ", "Last read")}</h2>
          <p>{surah(id)} · {t("আয়াত", "Verse")} {number(num)} · {number(progressPct)}% {t("পড়া হয়েছে", "read")}</p>
          <Link href={`/surah/${id}#a${num}`} className="view-all">{t("পাঠে ফিরুন", "Continue reading")} <ArrowRight size={15} /></Link>
        </div>
        <div>
          <h2>{t("শব্দ অনুশীলন", "Word practice")}</h2>
          <p>{t(`${number(p.learned.length)}টি শব্দ শিখেছেন।`, `Words learned: ${number(p.learned.length)}`)}</p>
          <Link href="/learn" className="view-all">{t("অনুশীলনে যান", "Start practicing")} <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2>{t("শুরু করার মতো সূরা", "Surahs to start with")}</h2>
          <Link href="/quran" className="view-all">{t("সকল সূরা", "All surahs")} →</Link>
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
