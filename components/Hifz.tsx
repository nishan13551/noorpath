"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Eye, Play, Repeat, RotateCcw, Undo2 } from "lucide-react";
import { chapters, plain, Verse } from "@/lib/content";
import { add, addDays, dayKey, hifzIntervals } from "@/lib/progress";
import { useApp, useChapter, useUI } from "./store";
import { Loading } from "./Reader";
import ReciterSelect from "./ReciterSelect";

type Cover = "show" | "first" | "hide";
const byPosition = (a: string, b: string) => {
  const [as, aa] = a.split(":").map(Number);
  const [bs, ba] = b.split(":").map(Number);
  return as - bs || aa - ba;
};

/** Arabic text with everything but (optionally) the first word blurred until revealed. */
function CoveredText({ verse, cover, revealed, onReveal, label }: { verse: Verse; cover: Cover; revealed: boolean; onReveal: () => void; label: string }) {
  if (cover === "show" || revealed) {
    return <p className="arabic hifz-text" lang="ar" dir="rtl">{verse.text_uthmani}</p>;
  }
  const [first, ...rest] = verse.text_uthmani.split(/\s+/u);
  return (
    <button type="button" className="hifz-cover" onClick={onReveal} aria-label={label}>
      <span className="arabic hifz-text" lang="ar" dir="rtl" aria-hidden="true">
        {cover === "first" && <>{first} </>}
        <span className="hifz-mask">{cover === "first" ? rest.join(" ") : verse.text_uthmani}</span>
      </span>
      <span className="hifz-reveal-hint"><Eye size={16} aria-hidden="true" /> {label}</span>
    </button>
  );
}

function Review({ due, cover, done }: { due: string[]; cover: Cover; done: () => void }) {
  const { p, set, play, ready } = useApp();
  const { t, number, surah } = useUI();
  const key = due[0];
  const [id, ayah] = key ? key.split(":").map(Number) : [0, 0];
  const { data, error, mutate } = useChapter(key ? id : null, p.reciter);
  const [revealed, setRevealed] = useState("");

  if (!key) {
    const upcoming = Object.values(p.hifz).map(({ due }) => due).sort()[0];
    return (
      <div className="empty hifz-done">
        <Check size={40} aria-hidden="true" />
        <h2>{t("আজকের রিভিউ শেষ", "All caught up")}</h2>
        <p>{upcoming ? t(`পরের রিভিউ: ${number(upcoming)}`, `Next review: ${upcoming}`) : t("মুখস্থ করা আয়াত এখানে রিভিউর জন্য আসবে।", "Ayahs you memorise will come back here for review.")}</p>
        <button className="btn btn-primary" onClick={done}>{t("সূরায় ফিরে যান", "Back to the surah")}</button>
      </div>
    );
  }
  if (!data) return <Loading error={error} retry={() => mutate()} />;
  const index = data.findIndex((v) => v.verse_number === ayah);
  const verse = data[index];
  if (!verse) return null;
  const shown = revealed === key;

  function grade(remembered: boolean) {
    const today = dayKey();
    set((old) => {
      const box = remembered ? Math.min((old.hifz[key]?.box ?? 0) + 1, hifzIntervals.length - 1) : 1;
      return { ...old, days: add(old.days, today), hifz: { ...old.hifz, [key]: { box, due: addDays(today, hifzIntervals[box]) } } };
    });
    setRevealed("");
  }

  return (
    <article className="hifz-card hifz-review" aria-labelledby="review-title">
      <header className="hifz-card-header">
        <h2 id="review-title">{t("সূরা", "Surah")} {surah(id)} · {t("আয়াত", "Ayah")} {number(ayah)}</h2>
        <span className="hifz-count">{t(`বাকি ${number(due.length)}টি`, `${due.length} left`)}</span>
      </header>
      <p className="hifz-prompt">{t("মনে মনে বা জোরে পড়ুন, তারপর মিলিয়ে দেখুন।", "Recite it from memory, then check.")}</p>
      <CoveredText verse={verse} cover={cover === "show" ? "first" : cover} revealed={shown} onReveal={() => setRevealed(key)} label={t("আয়াত দেখুন", "Show the ayah")} />
      {shown && verse.translations[0] && <p className="translation" lang="bn">{plain(verse.translations[0].text)}</p>}
      <div className="hifz-actions">
        <button className="btn btn-secondary" disabled={!ready} onClick={() => play(data, index, false, p.reciter)}>
          <Play size={17} /> {t("শুনুন", "Listen")}
        </button>
        {shown ? (
          <>
            <button className="btn btn-ghost" onClick={() => grade(false)}><RotateCcw size={17} /> {t("আবার অনুশীলন", "Needs practice")}</button>
            <button className="btn btn-primary" onClick={() => grade(true)}><Check size={17} /> {t("মনে ছিল", "I remembered")}</button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={() => setRevealed(key)}><Eye size={17} /> {t("মিলিয়ে দেখুন", "Check")}</button>
        )}
      </div>
    </article>
  );
}

