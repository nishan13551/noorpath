"use client";
import NightSky from "./NightSky";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BookOpen, Check, ChevronDown, CircleCheckBig, Download, Headphones, ListRestart, Moon, Pause, Play, Search, Shuffle, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { chapters, reciterOrder, reciters, surahStream } from "@/lib/content";
import { canDownload, download, removeDownload, useDownloads } from "@/lib/offline";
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
  const { p, set, ready, surahTrack, playSurah, skipSurah, canSkip, surahAyah, captions, sleep, setSleep, loop, startLoop, stopLoop, playing, time, duration, togglePlayback, seek, seekBy, notify } = useApp();
  const { t, number, surah } = useUI();
  const [picker, setPicker] = useState<"surah" | "reciter" | "sleep" | "loop" | null>(null);
  const [loopFrom, setLoopFrom] = useState(1);
  const [loopTo, setLoopTo] = useState(1);
  const [loopTimes, setLoopTimes] = useState(3);
  const [now, setNow] = useState(0);
  const downloads = useDownloads();
  const [downloadable, setDownloadable] = useState(false);
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const surahList = useRef<HTMLUListElement>(null);
  const pickerTrigger = useRef<HTMLButtonElement | null>(null);
  const previousVolume = useRef(1);
  // Before anything plays, the deck shows where the listener left off.
  const id = surahTrack?.id ?? p.resume?.id ?? 1;
  const reciter = surahTrack?.reciter ?? p.reciter;
  const resumeFrom = !surahTrack && p.resume?.id === id && p.resume.reciter === reciter ? p.resume.t : 0;
  const chapter = chapters[id - 1];
  const isPlaying = Boolean(surahTrack && playing);
  const elapsed = surahTrack ? time : resumeFrom;
  const total = surahTrack ? duration : 0;
  const reciterName = ({ name, en }: (typeof reciters)[ReciterId]) => t(name, en);
  const visibleSurahs = useSurahSearch(query, picker === "surah");
  const audioUrl = surahStream(id, reciter);
  const saved = downloads[audioUrl];
  const timed = Boolean(surahTrack && captions?.some(({ timing }) => timing));
  const sleepMinutes = sleep?.kind === "time" && now ? Math.max(1, Math.ceil((sleep.at - now) / 60000)) : 0;

  useEffect(() => setDownloadable(canDownload()), []);

  // Deep links such as /?surah=36&t=90&reciter=7 open the deck at that place.
  const openedLink = useRef(false);
  useEffect(() => {
    if (!ready || openedLink.current) return;
    openedLink.current = true;
    const query = new URLSearchParams(location.search);
    const linked = Number(query.get("surah"));
    if (!Number.isInteger(linked) || !chapters[linked - 1]) return;
    const start = Math.max(0, Number(query.get("t")) || 0);
    const linkedReciter = query.get("reciter");
    set((state) => {
      const next = reciterOrder.includes(linkedReciter as ReciterId) ? (linkedReciter as ReciterId) : state.reciter;
      return { ...state, reciter: next, resume: { id: linked, reciter: next, t: start } };
    });
    history.replaceState(history.state, "", location.pathname);
  }, [ready, set]);
  useEffect(() => {
    if (sleep?.kind !== "time") return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, [sleep]);

  // Keyboard shortcuts while the home player is on screen.
  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!ready || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || picker) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable='true'], dialog")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if ((key === " " || key === "Enter") && target?.closest("button, a")) return;
    const handled = () => event.preventDefault();
    if (key === " " || key === "k") {
      handled();
      if (surahTrack) togglePlayback();
      else playSurah(id, reciter, true, true, resumeFrom);
    } else if (key === "ArrowRight" || key === "l") {
      handled();
      seekBy(10);
    } else if (key === "ArrowLeft" || key === "j") {
      handled();
      seekBy(-10);
    } else if (key === "n" && (surahTrack ? canSkip(1) : id < chapters.length)) {
      handled();
      if (surahTrack) skipSurah(1);
      else playSurah(id + 1, reciter, false);
    } else if (key === "p" && (surahTrack ? canSkip(-1) : id > 1)) {
      handled();
      if (surahTrack) skipSurah(-1);
      else playSurah(id - 1, reciter, false);
    } else if (key === "m") {
      handled();
      changeVolume(p.volume ? 0 : previousVolume.current);
    } else if (key === "r") {
      handled();
      set((state) => ({ ...state, surahRepeat: nextSurahRepeat(state.surahRepeat) }));
    } else if (key === "s") {
      handled();
      set((state) => ({ ...state, shuffle: !state.shuffle }));
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => shortcut(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  function openPicker(kind: NonNullable<typeof picker>, trigger: HTMLButtonElement) {
    pickerTrigger.current = trigger;
    if (kind === "loop") {
      const from = loop?.from ?? (surahAyah || 1);
      setLoopFrom(from);
      setLoopTo(loop?.to ?? Math.min(chapter.count, from + 4));
      setLoopTimes(loop?.times ?? 3);
    }
    setPicker(kind);
  }

  function chooseSleep(minutes: number | "end" | null) {
    setSleep(minutes === null ? null : minutes === "end" ? { kind: "end" } : { kind: "time", at: Date.now() + minutes * 60000 });
    dialog.current?.close();
  }

  async function toggleDownload() {
    if (saved !== undefined) {
      await removeDownload(audioUrl);
      if (saved === "done") notify(t("ডাউনলোড মুছে ফেলা হয়েছে।", "Download removed."));
      return;
    }
    try {
      const done = await download(audioUrl, ["/", `/surah/${id}`, `/api/recitation-text/${id}?reciter=${reciter}`]);
      if (done) notify(t(`${surah(id)} অফলাইনে শোনার জন্য সংরক্ষিত।`, `${surah(id)} saved for offline listening.`));
    } catch {
      notify(t("ডাউনলোড করা যায়নি। ইন্টারনেট ও ফোনের জায়গা পরীক্ষা করুন।", "Download failed. Check your connection and storage."));
    }
  }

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
        <div className={`deck-art${p.sky && ready ? " has-sky" : ""}`}>
          {p.sky && ready && <NightSky palette={p.palette} dark={p.dark} />}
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
            <p className="deck-ayah">
              {surahAyah
                ? `${t("আয়াত", "Ayah")} ${number(surahAyah)} / ${number(chapter.count)}`
                : `${number(chapter.count)} ${t("আয়াত", "ayahs")}`}
            </p>
            <button className="deck-reciter" disabled={!ready} aria-haspopup="dialog" aria-label={`${t("কারি পরিবর্তন", "Change reciter")}: ${reciterName(reciters[reciter])}`} onClick={(event) => { pickerTrigger.current = event.currentTarget; setPicker("reciter"); }}>
              <Headphones size={17} /> <span>{reciterName(reciters[reciter])}</span> <ChevronDown size={16} />
            </button>
          </header>

          <div className="deck-timeline">
            <input type="range" aria-label={t("সূরার অডিওর অবস্থান", "Surah playback position")} aria-valuetext={total ? `${number(clock(elapsed))} / ${number(clock(total))}` : undefined}
              min={0} max={total || 1} step="any" value={total ? elapsed : 0} disabled={!total} onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
            <div className="deck-times"><span>{number(clock(elapsed))}</span><span>{total ? number(clock(total)) : "—:—"}</span></div>
            {resumeFrom > 0 && (
              <p className="deck-resume">
                <span>{t(`${number(clock(resumeFrom))} থেকে চলবে`, `Continues from ${clock(resumeFrom)}`)}</span>
                <button type="button" className="link" onClick={() => set((state) => ({ ...state, resume: state.resume && { ...state.resume, t: 0 } }))}>
                  {t("শুরু থেকে", "Start over")}
                </button>
              </p>
            )}
          </div>

          <div className="deck-transport">
            <button className="icon-btn deck-shuffle" disabled={!ready} aria-pressed={p.shuffle} aria-label={t("এলোমেলো সূরা", "Shuffle surahs")} title={t("এলোমেলো সূরা", "Shuffle surahs")}
              onClick={() => set((state) => ({ ...state, shuffle: !state.shuffle }))}>
              <Shuffle size={21} />
            </button>
            <button className="icon-btn" aria-label={t("আগের সূরা", "Previous surah")} disabled={!ready || (surahTrack ? !canSkip(-1) : id === 1)} onClick={() => surahTrack ? skipSurah(-1) : playSurah(id - 1, reciter, false)}>
              <SkipBack size={23} />
            </button>
            <button className="deck-play btn btn-primary" disabled={!ready} aria-label={isPlaying ? t("বিরতি", "Pause") : t("সূরা শুনুন", "Play surah")}
              onClick={() => surahTrack ? togglePlayback() : playSurah(id, reciter, true, true, resumeFrom)}>
              {isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
            </button>
            <button className="icon-btn" aria-label={t("পরের সূরা", "Next surah")} disabled={!ready || (surahTrack ? !canSkip(1) : id === chapters.length)} onClick={() => surahTrack ? skipSurah(1) : playSurah(id + 1, reciter, false)}>
              <SkipForward size={23} />
            </button>
            <SurahRepeatButton className="icon-btn deck-repeat" mode={p.surahRepeat} language={p.language} disabled={!ready}
              onChange={() => set((state) => ({ ...state, surahRepeat: nextSurahRepeat(state.surahRepeat) }))} />
          </div>

          <div className="deck-tools">
            <button className="deck-tool" disabled={!ready} aria-haspopup="dialog" aria-pressed={Boolean(sleep)} onClick={(event) => openPicker("sleep", event.currentTarget)}>
              <Moon size={17} aria-hidden="true" />
              <span>{sleep?.kind === "end" ? t("সূরা শেষে থামবে", "Stops after surah") : sleepMinutes ? t(`${number(sleepMinutes)} মি. পর থামবে`, `Stops in ${sleepMinutes} min`) : t("স্লিপ টাইমার", "Sleep timer")}</span>
            </button>
            <button className="deck-tool" disabled={!ready || !timed} aria-haspopup="dialog" aria-pressed={Boolean(loop)}
              title={timed ? undefined : t("সূরা চালু করলে আয়াত বেছে নিতে পারবেন", "Play the surah to choose ayahs")} onClick={(event) => openPicker("loop", event.currentTarget)}>
              <ListRestart size={17} aria-hidden="true" />
              <span>{loop
                ? `${t("আয়াত", "Ayah")} ${number(loop.from)}–${number(loop.to)} · ${loop.times ? `${number(loop.done + 1)}/${number(loop.times)}` : "∞"}`
                : t("আয়াত রিপিট", "Repeat ayahs")}</span>
            </button>
            {downloadable && <button className="deck-tool" disabled={!ready} aria-pressed={saved === "done"} onClick={toggleDownload}
              aria-label={saved === "done" ? t(`${surah(id)} ডাউনলোড মুছুন`, `Remove ${surah(id)} download`) : typeof saved === "number" ? t("ডাউনলোড বাতিল করুন", "Cancel download") : t(`${surah(id)} অফলাইনের জন্য ডাউনলোড করুন`, `Download ${surah(id)} for offline`)}>
              {saved === "done" ? <CircleCheckBig size={17} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}
              <span>{saved === "done" ? t("ডাউনলোড হয়েছে", "Downloaded") : typeof saved === "number" ? `${number(Math.round(saved * 100))}%` : t("ডাউনলোড", "Download")}</span>
            </button>}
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
          <p className="deck-shortcuts">
            {t("কিবোর্ড:", "Keyboard:")} <kbd>Space</kbd> {t("চালু/বিরতি", "play/pause")} · <kbd>←</kbd><kbd>→</kbd> {t("১০ সেকেন্ড", "10 s")} · <kbd>N</kbd>/<kbd>P</kbd> {t("পরের/আগের", "next/previous")} · <kbd>S</kbd> {t("এলোমেলো", "shuffle")} · <kbd>R</kbd> {t("রিপিট", "repeat")} · <kbd>M</kbd> {t("শব্দ বন্ধ", "mute")}
          </p>
        </div>
      </div>

      <dialog ref={dialog} className="listen-picker" aria-labelledby="picker-title" onClose={() => {
        setPicker(null);
        pickerTrigger.current?.focus({ preventScroll: true });
      }}>
        <div className="picker-heading">
          <h2 id="picker-title">{picker === "surah" ? t("সূরা খুঁজুন", "Find a surah") : picker === "sleep" ? t("স্লিপ টাইমার", "Sleep timer") : picker === "loop" ? t("আয়াত রিপিট", "Repeat ayahs") : t("কারি নির্বাচন", "Choose a reciter")}</h2>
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
        </> : picker === "sleep" ? (
          <ul className="picker-options">
            {([15, 30, 45, 60] as const).map((minutes) => (
              <li key={minutes}>
                <button onClick={() => chooseSleep(minutes)}><span>{t(`${number(minutes)} মিনিট পর`, `In ${minutes} minutes`)}</span></button>
              </li>
            ))}
            <li><button disabled={!surahTrack} aria-pressed={sleep?.kind === "end"} onClick={() => chooseSleep("end")}><span>{t("এই সূরা শেষ হলে", "When this surah ends")}</span>{sleep?.kind === "end" && <Check size={20} aria-hidden="true" />}</button></li>
            {sleep && <li><button onClick={() => chooseSleep(null)}><span>{t("টাইমার বন্ধ করুন", "Turn off timer")}</span><X size={18} aria-hidden="true" /></button></li>}
          </ul>
        ) : picker === "loop" ? (
          <form className="loop-form" onSubmit={(event) => {
            event.preventDefault();
            startLoop(Math.min(loopFrom, loopTo), Math.max(loopFrom, loopTo), loopTimes);
            dialog.current?.close();
          }}>
            <p>{t("মুখস্থ করার জন্য কয়েকটি আয়াত বারবার শুনুন।", "Listen to a few ayahs again and again to memorise them.")}</p>
            <div className="loop-fields">
              <label>{t("আয়াত থেকে", "From ayah")}
                <select value={loopFrom} onChange={(event) => setLoopFrom(+event.target.value)}>
                  {Array.from({ length: chapter.count }, (_, index) => <option key={index} value={index + 1}>{number(index + 1)}</option>)}
                </select>
              </label>
              <label>{t("আয়াত পর্যন্ত", "To ayah")}
                <select value={loopTo} onChange={(event) => setLoopTo(+event.target.value)}>
                  {Array.from({ length: chapter.count }, (_, index) => <option key={index} value={index + 1}>{number(index + 1)}</option>)}
                </select>
              </label>
              <label>{t("কতবার", "Times")}
                <select value={loopTimes} onChange={(event) => setLoopTimes(+event.target.value)}>
                  {[2, 3, 5, 7, 10].map((times) => <option key={times} value={times}>{number(times)}</option>)}
                  <option value={0}>{t("থামানো পর্যন্ত", "Until stopped")}</option>
                </select>
              </label>
            </div>
            <div className="loop-actions">
              {loop && <button type="button" className="btn" onClick={() => { stopLoop(); dialog.current?.close(); }}>{t("রিপিট বন্ধ", "Stop repeating")}</button>}
              <button type="submit" className="btn btn-primary">{t("শুরু করুন", "Start")}</button>
            </div>
          </form>
        ) : (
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
