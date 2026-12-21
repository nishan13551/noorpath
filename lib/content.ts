import chapters from "@/data/chapters.json";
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
export type { Verse, Word } from "./verse-schema";
import type { Verse } from "./verse-schema";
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
export const reciterOrder: ReciterId[] = ["7", "3", "10", "8", "6", "9", "2", "1", "4", "5", "12", "168"];
/** chapterAudioId is Quran.com's recitation (with ayah timings); qdc is its full-surah file on QuranicAudio. */
export const reciters: Record<ReciterId, { name: string; en: string; folder: string; chapterAudioId: number; qdc: string }> = {
  "7": { name: "মিশারি আল-আফাসি", en: "Mishary Alafasy", folder: "Alafasy_128kbps", chapterAudioId: 7, qdc: "qdc/mishari_al_afasy/murattal/{n}" },
  "3": { name: "আবদুর রহমান আস-সুদাইস", en: "Abdur-Rahman As-Sudais", folder: "Abdurrahmaan_As-Sudais_192kbps", chapterAudioId: 3, qdc: "qdc/abdurrahmaan_as_sudais/murattal/{n}" },
  "10": { name: "সাউদ আশ-শুরাইম", en: "Saud Ash-Shuraim", folder: "Saood_ash-Shuraym_128kbps", chapterAudioId: 10, qdc: "qdc/saud_ash-shuraym/murattal/{nnn}" },
  "8": { name: "ইয়াসার আল-দোসসারি", en: "Yasser Al-Dossary", folder: "Yasser_Ad-Dussary_128kbps", chapterAudioId: 97, qdc: "quran/yasser_ad-dussary//{nnn}" },
  "6": { name: "মাহমুদ খলিল আল-হুসারি", en: "Mahmoud Khalil Al-Husary", folder: "Husary_128kbps", chapterAudioId: 6, qdc: "qdc/khalil_al_husary/murattal/{n}" },
  "9": { name: "মুহাম্মদ সিদ্দিক আল-মিনশাবি", en: "Muhammad Siddiq Al-Minshawi", folder: "Minshawy_Murattal_128kbps", chapterAudioId: 9, qdc: "qdc/siddiq_minshawi/murattal/{n}" },
  "2": { name: "আবদুল বাসিত (মুরাত্তাল)", en: "Abdul Basit (Murattal)", folder: "Abdul_Basit_Murattal_192kbps", chapterAudioId: 2, qdc: "qdc/abdul_baset/murattal/{n}" },
  "1": { name: "আবদুল বাসিত (মুজাওয়াদ)", en: "Abdul Basit (Mujawwad)", folder: "Abdul_Basit_Mujawwad_128kbps", chapterAudioId: 1, qdc: "qdc/abdul_baset/mujawwad/{n}" },
  "4": { name: "আবু বকর আশ-শাতরি", en: "Abu Bakr Ash-Shatri", folder: "Abu_Bakr_Ash-Shaatree_128kbps", chapterAudioId: 4, qdc: "qdc/abu_bakr_shatri/murattal/{n}" },
  "5": { name: "হানি আর-রিফাই", en: "Hani Ar-Rifai", folder: "Hani_Rifai_192kbps", chapterAudioId: 5, qdc: "qdc/hani_ar_rifai/murattal/{n}" },
  "12": { name: "আল-হুসারি (শিক্ষণ, ধীরে)", en: "Al-Husary (teaching, slow)", folder: "Husary_Muallim_128kbps", chapterAudioId: 12, qdc: "qdc/khalil_al_husary/muallim/{n}" },
  "168": { name: "আল-মিনশাবি (শিশুদের সাথে)", en: "Al-Minshawi (with children)", folder: "Minshawy_Teacher_128kbps", chapterAudioId: 168, qdc: "qdc/siddiq_minshawi/kids_repeat/{n}" },
};
export function stream(path: string) {
  return new URL(path, "https://audio.qurancdn.com/").href;
}

// Matches the 114 chapter URLs for each reciter in Quran.com's audio catalog.
export function surahStream(id: number, reciter: ReciterId) {
  const file = reciters[reciter].qdc.replace("{nnn}", String(id).padStart(3, "0")).replace("{n}", String(id));
  return `https://download.quranicaudio.com/${file}.mp3`;
}
