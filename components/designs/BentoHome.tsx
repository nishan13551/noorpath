"use client";
import { KahfCard, Playlists } from "../Listening";
import Link from "next/link";
import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowUpRight, Bookmark, BookMarked, BookOpen, Flame, Layers, Pause, Play, Search, Share2 } from "lucide-react";
import { chapters, featured, plain, type Verse } from "@/lib/content";
import { addDays, dayKey, goalStatus, streak } from "@/lib/progress";
import { useApp, useUI } from "../store";
import { openCommand } from "./BentoShell";
import { useDailyVerse } from "./useDailyVerse";
import { useDeck } from "./useDeck";

const ShareAyah = dynamic(() => import("../ShareAyah"), { ssr: false });

function Ring({ percent, label }: { percent: number; label: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <svg className="bento-ring" viewBox="0 0 100 100" role="img" aria-label={label}>
      <circle cx="50" cy="50" r={r} className="bento-ring-track" />
      <circle cx="50" cy="50" r={r} className="bento-ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} />
    </svg>
  );
}

export default function BentoHome({ daily, demo }: { daily?: Verse; demo: boolean }) {
  const { p, ready, play, toggle, playSurah, surahTrack, playing, togglePlayback } = useApp();
  const { t, number, surah } = useUI();
  const deck = useDeck();
  const { verse, playable, surah: dailySurah, failed } = useDailyVerse(daily);
  const [sharing, setSharing] = useState(false);
  const today = dayKey();
  const goal = p.goal ? goalStatus(p.goal, p.studied.length, today) : null;
  const run = streak(p.days);
  const fortnight = Array.from({ length: 14 }, (_, index) => addDays(today, index - 13));
  const [lastId, lastAyah] = p.last.split(":").map(Number);
  const lastCount = chapters[lastId - 1]?.count ?? 7;
  const lastRead = p.studied.filter((key) => key.startsWith(`${lastId}:`)).length;
  const hifzTotal = Object.keys(p.hifz).length;
  const hifzDue = Object.values(p.hifz).filter(({ due }) => due <= today).length;

  return (
    <div className="bento-home">
      <div className="bento-intro">
        <h1>{t("আসসালামু আলাইকুম", "Assalamu alaikum")}</h1>
        <p>{t("আজ কী পড়বেন বা শুনবেন?", "What will you read or hear today?")}</p>
      </div>

      <div className="bento-grid">
        {!failed && (
          <section className="tile tile-verse" aria-labelledby="bento-verse" aria-busy={!verse}>
            <header className="tile-head">
              <h2 id="bento-verse">{t("আজকের আয়াত", "Verse of the day")}</h2>
              <div>
                <button className="icon-btn" aria-label={t("আজকের আয়াত শুনুন", "Play today’s verse")} disabled={!ready || !playable} onClick={() => playable && play([playable], 0, false, p.reciter)}><Play /></button>
                <button className="icon-btn" aria-label={t("ছবি হিসেবে শেয়ার করুন", "Share as a picture")} disabled={!verse} onClick={() => setSharing(true)}><Share2 /></button>
                <button className="icon-btn" disabled={!verse} aria-pressed={!!verse && p.bookmarks.includes(verse.verse_key)} aria-label={t("বুকমার্ক", "Bookmark")} onClick={() => verse && toggle("bookmarks", verse.verse_key)}><Bookmark /></button>
              </div>
            </header>
            {verse ? (
              <>
                <p className="arabic daily-verse" lang="ar" dir="rtl">{verse.text_uthmani}</p>
                {verse.translations[0] && <p className="daily-translation" lang="bn">{plain(verse.translations[0].text)}</p>}
                <Link className="daily-ref" href={`/surah/${dailySurah}#a${verse.verse_number}`}>
                  {surah(dailySurah)} · {number(verse.verse_key)} · {demo ? t("মুহিউদ্দীন খান", "Muhiuddin Khan") : t("তাইসিরুল কুরআন", "Taisirul Quran")}
                </Link>
              </>
            ) : (
              <div className="daily-placeholder" aria-hidden="true"><span /><span /><span /></div>
            )}
          </section>
        )}
        {sharing && verse && <ShareAyah verse={verse} onClose={() => setSharing(false)} />}

        <section className="tile tile-listen" aria-labelledby="bento-listen">
          <p className="tile-kicker">{deck.playerOpen ? t("এখন বাজছে", "Now playing") : t("শোনা চালিয়ে যান", "Continue listening")}</p>
          <h2 id="bento-listen" className="tile-big">{deck.title}</h2>
          <p className="arabic tile-arabic" lang="ar" dir="rtl">{deck.chapter.ar}</p>
          <p className="tile-sub">{deck.reciterName} · {deck.detail}</p>
          <div className="tile-listen-bar"><span style={{ width: `${deck.percent}%` }} /></div>
          <button className="bento-play" disabled={!ready} aria-label={deck.isPlaying ? t("বিরতি", "Pause") : t("শুনুন", "Play")} onClick={deck.toggle}>
            {deck.isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
          </button>
        </section>

        <Link href="/profile#goal" className="tile tile-goal">
          <h2>{t("খতমের লক্ষ্য", "Reading goal")}</h2>
          <div className="tile-ring">
            <Ring percent={goal?.percent ?? 0} label={goal ? t(`${number(goal.percent)}% সম্পন্ন`, `${goal.percent}% done`) : t("লক্ষ্য নেই", "No goal")} />
            <strong>{goal ? `${number(goal.percent)}%` : "—"}</strong>
          </div>
          <p className="tile-sub">
            {!goal ? t("একটি লক্ষ্য ঠিক করুন", "Set a goal") : goal.finished ? t("মাশাআল্লাহ! সম্পন্ন", "MashaAllah! Done") : t(`আজ ${number(goal.perDay)}টি আয়াত`, `${goal.perDay} ayahs today`)}
          </p>
          <ArrowUpRight className="tile-arrow" size={18} aria-hidden="true" />
        </Link>

        <section className="tile tile-streak" aria-labelledby="bento-streak">
          <h2 id="bento-streak"><Flame size={18} aria-hidden="true" /> {t("ধারাবাহিকতা", "Streak")}</h2>
          <p className="tile-big">{number(run)} <small>{t("দিন", run === 1 ? "day" : "days")}</small></p>
          <ol className="tile-days" aria-label={t("গত ১৪ দিন", "Last 14 days")}>
            {fortnight.map((day) => (
              <li key={day} className={p.days.includes(day) ? "on" : ""} title={day}>
                <span className="sr-only">{day}: {p.days.includes(day) ? t("পড়েছেন", "read") : t("পড়েননি", "not read")}</span>
              </li>
            ))}
          </ol>
        </section>

        <Link href={`/surah/${lastId}#a${lastAyah}`} className="tile tile-small">
          <BookOpen size={22} aria-hidden="true" />
          <h2>{t("শেষ পাঠ", "Last read")}</h2>
          <p className="tile-sub">{surah(lastId)} · {number(lastAyah)}</p>
          <div className="tile-listen-bar"><span style={{ width: `${Math.round((lastRead / lastCount) * 100)}%` }} /></div>
          <ArrowUpRight className="tile-arrow" size={18} aria-hidden="true" />
        </Link>

        <Link href="/hifz" className="tile tile-small">
          <BookMarked size={22} aria-hidden="true" />
          <h2>{t("হিফজ", "Hifz")}</h2>
          <p className="tile-sub">{hifzTotal ? t(`${number(hifzTotal)}টি মুখস্থ · আজ ${number(hifzDue)}টি`, `${hifzTotal} memorised · ${hifzDue} due`) : t("মুখস্থ শুরু করুন", "Start memorising")}</p>
          <ArrowUpRight className="tile-arrow" size={18} aria-hidden="true" />
        </Link>

        <Link href="/learn" className="tile tile-small">
          <Layers size={22} aria-hidden="true" />
          <h2>{t("শব্দ অনুশীলন", "Word practice")}</h2>
          <p className="tile-sub">{t(`${number(p.learned.length)}টি শব্দ শেখা`, `${p.learned.length} words learned`)}</p>
          <ArrowUpRight className="tile-arrow" size={18} aria-hidden="true" />
        </Link>

        <button className="tile tile-small tile-search" onClick={openCommand}>
          <Search size={22} aria-hidden="true" />
          <h2>{t("সূরা খুঁজুন", "Find a surah")}</h2>
          <p className="tile-sub">{t("নাম, নম্বর বা উচ্চারণ", "Name, number or sound")}</p>
        </button>

        <section className="tile tile-surahs" aria-labelledby="bento-surahs">
          <header className="tile-head">
            <h2 id="bento-surahs">{t("শুরু করার মতো সূরা", "Surahs to start with")}</h2>
            <Link href="/quran" className="view-all">{t("সকল সূরা", "All surahs")} →</Link>
          </header>
          <ul>
            {featured.map((id) => {
              const live = surahTrack?.id === id;
              return (
                <li key={id}>
                  <Link href={`/surah/${id}`} prefetch={false}>
                    <span className="surah-number">{number(id)}</span>
                    <span>{surah(id)}</span>
                    <span className="arabic" lang="ar" dir="rtl">{chapters[id - 1].ar}</span>
                  </Link>
                  <button className="icon-btn" disabled={!ready} aria-label={`${live && playing ? t("বিরতি", "Pause") : t("শুনুন", "Play")}: ${surah(id)}`}
                    onClick={() => (live ? togglePlayback() : playSurah(id, p.reciter))}>
                    {live && playing ? <Pause /> : <Play />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <div className="bento-extras">
        <KahfCard />
        <Playlists />
      </div>
    </div>
  );
}
