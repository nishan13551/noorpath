"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { Bookmark, Flame, BookOpenCheck, Layers } from "lucide-react";
import { useApp, useUI } from "./store";
import { getDb, hasDb } from "@/lib/db";
import { dayKey, schema, withDefaults } from "@/lib/progress";
import ThemePicker from "./ThemePicker";
import ReciterSelect from "./ReciterSelect";
import { GoalSettings, OfflineSurahs, ReminderSettings } from "./ProfilePlans";
import { streak } from "@/lib/progress";

export default function Profile() {
  const { p, set, user, notify } = useApp();
  const { t, number } = useUI();
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<{ email: string }>();
  const [busy, lock] = useState(false);

  async function sync(load: boolean) {
    const pending = getDb();
    if (!pending || !user || busy) return;
    lock(true);
    try {
      const db = await pending;
      if (load) {
        const { data, error } = await db.from("user_progress").select("progress").eq("user_id", user).maybeSingle();
        if (error) throw error;
        if (!data) { notify(t("অ্যাকাউন্টে এখনও কোনো অগ্রগতি নেই।", "Your account has no saved progress yet.")); return; }
        set(withDefaults(schema.parse(data.progress)));
      } else {
        const { error } = await db.from("user_progress").upsert({ user_id: user, progress: p, updated_at: new Date().toISOString() });
        if (error) throw error;
      }
      notify(t("অগ্রগতি সিঙ্ক হয়েছে।", "Progress synced."));
    } catch { notify(t("সিঙ্ক হয়নি। স্থানীয় অগ্রগতি অক্ষত আছে।", "Could not sync. Your local progress is intact.")); }
    finally { lock(false); }
  }

  const s = streak(p.days);

  /** Saves everything to a file the listener can keep or send to another phone. */
  async function backup() {
    const name = `noorpath-backup-${dayKey()}.json`;
    const file = new File([JSON.stringify({ app: "noorpath", version: 1, progress: p }, null, 1)], name, { type: "application/json" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        return;
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
    }
    const url = URL.createObjectURL(file);
    const link = Object.assign(document.createElement("a"), { href: url, download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(t("ব্যাকআপ ফাইল ডাউনলোড হয়েছে।", "Backup file downloaded."));
  }
  async function restore(file?: File) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const progress = withDefaults(schema.parse(data?.progress ?? data));
      if (!confirm(t("এই ফাইলের অগ্রগতি দিয়ে এই ডিভাইসের অগ্রগতি বদলাবেন?", "Replace this device’s progress with the one in this file?"))) return;
      set(progress);
      notify(t("অগ্রগতি ফিরিয়ে আনা হয়েছে।", "Progress restored."));
    } catch {
      notify(t("ফাইলটি পড়া যায়নি। নূরপাঠের ব্যাকআপ ফাইল বেছে নিন।", "Could not read that file. Choose a Noorpath backup file."));
    }
  }

  return (
    <div className="container">
      <header className="page-header">
        <h1>{t("আমার প্রোফাইল", "Your profile")}</h1>
        <p className="subtitle">{t("আপনার শেখার অগ্রগতি ও পছন্দগুলো এক জায়গায়।", "Your learning progress and preferences.")}</p>
      </header>

      <div className="profile-grid">
        <section className="card card-padded">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
            <span style={{ width: "32px", height: "32px", display: "grid", placeItems: "center", background: "var(--primary-light)", color: "var(--primary)", borderRadius: "8px" }}>
              <Flame size={18} />
            </span>
            <h2>{t("শেখার অগ্রগতি", "Learning progress")}</h2>
          </div>
          <div className="stats" style={{ marginBottom: "16px" }}>
            <div className="stat"><span className="stat-value">{number(p.learned.length)}</span><span className="stat-label">{t("শেখা শব্দ", "Words learned")}</span></div>
            <div className="stat"><span className="stat-value">{number(p.studied.length)}</span><span className="stat-label">{t("পড়া আয়াত", "Verses read")}</span></div>
            <div className="stat"><span className="stat-value">{number(s)}</span><span className="stat-label">{t("ধারাবাহিকতা (দিন)", "Streak (days)")}</span></div>
          </div>
          <p className="caption">{t(`কুইজ: ${number(p.attempts)}টি উত্তরের মধ্যে ${number(p.correct)}টি সঠিক।`, `Quizzes: ${number(p.correct)} of ${number(p.attempts)} answers correct.`)}</p>
          <Link href="/saved" className="view-all"><Bookmark size={16} /> {t("সংরক্ষিত আয়াত ও শব্দ", "Saved verses and words")}</Link>
        </section>

        <section className="card card-padded">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
            <span style={{ width: "32px", height: "32px", display: "grid", placeItems: "center", background: "var(--primary-light)", color: "var(--primary)", borderRadius: "8px" }}>
              <Layers size={18} />
            </span>
            <h2>{t("পছন্দসমূহ", "Preferences")}</h2>
          </div>
          <div className="setting-row">
            <label className="setting-label" style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 500, cursor: "pointer" }}>
              <span style={{ width: "20px", height: "20px", display: "grid", placeItems: "center", background: "var(--primary-light)", color: "var(--primary)", borderRadius: "6px" }}>
                <BookOpenCheck size={14} />
              </span>
              {t("রাতের থিম", "Dark theme")}
              <input type="checkbox" checked={p.dark} onChange={(e) => set((o) => ({ ...o, dark: e.target.checked }))} style={{ width: "24px", height: "24px", accentColor: "var(--primary)" }} />
            </label>
          </div>
          <div className="setting-row setting-theme">
            <p className="setting-label" style={{ fontWeight: 500, margin: "0 0 8px" }}>{t("থিম", "Theme")}</p>
            <ThemePicker />
          </div>
          <div className="setting-row setting-reciter">
            <ReciterSelect id="profile-reciter" />
          </div>
        </section>
      </div>

      <div className="profile-grid plan-grid">
        <GoalSettings />
        <ReminderSettings />
        <OfflineSurahs />
      </div>

      <section className="card card-padded backup-card" style={{ marginTop: "16px" }} aria-labelledby="backup-title">
        <h2 id="backup-title">{t("ব্যাকআপ ও অন্য ফোনে নিন", "Back up or move to another phone")}</h2>
        <p>{t("হিফজ, প্লেলিস্ট, সংরক্ষিত আয়াত, অগ্রগতি — সব একটি ফাইলে রাখুন। নতুন ফোনে এই পাতা খুলে ফাইলটি দিয়ে ফিরিয়ে আনুন।", "Keep your hifz, playlists, saved ayahs and progress in one file. On a new phone, open this page and restore from that file.")}</p>
        <div className="backup-actions">
          <button className="btn btn-primary" onClick={backup}>{t("ব্যাকআপ ফাইল তৈরি করুন", "Save a backup file")}</button>
          <label className="btn btn-secondary">
            {t("ফাইল থেকে ফিরিয়ে আনুন", "Restore from a file")}
            <input type="file" accept="application/json,.json" className="visually-hidden" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
      </section>

      <section className="card card-padded" style={{ marginTop: "16px" }}>
        <h2>{t("অ্যাকাউন্ট ও সিঙ্ক", "Account and sync")}</h2>
        {!hasDb ? (
          <p>{t("আপনি অতিথি হিসেবে শিখছেন। এই ডিভাইসেই অগ্রগতি সংরক্ষিত থাকে।", "You are studying as a guest. Progress is saved on this device.")}</p>
        ) : user ? (
          <>
            <p style={{ marginBottom: "16px" }}>{t("অনলাইনে রাখলে এই ডিভাইসের অগ্রগতি সার্ভারে ব্যাকআপ থাকবে। ফিরিয়ে আনলে স্থানীয় অগ্রগতি আপডেট হবে।", "Back up this device’s progress online, or restore the account copy to this device.")}</p>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button className="btn btn-primary" disabled={busy} onClick={() => sync(false)}>{t("অনলাইনে রাখুন", "Back up online")}</button>
              <button className="btn btn-secondary" disabled={busy} onClick={() => sync(true)}>{t("ফিরিয়ে আনুন", "Restore progress")}</button>
              <button className="btn btn-ghost" onClick={() => void getDb()?.then((db) => db.auth.signOut())}>{t("সাইন আউট", "Sign out")}</button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit(async ({ email }) => {
            try {
              const { error } = await (await getDb())!.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/profile` } });
              notify(error ? t("লিংক পাঠানো যায়নি।", "Could not send the link.") : t("সাইন-ইন লিংকের জন্য ইমেইল দেখুন।", "Check your email for the sign-in link."));
            } catch { notify(t("সংযোগ পাওয়া যায়নি।", "Could not connect.")); }
          })} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <p className="caption">{t("ইমেইলে নিরাপদ লিংক নিন। অতিথি ও অ্যাকাউন্টের অগ্রগতি আলাদা থাকে।", "Get a sign-in link by email. Guest and account progress are kept separately.")}</p>
            <div>
              <label htmlFor="email">{t("ইমেইল", "Email")}</label>
              <input id="email" type="email" required {...register("email")} autoComplete="email" />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">{t("সাইন-ইন লিংক পাঠান", "Send sign-in link")}</button>
          </form>
        )}
      </section>
    </div>
  );
}
