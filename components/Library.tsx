"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { BookOpen, Bookmark, Search, Trash2 } from "lucide-react";
import { bn, chapters, plain, title, words } from "@/lib/content";
import { SurahCard } from "./Home";
import { useApp, useChapter } from "./store";
import { Loading } from "./Reader";

export function Browser() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "makkah" | "madinah" | "studied">("all");
  const { p, ready } = useApp();

  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f\u064b-\u065f\s-]/g, "")
      .replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c)));

  const shown = useMemo(
    () =>
      chapters.filter(
        (c) =>
          [title(c.id), c.ar, c.en, c.bn, String(c.id)].some((x) =>
            norm(x).includes(norm(q))
          ) &&
          (filter === "all" ||
            (filter === "studied"
              ? p.studied.some((k) => k.startsWith(`${c.id}:`))
              : c.place === filter)),
      ),
    [q, filter, p.studied]
  );

  return (
    <div className="container">
      <header className="page-header">
        <h1>সূরা সংগ্রহ</h1>
        <p className="subtitle">নাম বা নম্বর দিয়ে সূরা খুঁজুন।</p>
      </header>

      <div className="search-box" style={{ marginBottom: "16px" }}>
        <Search size={20} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-subtle)" }} />
        <input
          type="search"
          disabled={!ready}
          aria-label="সূরা খুঁজুন"
          placeholder="সূরার নাম বা নম্বর লিখুন…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ paddingLeft: "48px" }}
        />
      </div>

      <div className="tabs" role="group" aria-label="সূরা ফিল্টার" style={{ marginBottom: "16px" }}>
        {[
          ["all", "সকল সূরা"],
          ["makkah", "মাক্কী"],
          ["madinah", "মাদানী"],
          ["studied", "পড়া হয়েছে"],
        ].map(([v, n]) => (
          <button
            key={v}
            aria-pressed={filter === v}
            onClick={() => setFilter(v as typeof filter)}
          >
            {n}
          </button>
        ))}
      </div>

      <p style={{ fontSize: "13px", color: "var(--text-subtle)", marginBottom: "12px" }}>{bn(shown.length)}টি সূরা</p>

      {shown.length > 0 ? (
        <div className="surah-grid" role="list">
          {shown.map((c) => (
            <div key={c.id} role="listitem">
              <SurahCard id={c.id} />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <BookOpen size={48} style={{ color: "var(--text-subtle)", marginBottom: "16px" }} />
          <h3>কোনো সূরা পাওয়া যায়নি</h3>
          <p style={{ color: "var(--text-muted)", marginBottom: "16px" }}>অন্য শব্দ দিয়ে চেষ্টা করুন বা ফিল্টার বদলান।</p>
        </div>
      )}
    </div>
  );
}

function SavedGroup({
  id,
  keys,
  field,
}: {
  id: number;
  keys: string[];
  field: "bookmarks" | "saved" | "learned";
}) {
  const { data, error, mutate } = useChapter(id);
  const { toggle } = useApp();

  if (!data) return <Loading error={error} retry={() => mutate()} />;

  return (
    <section className="saved-group" aria-labelledby={`saved-${id}-title`}>
      <h2 id={`saved-${id}-title`} className="saved-group-title">{title(id)}</h2>
      {keys.map((key) => {
        const [, a, n] = key.split(":").map(Number);
        const v = data[a - 1];
        if (!v) return null;
        const w = n ? words(v)[n - 1] : null;
        return (
          <div className="saved-row" key={key}>
            <Link href={`/surah/${id}#a${a}`} className="saved-row-content">
              <span className="saved-row-ref">{bn(key)}</span>
              <div className="saved-row-arabic arabic" lang="ar" dir="rtl">{w ? w.text_uthmani : v.text_uthmani}</div>
              <p className="saved-row-translation">{w ? w.translation.text : plain(v.translations[0].text)}</p>
            </Link>
            <div className="saved-row-actions">
              {w && (
                <Link href={`/learn?word=${key}`} className="btn btn-secondary btn-sm">
                  অনুশীলন
                </Link>
              )}
              <button className="icon-btn" aria-label="সরান" onClick={() => toggle(field, key)}>
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function Saved() {
  const { p } = useApp();
  const [tab, setTab] = useState<"bookmarks" | "saved" | "learned">("bookmarks");
  const keys = p[tab];

  return (
    <div className="container">
      <header className="page-header">
        <h1>সংরক্ষিত পাঠ</h1>
        <p className="subtitle">প্রিয় আয়াত ও শেখা শব্দে ফিরে আসুন।</p>
      </header>

      <div className="tabs" role="group" aria-label="সংগ্রহের ধরন" style={{ marginBottom: "20px" }}>
        {(["bookmarks", "saved", "learned"] as const).map((t, i) => (
          <button
            key={t}
            aria-pressed={t === tab}
            onClick={() => setTab(t)}
          >
            {["বুকমার্ক", "সংরক্ষিত শব্দ", "শেখা শব্দ"][i]} · {bn(p[t].length)}
          </button>
        ))}
      </div>

      {!keys.length ? (
        <div className="empty">
          <Bookmark size={48} style={{ color: "var(--text-subtle)", marginBottom: "16px" }} />
          <h3>এখানে আপনার সংগ্রহ দেখা যাবে</h3>
          <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>পড়ার সময় আয়াত বুকমার্ক করুন বা শব্দ সংরক্ষণ করুন।</p>
          <Link href="/surah/1" className="btn btn-primary">আল-ফাতিহা পড়ুন</Link>
        </div>
      ) : (
        Array.from(new Set(keys.map((k) => +k.split(":")[0]))).map((id) => (
          <SavedGroup key={id} id={id} keys={keys.filter((k) => k.startsWith(`${id}:`))} field={tab} />
        ))
      )}
    </div>
  );
}
