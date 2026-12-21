"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Check, MoonStar, Sunrise, Sunset } from "lucide-react";
import { cities, dhakaDay, dhakaTime, fastTimes, juzStarts, margins, ramadanDay, ramadanSpan, type CityId } from "@/lib/ramadan";
import { useApp, useUI } from "./store";

const duas = [
  {
    bn: "ইফতারের পর", en: "After breaking the fast",
    ar: "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ",
    say: "যাহাবায যামাউ ওয়াবতাল্লাতিল উরূকু ওয়া ছাবাতাল আজরু ইনশাআল্লাহ",
    meaning: "পিপাসা দূর হয়েছে, শিরা-উপশিরা সিক্ত হয়েছে এবং ইনশাআল্লাহ সওয়াব নিশ্চিত হয়েছে।",
    source: "আবু দাউদ ২৩৫৭", sourceEn: "Abu Dawud 2357",
  },
  {
    bn: "ইফতারের সময়", en: "When breaking the fast",
    ar: "اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ",
    say: "আল্লাহুম্মা লাকা সুমতু ওয়া আলা রিযক্বিকা আফতারতু",
    meaning: "হে আল্লাহ, আপনার জন্যই রোজা রেখেছি এবং আপনার দেওয়া রিজিক দিয়েই ইফতার করছি।",
    source: "আবু দাউদ ২৩৫৮ (মুরসাল)", sourceEn: "Abu Dawud 2358 (mursal)",
  },
  {
    bn: "লাইলাতুল কদরে", en: "On Laylat al-Qadr",
    ar: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
    say: "আল্লাহুম্মা ইন্নাকা আফুউউন তুহিব্বুল আফওয়া ফা'ফু আন্নি",
    meaning: "হে আল্লাহ, আপনি ক্ষমাশীল, ক্ষমা করতে ভালোবাসেন; অতএব আমাকে ক্ষমা করুন।",
    source: "তিরমিজি ৩৫১৩", sourceEn: "Tirmidhi 3513",
  },
];

function useNow(every: number) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}

