"use client";
import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { RotateCcw, ArrowRight, Volume2, Check } from "lucide-react";
import { useApp, useChapter, useUI } from "./store";
import { Loading } from "./Reader";
import { words } from "@/lib/content";
import { dayKey, add } from "@/lib/progress";
import WordReading from "./WordReading";

/** Reads the word to practise from the address (/learn?word=2:255:3). */
export function LearnFromAddress() {
  const target = useSearchParams().get("word") ?? undefined;
  return <Learn key={target} target={target} />;
}

export default function Learn({ target }: { target?: string }) {
  const { p, toggle, set, wordAudio, play } = useApp();
  const { t, number, surah } = useUI();
  const id = Number(target?.split(":")[0]) || 1;
  const { data, error, mutate } = useChapter(id);
  const { data: recitation } = useChapter(p.reciter !== "7" ? id : null, p.reciter);
  const [quiz, setQuiz] = useState(false);
  const [reverse, flip] = useState(false);
  const [at, move] = useState(0);
  const [reveal, show] = useState(false);
  const [choice, choose] = useState("");
  const [score, scoreSet] = useState(0);

  function reset() {
    move(0);
    show(false);
    choose("");
    scoreSet(0);
  }

  if (!data) return <Loading error={error} retry={() => mutate()} />;

  const all = data.flatMap((v) => words(v).filter((w) => w.translation.text).map((w) => ({ w, v, key: `${v.verse_key}:${w.position}` })));
  const start = target ? Math.max(0, all.findIndex((x) => x.key === target)) : Number(dayKey().slice(-2)) % Math.max(1, all.length);
  const deck = [...all.slice(start), ...all.slice(0, start)]
    .filter((x, i, a) => a.findIndex((y) => y.w.text_uthmani === x.w.text_uthmani) === i)
    .slice(0, 5);

  if (!deck.length) return <div className="empty"><h1>{t("অনুশীলনের জন্য শব্দ নেই", "No words to practice")}</h1><p>{t("আল-ফাতিহা পড়ে কিছু শব্দ শিখুন।", "Start with some words from Al-Fatihah.")}</p><Link href="/surah/1" className="btn btn-primary">{t("আল-ফাতিহা পড়ুন", "Read Al-Fatihah")}</Link></div>;

  const item = deck[at];
  const identify = quiz && at % 2 === 1;
  const arabicPrompt = !identify && (quiz || !reverse);
  const showReading = arabicPrompt || (quiz ? Boolean(choice) : reveal);
  const verseEnd = item && words(item.v).at(-1)?.position === item.w.position;
  const recitationVerses = p.reciter === "7" ? data : recitation;
  const answer = item && (identify ? item.w.text_uthmani : item.w.translation.text);
  const distractors = item
    ? Array.from(new Set(all.map((x) => x.w.translation.text))).filter((x) => x !== answer).slice(at, at + 2)
    : [];
  const opts = item
    ? identify
      ? Array.from(new Set(words(item.v).map((w) => w.text_uthmani)))
      : [...distractors.slice(0, at % 3), answer, ...distractors.slice(at % 3)]
    : [];

  function answerQuiz(val: string) {
    if (choice) return;
    choose(val);
    const correct = val === answer;
    scoreSet((s) => s + Number(correct));
    set((o) => ({ ...o, correct: o.correct + Number(correct), attempts: o.attempts + 1, days: add(o.days, dayKey()) }));
  }

  return (
    <div className="container learn-page">
      <header className="page-header">
        <h1>{t("শব্দ অনুশীলন", "Word practice")}</h1>
        <p className="subtitle">{t(`${surah(id)} থেকে ${number(deck.length)}টি শব্দ। পড়ুন, শুনুন, অর্থ মনে করুন।`, `${number(deck.length)} words from ${surah(id)}. Read, listen, and recall the Bengali meaning.`)}</p>
      </header>

      <div className="practice-modes" role="group" aria-label={t("অনুশীলন মোড", "Practice mode")}>
        {[t("ফ্ল্যাশকার্ড", "Flashcards"), t("ছোট কুইজ", "Quick quiz")].map((s, i) => (
          <button
            key={s}
            aria-pressed={+quiz === i}
            onClick={() => { setQuiz(!!i); reset(); }}
          >
            {s}
          </button>
        ))}
      </div>

      <section className="practice" aria-live="polite">
        {!item ? (
          <div className="practice-complete">
            <Check size={48} style={{ color: "var(--primary)", marginBottom: "16px" }} />
            <h2 style={{ marginBottom: "8px" }}>{t("আজকের অনুশীলন শেষ!", "Practice complete!")}</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>
              {quiz ? t(`${number(deck.length)}টির মধ্যে ${number(score)}টি সঠিক উত্তর।`, `${number(score)} of ${number(deck.length)} correct.`) : t("শব্দগুলো আবার দেখতে চাইলে নিচের বোতামে চাপুন।", "Review these words again whenever you like.")}
            </p>
            <button className="btn btn-primary" onClick={reset}><RotateCcw size={18} /> {t("আবার অনুশীলন", "Practice again")}</button>
          </div>
        ) : (
          <>
            <div className="practice-header">
              <span className="practice-counter">{t("শব্দ", "Word")} {number(at + 1)} / {number(deck.length)}</span>
              {!quiz && (
                <button className="btn btn-ghost btn-sm" onClick={() => { flip(!reverse); show(false); }}>
                  <RotateCcw size={16} /> {t("দিক বদলান", "Reverse cards")}
                </button>
              )}
            </div>

            <p className="practice-prompt">
              {quiz
                ? identify
                  ? t("অর্থটি দেখে আয়াতের সঠিক শব্দ বাছুন", "Choose the Arabic word for this meaning")
                  : t("এই শব্দের অর্থ কোনটি?", "What does this word mean?")
                : reverse
                ? t("আরবি শব্দটি মনে করুন", "Recall the Arabic word")
                : t("শব্দটির অর্থ মনে করুন", "Recall the meaning")}
            </p>

            <div className="practice-card">
              <h2 className={`practice-word${arabicPrompt ? " arabic" : ""}`} lang={arabicPrompt ? "ar" : "bn"} dir={arabicPrompt ? "rtl" : "ltr"}>
                {arabicPrompt ? item.w.text_uthmani : item.w.translation.text}
              </h2>
              {showReading && (
                <div className="practice-reading">
                  {!arabicPrompt && <p className="practice-word arabic" lang="ar" dir="rtl">{item.w.text_uthmani}</p>}
                  <WordReading word={item.w} verseEnd={verseEnd} />
                  {(!quiz || choice) && (
                    <div className="practice-listen">
                      {item.w.audio_url && (
                        <button className="btn btn-ghost btn-sm" onClick={() => wordAudio(item.w.audio_url!)}>
                          <Volume2 size={18} /> {t("শব্দ শুনুন", "Hear the word")}
                        </button>
                      )}
                      {verseEnd && (
                        <button className="btn btn-ghost btn-sm" disabled={!recitationVerses} onClick={() => recitationVerses && play(recitationVerses, item.v.verse_number - 1, false, p.reciter)}>
                          <Volume2 size={18} /> {t("আয়াত শুনুন", "Hear the full verse")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
              <Link href={`/surah/${id}#a${item.v.verse_number}`} className="practice-ref">{t("আয়াত", "Verse")} {number(item.v.verse_key)} →</Link>

              {quiz ? (
                <>
                  <div className="practice-options" role="group" aria-label={identify ? t("শব্দ নির্বাচন করুন", "Choose a word") : t("অর্থ নির্বাচন করুন", "Choose a meaning")}>
                    {opts.map((o) => (
                      <button
                        key={o}
                        className={`practice-option ${identify ? "arabic" : ""} ${choice && o === answer ? "correct" : choice === o ? "incorrect" : ""}`}
                        disabled={!!choice}
                        onClick={() => answerQuiz(o)}
                        lang={identify ? "ar" : "bn"}
                        dir={identify ? "rtl" : "ltr"}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                  {choice && (
                    <p className={`practice-feedback ${choice === answer ? "correct" : "incorrect"}`} role="status">
                      {choice === answer ? t("✓ সঠিক উত্তর", "✓ Correct") : <>{t("সঠিক উত্তর", "Correct answer")}: <bdi lang={identify ? "ar" : "bn"}>{answer}</bdi></>}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="practice-reveal">
                    {!reveal ? (
                      <button className="btn btn-secondary practice-reveal-btn" onClick={() => show(true)}>{t("উত্তর দেখুন", "Show answer")}</button>
                    ) : !reverse && <p className="practice-meaning" lang="bn">{item.w.translation.text}</p>}
                  </div>
                  <div className="practice-actions">
                    <button className="btn btn-secondary" aria-pressed={p.learned.includes(item.key)} onClick={() => toggle("learned", item.key)}>
                      <Check size={18} /> {p.learned.includes(item.key) ? t("শেখা হয়েছে", "Learned") : t("শিখেছি", "Mark learned")}
                    </button>
                    <button className="btn btn-primary" onClick={() => { move(at + 1); show(false); }}>
                      {at === deck.length - 1 ? t("শেষ করুন", "Finish") : t("পরের শব্দ", "Next word")} <ArrowRight size={18} />
                    </button>
                  </div>
                </>
              )}

              {quiz && choice && (
                <button className="btn btn-primary practice-next" onClick={() => { move(at + 1); choose(""); show(false); }}>
                  {at === deck.length - 1 ? t("শেষ করুন", "Finish") : t("পরের শব্দ", "Next word")} <ArrowRight size={18} />
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
