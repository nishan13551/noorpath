"use client";
import { UpNext } from "../Listening";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookMarked, BookOpen, CornerDownLeft, House, Info, Languages, Layers, List, Moon, Pause, Play, Search,
  Settings, SkipBack, SkipForward, Sun, UserRound, X,
} from "lucide-react";
import { BrandMark } from "../Shell";
import { useApp, useUI } from "../store";
import { useSurahSearch } from "../useSurahSearch";
import SettingsPanel from "./SettingsPanel";
import { clock, useDeck } from "./useDeck";

const dock = [
  ["/", "হোম", "Home", House],
  ["/quran", "সূরা", "Surahs", List],
  ["/learn", "শিখুন", "Learn", Layers],
  ["/hifz", "হিফজ", "Hifz", BookMarked],
  ["/meaning", "অর্থ", "Meanings", Languages],
  ["/profile", "প্রোফাইল", "Profile", UserRound],
] as const;

/** Opens the Bento search from anywhere on the page (the home tiles use it). */
export const openCommand = () => window.dispatchEvent(new Event("noor:command"));

/** Dashboard interface: search bar on top, floating dock, a round player that follows you. */
export default function BentoShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { p, set, ready } = useApp();
  const { t } = useUI();
  const [command, setCommand] = useState(false);
  const current = (href: string) =>
    path === href || (href === "/quran" && path.startsWith("/surah/")) || (href === "/meaning" && path.startsWith("/meaning/"));

  useEffect(() => {
    const open = () => setCommand(true);
    const keys = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true']");
      if ((event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        setCommand(true);
      }
    };
    window.addEventListener("noor:command", open);
    document.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("noor:command", open);
      document.removeEventListener("keydown", keys);
    };
  }, []);

  const ThemeIcon = p.dark ? Sun : Moon;
  return (
    <div className="bento-app">
      <a className="skip-link" href="#main">{t("মূল অংশে যান", "Skip to content")}</a>
      <header className="bento-top">
        <Link href="/" className="brand" aria-label={t("নূরপাঠ - হোম", "Noorpath – Home")}>
          <BrandMark />
          <span className="brand-text">{t("নূরপাঠ", "Noorpath")}</span>
        </Link>
        <button className="bento-search" onClick={() => setCommand(true)} aria-haspopup="dialog">
          <Search size={18} aria-hidden="true" />
          <span>{t("সূরা, পাতা বা কাজ খুঁজুন…", "Search surahs, pages, actions…")}</span>
          <kbd aria-hidden="true">/</kbd>
        </button>
        <button className="icon-btn bento-round" disabled={!ready} aria-label={p.dark ? t("লাইট মোড", "Light mode") : t("ডার্ক মোড", "Dark mode")} onClick={() => set((o) => ({ ...o, dark: !o.dark }))}>
          <ThemeIcon aria-hidden="true" />
        </button>
        <button className="icon-btn bento-round" aria-label={t("সেটিংস", "Settings")} popoverTarget="bento-settings"><Settings aria-hidden="true" /></button>
        <div id="bento-settings" className="design-popover" popover="auto"><SettingsPanel /></div>
      </header>

      <main id="main" tabIndex={-1}>{children}</main>

      <footer className="bento-foot">
        <span>{t("নূরপাঠ", "Noorpath")}</span>
        <Link href="/about">{t("পরিচিতি ও উৎস", "About & sources")}</Link>
        <Link href="/privacy">{t("গোপনীয়তা", "Privacy")}</Link>
        <Link href="/terms">{t("শর্তাবলি", "Terms")}</Link>
      </footer>

      <nav className="bento-dock" aria-label={t("প্রধান নেভিগেশন", "Main navigation")}>
        {dock.map(([href, bn, en, Icon]) => (
          <Link key={href} href={href} className={current(href) ? "current" : ""} aria-current={current(href) ? "page" : undefined}>
            <Icon size={21} aria-hidden="true" />
            <span>{t(bn, en)}</span>
          </Link>
        ))}
      </nav>

      <PlayerOrb />
      {command && <CommandPalette onClose={() => setCommand(false)} />}
    </div>
  );
}

