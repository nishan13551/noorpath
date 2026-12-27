"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import {
  Ban, Bookmark, BookOpen, CalendarDays, Check, ChevronDown, Copy, ExternalLink, Moon, MoonStar, Play, Share2, Sparkles, UtensilsCrossed,
} from "lucide-react";
import { plain, type Verse } from "@/lib/content";
import { hadith } from "@/lib/hadith";
import { dayInfo, dhakaDay, dhakaNoon, shiftDay, upcoming } from "@/lib/hijri";
import { cities, dhakaTime, prayerTimes, type CityId } from "@/lib/ramadan";
import { hijriMonths, landmarks, planFor, type Fast, type HadithId, type HijriDay, type Task, type Text } from "@/lib/today";
import { interfaceLanguage } from "@/lib/ui";
import type { ShareCard, ShareLanguage } from "./SharePicture";
import { useApp, useUI, useVerse } from "./store";
import { useNow } from "./useNow";

const SharePicture = dynamic(() => import("./SharePicture"), { ssr: false });
const HADITHS_SHOWN = 4;

function englishHijri({ day, month, year }: HijriDay) {
  return `${day} ${hijriMonths[month - 1].en} ${year} AH`;
}

function hijriName(date: HijriDay, language: ShareLanguage) {
  const { number } = interfaceLanguage(language);
  return language === "en" ? englishHijri(date)
    : `${number(date.day)} ${hijriMonths[date.month - 1].bn} ${number(date.year)} হিজরি`;
}

function localizedVerseName(key: string, language: ShareLanguage) {
  const { t, number, surah } = interfaceLanguage(language);
  return `${t("সূরা", "Surah")} ${surah(Number(key.split(":")[0]))} · ${number(key)}`;
}

function useText() {
  const { t, number, surah, english, language } = useUI();
  return {
    t, number, surah, english,
    say: ({ bn, en }: Text) => t(bn, en),
    hijri: (date: HijriDay) => hijriName(date, language),
    verseName: (key: string) => localizedVerseName(key, language),
  };
}
const verseLink = (key: string) => `/surah/${key.replace(":", "#a")}`;
const meaningOf = (verse: Verse) => (verse.translations[0] ? plain(verse.translations[0].text).trim() : "");

/** The two buttons on every card: share it as a picture, or copy its words. */
function CardActions({ card, path, name, label, verseKey, disabled, children }: {
  card: (language: ShareLanguage) => ShareCard; path: string; name: string; label: string; verseKey?: string; disabled?: boolean; children?: ReactNode;
}) {
  const { notify } = useApp();
  const { t, language } = useUI();
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  async function copy() {
    const { heading, detail, arabic, translation, reference, note } = card(language);
    const source = [reference, note].filter(Boolean).join(" — ");
    const text = [heading, detail, arabic, translation, source, `${location.origin}${path}`].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      notify(t("কপি হয়েছে।", "Copied."));
    } catch {
      notify(t("কপি করা যায়নি।", "Could not copy."));
    }
  }
  return (
    <div className="today-actions">
      {children}
      <button className="icon-btn" disabled={disabled} aria-label={`${t("কপি করুন", "Copy")}: ${label}`} onClick={copy}>{copied ? <Check /> : <Copy />}</button>
      <button className="icon-btn" disabled={disabled} aria-label={`${t("ছবি হিসেবে শেয়ার করুন", "Share as a picture")}: ${label}`} onClick={() => setSharing(true)}><Share2 /></button>
      {sharing && <SharePicture card={card} verseKey={verseKey} path={path} name={name} onClose={() => setSharing(false)} />}
    </div>
  );
}

function useHadith(id: HadithId) {
  const { t, say, english } = useText();
  const item = hadith(id);
  const reference = say(item.source);
  return {
    ...item, reference, text: english ? item.en : item.bn, lang: english ? "en" : "bn",
    grade: say(item.grade), kind: item.told ? t("সাহাবির বর্ণনা", "A Companion's report") : t("নবী ﷺ বলেছেন", "The Prophet ﷺ said"),
  };
}

function HadithBody({ id }: { id: HadithId }) {
  const { t } = useUI();
  const item = useHadith(id);
  return (
    <>
      <p className="today-kind">{item.kind}</p>
      <p className="arabic" lang="ar" dir="rtl">{item.ar}</p>
      <p lang={item.lang}>{item.text}</p>
      <p className="today-ref">
        <a href={item.url} target="_blank" rel="noreferrer">{item.reference} <ExternalLink size={13} aria-hidden="true" /><span className="sr-only">{t("(নতুন ট্যাবে)", "(new tab)")}</span></a>
        <span>{item.grade}</span>
      </p>
    </>
  );
}

