"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, ChevronDown, ListPlus, Play, Search, X } from "lucide-react";
import { chapters } from "@/lib/content";
import { useApp, useUI } from "../store";
import { useSurahSearch } from "../useSurahSearch";

const popular = [36, 67, 18, 55, 56, 1];

/** Names come in many spellings ("Yaseen", "Yasin"): compare consonants. */
function soundsLike(query: string) {
  const key = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").replace(/^(al|an|ar|as|at|ad|az)/, "").replace(/ee|ii/g, "i").replace(/oo|uu/g, "u").replace(/[aeiouyw]/g, "").replace(/q/g, "k").replace(/(.)\1+/g, "$1");
  const wanted = key(query);
  if (wanted.length < 2) return [];
  return chapters.filter((c) => key(c.en) === wanted || key(c.en).startsWith(wanted));
}

/** Find a surah from the home card: a dropdown of all 114 surahs, narrowed as you type. */
export default function HeroSearch() {
  const { ready, playSurah, p, surahTrack, queueAdd } = useApp();
  const { t, number, surah } = useUI();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const listId = useId();
  const query = q.trim();
  const found = useSurahSearch(query, query.length > 0);
  // Names that sound right ("yaseen" → Ya-Sin) come before matches inside verses.
  const sounds = soundsLike(query);
  const results = query ? [...sounds, ...found.filter((c) => !sounds.includes(c))] : chapters;

  // On a phone, bring the card to the top so the list has room above the player.
  useEffect(() => {
    if (!open || !matchMedia("(max-width: 860px)").matches) return;
    const box = field.current?.getBoundingClientRect();
    if (box && box.top > innerHeight * .3) {
      scrollBy({ top: box.top - 76, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [open]);
  // Close when tapping anywhere else.
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!field.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function choose(id: number) {
    playSurah(id, p.reciter);
    setQ("");
    setOpen(false);
  }

  return (
    <div className="hero-search" role="search">
      <div className="hero-search-field" ref={field}>
        <div className="hero-search-box" onClick={() => !open && setOpen(true)}>
          <Search size={18} aria-hidden="true" />
          <input
            type="search" value={q} disabled={!ready} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
            aria-label={t("সূরা খুঁজুন", "Find a surah")} placeholder={t("সূরা খুঁজুন…", "Find a surah…")}
            onFocus={() => setOpen(true)}
            onChange={(event) => { setQ(event.target.value); setOpen(true); }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && query && results[0]) choose(results[0].id);
              if (event.key === "Escape") { setQ(""); setOpen(false); }
            }}
          />
          {q && <button type="button" className="hero-search-icon" aria-label={t("মুছুন", "Clear")} onClick={() => setQ("")}><X size={16} /></button>}
          <button type="button" className={`hero-search-icon hero-search-toggle${open ? " open" : ""}`} disabled={!ready} aria-expanded={open} aria-controls={listId}
            aria-label={open ? t("তালিকা বন্ধ করুন", "Close the list") : t("সব সূরা দেখুন", "Show all surahs")}
            onClick={(event) => { event.stopPropagation(); setOpen((value) => !value); }}>
            <ChevronDown size={18} />
          </button>
        </div>
        {open && (
          <div className="hero-dropdown">
            <p className="hero-dropdown-head">{query ? t(`${number(results.length)}টি সূরা পাওয়া গেছে`, `${results.length} found`) : t("সব ১১৪টি সূরা", "All 114 surahs")}</p>
            <ul className="hero-results" id={listId} aria-label={t("সূরার তালিকা", "Surah list")}>
              {results.length ? results.map((c) => (
                <li key={c.id} className={surahTrack?.id === c.id ? "current" : undefined}>
                  <span className="hero-result-no">{number(c.id)}</span>
                  <button type="button" className="hero-result-name" disabled={!ready} onClick={() => choose(c.id)}>
                    <strong>{surah(c.id)}</strong><small>{number(c.count)} {t("আয়াত", "ayahs")}</small>
                  </button>
                  <span className="hero-result-ar arabic" lang="ar" dir="rtl" aria-hidden="true">{c.ar}</span>
                  <button type="button" className="hero-result-btn play" disabled={!ready} aria-label={`${t("শুনুন", "Play")}: ${surah(c.id)}`}
                    onClick={() => choose(c.id)}><Play size={15} fill="currentColor" /></button>
                  <button type="button" className="hero-result-btn" aria-label={`${t("পরে বাজান", "Play next")}: ${surah(c.id)}`} onClick={() => queueAdd(c.id)}><ListPlus size={15} /></button>
                  <Link className="hero-result-btn" href={`/surah/${c.id}`} prefetch={false} aria-label={`${t("পড়ুন", "Read")}: ${surah(c.id)}`}><BookOpen size={15} /></Link>
                </li>
              )) : <li className="hero-results-empty">{t("কোনো সূরা পাওয়া যায়নি", "No surah found")}</li>}
            </ul>
          </div>
        )}
      </div>
      <ul className="hero-chips" aria-label={t("জনপ্রিয় সূরা", "Popular surahs")}>
        {popular.map((id) => (
          <li key={id}>
            <button type="button" disabled={!ready} aria-label={`${t("শুনুন", "Play")}: ${surah(id)}`} onClick={() => playSurah(id, p.reciter)}>
              <Play size={11} fill="currentColor" aria-hidden="true" /> {surah(id)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
