import chapters from "@/data/chapters.json";
import { z } from "zod";
import type { ReciterId } from "./progress";
export const featured = [1, 112, 113, 114, 108, 103];
export const bn = (n: number | string) =>
  String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
export const names: Record<number, string> = {
  1: "আল-ফাতিহা",
  2: "আল-বাকারা",
  3: "আলে ইমরান",
  18: "আল-কাহফ",
  36: "ইয়াসিন",
  55: "আর-রাহমান",
  67: "আল-মুলক",
  112: "আল-ইখলাস",
  113: "আল-ফালাক",
  114: "আন-নাস",
  108: "আল-কাওসার",
  103: "আল-আসর",
};
export { chapters };
export const title = (id: number) => names[id] || chapters[id - 1]?.bn;
export function matchesSurah(chapter: (typeof chapters)[number], query: string) {
  const normalize = (text: string) => text.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\s-]/g, "")
    .replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  const search = normalize(query);
  return [title(chapter.id), chapter.ar, chapter.en, chapter.bn, String(chapter.id)]
    .some((name) => normalize(name).includes(search));
}
export const audioSchema = z.object({
  url: z.string(),
  segments: z.array(z.array(z.number())).optional(),
  timing: z.object({
    start: z.number().nonnegative(),
    end: z.number().positive(),
    words: z.array(z.tuple([z.number().int().positive(), z.number().nonnegative(), z.number().positive()])),
  }).optional(),
});
export const verseSchema = z.object({
  verse_key: z.string(),
  verse_number: z.number(),
  text_uthmani: z.string(),
  preface: z.string().optional(),
  pronunciation: z.string().optional(),
  words: z.array(
    z.object({
      position: z.number(),
      char_type_name: z.string(),
      text_uthmani: z.string(),
      audio_url: z.string().nullable(),
      translation: z.object({ text: z.string() }),
      transliteration: z.object({ text: z.string().nullable() }),
    }),
  ),
  translations: z.array(z.object({ text: z.string() })),
  audio: audioSchema,
});
export type Verse = z.infer<typeof verseSchema>;
export type Word = Verse["words"][number];
export function words(v: Verse) {
  return v.words.filter((w) => w.char_type_name === "word");
}
export function verseTokens(text: string) {
  let position = 0;
  return text.split(/(\s+)/u).map((token) => ({
    text: token,
    position: /^\p{Letter}/u.test(token) ? ++position : 0,
  }));
}
export const plain = (s: string) =>
  s
    .replace(/<sup\b[^>]*>.*?<\/sup>/gs, "")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&nbsp;", " ");
export const reciterOrder: ReciterId[] = ["7", "8", "1"];
export const reciters: Record<ReciterId, { name: string; en: string; folder: string; chapterAudioId: number }> = {
  "7": { name: "মিশারি আল-আফাসি", en: "Mishary Alafasy", folder: "Alafasy_128kbps", chapterAudioId: 7 },
  "8": { name: "ইয়াসার আল-দোসসারি", en: "Yasser Al-Dossary", folder: "Yasser_Ad-Dussary_128kbps", chapterAudioId: 97 },
  "1": { name: "আবদুল বাসিত (মুজাওয়াদ)", en: "Abdul Basit (Mujawwad)", folder: "Abdul_Basit_Mujawwad_128kbps", chapterAudioId: 1 },
};
export function stream(path: string) {
  return new URL(path, "https://audio.qurancdn.com/").href;
}

// Matches the 114 chapter URLs for each reciter in Quran.com's audio catalog.
export function surahStream(id: number, reciter: ReciterId) {
  const base = "https://download.quranicaudio.com";
  const files: Record<ReciterId, string> = {
    "7": `qdc/mishari_al_afasy/murattal/${id}`,
    "8": `quran/yasser_ad-dussary//${String(id).padStart(3, "0")}`,
    "1": `qdc/abdul_baset/mujawwad/${id}`,
  };
  return `${base}/${files[reciter]}.mp3`;
}
