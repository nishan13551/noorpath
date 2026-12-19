"use client";
import { AudioLines, BookOpenText, Check, Feather, LayoutGrid, LayoutTemplate, PanelLeft, Sparkles } from "lucide-react";
import type { Progress } from "@/lib/progress";
import { useApp, useUI } from "./store";

/** Whole-site designs: each changes the layout, shapes and type, not just colour. */
export const layouts: { id: Progress["layout"]; bn: string; en: string; hint: [string, string]; Icon: typeof Feather }[] = [
  { id: "classic", bn: "ক্লাসিক", en: "Classic", hint: ["এখনকার নকশা", "The original look"], Icon: LayoutTemplate },
  { id: "mushaf", bn: "মুসহাফ", en: "Mushaf", hint: ["ছাপা কুরআনের পাতার মতো", "Like a printed Quran page"], Icon: BookOpenText },
  { id: "studio", bn: "স্টুডিও", en: "Studio", hint: ["পাশে মেনু, অ্যাপের মতো", "App style with a side menu"], Icon: PanelLeft },
  { id: "zen", bn: "জেন", en: "Zen", hint: ["নিরিবিলি, শুধু পাঠ", "Quiet and minimal"], Icon: Feather },
  { id: "pulse", bn: "পালস", en: "Pulse", hint: ["নতুন: গানের অ্যাপের মতো, নিচে প্লেয়ার", "New: music-app style, player at the bottom"], Icon: AudioLines },
  { id: "bento", bn: "বেন্টো", en: "Bento", hint: ["নতুন: টাইল, সার্চ বার, ভাসমান প্লেয়ার", "New: tiles, search bar, floating player"], Icon: LayoutGrid },
];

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
      <p className="theme-group-label">{t("ডিজাইন", "Design")}</p>
      <div className="theme-options layout-options" role="group" aria-label={t("ডিজাইন", "Design")}>
        {layouts.map(({ id, bn, en, hint, Icon }) => (
          <button key={id} className="theme-option layout-option" aria-pressed={p.layout === id} disabled={!ready} onClick={() => set((o) => ({ ...o, layout: id, layoutChosen: true }))}>
            <span className="layout-icon" aria-hidden="true"><Icon size={16} /></span>
            <span className="theme-name">
              {t(bn, en)}
              <small className="layout-hint">{t(...hint)}</small>
            </span>
            {p.layout === id && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p className="theme-group-label">{t("রং", "Colours")}</p>
      <div className="theme-options" role="group" aria-label={t("রং", "Colours")}>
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
