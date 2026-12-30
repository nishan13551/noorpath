"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  BookMarked, BookOpen, CalendarDays, ChevronDown, Download, House, Layers, Library, List, Maximize2, Moon, MoonStar, Pause, Play,
  Bookmark, ListMusic, Search, Settings, Share2, Shuffle, SkipBack, SkipForward, UserRound, Volume2, VolumeX, X,
} from "lucide-react";
import { chapters, plain, reciterOrder, reciters, surahStream, type Verse } from "@/lib/content";
import type { ReciterId } from "@/lib/progress";
import dynamic from "next/dynamic";
import { useDownloads } from "@/lib/offline";
import { SurahRepeatButton } from "../SurahRepeatButton";
import { BrandMark } from "../Shell";
import { useApp, useUI } from "../store";
import SettingsPanel from "./SettingsPanel";
import { AyahRepeat, UpNext } from "../Listening";

const ShareAyah = dynamic(() => import("../ShareAyah"), { ssr: false });
import { clock, useDeck } from "./useDeck";
import { useRecitationText, type Caption } from "../recitationText";
import { surahHue } from "./useDailyVerse";

const nav = [
  ["/", "হোম", "Home", House],
  ["/today", "আজ", "Today", CalendarDays],
  ["/quran", "সূরা", "Surahs", List],
  ["/learn", "শিখুন", "Learn", Layers],
  ["/hifz", "হিফজ", "Hifz", BookMarked],
  ["/ramadan", "রমজান", "Ramadan", MoonStar],
] as const;
/** The bottom bar has room for five; Surahs is on the home page there. */
const tabs = nav.filter(([href]) => href !== "/quran");

export function SurahArt({ id, size = "md" }: { id: number; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`surah-art surah-art-${size}`} style={{ "--hue": surahHue(id) } as React.CSSProperties} aria-hidden="true">
      <span className="arabic" lang="ar" dir="rtl">{chapters[id - 1]?.ar}</span>
    </span>
  );
}

