"use client";
import Link from "next/link";
import { chapters, type Verse } from "@/lib/content";
import { useApp, useUI } from "./store";
import PulseHome from "./designs/PulseHome";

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
  return <PulseHome {...props} />;
}
