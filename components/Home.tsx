"use client";
import { KahfCard, Playlists } from "./Listening";
import Link from "next/link";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Bookmark, Play, Share2 } from "lucide-react";
import { chapters, featured, plain, type Verse } from "@/lib/content";
import { dailyAyahs } from "@/lib/daily";
import { dailyPick, dayKey, goalStatus } from "@/lib/progress";
import { useApp, useUI, useVerse } from "./store";
import HomePlayer from "./HomePlayer";
import NowReciting from "./NowReciting";
import { useLayout } from "./useLayout";

import PulseHome from "./designs/PulseHome";
const BentoHome = dynamic(() => import("./designs/BentoHome"));

const ShareAyah = dynamic(() => import("./ShareAyah"), { ssr: false });

export function SurahCard({ id, meaning = false }: { id: number; meaning?: boolean }) {
  const c = chapters[id - 1];
  const { p } = useApp();
  const { t, number, surah } = useUI();
  const n = p.studied.filter((k) => +k.split(":")[0] === id).length;
  return (
    <Link href={`/${meaning ? "meaning" : "surah"}/${id}`} className="surah-card" prefetch={false}>
      <span className="surah-number">{number(id)}</span>
      <div className="surah-info">
        <span className="surah-name-bn">{surah(id)}</span>
        <p className="surah-meta">
          {c.place === "makkah" ? t("মাক্কী", "Meccan") : t("মাদানী", "Medinan")} · {number(c.count)} {t("আয়াত", "verses")}
          {!meaning && n > 0 && ` · ${number(n)} ${t("পড়া", "read")}`}
        </p>
      </div>
      <span className="surah-name-ar arabic" lang="ar" dir="rtl">{c.ar}</span>
    </Link>
  );
}

export default function Home(props: { demo: boolean; daily?: Verse }) {
  const layout = useLayout();
  if (layout === "pulse") return <PulseHome {...props} />;
  if (layout === "bento") return <BentoHome {...props} />;
  return <ClassicHome {...props} />;
}