function PlayerOrb() {
  const deck = useDeck();
  const { ready, playerOpen, seek, closePlayer } = deck;
  const { t, number } = useUI();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  // Opens the card by itself the first time something starts playing.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (playerOpen && !wasOpen.current) setOpen(true);
    wasOpen.current = playerOpen;
  }, [playerOpen]);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!panel.current?.closest(".bento-player")?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className={`bento-player${deck.isPlaying ? " is-playing" : ""}`}>
      {open && (
        <div ref={panel} className="bento-player-card" role="region" aria-label={t("তিলাওয়াত প্লেয়ার", "Recitation player")}>
          <div className="bento-player-head">
            <div>
              <strong>{deck.title}</strong>
              <small>{deck.reciterName} · {deck.detail}</small>
            </div>
            <button className="icon-btn" aria-label={t("ছোট করুন", "Minimise player")} onClick={() => setOpen(false)}><X /></button>
          </div>
          <input type="range" min={0} max={deck.total || 1} step="any" value={deck.total ? deck.elapsed : 0} disabled={!deck.total}
            aria-label={t("অডিওর অবস্থান", "Audio position")} onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
          <div className="deck-times"><span>{number(clock(deck.elapsed))}</span><span>{deck.total ? number(clock(deck.total)) : "—:—"}</span></div>
          <div className="bento-player-controls">
            <button className="icon-btn" disabled={!deck.canStep(-1)} aria-label={t("আগেরটি", "Previous")} onClick={() => deck.step(-1)}><SkipBack /></button>
            <button className="bento-play" disabled={!ready} aria-label={deck.isPlaying ? t("বিরতি", "Pause") : t("শুনুন", "Play")} onClick={deck.toggle}>
              {deck.isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
            </button>
            <button className="icon-btn" disabled={!deck.canStep(1)} aria-label={t("পরেরটি", "Next")} onClick={() => deck.step(1)}><SkipForward /></button>
          </div>
          <UpNext tone="light" />
          <div className="bento-player-links">
            <Link href={`/surah/${deck.id}`} className="view-all" onClick={() => setOpen(false)}><BookOpen size={15} /> {t("সূরা পড়ুন", "Read surah")}</Link>
            {playerOpen && <button className="link" onClick={() => { closePlayer(); setOpen(false); }}>{t("প্লেয়ার বন্ধ", "Close player")}</button>}
          </div>
        </div>
      )}
      <button className="bento-orb" disabled={!ready} aria-expanded={open} style={{ "--done": `${deck.percent * 3.6}deg` } as React.CSSProperties}
        aria-label={`${t("প্লেয়ার", "Player")}: ${deck.title}${deck.isPlaying ? ` · ${t("বাজছে", "playing")}` : ""}`} onClick={() => setOpen(!open)}>
        <span className="bento-orb-face">
          {deck.isPlaying ? <span className="bento-bars" aria-hidden="true"><i /><i /><i /></span> : <Play size={22} fill="currentColor" aria-hidden="true" />}
        </span>
      </button>
    </div>
  );
}

type Result = { key: string; label: string; hint: string; Icon: typeof House; run: () => void };

function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { p, set, playSurah, playerOpen, togglePlayback } = useApp();
  const { t, number, surah } = useUI();
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const surahs = useSurahSearch(query);
  useEffect(() => dialog.current?.showModal(), []);
  const go = (href: string) => () => router.push(href);
  const q = query.trim().toLowerCase();
  const pages: Result[] = [
    ...dock.map(([href, bn, en, Icon]) => ({ key: href, label: t(bn, en), hint: t("পাতা", "Page"), Icon, run: go(href) })),
    { key: "/saved", label: t("সংরক্ষিত আয়াত", "Saved verses"), hint: t("পাতা", "Page"), Icon: BookOpen, run: go("/saved") },
    { key: "/about", label: t("পরিচিতি ও উৎস", "About & sources"), hint: t("পাতা", "Page"), Icon: Info, run: go("/about") },
  ];
  const actions: Result[] = [
    { key: "dark", label: p.dark ? t("লাইট মোড", "Light mode") : t("ডার্ক মোড", "Dark mode"), hint: t("কাজ", "Action"), Icon: p.dark ? Sun : Moon, run: () => set((o) => ({ ...o, dark: !o.dark })) },
    { key: "lang", label: p.language === "bn" ? "Switch to English" : "বাংলায় দেখুন", hint: t("কাজ", "Action"), Icon: Languages, run: () => set((o) => ({ ...o, language: o.language === "bn" ? "en" : "bn" })) },
    ...(playerOpen ? [{ key: "pause", label: t("চালু / বিরতি", "Play / pause"), hint: t("কাজ", "Action"), Icon: Pause, run: togglePlayback }] : []),
  ];
  const match = (item: Result) => !q || item.label.toLowerCase().includes(q);
  const results: Result[] = [
    ...surahs.slice(0, q ? 8 : 5).flatMap((item) => [
      { key: `s${item.id}`, label: `${number(item.id)}. ${surah(item.id)}`, hint: t("পড়ুন", "Read"), Icon: BookOpen, run: go(`/surah/${item.id}`) },
      { key: `p${item.id}`, label: `${surah(item.id)}`, hint: t("শুনুন", "Listen"), Icon: Play, run: () => playSurah(item.id, p.reciter) },
    ]),
    ...pages.filter(match),
    ...actions.filter(match),
  ];
  const choose = (item: Result) => {
    dialog.current?.close();
    item.run();
  };
  const move = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = Array.from(list.current?.querySelectorAll("button") ?? []);
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[Math.max(0, Math.min(buttons.length - 1, at + (event.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  return (
    <dialog ref={dialog} className="bento-command" aria-label={t("খুঁজুন", "Search")} onClose={onClose} onKeyDown={move}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}>
      <form className="bento-command-box" onSubmit={(event) => { event.preventDefault(); if (results[0]) choose(results[0]); }}>
        <Search size={20} aria-hidden="true" />
        <input autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          aria-label={t("সূরা, পাতা বা কাজ খুঁজুন", "Search surahs, pages or actions")} placeholder={t("যেমন: ইয়াসিন, 36, ডার্ক…", "e.g. Yasin, 36, dark…")} />
        <kbd aria-hidden="true">Esc</kbd>
      </form>
      <ul ref={list} className="bento-command-list">
        {results.map((item, index) => (
          <li key={item.key}>
            <button onClick={() => choose(item)}>
              <item.Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
              <small>{item.hint}</small>
              {index === 0 && <CornerDownLeft size={15} aria-hidden="true" />}
            </button>
          </li>
        ))}
        {!results.length && <li role="status" className="bento-command-empty">{t("কিছু পাওয়া যায়নি।", "Nothing found.")}</li>}
      </ul>
    </dialog>
  );
}