function HadithCard({ id }: { id: HadithId }) {
  const { say } = useText();
  const item = hadith(id);
  return (
    <article className="today-card">
      <HadithBody id={id} />
      <CardActions name={`hadith-${id}`} path="/today" label={say(item.source)}
        card={(language) => ({
          heading: item.told
            ? interfaceLanguage(language).t("সাহাবির বর্ণনা", "A Companion's report")
            : interfaceLanguage(language).t("নবী ﷺ বলেছেন", "The Prophet ﷺ said"),
          arabic: item.ar, translation: item[language], reference: item.source[language],
          note: item.grade[language], grow: true,
        })} />
    </article>
  );
}

function VerseBody({ verseKey, verse }: { verseKey: string; verse?: Verse }) {
  const { verseName } = useText();
  return (
    <>
      {verse ? (
        <>
          <p className="arabic" lang="ar" dir="rtl">{verse.text_uthmani}</p>
          <p lang="bn">{meaningOf(verse)}</p>
        </>
      ) : <div className="daily-placeholder" aria-hidden="true"><span /><span /><span /></div>}
      <p className="today-ref"><Link href={verseLink(verseKey)} prefetch={false}>{verseName(verseKey)}</Link></p>
    </>
  );
}

function VerseCard({ verseKey }: { verseKey: string }) {
  const { p, ready, play, toggle } = useApp();
  const { t, verseName } = useText();
  const { data: verse, error } = useVerse(ready ? verseKey : null, p.reciter);
  const name = verseName(verseKey);
  if (error && !verse) return null;
  return (
    <article className="today-card" aria-busy={!verse}>
      <VerseBody verseKey={verseKey} verse={verse} />
      <CardActions name={verseKey.replace(":", "-")} path={verseLink(verseKey)} label={name} verseKey={verseKey} disabled={!verse}
        card={(language) => ({ arabic: verse?.text_uthmani ?? "", translation: verse ? meaningOf(verse) : "", reference: localizedVerseName(verseKey, language), grow: true })}>
        <button className="icon-btn" disabled={!verse} aria-label={`${t("শুনুন", "Play")}: ${name}`} onClick={() => verse && play([verse], 0, false, p.reciter)}><Play /></button>
        <button className="icon-btn" disabled={!verse} aria-pressed={p.bookmarks.includes(verseKey)} aria-label={`${t("বুকমার্ক", "Bookmark")}: ${name}`} onClick={() => toggle("bookmarks", verseKey)}><Bookmark /></button>
      </CardActions>
    </article>
  );
}

/** One thing to do or avoid: tap it for the hadith or verse behind it. */
function TaskRow({ task, done, onToggle, avoid }: { task: Task; done?: boolean; onToggle?: () => void; avoid?: boolean }) {
  const { p, ready } = useApp();
  const { t, say, verseName } = useText();
  const [open, setOpen] = useState(false);
  // A task resting on a verse alone needs its words for sharing; others load it when opened.
  const { data: verse } = useVerse(ready && task.verse && (open || !task.hadith) ? task.verse : null, p.reciter);
  const title = say(task);
  const detail = task.detail && say(task.detail);
  const source = task.hadith && hadith(task.hadith);
  function card(language: ShareLanguage): ShareCard {
    const evidence = source
      ? { arabic: source.ar, translation: source[language], reference: source.source[language], note: source.grade[language] }
      : { arabic: verse?.text_uthmani ?? "", translation: verse ? meaningOf(verse) : "", reference: task.verse ? localizedVerseName(task.verse, language) : "" };
    return { heading: task[language], detail: task.detail?.[language], ...evidence, grow: true };
  }
  return (
    <li className={`today-task${done ? " done" : ""}${avoid ? " avoid" : ""}`}>
      <div className="today-task-row">
        {onToggle ? (
          <button className="today-check" role="checkbox" aria-checked={!!done} aria-label={title} disabled={!ready} onClick={onToggle}>{done && <Check aria-hidden="true" />}</button>
        ) : <span className="today-mark" aria-hidden="true">{avoid ? <Ban /> : <Moon />}</span>}
        <div className="today-task-text">
          <h3>{title}</h3>
          {detail && <p>{detail}</p>}
          <div className="today-task-links">
            {(task.hadith || task.verse) && (
              <button className="today-source" aria-expanded={open} onClick={() => setOpen(!open)}>
                {[source && say(source.source), task.verse && verseName(task.verse)].filter(Boolean).join(" · ")} <ChevronDown size={15} aria-hidden="true" />
              </button>
            )}
            {task.href && <Link href={task.href} prefetch={false} className="today-open"><BookOpen size={15} aria-hidden="true" /> {t("খুলুন", "Open")}<span className="sr-only">: {title}</span></Link>}
          </div>
        </div>
        <CardActions name={task.id} path="/today" label={title} verseKey={source ? undefined : task.verse} disabled={!task.hadith && !!task.verse && !verse} card={card} />
      </div>
      {open && (
        <div className="today-evidence">
          {task.hadith && <HadithBody id={task.hadith} />}
          {task.verse && <VerseBody verseKey={task.verse} verse={verse} />}
        </div>
      )}
    </li>
  );
}

