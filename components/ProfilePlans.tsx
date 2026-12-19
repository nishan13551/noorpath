"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BellRing, CalendarPlus, CloudDownload, Target, Trash2 } from "lucide-react";
import { chapters, reciterOrder, reciters, surahStream } from "@/lib/content";
import { removeDownload, useDownloads } from "@/lib/offline";
import { dayKey, goalStatus } from "@/lib/progress";
import { useApp, useUI } from "./store";

function Heading({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="plan-heading">
      <span aria-hidden="true">{icon}</span>
      <h2>{children}</h2>
    </div>
  );
}

const goalChoices = [30, 60, 90, 180, 365];

export function GoalSettings() {
  const { p, set } = useApp();
  const { t, number } = useUI();
  const status = p.goal ? goalStatus(p.goal, p.studied.length) : null;
  return (
    <section className="card card-padded plan-card" id="goal" aria-labelledby="goal-title">
      <Heading icon={<Target size={18} />}><span id="goal-title">{t("খতমের লক্ষ্য", "Reading goal")}</span></Heading>
      <p className="caption">{t("কত দিনে পুরো কুরআন পড়া শেষ করতে চান? প্রতিটি আয়াতে “পড়া শেষ করুন” বা সূরার শেষে “পুরো সূরা পড়া শেষ” চাপলে অগ্রগতি বাড়বে।", "How many days to finish the whole Quran? Progress grows when you tap “Mark as read” on an ayah or “Mark whole surah as read” at the end of a surah.")}</p>
      <div className="plan-choices" role="group" aria-label={t("দিনের সংখ্যা", "Number of days")}>
        {goalChoices.map((days) => (
          <button key={days} className="btn btn-secondary btn-sm" aria-pressed={p.goal?.days === days} onClick={() => set((old) => ({ ...old, goal: { days, start: dayKey(), base: old.studied.length } }))}>
            {t(`${number(days)} দিন`, `${days} days`)}
          </button>
        ))}
      </div>
      {status && p.goal && (
        <>
          <div className="goal-bar" role="progressbar" aria-label={t("খতমের অগ্রগতি", "Goal progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={status.percent}>
            <span style={{ width: `${Math.max(status.percent, 1)}%` }} />
          </div>
          <p className="caption">
            {status.finished
              ? t("মাশাআল্লাহ! লক্ষ্য পূরণ হয়েছে।", "MashaAllah! Goal complete.")
              : t(
                  `দিন ${number(status.day)} / ${number(p.goal.days)} · ${number(status.done)} / ${number(status.target)} আয়াত · আজ ${number(status.perDay)}টি পড়ুন${status.behind ? ` · ${number(status.behind)}টি পিছিয়ে` : ""}`,
                  `Day ${status.day} of ${p.goal.days} · ${status.done} / ${status.target} ayahs · read ${status.perDay} today${status.behind ? ` · ${status.behind} behind` : ""}`,
                )}
          </p>
          <button className="btn btn-ghost btn-sm" onClick={() => set((old) => ({ ...old, goal: null }))}>{t("লক্ষ্য মুছুন", "Remove goal")}</button>
        </>
      )}
    </section>
  );
}

type PeriodicSync = { register: (tag: string, options: { minInterval: number }) => Promise<void>; unregister: (tag: string) => Promise<void> };

export function ReminderSettings() {
  const { p, set, notify, ready } = useApp();
  const { t } = useUI();
  const [time, setTime] = useState("07:00");
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    if (ready && p.reminder) setTime(p.reminder.time);
  }, [ready, p.reminder]);
  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.getRegistration().then((registration) => setPhone(!!registration && "periodicSync" in registration));
  }, []);

  const remember = (notifyOn = p.reminder?.notify ?? false) => set((old) => ({ ...old, reminder: { time, notify: notifyOn } }));

  async function togglePhone() {
    const registration = await navigator.serviceWorker.ready;
    const sync = (registration as ServiceWorkerRegistration & { periodicSync: PeriodicSync }).periodicSync;
    if (p.reminder?.notify) {
      await sync.unregister("daily-reading").catch(() => undefined);
      remember(false);
      notify(t("নোটিফিকেশন বন্ধ।", "Notifications off."));
      return;
    }
    if ((await Notification.requestPermission()) !== "granted") {
      notify(t("নোটিফিকেশনের অনুমতি দেওয়া হয়নি।", "Notifications were not allowed."));
      return;
    }
    try {
      await caches.open("noor-pages-v1").then((cache) => cache.put("/reminder-language", new Response(p.language)));
      await sync.register("daily-reading", { minInterval: 24 * 60 * 60 * 1000 });
      remember(true);
      notify(t("দিনে একবার মনে করিয়ে দেওয়া হবে।", "You will be reminded about once a day."));
    } catch {
      notify(t("এই ফোনে নোটিফিকেশন চালু করা যায়নি। হোম স্ক্রিনে অ্যাপটি যোগ করে আবার চেষ্টা করুন, অথবা ক্যালেন্ডার ব্যবহার করুন।", "Could not turn on notifications. Add the app to your home screen and try again, or use the calendar."));
    }
  }

  return (
    <section className="card card-padded plan-card" aria-labelledby="reminder-title">
      <Heading icon={<BellRing size={18} />}><span id="reminder-title">{t("প্রতিদিনের রিমাইন্ডার", "Daily reminder")}</span></Heading>
      <p className="caption">{t("ফোনের ক্যালেন্ডারে প্রতিদিন একই সময়ে একটি রিমাইন্ডার যোগ হবে। আইফোন ও অ্যান্ড্রয়েড দুটোতেই কাজ করে।", "Adds a reminder at the same time every day to your phone’s calendar. Works on iPhone and Android.")}</p>
      <div className="plan-row">
        <label htmlFor="reminder-time">{t("সময়", "Time")}</label>
        <input id="reminder-time" type="time" value={time} onChange={(event) => event.target.value && setTime(event.target.value)} />
        <a className="btn btn-primary" href={`/api/reminder?time=${encodeURIComponent(time)}&lang=${p.language}`} onClick={() => remember()}>
          <CalendarPlus size={18} /> {t("ক্যালেন্ডারে যোগ করুন", "Add to calendar")}
        </a>
      </div>
      {phone && (
        <button className="btn btn-secondary btn-sm" aria-pressed={!!p.reminder?.notify} onClick={() => void togglePhone()}>
          <BellRing size={16} /> {p.reminder?.notify ? t("ফোনের নোটিফিকেশন বন্ধ করুন", "Turn off phone notifications") : t("ফোনে নোটিফিকেশনও দিন (অ্যান্ড্রয়েড)", "Also notify on this phone (Android)")}
        </button>
      )}
    </section>
  );
}

