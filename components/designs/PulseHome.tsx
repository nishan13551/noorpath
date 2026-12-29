"use client";
import { InstallCard } from "../InstallApp";
import Link from "next/link";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Ban, BookMarked, Bookmark, BookOpen, Check, ChevronRight, Layers, List, Moon, ListMusic, Pause, Play, Plus, Share2, Sparkles, Trash2 } from "lucide-react";
import PlayerArt, { usePlayerArt } from "./PlayerArt";
import { chapters, featured, plain, reciters, type Verse } from "@/lib/content";
import { dayKey } from "@/lib/progress";
import { useApp, useUI } from "../store";
import { SurahArt } from "./PulseShell";
import { useDailyVerse } from "./useDailyVerse";
import { clock, useDeck } from "./useDeck";
import HeroSearch from "./HeroSearch";
import { KahfCard, Playlists } from "../Listening";

const ShareAyah = dynamic(() => import("../ShareAyah"), { ssr: false });
const shortSurahs = [112, 113, 114, 103, 108, 110, 111, 109, 107, 105, 97, 99, 100, 101, 102, 104, 106, 93, 94, 95];

function Shelf({ title, ids, more }: { title: string; ids: number[]; more?: string }) {
  const { ready, playSurah, p, surahTrack, playing, togglePlayback } = useApp();
  const { t, number, surah } = useUI();
  return (
    <section className="pulse-shelf">
      <div className="pulse-shelf-head">
        <h2>{title}</h2>
        {more && <Link href={more} className="view-all">{t("সব দেখুন", "Show all")}</Link>}
      </div>
      <ul className="pulse-row">
        {ids.map((id) => {
          const live = surahTrack?.id === id;
          return (
            <li key={id} className={`pulse-tile${live ? " live" : ""}`}>
              <Link href={`/surah/${id}`} prefetch={false} className="pulse-tile-link">
                <span className="pulse-tile-art">
                  <SurahArt id={id} />
                  {live && <span className={`pulse-eq${playing ? "" : " paused"}`} aria-hidden="true"><i /><i /><i /></span>}
                </span>
                <strong>{surah(id)}</strong>
                <small>{chapters[id - 1].place === "makkah" ? t("মাক্কী", "Meccan") : t("মাদানী", "Medinan")} · {number(chapters[id - 1].count)} {t("আয়াত", "ayahs")}</small>
              </Link>
              <button className="pulse-tile-play" disabled={!ready} aria-label={`${live && playing ? t("বিরতি", "Pause") : t("শুনুন", "Play")}: ${surah(id)}`}
                onClick={() => (live ? togglePlayback() : playSurah(id, p.reciter))}>
                {live && playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function RecentShelf() {
  const { ready, playSurah, p, surahTrack, playing, togglePlayback } = useApp();
  const { t, number, surah } = useUI();
  const recent = p.recent.filter(({ id }) => id !== surahTrack?.id).slice(0, 6);
  if (!recent.length) return null;
  return (
    <section className="pulse-shelf" aria-labelledby="pulse-recent-title">
      <div className="pulse-shelf-head"><h2 id="pulse-recent-title">{t("সম্প্রতি শোনা", "Recently played")}</h2></div>
      <ul className="pulse-row">
        {recent.map(({ id, reciter, t: at }) => {
          return (
            <li key={id} className="pulse-tile pulse-recent">
              <Link href={`/surah/${id}`} prefetch={false} className="pulse-tile-link">
                <span className="pulse-tile-art"><SurahArt id={id} /></span>
                <strong>{surah(id)}</strong>
                <small>{t(reciters[reciter].name, reciters[reciter].en)}{at > 0 && ` · ${number(clock(at))}`}</small>
              </Link>
              <button className="pulse-tile-play" disabled={!ready}
                aria-label={`${at > 0 ? t("যেখানে থেমেছিলেন সেখান থেকে শুনুন", "Resume") : t("শুনুন", "Play")}: ${surah(id)}`}
                onClick={() => (surahTrack?.id === id ? togglePlayback() : playSurah(id, reciter, true, true, at))}>
                {surahTrack?.id === id && playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function PulseHome({ daily, demo }: { daily?: Verse; demo: boolean }) {
  const { p, ready, play, toggle } = useApp();
  const { t, number, surah } = useUI();
  const deck = useDeck();
  const art = usePlayerArt();
  const { verse, playable, surah: dailySurah, failed } = useDailyVerse(daily);
  const [sharing, setSharing] = useState(false);
  const [lastId, lastAyah] = p.last.split(":").map(Number);
  const today = dayKey();
  const hifzDue = Object.values(p.hifz).filter(({ due }) => due <= today).length;
  // The time of day is only known on the phone, so the greeting waits for it.
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => setHour(new Date().getHours()), []);
  const greeting = hour === null ? "" : hour < 5 || hour >= 19 ? t("শুভ রাত্রি", "Good evening") : hour < 12 ? t("শুভ সকাল", "Good morning") : t("শুভ দিন", "Good afternoon");

  const quick = [
    { href: `/surah/${lastId}#a${lastAyah}`, label: t("শেষ পাঠ", "Last read"), sub: `${surah(lastId)} · ${number(lastAyah)}`, Icon: BookOpen },
    { href: "/saved", label: t("সংরক্ষিত", "Saved"), sub: `${number(p.bookmarks.length + p.saved.length)}`, Icon: Bookmark },
    { href: "/hifz", label: t("হিফজ", "Hifz"), sub: hifzDue ? t(`আজ ${number(hifzDue)}টি রিভিউ`, `${hifzDue} due today`) : t("মুখস্থ করুন", "Memorise"), Icon: BookMarked },
    { href: "/learn", label: t("শব্দ শিখুন", "Learn words"), sub: t(`${number(p.learned.length)}টি শেখা`, `${p.learned.length} learned`), Icon: Layers },
    { href: "/ramadan", label: t("রমজান", "Ramadan"), sub: t("সাহরি, ইফতার ও খতম", "Sehri, iftar & khatm"), Icon: Moon },
    { href: "/quran", label: t("সূরা", "Surahs"), sub: t("সব ১১৪টি সূরা", "All 114 surahs"), Icon: List },
  ];

  return (
    <div className="pulse-home">
      <h1 className="pulse-greeting">{t("আসসালামু আলাইকুম", "Assalamu alaikum")} {greeting && <span>· {greeting}</span>}</h1>

      <ul className="pulse-quick">
        {quick.map(({ href, label, sub, Icon }) => (
          <li key={href}>
            <Link href={href} prefetch={false}>
              <span className="pulse-quick-icon" aria-hidden="true"><Icon size={20} /></span>
              <span><strong>{label}</strong><small>{sub}</small></span>
            </Link>
          </li>
        ))}
      </ul>

      <section className={`pulse-hero${deck.isPlaying ? " playing" : ""}${art.current ? " has-art" : ""}`}
        style={{ "--hue": (deck.id * 47) % 360, "--ground": art.current?.ground } as React.CSSProperties} aria-labelledby="pulse-hero-title">
        <span className="pulse-hero-glow" aria-hidden="true" />
        {art.current && <PlayerArt id={art.current.id} />}
        <SurahArt id={deck.id} size="lg" />
        <div className="pulse-hero-text">
          <p className="pulse-kicker">{deck.playerOpen ? t("এখন বাজছে", "Now playing") : t("শোনা চালিয়ে যান", "Continue listening")}</p>
          <h2 id="pulse-hero-title">{deck.title}</h2>
          <p>{deck.reciterName} · {deck.detail}</p>
          <div className="pulse-hero-actions">
            <button className="pulse-play pulse-play-big" disabled={!ready} aria-label={deck.isPlaying ? t("বিরতি", "Pause") : t("শুনুন", "Play")} onClick={deck.toggle}>
              {deck.isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
            </button>
            <Link href={`/surah/${deck.id}`} className="btn btn-secondary btn-sm">{t("সূরা পড়ুন", "Read surah")} <ChevronRight size={16} /></Link>
            {art.current && (
              <button className="pulse-art-next" onClick={art.next}
                aria-label={t(`পরের পটভূমি (এখন: ${art.current.bn})`, `Next background (now: ${art.current.en})`)}
                title={t(`পরের পটভূমি · এখন: ${art.current.bn}`, `Next background · now: ${art.current.en}`)}>
                <Sparkles size={18} aria-hidden="true" />
              </button>
            )}
            {art.current && (
              <button className="pulse-art-next" onClick={art.off} aria-label={t("পটভূমি বন্ধ করুন", "Turn off the background")} title={t("পটভূমি বন্ধ করুন", "Turn off the background")}>
                <Ban size={18} aria-hidden="true" />
              </button>
            )}
            {art.ready && art.mode === "plain" && (
              <button className="pulse-art-next" onClick={art.on} aria-label={t("পটভূমি চালু করুন", "Turn on the background")} title={t("পটভূমি চালু করুন", "Turn on the background")}>
                <Sparkles size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <HeroSearch />
      </section>

      <InstallCard />

      <KahfCard />
      <RecentShelf />
      <Playlists />

      {!failed && (
        <section className="pulse-verse" aria-labelledby="pulse-verse-title" aria-busy={!verse}>
          <div className="pulse-shelf-head">
            <h2 id="pulse-verse-title">{t("আজকের আয়াত", "Verse of the day")}</h2>
            <div className="pulse-verse-actions">
              <button className="icon-btn" aria-label={t("আজকের আয়াত শুনুন", "Play today’s verse")} disabled={!ready || !playable} onClick={() => playable && play([playable], 0, false, p.reciter)}><Play /></button>
              <button className="icon-btn" aria-label={t("ছবি হিসেবে শেয়ার করুন", "Share as a picture")} disabled={!verse} onClick={() => setSharing(true)}><Share2 /></button>
              <button className="icon-btn" disabled={!verse} aria-pressed={!!verse && p.bookmarks.includes(verse.verse_key)} aria-label={t("বুকমার্ক", "Bookmark")} onClick={() => verse && toggle("bookmarks", verse.verse_key)}><Bookmark /></button>
            </div>
          </div>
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

      <Shelf title={t("শুরু করার মতো সূরা", "Surahs to start with")} ids={[...featured]} more="/quran" />
      <Shelf title={t("ছোট সূরা — নামাজের জন্য", "Short surahs for prayer")} ids={shortSurahs} />
    </div>
  );
}
