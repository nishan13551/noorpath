"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { BookMarked, Bookmark, BookOpen, Check, ChevronRight, Flag, Languages, Layers, ListMusic, Pause, Play, Plus, Share2, Trash2 } from "lucide-react";
import { chapters, featured, plain, reciterOrder, reciters, type Verse } from "@/lib/content";
import { dayKey, goalStatus } from "@/lib/progress";
import { useApp, useUI } from "../store";
import { SurahArt } from "./PulseShell";
import { useDailyVerse } from "./useDailyVerse";
import { clock, useDeck } from "./useDeck";
import HeroSearch from "./HeroSearch";

const ShareAyah = dynamic(() => import("../ShareAyah"), { ssr: false });
const shortSurahs = [112, 113, 114, 103, 108, 110, 111, 109, 107, 105, 97, 99, 100, 101, 102, 104, 106, 93, 94, 95];
const evening = [67, 36, 18, 55, 56, 32, 2, 19];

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

/** On Fridays, a one-tap way to Surah Al-Kahf. */
function KahfCard() {
  const { ready, playSurah, p, surahTrack, playing, togglePlayback } = useApp();
  const { t } = useUI();
  // Decided after mount so the server and browser agree on the first paint.
  const [today, setToday] = useState<{ friday: boolean; key: string } | null>(null);
  useEffect(() => {
    const now = new Date();
    queueMicrotask(() => setToday({ friday: now.getDay() === 5, key: dayKey(now) }));
  }, []);
  if (!today?.friday) return null;
  const done = p.kahfDone === today.key;
  const current = surahTrack?.id === 18;
  return (
    <section className={`pulse-kahf${done ? " done" : ""}`} aria-labelledby="pulse-kahf-title">
      <span className="pulse-kahf-art"><SurahArt id={18} /></span>
      <div>
        <h2 id="pulse-kahf-title">{t("আজ জুমা — সূরা কাহফ শুনুন", "It's Friday — listen to Al-Kahf")}</h2>
        <p>{done ? t("আজকের কাহফ শোনা হয়েছে। মাশাআল্লাহ!", "You finished Al-Kahf today. Masha'Allah!") : t("জুমার দিনের সুন্নাহ — ১১০ আয়াত", "A Friday sunnah — 110 ayahs")}</p>
      </div>
      {done ? <span className="pulse-kahf-done" role="img" aria-label={t("শেষ", "Done")}><Check /></span> : (
        <button className="pulse-kahf-play" disabled={!ready}
          aria-label={current && playing ? t("বিরতি", "Pause") : t("সূরা কাহফ শুনুন", "Play Al-Kahf")}
          onClick={() => (current ? togglePlayback() : playSurah(18, p.reciter))}>
          {current && playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
      )}
    </section>
  );
}

const presetLists = [
  { id: "morning", bn: "সকাল", en: "Morning", surahs: [1, 36, 55] },
  { id: "sleep", bn: "ঘুমের আগে", en: "Before sleep", surahs: [67, 32, 112, 113, 114] },
  { id: "car", bn: "পথে", en: "On the road", surahs: [18, 56, 78, 87] },
  { id: "short", bn: "ছোট সূরা", en: "Short surahs", surahs: [103, 105, 107, 108, 109, 110, 111, 112, 113, 114] },
];

/** Ready-made lists plus the listener's own, each played with one tap. */
function Playlists() {
  const { ready, playAll, p, set, surahTrack } = useApp();
  const { t, number, surah } = useUI();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const draft = [...(surahTrack ? [surahTrack.id] : []), ...p.queue];
  const lists = [
    ...p.playlists.map((list) => ({ ...list, own: true })),
    ...presetLists.map(({ id, bn, en, surahs }) => ({ id, name: t(bn, en), surahs, own: false })),
  ];
  function create(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.length) return;
    const title = name.trim() || t(`আমার তালিকা ${number(p.playlists.length + 1)}`, `My playlist ${p.playlists.length + 1}`);
    set((old) => ({ ...old, playlists: [{ id: `${Date.now()}`, name: title.slice(0, 40), surahs: draft }, ...old.playlists].slice(0, 20) }));
    setName("");
    setNaming(false);
  }
  return (
    <section className="pulse-shelf" aria-labelledby="pulse-lists-title">
      <div className="pulse-shelf-head">
        <h2 id="pulse-lists-title">{t("প্লেলিস্ট", "Playlists")}</h2>
        <button className="view-all pulse-new" aria-expanded={naming} onClick={() => setNaming(!naming)}><Plus size={16} /> {t("নতুন", "New")}</button>
      </div>
      {naming && (
        <form className="pulse-list-form" onSubmit={create}>
          {draft.length ? (
            <>
              <label htmlFor="pulse-list-name">{t("নাম", "Name")}</label>
              <input id="pulse-list-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("যেমন: গাড়িতে", "e.g. Car")} autoFocus />
              <p>{draft.map((id) => surah(id)).join(" · ")}</p>
              <button className="pulse-list-save" type="submit">{t("সংরক্ষণ", "Save")}</button>
            </>
          ) : (
            <p>{t("একটি সূরা চালু করুন, তারপর খুঁজুন অংশ থেকে ＋ দিয়ে আরও যোগ করুন। এরপর এখানে তালিকা হিসেবে রাখুন।", "Play a surah, then add more with ＋ in Find surah. Then save them here as a playlist.")}</p>
          )}
        </form>
      )}
      <ul className="pulse-lists">
        {lists.map((list) => (
          <li key={list.id} className="pulse-list" style={{ "--hue": (list.surahs[0] * 47) % 360 } as React.CSSProperties}>
            <button className="pulse-list-play" disabled={!ready || !list.surahs.length} onClick={() => playAll(list.surahs, p.reciter)}
              aria-label={`${t("চালান", "Play")}: ${list.name}`}>
              <span className="pulse-list-icon"><ListMusic aria-hidden="true" /></span>
              <strong>{list.name}</strong>
              <small>{number(list.surahs.length)} {t("সূরা", "surahs")} · {list.surahs.slice(0, 3).map((id) => surah(id)).join(", ")}</small>
              <Play className="pulse-list-go" size={18} fill="currentColor" aria-hidden="true" />
            </button>
            {list.own && (
              <button className="icon-btn" aria-label={`${t("মুছুন", "Delete")}: ${list.name}`}
                onClick={() => { if (confirm(t(`"${list.name}" মুছবেন?`, `Delete "${list.name}"?`))) set((old) => ({ ...old, playlists: old.playlists.filter((x) => x.id !== list.id) })); }}>
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function PulseHome({ daily, demo }: { daily?: Verse; demo: boolean }) {
  const { p, ready, play, toggle } = useApp();
  const { t, number, surah } = useUI();
  const deck = useDeck();
  const { verse, playable, surah: dailySurah, failed } = useDailyVerse(daily);
  const [sharing, setSharing] = useState(false);
  const [lastId, lastAyah] = p.last.split(":").map(Number);
  const today = dayKey();
  const goal = p.goal ? goalStatus(p.goal, p.studied.length, today) : null;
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
    { href: "/meaning", label: t("বাংলা অর্থ", "Meanings"), sub: t("অনুবাদ ও টীকা", "Translation & notes"), Icon: Languages },
    { href: "/profile#goal", label: t("খতমের লক্ষ্য", "Reading goal"), sub: goal ? `${number(goal.percent)}%` : t("ঠিক করুন", "Set one"), Icon: Flag },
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

      <section className={`pulse-hero${deck.isPlaying ? " playing" : ""}`} style={{ "--hue": (deck.id * 47) % 360 } as React.CSSProperties} aria-labelledby="pulse-hero-title">
        <span className="pulse-hero-glow" aria-hidden="true" />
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
          </div>
        </div>
        <HeroSearch />
      </section>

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
      <Shelf title={t("রাতে শোনার জন্য", "For the night")} ids={evening} />

      <section className="pulse-shelf">
        <div className="pulse-shelf-head"><h2>{t("কারি", "Reciters")}</h2></div>
        <ul className="pulse-row pulse-reciters">
          {reciterOrder.map((id) => (
            <li key={id}>
              <button aria-pressed={deck.reciter === id} disabled={!ready} onClick={() => deck.chooseReciter(id)}>
                <span className="pulse-reciter-face" aria-hidden="true">{reciters[id].en.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
                <strong>{t(reciters[id].name, reciters[id].en)}</strong>
                <small>{deck.reciter === id ? t("বেছে নেওয়া", "Selected") : t("কারি", "Reciter")}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
