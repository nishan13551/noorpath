"use client";
import { Moon, Sun } from "lucide-react";
import { useApp, useUI } from "../store";
import ThemePicker from "../ThemePicker";
import { InstallButton } from "../InstallApp";

/** Language, light/dark and colours, for the Pulse menus. */
export default function SettingsPanel() {
  const { p, set, ready } = useApp();
  const { t, english } = useUI();
  const Icon = p.dark ? Sun : Moon;
  return (
    <div className="design-settings">
      <p className="mobile-settings-title">{t("সেটিংস", "Settings")}</p>
      <InstallButton />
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
    </div>
  );
}
