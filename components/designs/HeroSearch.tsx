"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Mic, Play, Search, X } from "lucide-react";
import { chapters } from "@/lib/content";
import { useApp, useUI } from "../store";
import { useSurahSearch } from "../useSurahSearch";

const popular = [36, 67, 18, 55, 56, 1];

type Recognition = {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: ((event: { error: string }) => void) | null;
  start: () => void; stop: () => void;
};
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Spoken names come out in many spellings ("Yaseen", "সূরা ইয়াসিন"): drop filler words, then compare consonants. */
export function spokenQuery(text: string) {
  return text.replace(/\b(surah|sura|surat|play|open|please)\b|সূরা|সুরা|শুনুন|চালাও|খোলো/gi, " ").replace(/\s+/g, " ").trim();
}
function soundsLike(query: string) {
  const key = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").replace(/^(al|an|ar|as|at|ad|az)/, "").replace(/ee|ii/g, "i").replace(/oo|uu/g, "u").replace(/[aeiouyw]/g, "").replace(/q/g, "k").replace(/(.)\1+/g, "$1");
  const wanted = key(query);
  if (wanted.length < 2) return [];
  return chapters.filter((c) => key(c.en) === wanted || key(c.en).startsWith(wanted));
}

/** Find a surah from the home card: type or speak, then play or read it. */
export default function HeroSearch() {
  const { ready, playSurah, p } = useApp();
  const { t, number, surah } = useUI();
  const [q, setQ] = useState("");
  const [listening, setListening] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const listId = useId();
  const found = useSurahSearch(q.trim(), q.trim().length > 0);
  // Names that sound right ("yaseen" → Ya-Sin) come before matches inside verses.
  const sounds = soundsLike(q);
  const results = [...sounds, ...found.filter((c) => !sounds.includes(c))].slice(0, 6);

  useEffect(() => setCanListen(!!recognitionClass()), []);
  useEffect(() => () => recognition.current?.stop(), []);

  function listen() {
    const Recognition = recognitionClass();
    if (!Recognition) return;
    if (listening) { recognition.current?.stop(); return; }
    const r = new Recognition();
    r.lang = p.language === "en" ? "en-US" : "bn-BD";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (event) => setQ(spokenQuery(event.results[0]?.[0]?.transcript ?? ""));
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recognition.current = r;
    setListening(true);
    try { r.start(); } catch { setListening(false); }
  }

  return (
    <div className="hero-search" role="search">
      <div className="hero-search-box">
        <Search size={18} aria-hidden="true" />
        <input
          type="search" value={q} disabled={!ready} onChange={(event) => setQ(event.target.value)}
          aria-label={t("সূরা খুঁজুন", "Find a surah")} aria-controls={listId}
          placeholder={listening ? t("শুনছি… সূরার নাম বলুন", "Listening… say a surah") : t("সূরা খুঁজুন…", "Find a surah…")}
          onKeyDown={(event) => {
            if (event.key === "Enter" && results[0]) { playSurah(results[0].id, p.reciter); setQ(""); }
            if (event.key === "Escape") setQ("");
          }}
        />
        {q && <button type="button" className="hero-search-icon" aria-label={t("মুছুন", "Clear")} onClick={() => setQ("")}><X size={16} /></button>}
        {canListen && (
          <button type="button" className={`hero-search-icon hero-mic${listening ? " on" : ""}`} disabled={!ready} aria-pressed={listening}
            aria-label={t("বলে খুঁজুন", "Search by voice")} onClick={listen}>
            <Mic size={17} />
          </button>
        )}
      </div>
      {q.trim() ? (
        <ul className="hero-results" id={listId} aria-live="polite">
          {results.length ? results.map((c) => (
            <li key={c.id}>
              <span className="hero-result-no">{number(c.id)}</span>
              <span className="hero-result-name"><strong>{surah(c.id)}</strong><small>{number(c.count)} {t("আয়াত", "ayahs")}</small></span>
              <button type="button" className="hero-result-btn" disabled={!ready} aria-label={`${t("শুনুন", "Play")}: ${surah(c.id)}`}
                onClick={() => { playSurah(c.id, p.reciter); setQ(""); }}><Play size={15} fill="currentColor" /></button>
              <Link className="hero-result-btn" href={`/surah/${c.id}`} prefetch={false} aria-label={`${t("পড়ুন", "Read")}: ${surah(c.id)}`}><BookOpen size={15} /></Link>
            </li>
          )) : <li className="hero-results-empty">{t("কোনো সূরা পাওয়া যায়নি", "No surah found")}</li>}
        </ul>
      ) : (
        <ul className="hero-chips" id={listId} aria-label={t("জনপ্রিয় সূরা", "Popular surahs")}>
          {popular.map((id) => (
            <li key={id}>
              <button type="button" disabled={!ready} aria-label={`${t("শুনুন", "Play")}: ${surah(id)}`} onClick={() => playSurah(id, p.reciter)}>
                <Play size={11} fill="currentColor" aria-hidden="true" /> {surah(id)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