export function OfflineSurahs() {
  const { notify } = useApp();
  const { t, number, surah } = useUI();
  const downloads = useDownloads();
  const owners = useMemo(() => {
    const map = new Map<string, { id: number; reciter: (typeof reciterOrder)[number] }>();
    for (const reciter of reciterOrder) for (const c of chapters) map.set(surahStream(c.id, reciter), { id: c.id, reciter });
    return map;
  }, []);
  const saved = Object.entries(downloads)
    .filter(([, state]) => state === "done")
    .flatMap(([url]) => (owners.has(url) ? [{ url, ...owners.get(url)! }] : []))
    .sort((a, b) => a.id - b.id);
  return (
    <section className="card card-padded plan-card" aria-labelledby="offline-title">
      <Heading icon={<CloudDownload size={18} />}><span id="offline-title">{t("অফলাইন সূরা", "Offline surahs")}</span></Heading>
      {saved.length ? (
        <ul className="offline-list">
          {saved.map(({ url, id, reciter }) => (
            <li key={url}>
              <Link href={`/surah/${id}`}>{number(id)}. {surah(id)}</Link>
              <span className="caption">{t(reciters[reciter].name, reciters[reciter].en)}</span>
              <button className="icon-btn" aria-label={t(`${surah(id)} মুছুন`, `Remove ${surah(id)}`)} onClick={async () => {
                await removeDownload(url);
                notify(t("ডাউনলোড মুছে ফেলা হয়েছে।", "Download removed."));
              }}>
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="caption">{t("এখনো কোনো সূরা ডাউনলোড করা হয়নি। যেকোনো সূরার পাতায় “অফলাইনের জন্য ডাউনলোড” চাপুন — তারপর ইন্টারনেট ছাড়াই শুনতে ও পড়তে পারবেন।", "No surahs downloaded yet. Tap “Download for offline” on any surah page to read and listen without internet.")}</p>
      )}
    </section>
  );
}
