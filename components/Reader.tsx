"use client";
import { Fragment, memo, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import useSWR from "swr";
import { tajweedGroups, tajweedWords, type TajweedPiece } from "@/lib/tajweed";
import Link from "next/link";
import { BookOpen, Bookmark, Check, CheckCheck, Headphones, Play, Share2, Volume2, X, List } from "lucide-react";
import dynamic from "next/dynamic";
import { chapters, plain, verseTokens, words, Verse, Word, surahStream } from "@/lib/content";
import morphology from "@/data/morphology.json";
import { useApp, useChapter, useUI } from "./store";
import ReciterSelect from "./ReciterSelect";
import WordReading from "./WordReading";
import SurahDownload from "./SurahDownload";

const ShareAyah = dynamic(() => import("./ShareAyah"), { ssr: false });
import { dayKey, type Progress } from "@/lib/progress";
import { interfaceLanguage } from "@/lib/ui";

const categories: Record<string, [string, string]> = {
  ADJ: ["গুণবাচক শব্দ", "Adjective"],
  N: ["বিশেষ্য", "Noun"],
  V: ["ক্রিয়া", "Verb"],
  PRON: ["সর্বনাম", "Pronoun"],
  PN: ["নামবাচক বিশেষ্য", "Proper noun"],
  P: ["সম্বন্ধসূচক অব্যয়", "Preposition"],
  CONJ: ["সংযোগ শব্দ", "Conjunction"],
  REL: ["সম্বন্ধবাচক সর্বনাম", "Relative pronoun"],
};

export function Loading({ error, retry }: { error?: unknown; retry?: () => void }): React.ReactNode {
  const { t } = useUI();
  return (
    <div className="empty" role="status" style={{ padding: "48px 24px" }}>
      <BookOpen size={48} style={{ color: "var(--text-subtle)", marginBottom: "16px" }} />
      <h2 style={{ marginBottom: "8px" }}>{error ? t("পাঠটি লোড করা যায়নি", "Could not load the reading") : t("পাঠ প্রস্তুত হচ্ছে…", "Loading the reading…")}</h2>
      {error ? (
        <div>
          <p style={{ color: "var(--text-muted)", marginBottom: "16px" }}>{t("ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।", "Check your internet connection and try again.")}</p>
          <button className="btn btn-secondary" onClick={retry}>{t("আবার চেষ্টা করুন", "Try again")}</button>
        </div>
      ) : null}
    </div>
  );
}

function WordDetailSheet({
  v,
  w,
  all,
  canPlay,
  onClose,
}: {
  v: Verse;
  w: Word;
  all: Verse[];
  canPlay: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  const { toggle, p, wordAudio, play } = useApp();
  const { t, number } = useUI();
  const key = `${v.verse_key}:${w.position}`;
  const facts = (morphology as Record<string, { tags: string[]; root?: string; concordance?: string; count?: number; examples?: string[] }>)[key];
  const matches = all.filter((a) => words(a).some((item) => item.text_uthmani === w.text_uthmani));
  const tags = facts?.tags.flatMap((tag) => categories[tag] ? [t(...categories[tag])] : []);
  const verseEnd = words(v).at(-1)?.position === w.position;

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ) || [],
      );
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus.current?.focus();
    };
  }, []);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="sheet" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="word-title">
      <div className="sheet-header">
        <span className="sheet-title">{t("শব্দ পরিচিতি", "Word notes")} · {number(key)}</span>
        <button className="icon-btn sheet-close" aria-label={t("বন্ধ করুন", "Close word notes")} onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <div className="word-display arabic" id="word-title" lang="ar" dir="rtl">{w.text_uthmani}</div>
      <WordReading word={w} verseEnd={verseEnd} />

      <div className="word-meaning">
        <div className="word-meaning-label">{t("এই আয়াতে শব্দের অর্থ", "Meaning in this verse (Bangla)")}</div>
        <div className="word-meaning-text" lang="bn">{w.translation.text || t("এই শব্দের অর্থ এখনো যোগ করা হয়নি — নিচের আয়াতের অনুবাদ দেখুন।", "No meaning for this word yet — see the verse translation.")}</div>
      </div>

      {facts?.root && (
        <div className="word-meta">
          <div className="word-meta-item">
            <span className="word-meta-label">{t("মূল অক্ষর", "Root letters")}</span>
            <span className="word-meta-value arabic" lang="ar" dir="rtl">{facts.root}</span>
          </div>
        </div>
      )}

      {tags?.length && (
        <div className="word-meta">
          <div className="word-meta-item">
            <span className="word-meta-label">{t("শব্দের ধরন", "Word class")}</span>
            <span className="word-meta-value">{tags.join(" + ")}</span>
          </div>
        </div>
      )}

      {facts && (
        <a className="link" href={`https://corpus.quran.com/wordmorphology.jsp?location=(${key})`} target="_blank" rel="noopener">
          {t("ব্যাকরণ", "Grammar")}: Quranic Arabic Corpus →
        </a>
      )}

      {facts?.count ? (
        <>
          <div className="word-occurrences">
            <div className="word-occurrences-title">{t("কুরআনে আবার দেখা যায়", "Elsewhere in the Quran")}</div>
            <div className="word-occurrences-count">
              {t(`একই শব্দমূল ও শব্দশ্রেণির ${number(facts.count)}টি ব্যবহার`, `${number(facts.count)} occurrences of this lemma and word class`)}
              {facts.concordance && (
                <a className="link" href={facts.concordance} target="_blank" rel="noopener" style={{ marginLeft: "8px" }}>
                  {t("কর্পাসে দেখুন", "See the corpus")} →
                </a>
              )}
            </div>
            {facts.examples?.length && (
              <div className="word-examples">
                {facts.examples.map((k) => (
                  <a key={k} className="word-example" href={`https://quran.com/${k.replace(":", "/")}`} target="_blank" rel="noopener">
                    {t("আয়াত", "Verse")} {number(k)}
                  </a>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="word-occurrences">
            <div className="word-occurrences-title">{t("এই সূরায় শব্দটি", "This word in the surah")}</div>
            <div className="word-occurrences-count">
              {t("একই লিখিত রূপ", "Same written form")} ·{" "}
              <strong>
                {number(all.flatMap(words).filter((item) => item.text_uthmani === w.text_uthmani).length)}
              </strong>{" "}
              {t("বার", "occurrences")}
            </div>
            <div className="word-examples">
              {matches.slice(0, 3).map((a) => (
                <a key={a.verse_key} className="word-example" href={`#a${a.verse_number}`} onClick={onClose}>
                   {t("আয়াত", "Verse")} {number(a.verse_number)}
                </a>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="word-actions">
        {w.audio_url && (
          <button className="btn btn-secondary" onClick={() => wordAudio(w.audio_url!)} style={{ width: "100%" }}>
            <Volume2 size={18} /> {t("শুনুন", "Hear the word")}
          </button>
        )}
        {(!w.audio_url || verseEnd) && (
          <button className="btn btn-secondary" disabled={!canPlay} onClick={() => play(all, v.verse_number - 1, false, p.reciter)} style={{ width: "100%" }}>
            <Volume2 size={18} /> {t("আয়াত শুনুন", "Hear the full verse")}
          </button>
        )}
        <button className="btn btn-primary" aria-pressed={p.learned.includes(key)} onClick={() => toggle("learned", key)} style={{ width: "100%" }}>
          <Check size={18} /> {p.learned.includes(key) ? t("শেখা হয়েছে", "Learned") : t("শিখেছি", "Mark learned")}
        </button>
        <button className="btn btn-secondary" aria-pressed={p.saved.includes(key)} onClick={() => toggle("saved", key)} style={{ width: "100%" }}>
          <Bookmark size={18} /> {p.saved.includes(key) ? t("সংরক্ষিত", "Saved") : t("সংরক্ষণ করুন", "Save word")}
        </button>
        <Link href={`/learn?word=${key}`} className="btn btn-secondary" style={{ width: "100%", textAlign: "center" }}>
          {t("অনুশীলন করুন", "Practice this word")}
        </Link>
      </div>
      </div>
    </>
  );
}

type AyahApi = { play: (index: number) => void; share: (v: Verse) => void; bookmark: (key: string) => void; study: (key: string) => void; open: (v: Verse, w: Word) => void };
type AyahProps = {
  v: Verse; index: number; surahId: number; language: Progress["language"]; api: RefObject<AyahApi | null>;
  active: boolean; spokenWord: number; selectedWord: number; showWords: boolean; pron: boolean;
  canPlay: boolean; bookmarked: boolean; studied: boolean; tajweed?: TajweedPiece[][];
};

/** One word, with its tajweed rules coloured. */
const Pieces = ({ pieces }: { pieces: TajweedPiece[] }) =>
  pieces.map((piece, i) => piece.rule ? <span key={i} className={`tj tj-${piece.rule}`}>{piece.text}</span> : piece.text);

/** One ayah card. Memoised so the audio clock and new render slices only
 * update the ayahs whose state changed, not all 286 of Al-Baqarah. */
const AyahItem = memo(function AyahItem({ v, index, surahId, language, api, active, spokenWord, selectedWord, showWords, pron, canPlay, bookmarked, studied, tajweed }: AyahProps) {
  const { t, number } = interfaceLanguage(language);
  const n = index + 1;
  return (
    <article id={`a${n}`} className={`ayah ${active ? "active" : ""}`} aria-labelledby={`ayah-${n}-label`}>
      <div className="ayah-header">
        <span id={`ayah-${n}-label`} className="ayah-number">{t("আয়াত", "Verse")} {number(v.verse_number)}</span>
        <div className="ayah-actions">
          <button className="icon-btn" aria-label={t(`আয়াত ${number(n)} শুনুন`, `Play verse ${number(n)}`)} disabled={!canPlay} onClick={() => api.current?.play(index)}>
            <Play size={18} />
          </button>
          <button className="icon-btn" aria-label={t(`আয়াত ${number(n)} ছবি হিসেবে শেয়ার করুন`, `Share verse ${number(n)} as a picture`)} onClick={() => api.current?.share(v)}>
            <Share2 size={18} />
          </button>
          <button className="icon-btn" aria-label={bookmarked ? t("বুকমার্ক সরান", "Remove bookmark") : t("বুকমার্ক করুন", "Bookmark verse")} aria-pressed={bookmarked} onClick={() => api.current?.bookmark(v.verse_key)}>
            <Bookmark size={18} />
          </button>
        </div>
      </div>

      <div translate="no" dir="rtl" lang="ar" className="arabic ayah-text">
        {showWords && words(v).length ? words(v).map((w, i) => (
            <button
              key={w.position}
              className={selectedWord === w.position ? "selected" : undefined}
              data-spoken={spokenWord === w.position || undefined}
              aria-label={`${w.text_uthmani} — ${t("শব্দের অর্থ দেখুন", "See word meaning")}`}
              onClick={() => api.current?.open(v, w)}
            >
              {tajweed?.length === words(v).length ? <Pieces pieces={tajweed[i]} /> : w.text_uthmani}
            </button>
          ))
          : tajweed ? tajweed.map((pieces, i) => (
            <Fragment key={i}>{i > 0 && " "}<span data-spoken={spokenWord === i + 1 || undefined}><Pieces pieces={pieces} /></span></Fragment>
          ))
          : spokenWord > 0 ? verseTokens(v.text_uthmani).map(({ text, position }, i) =>
            position === spokenWord ? <span key={i} data-spoken="true">{text}</span> : text
          ) : v.text_uthmani}
      </div>

      {pron && v.pronunciation && (
        <p className="ayah-pronunciation">
          {t("উচ্চারণ", "Bangla pronunciation")} · <span lang="bn">{v.pronunciation}</span>
        </p>
      )}

      {v.translations[0] && <p className="translation" lang="bn">{plain(v.translations[0].text)}</p>}

      <button className="btn btn-ghost mark-read" onClick={() => api.current?.study(v.verse_key)} style={{ marginTop: "10px" }}>
        <Check size={16} /> {studied ? t("পড়া হয়েছে", "Read") : t("পড়া শেষ করুন", "Mark as read")}
      </button>
      <Link className="btn btn-ghost mark-read" href={v.verse_number === 1 ? `/meaning/${surahId}` : `/meaning/${surahId}/${v.verse_number}`} style={{ marginTop: "10px" }}>
        <BookOpen size={16} /> {t("ব্যাখ্যা ও তাফসীর", "Notes & tafsir")}
      </Link>
    </article>
  );
});

const firstSlice = 24;
const slice = 12;

export default function Reader({ id, demo, preview }: { id: number; demo: boolean; preview?: Verse[] }) {
  const { p, ready, study, set, toggle, play, active: verseActive, word: verseWord, surahTrack, surahAyah, playing, time } = useApp();
  const { t, number, surah } = useUI();
  const { data, error, mutate, isLoading } = useChapter(ready ? id : null, p.reciter, true);
  // Word study needs word data; only the Tanzil fallback lacks it.
  const hasStudy = !demo || !data || data.some((v) => words(v).some((w) => w.translation.text));
  // The first ayahs arrive with the page, so they show before the whole surah loads.
  const list = data ?? (error ? undefined : preview?.length ? preview : undefined);
  const hasPron = !!list?.some((v) => v.pronunciation);
  const milliseconds = time * 1000;
  const wholeSurahVerse = surahTrack?.id === id && playing ? data?.find(({ audio }) =>
    audio.url === surahStream(id, surahTrack.reciter) && audio.timing &&
    audio.timing.start <= milliseconds && milliseconds < audio.timing.end
  ) : undefined;
  // Timings in the page's data match only its own reciter; the player's captions cover every reciter.
  const active = wholeSurahVerse?.verse_key ?? (surahTrack?.id === id && surahAyah ? `${id}:${surahAyah}` : verseActive);
  const word = wholeSurahVerse?.audio.timing?.words.find(([, start, end]) => start <= milliseconds && milliseconds < end)?.[0] ?? verseWord;
  const canPlay = ready && !isLoading && !error;
  const [mode, setMode] = useState(true);
  const [pron, setPron] = useState(false);
  const { data: tajweedMarkup } = useSWR<Record<string, string>>(ready && p.tajweed ? `/api/tajweed/${id}` : null, async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw Error();
    return response.json();
  }, { revalidateOnFocus: false, shouldRetryOnError: false });
  const tajweed = useMemo(() => tajweedMarkup && new Map(Object.entries(tajweedMarkup).map(([key, markup]) => [key, tajweedWords(markup)])), [tajweedMarkup]);
  const [selected, select] = useState<{ v: Verse; w: Word } | null>(null);
  const [sharing, setSharing] = useState<Verse | null>(null);
  const followedHash = useRef("");
  const api = useRef<AyahApi | null>(null);
  useEffect(() => {
    api.current = {
      play: (index) => { if (data) play(data, index, false, p.reciter); },
      share: (verse) => setSharing(verse),
      bookmark: (key) => toggle("bookmarks", key),
      study,
      open: (v, w) => {
        select({ v, w });
        study(v.verse_key);
      },
    };
  });
  // Long surahs render in slices so the first ayahs appear without one long
  // blocking task; a linked ayah (#a255) is included in the first slice.
  const [shown, setShown] = useState(() => {
    const linked = typeof location === "undefined" ? 0 : Number(/^#a(\d+)$/.exec(location.hash)?.[1] ?? 0);
    return Math.max(firstSlice, linked + 4);
  });
  const total = data?.length ?? 0;

  useEffect(() => {
    if (shown >= total) return;
    const timer = setTimeout(() => setShown((n) => n + slice), 30);
    return () => clearTimeout(timer);
  }, [shown, total]);

  useEffect(() => {
    const hash = location.hash;
    if (!data || !hash || followedHash.current === hash) return;
    const anchor = document.getElementById(hash.slice(1));
    if (anchor) {
      anchor.scrollIntoView();
      followedHash.current = hash;
    }
  }, [data, shown]);

  // Follow the recitation: keep the verse being recited in view, unless the
  // reader has just scrolled or touched the page themselves.
  const touched = useRef(0);
  useEffect(() => {
    const mark = () => { touched.current = Date.now(); };
    const events = ["wheel", "touchmove", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, mark, { passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, mark));
  }, []);
  const activeIndex = active && active.startsWith(`${id}:`) ? Number(active.split(":")[1]) : 0;
  useEffect(() => {
    if (!activeIndex || !playing) return;
    if (activeIndex + 2 > shown) { setShown(activeIndex + 4); return; }
    if (Date.now() - touched.current < 6000) return;
    const element = document.getElementById(`a${activeIndex}`);
    if (!element) return;
    const box = element.getBoundingClientRect();
    if (box.top > 90 && box.bottom < innerHeight - 170) return;
    element.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }, [activeIndex, playing, shown]);

  return (
    <div className="container reader-page">
      <header className="page-header reader-heading">
        <div>
          <p className="reader-index">{number(id)} / {number(114)}</p>
          <h1>{t("সূরা", "Surah")} {surah(id)}</h1>
          <p className="subtitle">{number(chapters[id - 1].count)} {t("আয়াত", "verses")} {!hasStudy && t(" · আরবি ও তিলাওয়াত", " · Arabic and audio")}</p>
          <SurahDownload id={id} reciter={p.reciter} />
        </div>
        <p className="arabic reader-surah-ar" lang="ar" dir="rtl">{chapters[id - 1].ar}</p>
      </header>

        <div className="reader-bar">
          <Link href="/quran" className="btn btn-secondary reader-index-link"><List size={18} /> {t("সূরা সংগ্রহ", "All surahs")}</Link>
          <div className="reader-audio">
            <ReciterSelect id="reader-reciter" />
            <button className="btn btn-primary" disabled={!canPlay || !data?.length} onClick={() => data && play(data, 0, true, p.reciter)}>
              <Headphones size={18} /> <span>{t("সূরা শুনুন", "Play surah")}</span>
            </button>
          </div>
          {hasStudy && <div className="reader-tools">
            <button className="btn btn-ghost btn-sm" aria-pressed={mode} onClick={() => setMode(!mode)}>
              {mode && <Check size={16} />} {t("শব্দে শব্দে", "Word by word")}
            </button>
            <button className="btn btn-ghost btn-sm" aria-pressed={p.tajweed} disabled={!ready} onClick={() => set((state) => ({ ...state, tajweed: !state.tajweed }))}>
              {p.tajweed && <Check size={16} />} {t("তাজবীদের রং", "Tajweed colours")}
            </button>
            {hasPron && (
              <button className="btn btn-ghost btn-sm" aria-pressed={pron} onClick={() => setPron(!pron)}>
                {pron && <Check size={16} />} {t("বাংলা উচ্চারণ", "Bangla pronunciation")}
              </button>
            )}
          </div>}
        </div>

      {data?.length === 0 ? (
        <div className="empty">
          <h2>{t("এই সূরার পাঠ ডেমোতে নেই", "This surah is not in the demo")}</h2>
          <p>{t("আল-ফাতিহা থেকে শুরু করুন।", "Start with Al-Fatihah.")}</p>
          <Link href="/quran" className="btn btn-secondary">{t("সূরা সংগ্রহ", "All surahs")}</Link>{" "}
          <Link href="/surah/1" className="btn btn-primary">{t("আল-ফাতিহা পড়ুন", "Read Al-Fatihah")}</Link>
        </div>
      ) : !list ? (
        <Loading error={error} retry={() => mutate()} />
      ) : (
        <>
          {error && (
            <div role="status" className="reader-retry">
              {t("তিলাওয়াত লোড করা যায়নি।", "Could not load recitation.")}
              <button className="btn btn-ghost btn-sm" onClick={() => mutate()}>{t("আবার চেষ্টা করুন", "Try again")}</button>
            </div>
          )}

          <p className="reader-credit">
            {!hasStudy ? (
              <>
                {t("আরবি পাঠ", "Arabic text")}: <a href="https://tanzil.net/" className="link">Tanzil Project</a> · {t("শব্দার্থ এই মুহূর্তে লোড করা যায়নি।", "Word meanings could not be loaded right now.")}
              </>
            ) : demo ? (
              <>
                <Link href="/about" className="link">{t("আরবি: quran-json · শব্দার্থ: al_quran", "Arabic: quran-json · Glosses: al_quran")}</Link> · {t("অনুবাদ: মুহিউদ্দীন খান", "Bengali translation: Muhiuddin Khan")}
              </>
            ) : (
              <>
                {t("আরবি ও শব্দার্থ", "Arabic and glosses")}: <a href="https://quran.foundation" className="link">Quran Foundation</a> · {t("অনুবাদ: তাইসিরুল কুরআন, তাওহীদ পাবলিকেশন", "Bengali translation: Taisirul Quran, Tawheed Publication")}
              </>
            )}
            {pron && t(" · বাংলা উচ্চারণ: Khalid Hassan / al_quran", " · Bangla pronunciation: Khalid Hassan / al_quran")}
          </p>

          {p.tajweed && (
            <ul className="tajweed-legend" aria-label={t("তাজবীদের রঙের অর্থ", "What the tajweed colours mean")}>
              {tajweedGroups.map((group) => <li key={group.id}><span className={`tj-dot tj-${group.id}`} aria-hidden="true" />{t(group.bn, group.en)}</li>)}
              {!tajweed && <li role="status">{t("লোড হচ্ছে…", "Loading…")}</li>}
            </ul>
          )}
          <div className="ayahs">
          {list[0]?.preface && <p className="arabic reader-preface" lang="ar" dir="rtl">{list[0].preface}</p>}
          {list.slice(0, shown).map((v, i) => (
            <AyahItem
              key={v.verse_key}
              v={v}
              index={i}
              surahId={id}
              language={p.language}
              api={api}
              active={active === v.verse_key}
              spokenWord={active === v.verse_key ? word : 0}
              selectedWord={selected?.v.verse_key === v.verse_key ? selected.w.position : 0}
              showWords={hasStudy && mode}
              pron={pron}
              canPlay={canPlay}
              bookmarked={p.bookmarks.includes(v.verse_key)}
              studied={p.studied.includes(v.verse_key)}
              tajweed={p.tajweed ? tajweed?.get(v.verse_key) : undefined}
            />
          ))}
          </div>
          {data && shown >= total && total > 0 && (() => {
            const allRead = data.every((v) => p.studied.includes(v.verse_key));
            return (
              <div className="surah-finish">
                <button className="btn btn-secondary" disabled={allRead} onClick={() => set((old) => ({
                  ...old,
                  studied: Array.from(new Set([...old.studied, ...data.map((v) => v.verse_key)])),
                  last: data[data.length - 1].verse_key,
                  days: Array.from(new Set([...old.days, dayKey()])),
                }))}>
                  <CheckCheck size={18} /> {allRead ? t("পুরো সূরা পড়া হয়েছে", "Whole surah read") : t("পুরো সূরা পড়া শেষ", "Mark whole surah as read")}
                </button>
                {id < 114 && <Link className="btn btn-primary" href={`/surah/${id + 1}`}>{t("পরের সূরা", "Next surah")}: {surah(id + 1)} →</Link>}
              </div>
            );
          })()}
        </>
      )}

      {sharing && <ShareAyah verse={sharing} onClose={() => setSharing(null)} />}
      {selected && data && <WordDetailSheet {...selected} all={data} canPlay={canPlay} onClose={() => select(null)} />}
    </div>
  );
}
