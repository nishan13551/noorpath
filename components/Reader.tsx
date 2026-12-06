"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, Bookmark, Check, Headphones, Play, Volume2, X, ChevronLeft } from "lucide-react";
import { bn, chapters, plain, title, words, Verse, Word, featured } from "@/lib/content";
import { bnPronounce } from "@/lib/pronounce";
import pronunciation from "@/data/pronunciation.json";
import morphology from "@/data/morphology.json";
import { useApp, useChapter } from "./store";
import ReciterSelect from "./ReciterSelect";

const categories: Record<string, string> = {
  ADJ: "গুণবাচক শব্দ",
  N: "বিশেষ্য",
  V: "ক্রিয়া",
  PRON: "সর্বনাম",
  PN: "নামবাচক বিশেষ্য",
  P: "সম্বন্ধসূচক অব্যয়",
  CONJ: "সংযোগ শব্দ",
  REL: "সম্বন্ধবাচক সর্বনাম",
};

export function Loading({ error, retry }: { error?: unknown; retry?: () => void }): React.ReactNode {
  return (
    <div className="empty" role="status" style={{ padding: "48px 24px" }}>
      <BookOpen size={48} style={{ color: "var(--text-subtle)", marginBottom: "16px" }} />
      <h2 style={{ marginBottom: "8px" }}>{error ? "পাঠটি লোড করা যায়নি" : "পাঠ প্রস্তুত হচ্ছে…"}</h2>
      {error ? (
        <div>
          <p style={{ color: "var(--text-muted)", marginBottom: "16px" }}>ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।</p>
          <button className="btn btn-secondary" onClick={retry}>আবার চেষ্টা করুন</button>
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
  const key = `${v.verse_key}:${w.position}`;
  const facts = (morphology as Record<string, { tags: string[]; root?: string; concordance?: string; count?: number; examples?: string[] }>)[key];
  const matches = all.filter((a) => words(a).some((item) => item.text_uthmani === w.text_uthmani));
  const tags = facts?.tags.map((t) => categories[t]).filter(Boolean);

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
        <span className="sheet-title">শব্দ পরিচিতি · {bn(key)}</span>
        <button className="icon-btn sheet-close" aria-label="বন্ধ করুন" onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <div className="word-display arabic" id="word-title" lang="ar" dir="rtl">{w.text_uthmani}</div>
      {bnPronounce(w.text_uthmani) && (
        <p className="word-transliteration">{bnPronounce(w.text_uthmani)} · বাংলা উচ্চারণ (সহায়ক)</p>
      )}
      {w.transliteration.text && (
        <p className="word-latin"><bdi lang="en">{w.transliteration.text}</bdi> · লাতিন বানান</p>
      )}

      <div className="word-meaning">
        <div className="word-meaning-label">এই আয়াতে শব্দের অর্থ</div>
        <div className="word-meaning-text">{w.translation.text}</div>
      </div>

      {facts?.root && (
        <div className="word-meta">
          <div className="word-meta-item">
            <span className="word-meta-label">মূল অক্ষর</span>
            <span className="word-meta-value arabic" lang="ar" dir="rtl">{facts.root}</span>
          </div>
        </div>
      )}

      {tags?.length && (
        <div className="word-meta">
          <div className="word-meta-item">
            <span className="word-meta-label">শব্দের ধরন</span>
            <span className="word-meta-value">{tags.join(" + ")}</span>
          </div>
        </div>
      )}

      {facts && (
        <a className="link" href={`https://corpus.quran.com/wordmorphology.jsp?location=(${key})`} target="_blank" rel="noopener">
          ব্যাকরণ: Quranic Arabic Corpus →
        </a>
      )}

      {facts?.count ? (
        <>
          <div className="word-occurrences">
            <div className="word-occurrences-title">কুরআনে আবার দেখা যায়</div>
            <div className="word-occurrences-count">
              একই মূল ও শব্দশ্রেণির <strong>{bn(facts.count)}</strong>টি ব্যবহার
              {facts.concordance && (
                <a className="link" href={facts.concordance} target="_blank" rel="noopener" style={{ marginLeft: "8px" }}>
                  কর্পাসে দেখুন →
                </a>
              )}
            </div>
            {facts.examples?.length && (
              <div className="word-examples">
                {facts.examples.map((k) => (
                  <a key={k} className="word-example" href={`https://quran.com/${k.replace(":", "/")}`} target="_blank" rel="noopener">
                    আয়াত {bn(k)}
                  </a>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="word-occurrences">
            <div className="word-occurrences-title">এই সূরায় শব্দটি</div>
            <div className="word-occurrences-count">
              একই লিখিত রূপ ·{" "}
              <strong>
                {bn(all.flatMap(words).filter((item) => item.text_uthmani === w.text_uthmani).length)}
              </strong>{" "}
              বার
            </div>
            <div className="word-examples">
              {matches.slice(0, 3).map((a) => (
                <a key={a.verse_key} className="word-example" href={`#a${a.verse_number}`} onClick={onClose}>
                  আয়াত {bn(a.verse_number)}
                </a>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="word-actions">
        {w.audio_url ? (
          <button className="btn btn-secondary" onClick={() => wordAudio(w.audio_url!)} style={{ width: "100%" }}>
            <Volume2 size={18} /> শুনুন
          </button>
        ) : (
          <button className="btn btn-secondary" disabled={!canPlay} onClick={() => play(all, v.verse_number - 1, false, p.reciter)} style={{ width: "100%" }}>
            <Volume2 size={18} /> আয়াত শুনুন
          </button>
        )}
        <button className="btn btn-primary" aria-pressed={p.learned.includes(key)} onClick={() => toggle("learned", key)} style={{ width: "100%" }}>
          <Check size={18} /> {p.learned.includes(key) ? "শেখা হয়েছে" : "শিখেছি"}
        </button>
        <button className="btn btn-secondary" aria-pressed={p.saved.includes(key)} onClick={() => toggle("saved", key)} style={{ width: "100%" }}>
          <Bookmark size={18} /> {p.saved.includes(key) ? "সংরক্ষিত" : "সংরক্ষণ করুন"}
        </button>
        <Link href={`/learn?word=${key}`} className="btn btn-secondary" style={{ width: "100%", textAlign: "center" }}>
          অনুশীলন করুন
        </Link>
      </div>
      </div>
    </>
  );
}

export default function Reader({ id, demo }: { id: number; demo: boolean }) {
  const { p, ready, study, toggle, play, active, word } = useApp();
  const available = !demo || featured.includes(id);
  const { data, error, mutate, isLoading } = useChapter(available && ready ? id : null, p.reciter, true);
  const canPlay = ready && !isLoading && !error;
  const [mode, setMode] = useState(true);
  const [pron, setPron] = useState(false);
  const [selected, select] = useState<{ v: Verse; w: Word } | null>(null);

  useEffect(() => {
    if (data && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [data]);

  return (
    <div className="container">
      <Link href="/quran" className="back-link">
        <ChevronLeft size={18} /> সূরা সংগ্রহ
      </Link>

      <header className="page-header">
        <h1>সূরা {title(id)}</h1>
        <p className="subtitle">{chapters[id - 1].en} · {bn(chapters[id - 1].count)} আয়াত {demo ? "· ডেমো" : ""}</p>
      </header>

      {available && (
        <div className="reader-bar">
          <div className="reader-audio">
            <ReciterSelect id="reader-reciter" />
            <button className="btn btn-primary" disabled={!canPlay || !data?.length} onClick={() => data && play(data, 0, true, p.reciter)}>
              <Headphones size={18} /> সূরা শুনুন
            </button>
          </div>
          <div className="reader-tools">
            <button className="btn btn-ghost btn-sm" aria-pressed={mode} onClick={() => setMode(!mode)}>
              {mode && <Check size={16} />} শব্দে শব্দে
            </button>
            {id === 1 && (
              <button className="btn btn-ghost btn-sm" aria-pressed={pron} onClick={() => setPron(!pron)}>
                {pron && <Check size={16} />} বাংলা উচ্চারণ
              </button>
            )}
          </div>
        </div>
      )}

      {!available || data?.length === 0 ? (
        <div className="empty">
          <h3>এই সূরার পাঠ ডেমোতে নেই</h3>
          <p>আল-ফাতিহা থেকে শুরু করুন।</p>
          <Link href="/surah/1" className="btn btn-primary mt-4">আল-ফাতিহা পড়ুন</Link>
        </div>
      ) : !data ? (
        <Loading error={error} retry={() => mutate()} />
      ) : (
        <>
          {error && (
            <div role="status" className="reader-retry">
              তিলাওয়াত লোড করা যায়নি।
              <button className="btn btn-ghost btn-sm" onClick={() => mutate()}>আবার চেষ্টা করুন</button>
            </div>
          )}

          <p className="reader-credit">
            {demo ? (
              <>
                <Link href="/about" className="link">আরবি: quran-json · শব্দার্থ: al_quran</Link> · অনুবাদ: মুহিউদ্দীন খান
              </>
            ) : (
              <>
                আরবি ও শব্দার্থ: <a href="https://quran.foundation" className="link">Quran Foundation</a> · অনুবাদ: তাইসিরুল কুরআন, তাওহীদ পাবলিকেশন
              </>
            )}
            {pron && " · বাংলা উচ্চারণ: Khalid Hassan / al_quran"}
          </p>

          {data.map((v, i) => (
            <article key={v.verse_key} id={`a${i + 1}`} className={`ayah ${active === v.verse_key ? "active" : ""}`} aria-labelledby={`ayah-${i + 1}-label`}>
              <div className="ayah-header">
                <span id={`ayah-${i + 1}-label`} className="ayah-number">আয়াত {bn(v.verse_number)}</span>
                <div className="ayah-actions">
                  <button className="icon-btn" aria-label={`আয়াত ${bn(i + 1)} শুনুন`} disabled={!canPlay} onClick={() => play(data, i, false, p.reciter)}>
                    <Play size={18} />
                  </button>
                  <button className="icon-btn" aria-label={p.bookmarks.includes(v.verse_key) ? "বুকমার্ক সরান" : "বুকমার্ক করুন"} aria-pressed={p.bookmarks.includes(v.verse_key)} onClick={() => toggle("bookmarks", v.verse_key)}>
                    <Bookmark size={18} />
                  </button>
                </div>
              </div>

              <div translate="no" dir="rtl" lang="ar" className="arabic ayah-text">
                {mode
                  ? words(v).map((w) => (
                      <button
                        key={w.position}
                        className={
                          (selected?.v === v && selected.w === w) || (active === v.verse_key && word === w.position)
                            ? "selected"
                            : ""
                        }
                        aria-label={`${w.text_uthmani} — শব্দের অর্থ দেখুন`}
                        onClick={() => {
                          select({ v, w });
                          study(v.verse_key);
                        }}
                      >
                        {w.text_uthmani}
                      </button>
                    ))
                  : v.text_uthmani}
              </div>

              {pron && id === 1 && (
                <p style={{ marginTop: "10px", fontSize: "14px", color: "var(--text-muted)", textAlign: "center" }}>
                  <span style={{ fontWeight: 500 }}>উচ্চারণ · </span>{pronunciation[i]}
                </p>
              )}

              <p className="translation">{plain(v.translations[0].text)}</p>

              <button className="btn btn-ghost mark-read" onClick={() => study(v.verse_key)} style={{ marginTop: "10px" }}>
                <Check size={16} /> {p.studied.includes(v.verse_key) ? "পড়া হয়েছে" : "পড়া শেষ করুন"}
              </button>
            </article>
          ))}
        </>
      )}

      {selected && data && <WordDetailSheet {...selected} all={data} canPlay={canPlay} onClose={() => select(null)} />}
    </div>
  );
}
