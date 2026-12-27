"use client";
import { plain, type Verse } from "@/lib/content";
import { interfaceLanguage } from "@/lib/ui";
import SharePicture from "./SharePicture";

/** Shares an ayah, with its meaning, as a picture card. */
export default function ShareAyah({ verse, onClose }: { verse: Verse; onClose: () => void }) {
  const [id, ayah] = verse.verse_key.split(":").map(Number);
  return (
    <SharePicture path={`/surah/${id}#a${ayah}`} name={`${id}-${ayah}`} verseKey={verse.verse_key} onClose={onClose}
      card={(language) => {
        const { t, surah, number } = interfaceLanguage(language);
        return {
          arabic: verse.text_uthmani,
          translation: verse.translations[0] ? plain(verse.translations[0].text).trim() : "",
          reference: `${t("সূরা", "Surah")} ${surah(id)} · ${number(verse.verse_key)}`,
        };
      }} />
  );
}
