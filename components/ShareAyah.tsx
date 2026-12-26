"use client";
import { plain, type Verse } from "@/lib/content";
import SharePicture from "./SharePicture";
import { useUI } from "./store";

/** Shares an ayah, with its meaning, as a picture card. */
export default function ShareAyah({ verse, onClose }: { verse: Verse; onClose: () => void }) {
  const { t, number, surah } = useUI();
  const [id, ayah] = verse.verse_key.split(":").map(Number);
  const reference = `${t("সূরা", "Surah")} ${surah(id)} · ${number(`${id}:${ayah}`)}`;
  return (
    <SharePicture path={`/surah/${id}#a${ayah}`} name={`${id}-${ayah}`} onClose={onClose}
      alt={`${reference} — ${t("আয়াতের ছবি", "picture of the ayah")}`}
      card={{ arabic: verse.text_uthmani, translation: verse.translations[0] ? plain(verse.translations[0].text).trim() : "", reference }} />
  );
}