export default function Hifz() {
  const { p, set, play, ready } = useApp();
  const { t, number, surah } = useUI();
  const id = p.hifzSurah;
  const { data, error, mutate } = useChapter(ready ? id : null, p.reciter, true);
  const [cover, setCover] = useState<Cover>("first");
  const [revealed, setRevealed] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const today = dayKey();
  const due = Object.keys(p.hifz).filter((key) => p.hifz[key].due <= today).sort(byPosition);
  const total = Object.keys(p.hifz).length;
  const known = Object.keys(p.hifz).filter((key) => key.startsWith(`${id}:`)).length;
  const count = chapters[id - 1].count;

  function memorise(key: string) {
    set((old) => ({ ...old, days: add(old.days, today), hifz: { ...old.hifz, [key]: { box: 1, due: addDays(today, hifzIntervals[1]) } } }));
  }
  function forget(key: string) {
    set((old) => {
      const hifz = { ...old.hifz };
      delete hifz[key];
      return { ...old, hifz };
    });
  }
  const covers: [Cover, string, string][] = [
    ["show", "সব দেখুন", "Show text"],
    ["first", "প্রথম শব্দ", "First word"],
    ["hide", "লুকান", "Hide text"],
  ];

  return (
    <div className="container hifz-page">
      <header className="page-header">
        <h1>{t("হিফজ", "Hifz")}</h1>
        <p className="subtitle">{t("আয়াত লুকিয়ে নিজেকে যাচাই করুন, বারবার শুনুন, আর সময়মতো রিভিউ করুন।", "Hide the text, test yourself, listen on repeat and review on time.")}</p>
      </header>

      <section className="hifz-summary" aria-label={t("হিফজের অগ্রগতি", "Hifz progress")}>
        <div>
          <strong>{number(total)}</strong>
          <span>{t("আয়াত মুখস্থ", "ayahs memorised")}</span>
        </div>
        <div>
          <strong>{number(due.length)}</strong>
          <span>{t("আজ রিভিউ বাকি", "due for review today")}</span>
        </div>
        <button className="btn btn-primary" aria-pressed={reviewing} disabled={!ready} onClick={() => setReviewing(!reviewing)}>
          {reviewing ? <><Undo2 size={17} /> {t("সূরায় ফিরুন", "Back to the surah")}</> : <><RotateCcw size={17} /> {t("রিভিউ শুরু করুন", "Start review")}</>}
        </button>
      </section>

      <div className="hifz-controls">
        {!reviewing && (
          <div className="reciter-select">
            <label htmlFor="hifz-surah">{t("সূরা", "Surah")}</label>
            <select id="hifz-surah" value={id} disabled={!ready} onChange={(event) => {
              const next = Number(event.target.value);
              setRevealed([]);
              set((old) => ({ ...old, hifzSurah: next }));
            }}>
              {chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{number(chapter.id)}. {surah(chapter.id)}</option>)}
            </select>
          </div>
        )}
        <ReciterSelect id="hifz-reciter" />
        <div className="hifz-cover-switch" role="group" aria-label={t("আয়াতের লেখা", "Ayah text")}>
          {covers.map(([value, bn, en]) => (
            <button key={value} className="btn btn-ghost btn-sm" aria-pressed={cover === value} onClick={() => { setCover(value); setRevealed([]); }}>
              {cover === value && <Check size={15} />} {t(bn, en)}
            </button>
          ))}
        </div>
        <button className="btn btn-ghost btn-sm" aria-pressed={p.repeat} disabled={!ready} onClick={() => set((old) => ({ ...old, repeat: !old.repeat }))}>
          <Repeat size={15} /> {t("প্রতিটি আয়াত রিপিট", "Repeat each ayah")}
        </button>
      </div>

      {reviewing ? (
        <Review due={due} cover={cover} done={() => setReviewing(false)} />
      ) : (
        <>
          <div className="hifz-progress">
            <span>{surah(id)} · {t(`${number(known)} / ${number(count)} আয়াত মুখস্থ`, `${known} of ${count} ayahs memorised`)}</span>
            <progress max={count} value={known} aria-label={t("এই সূরার মুখস্থ অগ্রগতি", "Memorised in this surah")} />
          </div>
          {!data ? (
            <Loading error={error} retry={() => mutate()} />
          ) : (
            <div className="hifz-list">
              {data.map((verse, index) => {
                const key = verse.verse_key;
                const entry = p.hifz[key];
                const shown = revealed.includes(key);
                const days = entry ? Math.round((Date.parse(entry.due) - Date.parse(today)) / 86400000) : 0;
                return (
                  <article key={key} className={`hifz-card ${entry ? "memorised" : ""}`} aria-labelledby={`hifz-${key}`}>
                    <header className="hifz-card-header">
                      <h2 id={`hifz-${key}`} className="ayah-number">{t("আয়াত", "Ayah")} {number(verse.verse_number)}</h2>
                      <button className="icon-btn" disabled={!ready} aria-label={t(`আয়াত ${number(verse.verse_number)} শুনুন`, `Play ayah ${verse.verse_number}`)} onClick={() => play(data, index, false, p.reciter)}>
                        <Play size={18} />
                      </button>
                    </header>
                    <CoveredText verse={verse} cover={cover} revealed={shown} onReveal={() => setRevealed((old) => [...old, key])}
                      label={t(`আয়াত ${number(verse.verse_number)} দেখুন`, `Show ayah ${verse.verse_number}`)} />
                    {(cover === "show" || shown) && verse.translations[0] && <p className="translation" lang="bn">{plain(verse.translations[0].text)}</p>}
                    <div className="hifz-actions">
                      {entry ? (
                        <>
                          <span className="hifz-status"><Check size={16} aria-hidden="true" /> {t("মুখস্থ", "Memorised")} · {days <= 0 ? t("আজ রিভিউ", "review today") : t(`${number(days)} দিন পর রিভিউ`, `review in ${days} day${days === 1 ? "" : "s"}`)}</span>
                          <button className="btn btn-ghost btn-sm" onClick={() => forget(key)}>{t("তালিকা থেকে সরান", "Unmark")}</button>
                        </>
                      ) : (
                        <button className="btn btn-secondary btn-sm" onClick={() => memorise(key)}><Check size={16} /> {t("মুখস্থ হয়েছে", "I’ve memorised this")}</button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <p className="hifz-note">
            {t("রিভিউর ব্যবধান: ১, ৩, ৭, ১৪, ৩০ ও ৬০ দিন। মনে না থাকলে আবার ১ দিন থেকে শুরু হয়। অগ্রগতি এই ব্রাউজারে সংরক্ষিত থাকে।", "Reviews come back after 1, 3, 7, 14, 30 and 60 days; a miss starts again at 1 day. Progress is saved in this browser.")}{" "}
            <Link href={`/surah/${id}`} className="link">{t("পুরো সূরা পড়ুন", "Read the whole surah")}</Link>
          </p>
        </>
      )}
    </div>
  );
}
