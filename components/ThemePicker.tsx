"use client";
import { Check, Shuffle } from "lucide-react";
import type { Progress } from "@/lib/progress";
import { useApp, useUI } from "./store";

type Palette = Progress["palette"];

/** The colour themes, with the two colours shown in each swatch. Iznik is the default. */
export const palettes: { id: Palette; bn: string; en: string; swatch: [string, string] }[] = [
  { id: "iznik", bn: "ইজনিক টাইল", en: "Iznik tiles", swatch: ["#edf3f4", "#0f4c81"] },
  { id: "rose", bn: "গোলাপ বাগান", en: "Rose garden", swatch: ["#f8eff2", "#9b2c5a"] },
  { id: "olive", bn: "জলপাই বন", en: "Olive grove", swatch: ["#f2f2e6", "#4f5d16"] },
  { id: "amethyst", bn: "নীলকান্ত", en: "Amethyst", swatch: ["#f2eff8", "#5b3a99"] },
  { id: "slate", bn: "পাথর ও তামা", en: "Slate & copper", swatch: ["#eef0f2", "#334155"] },
  { id: "saffron", bn: "জাফরান", en: "Saffron", swatch: ["#f8f2e1", "#7a5500"] },
];
const shuffled = palettes.slice(1).map(({ id }) => id);

/** Iznik, or a shuffle through the other colour themes. */
export default function ThemePicker() {
  const { p, set, ready } = useApp();
  const { t } = useUI();
  const current = palettes.find(({ id }) => id === p.palette) ?? palettes[0];
  function shuffle() {
    const choices = shuffled.filter((id) => id !== p.palette);
    const next = choices[Math.floor(Math.random() * choices.length)];
    set((o) => ({ ...o, palette: next }));
  }
  const swatch = ([a, b]: [string, string]) => (
    <span className="theme-swatch" style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }} aria-hidden="true" />
  );
  return (
    <div className="theme-picker">
      <p className="theme-group-label">{t("রং", "Colours")}</p>
      <div className="theme-options" role="group" aria-label={t("রং", "Colours")}>
        <button className="theme-option" aria-pressed={p.palette === "iznik"} disabled={!ready} onClick={() => set((o) => ({ ...o, palette: "iznik" }))}>
          {swatch(palettes[0].swatch)}
          <span className="theme-name">{t(palettes[0].bn, palettes[0].en)}</span>
          {p.palette === "iznik" && <Check size={16} aria-hidden="true" />}
        </button>
        <button className={`theme-option theme-shuffle${p.palette !== "iznik" ? " active" : ""}`} disabled={!ready} onClick={shuffle}>
          {p.palette === "iznik" ? <span className="theme-swatch theme-swatch-shuffle" aria-hidden="true"><Shuffle size={14} /></span> : swatch(current.swatch)}
          <span className="theme-name">
            {t("শাফল করুন", "Shuffle colours")}
            {p.palette !== "iznik" && <small className="theme-now">{t(`এখন: ${current.bn}`, `Now: ${current.en}`)}</small>}
          </span>
          <Shuffle size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
