"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Bookmark, Search, Trash2 } from "lucide-react";
import { plain, words } from "@/lib/content";
import { SurahCard } from "./Home";
import { useApp, useChapter, useUI } from "./store";
import { Loading } from "./Reader";
import { useSurahSearch } from "./useSurahSearch";
import { PlayNextButton } from "./Listening";

export function Browser({ meaning = false }: { meaning?: boolean }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "makkah" | "madinah" | "studied">("all");
  const { p, ready } = useApp();
  const { t, number } = useUI();
  const box = useRef<HTMLInputElement>(null);
  // The find-surah buttons link here with ?find: go straight to the search box.
  useEffect(() => {
    if (ready && new URLSearchParams(location.search).has("find")) box.current?.focus();
  }, [ready]);

  const shown = useSurahSearch(q).filter(
    (c) => filter === "all" ||
      (filter === "studied" ? p.studied.some((k) => k.startsWith(`${c.id}:`)) : c.place === filter),
  );

  return (
    <div className="container catalog">
      <header className={`page-header${meaning ? " meaning-index-intro" : ""}`}>
        <h1>{meaning ? t("কুরআনের বাংলা অর্থ", "Quran meanings in Bangla") : t("সূরা সংগ্রহ", "Surah index")}</h1>
        <p className="subtitle">{meaning
          ? t("একবারে একটি আয়াত পড়ুন। মূল আরবি পাঠের নিচে পাবেন প্রকাশিত বাংলা অনুবাদ।", "Read one ayah at a time, with a published Bengali translation beneath the original Arabic.")
          : t("সব ১১৪টি সূরা শুনুন। নাম বা নম্বর দিয়ে খুঁজুন।", "All 114 surahs are available to listen to. Search by name or number.")}</p>
        {meaning && <Link href="/meaning/1" className="btn btn-primary">{t("আল-ফাতিহা দিয়ে শুরু করুন", "Start with Al-Fatihah")} <ArrowRight size={16} /></Link>}
      </header>

      <div className="search-box" style={{ marginBottom: "16px" }}>
        <Search size={20} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-subtle)" }} />
        <input
          ref={box}
          type="search"
          disabled={!ready}
          aria-label={t("সূরা খুঁজুন", "Find a surah")}
          placeholder={t("নাম, নম্বর বা আয়াতের লাতিন উচ্চারণ…", "Name, number, or ayah pronunciation…")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ paddingLeft: "48px" }}
        />
      </div>

      {!meaning && <div className="tabs" role="group" aria-label={t("সূরা ফিল্টার", "Filter surahs")} style={{ marginBottom: "16px" }}>
        {[
          ["all", t("সকল সূরা", "All surahs")],
          ["makkah", t("মাক্কী", "Meccan")],
          ["madinah", t("মাদানী", "Medinan")],
          ["studied", t("পড়া হয়েছে", "Read")],
        ].map(([v, n]) => (
          <button
            key={v}
            aria-pressed={filter === v}
            onClick={() => setFilter(v as typeof filter)}
          >
            {n}
          </button>
        ))}
      </div>}

      <p className="catalog-count">{t(`${number(shown.length)}টি সূরা`, `${number(shown.length)} surahs`)}</p>

      {shown.length > 0 ? (
        <div className="surah-grid" role="list">
          {shown.map((c) => (
            <div key={c.id} role="listitem" className={meaning ? undefined : "surah-row"}>
              <SurahCard id={c.id} meaning={meaning} />
              {!meaning && <PlayNextButton id={c.id} className="icon-btn surah-row-next" />}
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">
          <BookOpen size={48} style={{ color: "var(--text-subtle)", marginBottom: "16px" }} />
          <h2>{t("কোনো সূরা পাওয়া যায়নি", "No surahs found")}</h2>
          <p>{meaning ? t("অন্য নাম বা নম্বর দিয়ে চেষ্টা করুন।", "Try another name or number.") : t("অন্য শব্দ দিয়ে চেষ্টা করুন বা ফিল্টার বদলান।", "Try another search or change the filter.")}</p>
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
  const { t, number, surah } = useUI();

  if (!data) return <Loading error={error} retry={() => mutate()} />;

  return (
    <section className="saved-group" aria-labelledby={`saved-${id}-title`}>
      <h2 id={`saved-${id}-title`} className="saved-group-title">{surah(id)}</h2>
      {keys.map((key) => {
        const [, a, n] = key.split(":").map(Number);
        const v = data[a - 1];
        if (!v) return null;
        const w = n ? words(v)[n - 1] : null;
        return (
          <div className="saved-row" key={key}>
            <Link href={`/surah/${id}#a${a}`} className="saved-row-content">
              <span className="saved-row-ref">{number(key)}</span>
              <div className="saved-row-arabic arabic" lang="ar" dir="rtl">{w ? w.text_uthmani : v.text_uthmani}</div>
              <p className="saved-row-translation" lang="bn">{w ? w.translation.text : plain(v.translations[0]?.text ?? "")}</p>
            </Link>
            <div className="saved-row-actions">
              {w && (
                <Link href={`/learn?word=${key}`} className="btn btn-secondary btn-sm">
                  {t("অনুশীলন", "Practice")}
                </Link>
              )}
              <button className="icon-btn" aria-label={t("সরান", "Remove")} onClick={() => toggle(field, key)}>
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
  const { t, number } = useUI();
  const [tab, setTab] = useState<"bookmarks" | "saved" | "learned">("bookmarks");
  const keys = p[tab];

  return (
    <div className="container">
      <header className="page-header">
        <h1>{t("সংরক্ষিত পাঠ", "Saved readings")}</h1>
        <p className="subtitle">{t("প্রিয় আয়াত ও শেখা শব্দে ফিরে আসুন।", "Return to your bookmarked verses and words.")}</p>
      </header>

      <div className="tabs" role="group" aria-label={t("সংগ্রহের ধরন", "Collection type")} style={{ marginBottom: "20px" }}>
        {(["bookmarks", "saved", "learned"] as const).map((field, i) => (
          <button
            key={field}
            aria-pressed={field === tab}
            onClick={() => setTab(field)}
          >
            {[t("বুকমার্ক", "Bookmarks"), t("সংরক্ষিত শব্দ", "Saved words"), t("শেখা শব্দ", "Learned words")][i]} · {number(p[field].length)}
          </button>
        ))}
      </div>

      {!keys.length ? (
        <div className="empty">
          <Bookmark size={48} style={{ color: "var(--text-subtle)", marginBottom: "16px" }} />
          <h2>{t("এখানে আপনার সংগ্রহ দেখা যাবে", "Your collection will appear here")}</h2>
          <p>{t("পড়ার সময় আয়াত বুকমার্ক করুন বা শব্দ সংরক্ষণ করুন।", "Bookmark a verse or save a word while reading.")}</p>
          <Link href="/surah/1" className="btn btn-primary">{t("আল-ফাতিহা পড়ুন", "Read Al-Fatihah")}</Link>
        </div>
      ) : (
        Array.from(new Set(keys.map((k) => +k.split(":")[0]))).map((id) => (
          <SavedGroup key={id} id={id} keys={keys.filter((k) => k.startsWith(`${id}:`))} field={tab} />
        ))
      )}
    </div>
  );
}
