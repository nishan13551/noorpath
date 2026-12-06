"use client";
import Link from "next/link";
import { useState } from "react";
import { RotateCcw, ArrowRight, Volume2, Check } from "lucide-react";
import { useApp, useChapter } from "./store";
import { Loading } from "./Reader";
import { bn, title, words } from "@/lib/content";
import { bnPronounce } from "@/lib/pronounce";
import { dayKey, add } from "@/lib/progress";

export default function Learn({ target }: { target?: string }) {
  const { p, toggle, set, wordAudio } = useApp();
  const id = Number(target?.split(":")[0]) || 1;
  const { data, error, mutate } = useChapter(id);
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

  const all = data.flatMap((v) => words(v).map((w) => ({ w, v, key: `${v.verse_key}:${w.position}` })));
  const start = target ? Math.max(0, all.findIndex((x) => x.key === target)) : Number(dayKey().slice(-2)) % Math.max(1, all.length);
  const deck = [...all.slice(start), ...all.slice(0, start)]
    .filter((x, i, a) => a.findIndex((y) => y.w.text_uthmani === x.w.text_uthmani) === i)
    .slice(0, 5);

  if (!deck.length) return <div className="empty"><h3>অনুশীলনের জন্য শব্দ নেই</h3><p style={{color:"var(--text-muted)", marginBottom:"16px"}}>আল-ফাতিহা পড়ে কিছু শব্দ শিখুন।</p><Link href="/surah/1" className="btn btn-primary">আল-ফাতিহা পড়ুন</Link></div>;

  const item = deck[at];
  const identify = quiz && at % 2 === 1;
  const arabicPrompt = !identify && (quiz || !reverse);
  const showReading = arabicPrompt || (quiz ? Boolean(choice) : reveal);
  const pronunciation = item && showReading ? bnPronounce(item.w.text_uthmani) : "";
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
        <h1>শব্দ অনুশীলন</h1>
        <p className="subtitle">{title(id)} থেকে {bn(deck.length)}টি শব্দ। পড়ুন, শুনুন, অর্থ মনে করুন।</p>
      </header>

      <div className="practice-modes" role="group" aria-label="অনুশীলন মোড">
        {["ফ্ল্যাশকার্ড", "ছোট কুইজ"].map((s, i) => (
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
            <h3 style={{ marginBottom: "8px" }}>আজকের অনুশীলন শেষ!</h3>
            <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>
              {quiz ? `${bn(deck.length)}টির মধ্যে ${bn(score)}টি সঠিক উত্তর।` : "শব্দগুলো আবার দেখতে চাইলে নিচের বোতামে চাপুন।"}
            </p>
            <button className="btn btn-primary" onClick={reset}><RotateCcw size={18} /> আবার অনুশীলন</button>
          </div>
        ) : (
          <>
            <div className="practice-header">
              <span className="practice-counter">শব্দ {bn(at + 1)} / {bn(deck.length)}</span>
              {!quiz && (
                <button className="btn btn-ghost btn-sm" onClick={() => { flip(!reverse); show(false); }}>
                  <RotateCcw size={16} /> দিক বদলান
                </button>
              )}
            </div>

            <p className="practice-prompt">
              {quiz
                ? identify
                  ? "অর্থটি দেখে আয়াতের সঠিক শব্দ বাছুন"
                  : "এই শব্দের অর্থ কোনটি?"
                : reverse
                ? "আরবি শব্দটি মনে করুন"
                : "শব্দটির অর্থ মনে করুন"}
            </p>

            <div className="practice-card">
              <h2 className={`practice-word${arabicPrompt ? " arabic" : ""}`} lang={arabicPrompt ? "ar" : "bn"} dir={arabicPrompt ? "rtl" : "ltr"}>
                {arabicPrompt ? item.w.text_uthmani : item.w.translation.text}
              </h2>
              {showReading && (
                <div className="practice-reading">
                  {!arabicPrompt && <p className="practice-word arabic" lang="ar" dir="rtl">{item.w.text_uthmani}</p>}
                  {pronunciation && (
                    <p className="practice-pron"><span>বাংলা উচ্চারণ (সহায়ক)</span> <strong>{pronunciation}</strong></p>
                  )}
                  {item.w.transliteration.text && (
                    <p className="practice-spelling"><span>লাতিন বানান</span> <bdi lang="en">{item.w.transliteration.text}</bdi></p>
                  )}
                  {item.w.audio_url && (!quiz || choice) && (
                    <button className="btn btn-ghost btn-sm" onClick={() => wordAudio(item.w.audio_url!)}>
                      <Volume2 size={18} /> শব্দ শুনুন
                    </button>
                  )}
                </div>
              )}
              <Link href={`/surah/${id}#a${item.v.verse_number}`} className="practice-ref">আয়াত {bn(item.v.verse_key)} →</Link>

              {quiz ? (
                <>
                  <div className="practice-options" role="group" aria-label={identify ? "শব্দ নির্বাচন করুন" : "অর্থ নির্বাচন করুন"}>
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
                      {choice === answer ? "✓ সঠিক উত্তর" : <>সঠিক উত্তর: <bdi lang={identify ? "ar" : "bn"}>{answer}</bdi></>}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="practice-reveal">
                    {!reveal ? (
                      <button className="btn btn-secondary practice-reveal-btn" onClick={() => show(true)}>উত্তর দেখুন</button>
                    ) : !reverse && <p className="practice-meaning">{item.w.translation.text}</p>}
                  </div>
                  <div className="practice-actions">
                    <button className="btn btn-secondary" aria-pressed={p.learned.includes(item.key)} onClick={() => toggle("learned", item.key)}>
                      <Check size={18} /> {p.learned.includes(item.key) ? "শেখা হয়েছে" : "শিখেছি"}
                    </button>
                    <button className="btn btn-primary" onClick={() => { move(at + 1); show(false); }}>
                      {at === deck.length - 1 ? "শেষ করুন" : "পরের শব্দ"} <ArrowRight size={18} />
                    </button>
                  </div>
                </>
              )}

              {quiz && choice && (
                <button className="btn btn-primary practice-next" onClick={() => { move(at + 1); choose(""); show(false); }}>
                  {at === deck.length - 1 ? "শেষ করুন" : "পরের শব্দ"} <ArrowRight size={18} />
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