const fastIcons: Record<Fast["kind"], Text> = {
  obligatory: { bn: "ফরজ", en: "Obligatory" }, sunnah: { bn: "সুন্নত / নফল", en: "Sunnah / voluntary" },
  forbidden: { bn: "নিষিদ্ধ", en: "Forbidden" }, avoid: { bn: "এড়িয়ে চলুন", en: "Avoid" }, open: { bn: "ঐচ্ছিক", en: "Optional" },
};

export default function Today() {
  const { p, set, ready } = useApp();
  const { t, number, say, hijri, english } = useText();
  const now = useNow(30_000);
  const [picked, setPicked] = useState<string | null>(null);
  const [allHadiths, setAllHadiths] = useState(false);
  const { city, shift } = p.ramadan;
  const locale = p.language === "bn" ? "bn-BD" : "en-GB";

  if (!now) return <div className="container today-page" aria-busy="true"><header className="page-header"><h1>{t("আজ", "Today")}</h1></header></div>;

  const today = dhakaDay(now);
  const day = picked ?? today;
  const isToday = day === today;
  const info = dayInfo(day, shift);
  const plan = planFor(info);
  const times = prayerTimes(dhakaNoon(day), city);
  const night = isToday && now >= times.maghrib;
  const date = (key: string, options: Intl.DateTimeFormatOptions) => dhakaNoon(key).toLocaleDateString(locale, { timeZone: "Asia/Dhaka", ...options });
  const longDateOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" } as const;
  const longDate = date(day, longDateOptions);
  const hadiths = allHadiths ? plan.hadiths : plan.hadiths.slice(0, HADITHS_SHOWN);

  const ticked = p.today.day === today ? p.today.done : [];
  // Al-Kahf is also ticked by the home page's Friday card.
  const isDone = (id: string) => isToday && (ticked.includes(id) || (id === "kahf" && p.kahfDone === today));
  const doneCount = plan.tasks.filter(({ id }) => isDone(id)).length;
  function toggleTask(id: string) {
    const done = isDone(id);
    set((state) => {
      const list = (state.today.day === today ? state.today.done : []).filter((item) => item !== id);
      return {
        ...state, today: { day: today, done: done ? list : [...list, id] },
        ...(id === "kahf" ? { kahfDone: done ? "" : today } : {}),
      };
    });
  }
  function show(key: string) {
    setPicked(key === today ? null : key);
    setAllHadiths(false);
    window.scrollTo({ top: 0 });
  }

  const tonight = plan.tonight.length > 0 && (
    <section aria-labelledby="today-night">
      <h2 id="today-night"><MoonStar aria-hidden="true" /> {night ? t("আজ রাতে", "Tonight") : t("সূর্যাস্তের পর", "From sunset")}</h2>
      <p className="today-lead">{t(`ইসলামি দিন শুরু হয় সূর্যাস্তে — ${hijri(info.next)}।`, `The Islamic day begins at sunset: ${hijri(info.next)}.`)}</p>
      <ul className="today-tasks">{plan.tonight.map((task) => <TaskRow key={`${day}-${task.id}`} task={task} />)}</ul>
    </section>
  );

  return (
    <div className="container today-page">
      <header className="page-header">
        <p className="kicker">
          <CalendarDays size={14} aria-hidden="true" /> {hijri(info.hijri)}
          {!english && <span className="today-hijri-en" lang="en">{englishHijri(info.hijri)}</span>}
        </p>
        <h1>{isToday ? t("আজ", "Today") : date(day, { weekday: "long" })}</h1>
        <p className="subtitle">{longDate}</p>
      </header>

      <nav className="today-week" aria-label={t("দিন বেছে নিন", "Choose a day")}>
        {Array.from({ length: 7 }, (_, offset) => shiftDay(today, offset)).map((key) => {
          const lunar = dayInfo(key, shift).hijri;
          const civil = date(key, { weekday: "long", day: "numeric", month: "long" });
          return (
            <button key={key} aria-pressed={key === day} aria-label={`${civil} · ${hijri(lunar)}`} onClick={() => show(key)}>
              <span>{key === today ? t("আজ", "Today") : date(key, { weekday: "short" })}</span>
              <strong>{date(key, { day: "numeric" })}</strong>
              <small lang="en">{lunar.day} {hijriMonths[lunar.month - 1].en}</small>
            </button>
          );
        })}
      </nav>
      {!isToday && <button className="btn btn-secondary btn-sm today-back" onClick={() => show(today)}>{t("আজকের দিনে ফিরুন", "Back to today")}</button>}

      {night && tonight}

      <section className="today-hero" aria-labelledby="today-about">
        <h2 id="today-about"><Sparkles aria-hidden="true" /> {plan.occasions.length ? t("দিনের বিশেষত্ব", "What makes this day special") : t("একটি সাধারণ দিন", "An ordinary day")}</h2>
        {plan.occasions.map((item) => (
          <article key={`${day}-${item.id}`}>
            <div><h3>{say(item)}</h3><p>{say(item.about)}</p></div>
            <CardActions name={item.id} path="/today" label={say(item)}
               card={(language) => ({
                 heading: item[language], detail: item.about[language], arabic: "", translation: "",
                 reference: item.moon ? hijriName(info.hijri, language) : dhakaNoon(day).toLocaleDateString(language === "bn" ? "bn-BD" : "en-GB", longDateOptions),
                 grow: true,
               })} />
          </article>
        ))}
        {plan.notes.map((note) => <p key={note.en}>{say(note)}</p>)}
      </section>

      <section className={`today-fast ${plan.fast.kind}`} aria-labelledby="today-fast">
        <span className="today-fast-icon" aria-hidden="true"><UtensilsCrossed /></span>
        <div>
          <p className="today-kind">{t("রোজা", "Fasting")} · {say(fastIcons[plan.fast.kind])}</p>
          <h2 id="today-fast">{say(plan.fast.title)}</h2>
          <p>{say(plan.fast.detail)}</p>
        </div>
      </section>

      <section aria-labelledby="today-do">
        <div className="today-head">
          <h2 id="today-do"><Check aria-hidden="true" /> {t("করণীয়", "To do")}</h2>
          {isToday && <p role="status">{t(`${number(doneCount)}/${number(plan.tasks.length)} সম্পন্ন`, `${doneCount} of ${plan.tasks.length} done`)}</p>}
        </div>
        {isToday && (
          <div className="goal-bar" role="progressbar" aria-label={t("আজকের অগ্রগতি", "Today's progress")} aria-valuemin={0} aria-valuemax={plan.tasks.length} aria-valuenow={doneCount}>
            <span style={{ width: `${Math.max((doneCount / plan.tasks.length) * 100, 1)}%` }} />
          </div>
        )}
        <ul className="today-tasks">
          {plan.tasks.map((task) => <TaskRow key={`${day}-${task.id}`} task={task} done={isDone(task.id)} onToggle={isToday ? () => toggleTask(task.id) : undefined} />)}
        </ul>
      </section>

      <section aria-labelledby="today-avoid">
        <h2 id="today-avoid"><Ban aria-hidden="true" /> {t("বর্জনীয়", "To avoid")}</h2>
        <ul className="today-tasks">{plan.avoid.map((task) => <TaskRow key={`${day}-${task.id}`} task={task} avoid />)}</ul>
      </section>

      <section className="today-list" aria-labelledby="today-verses">
        <h2 id="today-verses"><BookOpen aria-hidden="true" /> {t("আজকের আয়াত", "Verses for today")}</h2>
        {plan.verses.map((key) => <VerseCard key={key} verseKey={key} />)}
      </section>

      <section className="today-list" aria-labelledby="today-hadiths">
        <h2 id="today-hadiths"><MoonStar aria-hidden="true" /> {t("আজকের হাদিস", "Hadith for today")}</h2>
        {hadiths.map((id) => <HadithCard key={id} id={id} />)}
        {plan.hadiths.length > hadiths.length && (
          <button className="btn btn-secondary" onClick={() => setAllHadiths(true)}>{t(`আরও ${number(plan.hadiths.length - hadiths.length)}টি হাদিস`, `${plan.hadiths.length - hadiths.length} more hadith`)}</button>
        )}
      </section>

      {!night && tonight}

      <section aria-labelledby="today-prayers">
        <div className="today-head">
          <h2 id="today-prayers">{t("নামাজের সময়", "Prayer times")}</h2>
          <label className="today-city">
            <span className="sr-only">{t("শহর", "City")}</span>
            <select value={city} disabled={!ready} onChange={(event) => set((state) => ({ ...state, ramadan: { ...state.ramadan, city: event.target.value as CityId } }))}>
              {cities.map((option) => <option key={option.id} value={option.id}>{option[p.language]}</option>)}
            </select>
          </label>
        </div>
        <dl className="today-prayers">
          {([["ফজর", "Fajr", times.fajr], ["সূর্যোদয়", "Sunrise", times.sunrise],
            info.weekday === 5 ? ["জুমা / জোহর", "Jumu'ah / Dhuhr", times.dhuhr] : ["জোহর", "Dhuhr", times.dhuhr],
            ["আসর (হানাফি)", "Asr (Hanafi)", times.asr], ["মাগরিব", "Maghrib", times.maghrib], ["এশা", "Isha", times.isha]] as [string, string, Date][]).map(([bn, en, at]) => (
            <div key={en}><dt>{t(bn, en)}</dt><dd>{dhakaTime(at, p.language)}</dd></div>
          ))}
        </dl>
        <p className="caption">{t("ওয়াক্ত শুরুর হিসাব করা সময় (করাচি পদ্ধতি)। আজান ও জামাতের সময় স্থানীয় মসজিদ থেকে জেনে নিন।", "Calculated start times (Karachi method). Check adhan and congregation times with your local mosque.")}</p>
        <ul className="today-tasks">
          <TaskRow avoid task={{ id: "forbidden-times", bn: "সূর্যোদয়, ঠিক দুপুর ও সূর্যাস্তের মুহূর্তে নামাজ নয়", en: "No prayer at sunrise, at midday or at sunset", hadith: "prayerTimesForbidden" }} />
        </ul>
      </section>

      <section aria-labelledby="today-next">
        <h2 id="today-next"><CalendarDays aria-hidden="true" /> {t("সামনে যা আসছে", "Coming up")}</h2>
        <ul className="today-upcoming">
          {upcoming(landmarks, today, shift).map((item) => (
            <li key={item.id}>
              <button onClick={() => show(item.key)}>
                <span><strong>{say(item)}</strong><small>{date(item.key, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</small></span>
                <span>{t(`${number(item.days)} দিন`, `${item.days} ${item.days === 1 ? "day" : "days"}`)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="caption">{t("সম্ভাব্য তারিখ; চাঁদ দেখার ওপর নির্ভরশীল।", "Expected dates, subject to moon sighting.")}</p>
      </section>

      <section aria-labelledby="today-moon">
        <h2 id="today-moon"><Moon aria-hidden="true" /> {t("চাঁদ দেখা", "Moon sighting")}</h2>
        <p>{t(`আজ ${hijri(dayInfo(today, shift).hijri)} ধরা হয়েছে। চাঁদ দেখা কমিটির ঘোষণার সাথে না মিললে হিজরি তারিখ এক দিন সরিয়ে নিন; রমজানের পাতাও এটি মেনে চলে।`,
          `Today is taken as ${hijri(dayInfo(today, shift).hijri)}. If the moon-sighting committee differs, move the Hijri date by a day; the Ramadan page follows it too.`)}</p>
        <div className="ramadan-moon-actions">
          <button className="btn btn-secondary btn-sm" disabled={!ready || shift >= 2} onClick={() => set((state) => ({ ...state, ramadan: { ...state.ramadan, shift: state.ramadan.shift + 1 } }))}>{t("হিজরি তারিখ এক দিন কমান", "Hijri date one less")}</button>
          <button className="btn btn-secondary btn-sm" disabled={!ready || shift <= -1} onClick={() => set((state) => ({ ...state, ramadan: { ...state.ramadan, shift: state.ramadan.shift - 1 } }))}>{t("হিজরি তারিখ এক দিন বাড়ান", "Hijri date one more")}</button>
        </div>
      </section>

      <p className="caption today-note">
        {t("হাদিসের পাঠ প্রকাশিত সংকলন থেকে নেওয়া এবং প্রতিটির সাথে সূত্র ও মান দেওয়া আছে। এটি ফতোয়া নয়; মাজহাবভেদে কিছু মাসআলা আলাদা হতে পারে, তাই প্রশ্ন থাকলে নির্ভরযোগ্য আলেমের কাছে জেনে নিন।",
          "Hadith texts come from published collections, each with its reference and grade. This is not a fatwa: schools differ on some rulings, so ask a scholar you trust.")}
      </p>
    </div>
  );
}