function ClassicHome({ demo, daily }: { demo: boolean; daily?: Verse }) {
  const { p, ready, play, toggle } = useApp();
  const { t, number, surah } = useUI();
  // The page arrives with Bangladesh's verse of the day; a phone whose own date
  // differs (another time zone) switches to its local day's verse.
  const [dailyKey, setDailyKey] = useState<string | null>(daily?.verse_key ?? null);
  const [sharing, setSharing] = useState(false);
  useEffect(() => setDailyKey(dailyPick(dailyAyahs)), []);
  const { data, error: dailyError } = useVerse(ready ? dailyKey : null, p.reciter);
  const prebuilt = daily && daily.verse_key === dailyKey ? daily : undefined;
  const v = data ?? prebuilt;
  // The prebuilt verse carries Alafasy's audio; other reciters wait for theirs.
  const playable = data ?? (p.reciter === "7" ? prebuilt : undefined);
  const [dailySurah] = (dailyKey ?? "1:1").split(":").map(Number);

  const id = +p.last.split(":")[0];
  const num = +p.last.split(":")[1];
  const studied = p.studied.filter((k) => k.startsWith(`${id}:`)).length;
  const count = chapters[id - 1]?.count || 7;
  const progressPct = count > 0 ? Math.round((studied / count) * 100) : 0;
  const hifzCount = Object.keys(p.hifz).length;
  const today = dayKey();
  const hifzDue = Object.values(p.hifz).filter(({ due }) => due <= today).length;
  const goal = p.goal ? goalStatus(p.goal, p.studied.length, today) : null;

  return (
    <div className="container home-page">
      <HomePlayer />
      <NowReciting />
      <KahfCard />

      <section className="home-study" aria-label={t("পাঠ ও অনুশীলন", "Reading and practice")}>
        {!(dailyError && !v) && (
          <figure className="daily-excerpt" aria-busy={!v}>
            <figcaption>
              <span>{t("আজকের আয়াত", "Verse of the day")}</span>
              <div>
                <button className="icon-btn" aria-label={t("আজকের আয়াত শুনুন", "Play today’s verse")} disabled={!ready || !playable} onClick={() => playable && play([playable], 0, false, p.reciter)}>
                  <Play size={18} />
                </button>
                <button className="icon-btn" aria-label={t("ছবি হিসেবে শেয়ার করুন", "Share as a picture")} disabled={!v} onClick={() => setSharing(true)}>
                  <Share2 size={18} />
                </button>
                <button className="icon-btn" disabled={!v} aria-label={v && p.bookmarks.includes(v.verse_key) ? t("বুকমার্ক সরান", "Remove bookmark") : t("বুকমার্ক করুন", "Bookmark verse")} aria-pressed={!!v && p.bookmarks.includes(v.verse_key)} onClick={() => v && toggle("bookmarks", v.verse_key)}>
                  <Bookmark size={18} />
                </button>
              </div>
            </figcaption>
            {v ? (
              <>
                <p className="daily-verse arabic" lang="ar" dir="rtl">{v.text_uthmani}</p>
                {v.translations[0] && <p className="daily-translation" lang="bn">{plain(v.translations[0].text)}</p>}
                <Link className="daily-ref" href={`/surah/${dailySurah}#a${v.verse_number}`}>
                  {surah(dailySurah)} · {number(v.verse_key)} · {demo ? t("মুহিউদ্দীন খান", "Muhiuddin Khan") : t("তাইসিরুল কুরআন", "Taisirul Quran")}
                </Link>
              </>
            ) : (
              <div className="daily-placeholder" aria-hidden="true"><span /><span /><span /></div>
            )}
          </figure>
        )}
        {sharing && v && <ShareAyah verse={v} onClose={() => setSharing(false)} />}
        <div className="home-goal">
          <div className="home-goal-text">
            <h2>{t("খতমের লক্ষ্য", "Reading goal")}</h2>
            {!goal ? (
              <p>{t("নির্দিষ্ট দিনে পুরো কুরআন পড়া শেষ করার লক্ষ্য ঠিক করুন।", "Set a goal to finish the whole Quran in a set number of days.")}</p>
            ) : goal.finished ? (
              <p>{t("মাশাআল্লাহ! লক্ষ্য পূরণ হয়েছে।", "MashaAllah! Goal complete.")}</p>
            ) : (
              <p>
                {t(`দিন ${number(goal.day)} / ${number(p.goal!.days)} · আজ ${number(goal.perDay)}টি আয়াত পড়ুন`, `Day ${goal.day} of ${p.goal!.days} · read ${goal.perDay} ayahs today`)}
                {goal.behind > 0 && <> · <strong>{t(`${number(goal.behind)}টি পিছিয়ে`, `${goal.behind} behind`)}</strong></>}
              </p>
            )}
          </div>
          {goal && (
            <div className="goal-bar" role="progressbar" aria-label={t("খতমের অগ্রগতি", "Goal progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goal.percent}>
              <span style={{ width: `${Math.max(goal.percent, 1)}%` }} />
            </div>
          )}
          {goal && (
            <p className="goal-count">{number(goal.done)} / {number(goal.target)} {t("আয়াত", "ayahs")} · {number(goal.percent)}%</p>
          )}
          <Link href={goal ? `/surah/${id}#a${num}` : "/profile#goal"} className="view-all">
            {goal ? t("পড়া চালিয়ে যান", "Keep reading") : t("লক্ষ্য ঠিক করুন", "Set a goal")} <ArrowRight size={15} />
          </Link>
        </div>
        <div className="home-continue">
        <div>
          <h2>{t("শেষ পাঠ", "Last read")}</h2>
          <p>{surah(id)} · {t("আয়াত", "Verse")} {number(num)} · {number(progressPct)}% {t("পড়া হয়েছে", "read")}</p>
          <Link href={`/surah/${id}#a${num}`} className="view-all">{t("পাঠে ফিরুন", "Continue reading")} <ArrowRight size={15} /></Link>
        </div>
        <div>
          <h2>{t("শব্দ অনুশীলন", "Word practice")}</h2>
          <p>{t(`${number(p.learned.length)}টি শব্দ শিখেছেন।`, `Words learned: ${number(p.learned.length)}`)}</p>
          <Link href="/learn" className="view-all">{t("অনুশীলনে যান", "Start practicing")} <ArrowRight size={15} /></Link>
        </div>
        <div>
          <h2>{t("হিফজ", "Hifz")}</h2>
          <p>{hifzCount ? t(`${number(hifzCount)}টি আয়াত মুখস্থ · আজ ${number(hifzDue)}টি রিভিউ`, `${hifzCount} ayahs memorised · ${hifzDue} due today`) : t("আয়াত লুকিয়ে মুখস্থ করুন, সময়মতো রিভিউ পান।", "Memorise ayah by ayah, with reviews on time.")}</p>
          <Link href="/hifz" className="view-all">{hifzDue ? t("রিভিউ করুন", "Review now") : t("হিফজ শুরু করুন", "Start memorising")} <ArrowRight size={15} /></Link>
        </div>
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2>{t("শুরু করার মতো সূরা", "Surahs to start with")}</h2>
          <Link href="/quran" className="view-all">{t("সকল সূরা", "All surahs")} →</Link>
        </div>
        <div className="surah-grid">
          {featured.map((id) => (
            <SurahCard key={id} id={id} />
          ))}
        </div>
      </section>

      <Playlists />
    </div>
  );
}