/** Music-app interface: side library, a player bar on every page, full-screen now playing. */
export default function PulseShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { p } = useApp();
  const { t, number, surah } = useUI();
  const downloads = useDownloads();
  const [nowOpen, setNowOpen] = useState(false);
  const current = (href: string) =>
    path === href || (href === "/quran" && path.startsWith("/surah/"));
  const saved = reciterOrder.flatMap((reciter) =>
    chapters.map((_, index) => index + 1).filter((id) => downloads[surahStream(id, reciter)] === "done"),
  );
  const recent = Array.from(new Set([p.resume?.id, +p.last.split(":")[0], ...saved].filter((id): id is number => Boolean(id)))).slice(0, 6);

  return (
    <div className="pulse-app">
      <a className="skip-link" href="#main">{t("মূল অংশে যান", "Skip to content")}</a>
      <aside className="pulse-side" aria-label={t("লাইব্রেরি", "Library")}>
        <Link href="/" className="brand" aria-label={t("নূরপাঠ - হোম", "Noorpath – Home")}>
          <BrandMark />
          <span className="brand-text">{t("নূরপাঠ", "Noorpath")}</span>
        </Link>
        <nav className="pulse-nav" aria-label={t("প্রধান নেভিগেশন", "Main navigation")}>
          {nav.map(([href, bn, en, Icon]) => (
            <Link key={href} href={href} className={current(href) ? "current" : ""} aria-current={current(href) ? "page" : undefined}>
              <Icon size={20} aria-hidden="true" /> {t(bn, en)}
            </Link>
          ))}
        </nav>
        <section className="pulse-library">
          <h2><Library size={18} aria-hidden="true" /> {t("আপনার লাইব্রেরি", "Your library")}</h2>
          <Link href="/saved" className="pulse-lib-item">
            <span className="pulse-lib-icon" aria-hidden="true"><BookOpen size={18} /></span>
            <span><strong>{t("সংরক্ষিত আয়াত", "Saved verses")}</strong><small>{number(p.bookmarks.length + p.saved.length)} {t("টি", "items")}</small></span>
          </Link>
          {recent.map((id) => (
            <Link key={id} href={`/surah/${id}`} className="pulse-lib-item" prefetch={false}>
              <SurahArt id={id} size="sm" />
              <span>
                <strong>{surah(id)}</strong>
                <small>{saved.includes(id) ? <><Download size={12} aria-hidden="true" /> {t("ডাউনলোড করা", "Downloaded")}</> : t("সম্প্রতি", "Recent")}</small>
              </span>
            </Link>
          ))}
        </section>
        <footer className="pulse-side-foot">
          <Link href="/about">{t("পরিচিতি ও উৎস", "About & sources")}</Link>
          <Link href="/privacy">{t("গোপনীয়তা", "Privacy")}</Link>
          <Link href="/terms">{t("শর্তাবলি", "Terms")}</Link>
          <a href="https://github.com/nishan13551/noorpath" target="_blank" rel="noopener">{t("⭐ গিটহাব", "⭐ GitHub")}</a>
        </footer>
      </aside>

      <div className="pulse-stage">
        <header className="pulse-top">
          <Link href="/" className="brand pulse-top-brand" aria-label={t("নূরপাঠ - হোম", "Noorpath – Home")}>
            <BrandMark />
            <span className="brand-text">{t("নূরপাঠ", "Noorpath")}</span>
          </Link>
          <Link href="/quran?find" className="pulse-search">
            <Search size={18} aria-hidden="true" /> {t("কী শুনতে চান?", "What do you want to hear?")}
          </Link>
          <button className="icon-btn pulse-round" aria-label={t("সেটিংস", "Settings")} popoverTarget="pulse-settings">
            <Settings aria-hidden="true" />
          </button>
          <Link href="/profile" className="avatar-btn" aria-label={t("প্রোফাইল", "Profile")}><UserRound size={20} /></Link>
          <div id="pulse-settings" className="design-popover" popover="auto"><SettingsPanel /></div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
      </div>

      <PulseBar onExpand={() => setNowOpen(true)} />
      {nowOpen && <NowPlaying onClose={() => setNowOpen(false)} />}

      <nav className="pulse-tabs" aria-label={t("মোবাইল নেভিগেশন", "Mobile navigation")}>
        {tabs.map(([href, bn, en, Icon]) => (
          <Link key={href} href={href} className={current(href) || path === href ? "current" : ""} aria-current={current(href) ? "page" : undefined}>
            <Icon size={22} aria-hidden="true" /> {t(bn, en)}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function PulseBar({ onExpand }: { onExpand: () => void }) {
  const deck = useDeck();
  const { p, set, ready, playerOpen, seek, closePlayer } = deck;
  const { t, number } = useUI();
  const previousVolume = useRef(1);
  const swipe = useRef({ x: 0, y: 0 });
  const [slide, setSlide] = useState<"" | "next" | "prev">("");
  const changeVolume = (volume: number) => {
    if (volume > 0) previousVolume.current = volume;
    set((state) => ({ ...state, volume }));
  };
  // Deep links such as /?surah=36&t=90&reciter=7 open the player at that place.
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
  // Keyboard shortcuts on every page: space/k play, ←/→ seek, n/p surah, m mute, r repeat, s shuffle.
  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!ready || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], dialog:not(.pulse-now)")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if ((key === " " || key === "Enter") && target?.closest("button, a")) return;
    const actions: Record<string, () => void> = {
      " ": deck.toggle, k: deck.toggle,
      ArrowRight: () => deck.seekBy(10), l: () => deck.seekBy(10),
      ArrowLeft: () => deck.seekBy(-10), j: () => deck.seekBy(-10),
      n: () => deck.canStep(1) && deck.step(1),
      p: () => deck.canStep(-1) && deck.step(-1),
      m: () => changeVolume(p.volume ? 0 : previousVolume.current),
      r: deck.cycleRepeat,
      s: deck.toggleShuffle,
    };
    // Arrow keys only seek while something is loaded; otherwise leave the page to scroll.
    if (!actions[key] || (key.startsWith("Arrow") && !playerOpen)) return;
    event.preventDefault();
    actions[key]();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => shortcut(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
  return (
    <aside className={`pulse-bar${playerOpen ? " is-open" : ""}`} aria-label={t("তিলাওয়াত প্লেয়ার", "Recitation player")}
      onTouchStart={(event) => { swipe.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
      onTouchEnd={(event) => {
        if (!ready || (event.target as HTMLElement).closest("input")) return;
        const dx = event.changedTouches[0].clientX - swipe.current.x;
        const dy = swipe.current.y - event.changedTouches[0].clientY;
        // Up opens the full player; left or right moves to the next or previous surah.
        if (dy > 40 && dy > Math.abs(dx)) onExpand();
        else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          const direction = dx < 0 ? 1 : -1;
          if (!deck.canStep(direction)) return;
          setSlide(direction === 1 ? "next" : "prev");
          deck.step(direction);
        }
      }}>
      <span className="pulse-bar-line" style={{ width: `${deck.percent}%` }} aria-hidden="true" />
      <button className={`pulse-bar-track${slide ? ` slide-${slide}` : ""}`} onAnimationEnd={() => setSlide("")} onClick={onExpand} disabled={!ready} aria-label={`${t("প্লেয়ার খুলুন", "Open player")}: ${deck.title}`}>
        <SurahArt id={deck.id} size="sm" />
        <span className="pulse-bar-text">
          <strong>{deck.title}</strong>
          <small>{deck.reciterName} · {deck.detail}</small>
        </span>
      </button>
      <div className="pulse-bar-center">
        <div className="pulse-transport">
          <button className="icon-btn pulse-wide" aria-pressed={p.shuffle} disabled={!ready} aria-label={t("এলোমেলো সূরা", "Shuffle surahs")} onClick={deck.toggleShuffle}><Shuffle /></button>
          <button className="icon-btn pulse-wide" disabled={!deck.canStep(-1)} aria-label={t("আগেরটি", "Previous")} onClick={() => deck.step(-1)}><SkipBack /></button>
          <button className="pulse-play" disabled={!ready} aria-label={deck.isPlaying ? t("বিরতি", "Pause") : t("শুনুন", "Play")} onClick={deck.toggle}>
            {deck.isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
          <button className="icon-btn" disabled={!deck.canStep(1)} aria-label={t("পরেরটি", "Next")} onClick={() => deck.step(1)}><SkipForward /></button>
          <SurahRepeatButton className="icon-btn pulse-wide" mode={p.surahRepeat} language={p.language} disabled={!ready} onChange={deck.cycleRepeat} />
        </div>
        <div className="pulse-progress pulse-wide">
          <span>{number(clock(deck.elapsed))}</span>
          <input type="range" min={0} max={deck.total || 1} step="any" value={deck.total ? deck.elapsed : 0} disabled={!deck.total}
            aria-label={t("অডিওর অবস্থান", "Audio position")} onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
          <span>{deck.total ? number(clock(deck.total)) : "—:—"}</span>
        </div>
      </div>
      <div className="pulse-bar-side">
        <select className="pulse-speed" aria-label={t("প্লেব্যাক গতি", "Playback speed")} value={p.speed} disabled={!ready} onChange={(event) => set((o) => ({ ...o, speed: +event.target.value }))}>
          {[0.75, 1, 1.25, 1.5].map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
        </select>
        <button className="icon-btn" disabled={!ready} aria-label={p.volume ? t("শব্দ বন্ধ করুন", "Mute") : t("শব্দ চালু করুন", "Unmute")} onClick={() => changeVolume(p.volume ? 0 : previousVolume.current)}>
          {p.volume ? <Volume2 /> : <VolumeX />}
        </button>
        <input className="pulse-volume" type="range" min={0} max={1} step={0.05} value={p.volume} disabled={!ready} aria-label={t("শব্দের মাত্রা", "Volume")} onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)} />
        <button className="icon-btn" disabled={!ready} aria-label={t("বড় করে দেখুন", "Full screen player")} onClick={onExpand}><Maximize2 /></button>
        {playerOpen && <button className="icon-btn" aria-label={t("প্লেয়ার বন্ধ করুন", "Close player")} onClick={closePlayer}><X /></button>}
      </div>
    </aside>
  );
}

function NowPlaying({ onClose }: { onClose: () => void }) {
  const deck = useDeck();
  const { p, ready, surahTrack, captions, surahAyah, seek, sleep, setSleep } = deck;
  const { toggle } = useApp();
  const { t, number } = useUI();
  const dialog = useRef<HTMLDialogElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  useEffect(() => {
    dialog.current?.showModal();
    // Focus the sheet itself, not the first button, so no focus ring shows on a phone.
    inner.current?.focus({ preventScroll: true });
  }, []);
  // Leave the verse and controls free to scroll.
  function dragStart(event: React.TouchEvent) {
    if (!(event.target as Element).closest(".pulse-now-head, .pulse-now-handle") || (dialog.current?.scrollTop ?? 0) > 0) return;
    drag.current = { y: event.touches[0].clientY, dy: 0 };
  }
  function dragMove(event: React.TouchEvent) {
    const sheet = dialog.current;
    if (!drag.current || !sheet) return;
    drag.current.dy = Math.max(0, event.touches[0].clientY - drag.current.y);
    sheet.style.transition = "none";
    sheet.style.transform = `translateY(${drag.current.dy}px)`;
  }
  function dragEnd() {
    const sheet = dialog.current;
    const moved = drag.current?.dy ?? 0;
    drag.current = null;
    if (!sheet) return;
    sheet.style.transition = "transform .22s ease";
    if (moved > 110) {
      sheet.style.transform = "translateY(100%)";
      setTimeout(() => sheet.close(), 200);
    } else sheet.style.transform = "";
  }
  // The verse being recited: from the surah's timings, or the verse picked in the reader.
  const [listSurah, listAyah] = (deck.active || "").split(":").map(Number);
  const { data: verseText } = useRecitationText(!surahTrack && listSurah ? listSurah : null, null);
  const found = surahTrack ? captions?.find(({ ayah }) => ayah === surahAyah) : verseText?.[listAyah - 1];
  const [last, setLast] = useState<Caption>();
  if (found && found !== last) setLast(found);
  // Between two verses, keep the last one on screen rather than flashing the name.
  const lastFits = last && deck.playerOpen && (surahTrack ? captions?.includes(last) : verseText?.includes(last));
  const caption = found ?? (lastFits ? last : undefined);
  const verseKey = caption ? `${deck.id}:${caption.ayah}` : "";
  const [sharing, setSharing] = useState(false);
  // Slide the sheet away before closing it, so it leaves the way it came in.
  const closing = useRef(false);
  function close() {
    const sheet = dialog.current;
    if (!sheet || closing.current) return;
    closing.current = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return sheet.close();
    sheet.classList.add("closing");
    setTimeout(() => sheet.close(), 260);
  }
  // Only a change of verse animates; the first verse arrives with the sheet itself.
  const [firstVerse, setFirstVerse] = useState("");
  if (!firstVerse && verseKey) setFirstVerse(verseKey);
  const versePanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (versePanel.current) versePanel.current.scrollTop = 0;
  }, [verseKey]);
  const sleepChoices = [[15, "১৫ মি.", "15 min"], [30, "৩০ মি.", "30 min"], [60, "৬০ মি.", "60 min"]] as const;

  return (
    <dialog ref={dialog} className="pulse-now" aria-labelledby="pulse-now-title" onClose={onClose}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onTouchStart={dragStart} onTouchMove={dragMove} onTouchEnd={dragEnd} onTouchCancel={dragEnd}
      style={{ "--hue": surahHue(deck.id) } as React.CSSProperties}>
      <div ref={inner} className="pulse-now-inner" tabIndex={-1}>
        <span className="pulse-now-handle" aria-hidden="true" />
        <header className="pulse-now-head">
          <button className="icon-btn" aria-label={t("ছোট করুন", "Minimise player")} onClick={close}><ChevronDown /></button>
          <p>{t("এখন বাজছে", "Now playing")}</p>
          <Link className="icon-btn" href={`/surah/${deck.id}`} onClick={close} aria-label={t("সূরা পড়ুন", "Read surah")}><BookOpen /></Link>
        </header>
        <div ref={versePanel} className="pulse-now-art" role="region" tabIndex={0} aria-label={t("আয়াত ও বাংলা অর্থ", "Ayah and Bengali meaning")}>
          {caption ? (
            <div className={`pulse-now-verse${firstVerse && verseKey !== firstVerse ? " fresh" : ""}`} key={caption.ayah} aria-live="polite">
              <div className="pulse-now-verse-bar">
                <span className="pulse-now-ayahno">{t("আয়াত", "Ayah")} {number(caption.ayah)}</span>
                <button className="icon-btn" aria-pressed={p.bookmarks.includes(verseKey)} disabled={!ready}
                  aria-label={p.bookmarks.includes(verseKey) ? t("সংরক্ষণ থেকে সরান", "Remove from saved") : t("এই আয়াত সংরক্ষণ করুন", "Save this ayah")}
                  onClick={() => toggle("bookmarks", verseKey)}>
                  <Bookmark fill={p.bookmarks.includes(verseKey) ? "currentColor" : "none"} />
                </button>
                <button className="icon-btn" aria-label={t("ছবি হিসেবে শেয়ার করুন", "Share as a picture")} onClick={() => setSharing(true)}><Share2 /></button>
              </div>
              <p className={`arabic pulse-now-ayah${caption.arabic.length > 160 ? " long" : ""}`} lang="ar" dir="rtl">{caption.arabic}</p>
              <p className="pulse-now-meaning" lang="bn">{plain(caption.bengali).replace(/\s*\[[০-৯0-9]+\]/g, "")}</p>
            </div>
          ) : (
            <p className="arabic pulse-now-name" lang="ar" dir="rtl">{deck.chapter.ar}</p>
          )}
        </div>
        <div className="pulse-now-controls">
          <div className="pulse-now-title">
            <h2 id="pulse-now-title">{deck.title}</h2>
            <p>{deck.reciterName} · {deck.detail}</p>
          </div>
          <div className="pulse-progress">
            <span>{number(clock(deck.elapsed))}</span>
            <input type="range" min={0} max={deck.total || 1} step="any" value={deck.total ? deck.elapsed : 0} disabled={!deck.total}
              aria-label={t("অডিওর অবস্থান", "Audio position")} onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
            <span>{deck.total ? number(clock(deck.total)) : "—:—"}</span>
          </div>
          <div className="pulse-transport pulse-now-transport">
            <button className="icon-btn" aria-pressed={p.shuffle} disabled={!ready} aria-label={t("এলোমেলো সূরা", "Shuffle surahs")} onClick={deck.toggleShuffle}><Shuffle /></button>
            <button className="icon-btn" disabled={!deck.canStep(-1)} aria-label={t("আগেরটি", "Previous")} onClick={() => deck.step(-1)}><SkipBack /></button>
            <button className="pulse-play" disabled={!ready} aria-label={deck.isPlaying ? t("বিরতি", "Pause") : t("শুনুন", "Play")} onClick={deck.toggle}>
              {deck.isPlaying ? <Pause size={30} fill="currentColor" /> : <Play size={30} fill="currentColor" />}
            </button>
            <button className="icon-btn" disabled={!deck.canStep(1)} aria-label={t("পরেরটি", "Next")} onClick={() => deck.step(1)}><SkipForward /></button>
            <SurahRepeatButton className="icon-btn" mode={p.surahRepeat} language={p.language} disabled={!ready} onChange={deck.cycleRepeat} />
          </div>
          <label className="pulse-now-reciter">
            {t("কারি", "Reciter")}
            <select value={deck.reciter} disabled={!ready} onChange={(event) => {
              const id = reciterOrder.find((id) => id === event.target.value);
              if (id) deck.chooseReciter(id);
            }}>
              {reciterOrder.map((id) => <option key={id} value={id}>{t(reciters[id].name, reciters[id].en)}</option>)}
            </select>
          </label>
          <AyahRepeat key={deck.id} />
          <div className="pulse-chips" role="group" aria-label={t("স্লিপ টাইমার", "Sleep timer")}>
            <span className="pulse-chip-label"><Moon size={15} aria-hidden="true" /> {t("স্লিপ", "Sleep")}</span>
            {sleepChoices.map(([minutes, bn, en]) => (
              <button key={minutes} className="chip" disabled={!ready} onClick={() => setSleep({ kind: "time", at: Date.now() + minutes * 60000 })}>{t(bn, en)}</button>
            ))}
            <button className="chip" disabled={!surahTrack} aria-pressed={sleep?.kind === "end"} onClick={() => setSleep({ kind: "end" })}>{t("সূরা শেষে", "End of surah")}</button>
            {sleep && <button className="chip" onClick={() => setSleep(null)}>{t("বন্ধ", "Off")}</button>}
          </div>
          {sleep?.kind === "time" && <p className="pulse-sleep-note" role="status">{t("স্লিপ টাইমার চালু", "Sleep timer is on")}</p>}
          <UpNext />
        </div>
      </div>
      {sharing && caption && (
        <ShareAyah onClose={() => setSharing(false)}
          verse={{ verse_key: verseKey, text_uthmani: caption.arabic, translations: [{ text: caption.bengali }] } as unknown as Verse} />
      )}
    </dialog>
  );
}
