"use client";
import { Check, Moon, Pin, Shuffle, Square, Sun } from "lucide-react";
import { artThemes } from "./artThemes";
import Credits from "./Credits";
import { useApp, useUI } from "../store";
import ThemePicker from "../ThemePicker";
import { InstallButton } from "../InstallApp";
import { DesktopWidgetButton } from "../DesktopWidget";

/** Language, light/dark and colours, for the Pulse menus. */
export default function SettingsPanel() {
  const { p, set, ready } = useApp();
  const { t, english } = useUI();
  const Icon = p.dark ? Sun : Moon;
  return (
    <div className="design-settings">
      <p className="mobile-settings-title">{t("সেটিংস", "Settings")}</p>
      <InstallButton />
      <DesktopWidgetButton />
      <div className="design-settings-row">
        <div className="language-switch" role="group" aria-label={t("ইন্টারফেসের ভাষা", "Interface language")}>
          <button lang="bn" aria-pressed={!english} disabled={!ready} onClick={() => set((o) => ({ ...o, language: "bn" }))}>বাংলা</button>
          <button lang="en" aria-pressed={english} disabled={!ready} onClick={() => set((o) => ({ ...o, language: "en" }))}>English</button>
        </div>
        <button className="btn btn-secondary btn-sm" disabled={!ready} onClick={() => set((o) => ({ ...o, dark: !o.dark }))}>
          <Icon size={16} aria-hidden="true" /> {p.dark ? t("লাইট মোড", "Light mode") : t("ডার্ক মোড", "Dark mode")}
        </button>
      </div>
      <ThemePicker />
      <ArtPicker />
      <Credits />
    </div>
  );
}

/** The home player's moving background: shuffle every 30 minutes, keep one, or plain. */
function ArtPicker() {
  const { p, set, ready } = useApp();
  const { t } = useUI();
  const now = artThemes.find(({ id }) => id === p.art.theme);
  const options = [
    { mode: "shuffle", Icon: Shuffle, label: t("শাফল", "Shuffle"), sub: t("প্রতি ৩০ মিনিটে নতুন", "A new one every 30 minutes") },
    { mode: "keep", Icon: Pin, label: t("একটিই রাখুন", "Keep one"), sub: now ? t(`এখন: ${now.bn}`, `Now: ${now.en}`) : "" },
    { mode: "plain", Icon: Square, label: t("সাধারণ", "Plain"), sub: t("নড়াচড়া ছাড়া", "No motion") },
  ] as const;
  return (
    <div className="theme-picker">
      <p className="theme-group-label">{t("প্লেয়ারের পটভূমি", "Player background")}</p>
      <div className="theme-options" role="group" aria-label={t("প্লেয়ারের পটভূমি", "Player background")}>
        {options.map(({ mode, Icon, label, sub }) => (
          <button key={mode} className="theme-option" aria-pressed={p.art.mode === mode} disabled={!ready}
            onClick={() => set((o) => ({ ...o, art: { ...o.art, mode, at: mode === "shuffle" ? Date.now() : o.art.at } }))}>
            <span className="theme-swatch theme-swatch-shuffle" aria-hidden="true"><Icon size={14} /></span>
            <span className="theme-name">{label}{sub && <small className="theme-now">{sub}</small>}</span>
            {p.art.mode === mode && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}
