import { bn, chapters, title } from "./content";
import type { Progress } from "./progress";

export function interfaceLanguage(language: Progress["language"]) {
  const english = language === "en";
  return {
    language,
    english,
    t: (bengali: string, englishText: string) => english ? englishText : bengali,
    number: (value: string | number) => english ? String(value) : bn(value),
    surah: (id: number) => english ? chapters[id - 1]?.en : title(id),
  };
}