export default function Ramadan() {
  const { p, set, ready } = useApp();
  const { t, number, surah } = useUI();
  const now = useNow(1000);
  const { city, shift } = p.ramadan;
  const language = p.language;

  if (!now) return <div className="container ramadan-page" aria-busy="true"><header className="page-header"><h1>{t("রমজান", "Ramadan")}</h1></header></div>;

  const today = ramadanDay(now, shift);
  const span = ramadanSpan(now, shift);
  const juzRead = p.ramadan.year === span.year ? p.ramadan.juz : [];
  const times = fastTimes(now, city);
  const tomorrow = fastTimes(new Date(now.getTime() + 86_400_000), city);
  const daysLeft = Math.round((new Date(dhakaDay(span.start)).getTime() - new Date(dhakaDay(now)).getTime()) / 86_400_000);
  const startLabel = span.start.toLocaleDateString(language === "bn" ? "bn-BD" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
  const cityName = cities.find(({ id }) => id === city)?.[language] ?? "";

  // What comes next: sehri ends, iftar, or tomorrow's sehri.
  const next = now < times.sehri ? { at: times.sehri, bn: "সাহরির শেষ সময়", en: "Sehri ends" }
    : now < times.iftar ? { at: times.iftar, bn: "ইফতার", en: "Iftar" }
      : { at: tomorrow.sehri, bn: "আগামীকাল সাহরির শেষ", en: "Sehri ends tomorrow" };
  const left = Math.max(0, Math.floor((next.at.getTime() - now.getTime()) / 1000));
  const clock = `${Math.floor(left / 3600)}:${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

  const todayJuz = today ? Math.min(today.day, 30) : 1;
  function toggleJuz(juz: number) {
    set((state) => {
      const current = state.ramadan.year === span.year ? state.ramadan.juz : [];
      const juzList = current.includes(juz) ? current.filter((n) => n !== juz) : [...current, juz].sort((a, b) => a - b);
      return { ...state, ramadan: { ...state.ramadan, year: span.year, juz: juzList } };
    });
  }
  const juzLink = (juz: number) => {
    const [s, a] = juzStarts[juz - 1].split(":");
    return { href: `/surah/${s}#a${a}`, label: `${surah(+s)} ${number(s)}:${number(a)}` };
  };
  const todayLink = juzLink(todayJuz);

  return (
    <div className="container ramadan-page">
      <header className="page-header">
        <p className="kicker"><MoonStar size={14} aria-hidden="true" /> {t(`রমজান ${number(span.year)} হিজরি`, `Ramadan ${span.year} AH`)}</p>
        <h1>{t("রমজান", "Ramadan")}</h1>
        <p className="subtitle" role="status">
          {today
            ? t(`আজ রমজানের ${number(today.day)}তম দিন`, `Day ${today.day} of Ramadan`)
            : t(`রমজান শুরু হতে ${number(daysLeft)} দিন বাকি — সম্ভাব্য ${startLabel}`, `Ramadan starts in ${daysLeft} days — expected ${startLabel}`)}
        </p>
      </header>

      <section className="ramadan-times" aria-labelledby="ramadan-times-title">
        <div className="ramadan-times-head">
          <h2 id="ramadan-times-title">{t("আজ সাহরি ও ইফতার", "Sehri & iftar today")}</h2>
          <label className="ramadan-city">
            <span className="sr-only">{t("শহর", "City")}</span>
            <select value={city} disabled={!ready} onChange={(event) => set((state) => ({ ...state, ramadan: { ...state.ramadan, city: event.target.value as CityId } }))}>
              {cities.map((option) => <option key={option.id} value={option.id}>{option[language]}</option>)}
            </select>
          </label>
        </div>
        <div className="ramadan-time-grid">
          <p><Sunrise aria-hidden="true" /><span>{t("সাহরির শেষ", "Sehri ends")}</span><strong>{dhakaTime(times.sehri, language)}</strong></p>
          <p><Sunset aria-hidden="true" /><span>{t("ইফতার", "Iftar")}</span><strong>{dhakaTime(times.iftar, language)}</strong></p>
        </div>
        <p className="ramadan-countdown"><span>{t(next.bn, next.en)}</span> <strong>{t(number(clock), clock)}</strong></p>
        <p className="caption">
          {t(`${cityName}-এর জন্য হিসাব করা (করাচি পদ্ধতি)। সতর্কতার জন্য সাহরি ${number(margins.sehri)} মিনিট আগে ও ইফতার ${number(margins.iftar)} মিনিট পরে ধরা হয়েছে। স্থানীয় মসজিদের সময়ের সাথে ১–২ মিনিট পার্থক্য হতে পারে।`,
            `Calculated for ${cityName} (Karachi method), with sehri ${margins.sehri} minutes early and iftar ${margins.iftar} minutes late for safety. Your local mosque may differ by a minute or two.`)}
        </p>
      </section>

      <section className="ramadan-khatm" aria-labelledby="ramadan-khatm-title">
        <div className="ramadan-khatm-head">
          <h2 id="ramadan-khatm-title">{t("রমজানে খতম — দিনে এক পারা", "Finish the Quran — one juz a day")}</h2>
          <p><strong>{number(juzRead.length)}</strong> / {number(30)} {t("পারা", "juz")}</p>
        </div>
        <div className="goal-bar" role="progressbar" aria-label={t("খতমের অগ্রগতি", "Khatm progress")} aria-valuemin={0} aria-valuemax={30} aria-valuenow={juzRead.length}>
          <span style={{ width: `${Math.max((juzRead.length / 30) * 100, 1)}%` }} />
        </div>
        <div className="ramadan-today">
          <div>
            <p className="kicker">{today ? t("আজকের পারা", "Today’s juz") : t("প্রথম দিনের পারা", "First day’s juz")}</p>
            <h3>{t(`পারা ${number(todayJuz)}`, `Juz ${todayJuz}`)}</h3>
            <p>{t(`শুরু: ${todayLink.label}`, `Starts at ${todayLink.label}`)}</p>
          </div>
          <div className="ramadan-today-actions">
            <Link className="btn btn-primary" href={todayLink.href}><BookOpen size={17} aria-hidden="true" /> {t("পড়া শুরু করুন", "Start reading")}</Link>
            <button className="btn btn-secondary" disabled={!ready} onClick={() => toggleJuz(todayJuz)}>
              <Check size={17} aria-hidden="true" /> {juzRead.includes(todayJuz) ? t("পড়া হয়েছে · ফিরিয়ে নিন", "Read · undo") : t("পড়া হলে চিহ্ন দিন", "Mark as read")}
            </button>
          </div>
        </div>
        <ol className="ramadan-juz" aria-label={t("৩০ পারা", "30 juz")}>
          {juzStarts.map((_, index) => {
            const juz = index + 1;
            const done = juzRead.includes(juz);
            return (
              <li key={juz}>
                <button disabled={!ready} aria-pressed={done} className={today && juz === todayJuz ? "is-today" : undefined}
                  aria-label={t(`পারা ${number(juz)}`, `Juz ${juz}`)} onClick={() => toggleJuz(juz)}>
                  {number(juz)}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="ramadan-duas" aria-labelledby="ramadan-duas-title">
        <h2 id="ramadan-duas-title">{t("রমজানের দোয়া", "Ramadan duas")}</h2>
        {duas.map((dua) => (
          <article key={dua.en} className="ramadan-dua">
            <h3>{t(dua.bn, dua.en)}</h3>
            <p className="arabic" lang="ar" dir="rtl">{dua.ar}</p>
            <p className="ramadan-dua-say" lang="bn">{dua.say}</p>
            <p lang="bn">{dua.meaning}</p>
            <p className="caption">{t(dua.source, dua.sourceEn)}</p>
          </article>
        ))}
      </section>

      <section className="ramadan-moon" aria-labelledby="ramadan-moon-title">
        <h2 id="ramadan-moon-title">{t("চাঁদ দেখা", "Moon sighting")}</h2>
        <p>{t(`রমজান শুরু: ${startLabel}। চাঁদ দেখার ঘোষণার সাথে না মিললে এক দিন সরিয়ে নিন।`, `Ramadan starts ${startLabel}. If the moon-sighting announcement differs, move it by a day.`)}</p>
        <div className="ramadan-moon-actions">
          <button className="btn btn-secondary btn-sm" disabled={!ready || shift <= -1} onClick={() => set((state) => ({ ...state, ramadan: { ...state.ramadan, shift: state.ramadan.shift - 1 } }))}>{t("এক দিন আগে", "A day earlier")}</button>
          <button className="btn btn-secondary btn-sm" disabled={!ready || shift >= 2} onClick={() => set((state) => ({ ...state, ramadan: { ...state.ramadan, shift: state.ramadan.shift + 1 } }))}>{t("এক দিন পরে", "A day later")}</button>
        </div>
      </section>
    </div>
  );
}
