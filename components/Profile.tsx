"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Flame, BookOpenCheck, Layers } from "lucide-react";
import { db, useApp } from "./store";
import { schema } from "@/lib/progress";
import { bn } from "@/lib/content";
import ReciterSelect from "./ReciterSelect";
import { streak } from "@/lib/progress";

export default function Profile() {
  const { p, set, user, notify } = useApp();
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<{ email: string }>();
  const [busy, lock] = useState(false);

  async function sync(load: boolean) {
    if (!db || !user || busy) return;
    lock(true);
    try {
      if (load) {
        const { data, error } = await db.from("user_progress").select("progress").eq("user_id", user).maybeSingle();
        if (error) throw error;
        if (!data) { notify("অ্যাকাউন্টে এখনও কোনো অগ্রগতি নেই।"); return; }
        set(schema.parse(data.progress));
      } else {
        const { error } = await db.from("user_progress").upsert({ user_id: user, progress: p, updated_at: new Date().toISOString() });
        if (error) throw error;
      }
      notify("অগ্রগতি সিঙ্ক হয়েছে।");
    } catch { notify("সিঙ্ক হয়নি। স্থানীয় অগ্রগতি অক্ষত আছে।"); }
    finally { lock(false); }
  }

  const s = streak(p.days);

  return (
    <div className="container">
      <header className="page-header">
        <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "6px", display: "block" }}>ব্যক্তিগত পরিসর</span>
        <h1>আমার প্রোফাইল</h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>আপনার শেখার অগ্রগতি ও পছন্দগুলো এক জায়গায়।</p>
      </header>

      <div className="profile-grid">
        <section className="card card-padded">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
            <span style={{ width: "32px", height: "32px", display: "grid", placeItems: "center", background: "var(--primary-light)", color: "var(--primary)", borderRadius: "8px" }}>
              <Flame size={18} />
            </span>
            <h2 style={{ fontSize: "16px", fontWeight: 600 }}>শেখার অগ্রগতি</h2>
          </div>
          <div className="stats" style={{ marginBottom: "16px" }}>
            <div className="stat"><span className="stat-value">{bn(p.learned.length)}</span><span className="stat-label">শেখা শব্দ</span></div>
            <div className="stat"><span className="stat-value">{bn(p.studied.length)}</span><span className="stat-label">পড়া আয়াত</span></div>
            <div className="stat"><span className="stat-value">{bn(s)}</span><span className="stat-label">ধারাবাহিকতা (দিন)</span></div>
          </div>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>কুইজ: {bn(p.attempts)}টি উত্তরের মধ্যে {bn(p.correct)}টি সঠিক।</p>
        </section>

        <section className="card card-padded">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
            <span style={{ width: "32px", height: "32px", display: "grid", placeItems: "center", background: "var(--primary-light)", color: "var(--primary)", borderRadius: "8px" }}>
              <Layers size={18} />
            </span>
            <h2 style={{ fontSize: "16px", fontWeight: 600 }}>পছন্দসমূহ</h2>
          </div>
          <div className="setting-row">
            <label className="setting-label" style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 500, cursor: "pointer" }}>
              <span style={{ width: "20px", height: "20px", display: "grid", placeItems: "center", background: "var(--primary-light)", color: "var(--primary)", borderRadius: "6px" }}>
                <BookOpenCheck size={14} />
              </span>
              রাতের থিম
              <input type="checkbox" checked={p.dark} onChange={(e) => set((o) => ({ ...o, dark: e.target.checked }))} style={{ width: "24px", height: "24px", accentColor: "var(--primary)" }} />
            </label>
          </div>
          <div className="setting-row setting-reciter">
            <ReciterSelect id="profile-reciter" />
          </div>
        </section>
      </div>

      <section className="card card-padded" style={{ marginTop: "16px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "12px" }}>{user ? "অ্যাকাউন্ট সিঙ্ক" : "অ্যাকাউন্ট ও সিঙ্ক"}</h2>
        {!db ? (
          <p style={{ color: "var(--text-muted)", lineHeight: 1.7 }}>আপনি অতিথি হিসেবে শিখছেন। এই ডিভাইসেই অগ্রগতি সংরক্ষিত থাকে। Supabase কনফিগার করলে সাইন-ইন চালু হবে।</p>
        ) : user ? (
          <>
            <p style={{ color: "var(--text-muted)", lineHeight: 1.7, marginBottom: "16px" }}>অনলাইনে রাখলে এই ডিভাইসের অগ্রগতি সার্ভারে ব্যাকআপ থাকবে। ফিরিয়ে আনলে স্থানীয় অগ্রগতি আপডেট হবে।</p>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button className="btn btn-primary" disabled={busy} onClick={() => sync(false)}>অনলাইনে রাখুন</button>
              <button className="btn btn-secondary" disabled={busy} onClick={() => sync(true)}>ফিরিয়ে আনুন</button>
              <button className="btn btn-ghost" onClick={() => db?.auth.signOut()}>সাইন আউট</button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit(async ({ email }) => {
            try {
              const { error } = await db!.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/profile` } });
              notify(error ? "লিংক পাঠানো যায়নি।" : "সাইন-ইন লিংকের জন্য ইমেইল দেখুন।");
            } catch { notify("সংযোগ পাওয়া যায়নি।"); }
          })} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>ইমেইলে নিরাপদ লিংক নিন। অতিথি ও অ্যাকাউন্টের অগ্রগতি আলাদা থাকে।</p>
            <div>
              <label htmlFor="email" style={{ display: "block", fontSize: "14px", fontWeight: 500, marginBottom: "6px" }}>ইমেইল</label>
              <input id="email" type="email" required {...register("email")} autoComplete="email" />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">সাইন-ইন লিংক পাঠান</button>
          </form>
        )}
      </section>
    </div>
  );
}
