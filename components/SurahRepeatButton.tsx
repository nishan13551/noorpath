"use client";
import { Repeat } from "lucide-react";
import type { Progress, SurahRepeat } from "@/lib/progress";
import { interfaceLanguage } from "@/lib/ui";

const labels: Record<SurahRepeat, [bn: string, en: string]> = {
  all: ["একের পর এক চলতে থাকবে", "Keep playing"],
  one: ["এই সূরা বারবার চলবে", "Repeat this surah"],
  off: ["এই সূরার পর থামবে", "Stop after this surah"],
};

/** Spotify-style repeat control: each press cycles keep playing → repeat one → off. */
export function SurahRepeatButton({ mode, language, className, disabled, onChange }: {
  mode: SurahRepeat;
  language: Progress["language"];
  className: string;
  disabled?: boolean;
  onChange: () => void;
}) {
  const { t, number } = interfaceLanguage(language);
  const label = t(...labels[mode]);
  return (
    <button
      type="button"
      className={`${className} surah-repeat`}
      data-mode={mode}
      disabled={disabled}
      aria-label={`${t("পুনরাবৃত্তি", "Repeat")}: ${label}`}
      title={label}
      onClick={onChange}
    >
      <Repeat size={21} aria-hidden="true" />
      {mode === "one" && <span className="repeat-badge" aria-hidden="true">{number(1)}</span>}
    </button>
  );
}
