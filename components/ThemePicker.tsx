"use client";
import { Check, Sparkles } from "lucide-react";
import type { Progress } from "@/lib/progress";
import { useApp, useUI } from "./store";

/** The colour themes, with the two colours shown in each swatch. */
export const palettes: { id: Progress["palette"]; bn: string; en: string; swatch: [string, string] }[] = [
  { id: "parchment", bn: "পার্চমেন্ট", en: "Parchment", swatch: ["#f6f0e5", "#633e33"] },
  { id: "madinah", bn: "মদিনা", en: "Madinah", swatch: ["#eff2ea", "#1c5a42"] },
  { id: "layl", bn: "রাতের আকাশ", en: "Night sky", swatch: ["#0b1028", "#f2cc6b"] },
  { id: "iznik", bn: "ইজনিক টাইল", en: "Iznik tiles", swatch: ["#edf3f4", "#0f4c81"] },
  { id: "desert", bn: "মরুর ভোর", en: "Desert dawn", swatch: ["#f7efe4", "#8f4320"] },
];

export default function ThemePicker() {
  const { p, set, ready } = useApp();
  const { t } = useUI();
  return (
    <div className="theme-picker">
      <div className="theme-options" role="group" aria-label={t("থিম", "Theme")}>
        {palettes.map(({ id, bn, en, swatch: [a, b] }) => (
          <button key={id} className="theme-option" aria-pressed={p.palette === id} disabled={!ready} onClick={() => set((o) => ({ ...o, palette: id }))}>
            <span className="theme-swatch" style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }} aria-hidden="true" />
            <span className="theme-name">{t(bn, en)}</span>
            {p.palette === id && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <button className="theme-option theme-sky" aria-pressed={p.sky} disabled={!ready} onClick={() => set((o) => ({ ...o, sky: !o.sky }))}>
        <Sparkles size={18} aria-hidden="true" />
        <span className="theme-name">{t("চলমান রাতের আকাশ (হোম)", "Moving night sky (Home)")}</span>
        <span className="theme-switch" aria-hidden="true" />
      </button>
    </div>
  );
}
