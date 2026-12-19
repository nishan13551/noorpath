"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, ChevronDown, Headphones, Pause, Play, Search, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { chapters, reciterOrder, reciters } from "@/lib/content";
import { nextSurahRepeat, type ReciterId } from "@/lib/progress";
import { SurahRepeatButton } from "./SurahRepeatButton";
import { useApp, useUI } from "./store";
import { useSurahSearch } from "./useSurahSearch";

function clock(seconds: number) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

export default function HomePlayer() {
  const { p, set, ready, surahTrack, playSurah, playing, time, duration, togglePlayback, seek } = useApp();
  const { t, number, surah } = useUI();
  const [picker, setPicker] = useState<"surah" | "reciter" | null>(null);
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const surahList = useRef<HTMLUListElement>(null);
  const pickerTrigger = useRef<HTMLButtonElement | null>(null);
  const previousVolume = useRef(1);
  const id = surahTrack?.id ?? 1;
  const reciter = surahTrack?.reciter ?? p.reciter;
  const chapter = chapters[id - 1];
  const isPlaying = Boolean(surahTrack && playing);
  const elapsed = surahTrack ? time : 0;
  const total = surahTrack ? duration : 0;
  const reciterName = ({ name, en }: (typeof reciters)[ReciterId]) => t(name, en);
  const visibleSurahs = useSurahSearch(query, picker === "surah");

  useEffect(() => {
    const panel = dialog.current;
    if (!picker || !panel) return;
    panel.showModal();
  }, [picker]);

  function chooseReciter(next: ReciterId) {
    set((state) => ({ ...state, reciter: next }));
    if (surahTrack && next !== reciter) playSurah(id, next, isPlaying);
    dialog.current?.close();
  }

  function changeVolume(volume: number) {
    if (volume > 0) previousVolume.current = volume;
    set((state) => ({ ...state, volume }));
  }

  return (
    <section className="listening-room" aria-labelledby="listen-title">
      <header className="listen-header">
        <h1 id="listen-title">{t("কুরআন শুনুন", "Listen to the Quran")}</h1>
        <p>{t("১১৪টি সূরা · ৩ জন কারি", "114 surahs · 3 reciters")}</p>
      </header>

      <div className="home-deck">
        <div className="deck-art">
          <div className="deck-art-header">
            <span className="deck-number">{t("সূরা", "Surah")} {number(id)} / {number(chapters.length)}</span>
            <button className="listen-search" disabled={!ready} aria-haspopup="dialog" aria-label={t("সূরা খুঁজুন", "Find a surah")} onClick={(event) => {
              pickerTrigger.current = event.currentTarget;
              setQuery("");
              setPicker("surah");
            }}>
              <Search size={16} aria-hidden="true" /> <span>{t("সূরা খুঁজুন", "Find a surah")}</span>
            </button>
          </div>
          <p lang="ar" dir="rtl" className="arabic">{chapter.ar}</p>
          <BookOpen size={22} strokeWidth={1.4} aria-hidden="true" />
        </div>

        <div className="deck-controls">
          <header className="deck-track">
            <h2>{surah(id)}</h2>
            <button className="deck-reciter" disabled={!ready} aria-haspopup="dialog" aria-label={`${t("কারি পরিবর্তন", "Change reciter")}: ${reciterName(reciters[reciter])}`} onClick={(event) => { pickerTrigger.current = event.currentTarget; setPicker("reciter"); }}>
              <Headphones size={17} /> <span>{reciterName(reciters[reciter])}</span> <ChevronDown size={16} />
            </button>
          </header>

          <div className="deck-timeline">
            <input type="range" aria-label={t("সূরার অডিওর অবস্থান", "Surah playback position")} aria-valuetext={total ? `${number(clock(elapsed))} / ${number(clock(total))}` : undefined}
              min={0} max={total || 1} step="any" value={elapsed} disabled={!total} onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
            <div className="deck-times"><span>{number(clock(elapsed))}</span><span>{total ? number(clock(total)) : "—:—"}</span></div>
          </div>

          <div className="deck-transport">
            <span className="deck-transport-spacer" aria-hidden="true" />
            <button className="icon-btn" aria-label={t("আগের সূরা", "Previous surah")} disabled={!ready || id === 1} onClick={() => playSurah(id - 1, reciter, isPlaying)}>
              <SkipBack size={23} />
            </button>
            <button className="deck-play btn btn-primary" disabled={!ready} aria-label={isPlaying ? t("বিরতি", "Pause") : t("সূরা শুনুন", "Play surah")}
              onClick={() => surahTrack ? togglePlayback() : playSurah(id, reciter)}>
              {isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
            </button>
            <button className="icon-btn" aria-label={t("পরের সূরা", "Next surah")} disabled={!ready || id === chapters.length} onClick={() => playSurah(id + 1, reciter, isPlaying)}>
              <SkipForward size={23} />
            </button>
            <SurahRepeatButton className="icon-btn deck-repeat" mode={p.surahRepeat} language={p.language} disabled={!ready}
              onChange={() => set((state) => ({ ...state, surahRepeat: nextSurahRepeat(state.surahRepeat) }))} />
          </div>

          <div className="deck-footer">
            <div className="deck-volume">
              <button className="icon-btn" disabled={!ready} aria-label={p.volume ? t("শব্দ বন্ধ করুন", "Mute") : t("শব্দ চালু করুন", "Unmute")} onClick={() => changeVolume(p.volume ? 0 : previousVolume.current)}>
                {p.volume ? <Volume2 size={19} /> : <VolumeX size={19} />}
              </button>
              <input type="range" aria-label={t("শব্দের মাত্রা", "Volume")} aria-valuetext={`${number(Math.round(p.volume * 100))}%`}
                min={0} max={1} step={0.05} value={p.volume} disabled={!ready} onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)} />
            </div>
            <Link className="view-all" href={`/surah/${id}`}><BookOpen size={16} /> {t("সূরা পড়ুন", "Read surah")}</Link>
          </div>
        </div>
      </div>

      <dialog ref={dialog} className="listen-picker" aria-labelledby="picker-title" onClose={() => {
        setPicker(null);
        pickerTrigger.current?.focus({ preventScroll: true });
      }}>
        <div className="picker-heading">
          <h2 id="picker-title">{picker === "surah" ? t("সূরা খুঁজুন", "Find a surah") : t("কারি নির্বাচন", "Choose a reciter")}</h2>
          <button className="icon-btn" aria-label={t("বন্ধ করুন", "Close")} onClick={() => dialog.current?.close()}><X size={22} /></button>
        </div>
        {picker === "surah" ? <>
          <div className="search-box">
            <Search size={20} aria-hidden="true" />
            <input type="search" aria-label={t("সূরা খুঁজতে নাম, নম্বর বা আয়াতের লাতিন উচ্চারণ লিখুন", "Search by surah name, number, or ayah pronunciation")} placeholder={t("নাম, নম্বর বা আয়াতের লাতিন উচ্চারণ…", "Name, number, or ayah pronunciation…")} value={query} onChange={(event) => {
              setQuery(event.target.value);
              if (surahList.current) surahList.current.scrollTop = 0;
            }} />
          </div>
          <ul ref={surahList} className="picker-options" aria-label={t("সূরার তালিকা", "Surah list")}>
            {visibleSurahs.map((item) => (
              <li key={item.id}>
                <button aria-current={item.id === id ? "true" : undefined} onClick={() => { playSurah(item.id, reciter); dialog.current?.close(); }}>
                  <span className="picker-number">{number(item.id)}</span><span>{surah(item.id)}</span><span className="arabic" lang="ar" dir="rtl">{item.ar}</span><Play size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {!visibleSurahs.length && <p role="status">{t("কোনো সূরা পাওয়া যায়নি।", "No surahs found.")}</p>}
        </> : (
          <ul className="picker-options">
            {reciterOrder.map((option) => (
              <li key={option}>
                <button aria-pressed={reciter === option} onClick={() => chooseReciter(option)}>
                  <span>{reciterName(reciters[option])}{p.language === "bn" && <small lang="en">{reciters[option].en}</small>}</span>
                  {reciter === option && <Check size={20} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </section>
  );
}
