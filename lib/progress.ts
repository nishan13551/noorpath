import { z } from "zod";
export const schema = z.object({
  bookmarks: z.array(z.string()).default([]),
  saved: z.array(z.string()).default([]),
  learned: z.array(z.string()).default([]),
  studied: z.array(z.string()).default([]),
  days: z.array(z.string()).default([]),
  last: z.string().default("1:1"),
  dark: z.boolean().default(false),
  /** Colour theme; parchment is the original look and the default. */
  layout: z.enum(["classic", "mushaf", "studio", "zen"]).catch("classic").default("classic"),
  palette: z.enum(["parchment", "madinah", "layl", "iznik", "desert"]).catch("parchment").default("parchment"),
  /** The moving 3D night sky behind the home player. */
  sky: z.boolean().catch(true).default(true),
  language: z.enum(["bn", "en"]).default("bn"),
  reciter: z.enum(["7", "1", "8"]).default("7"),
  speed: z.number().default(1),
  volume: z.number().min(0).max(1).catch(1).default(1),
  repeat: z.boolean().default(false),
  shuffle: z.boolean().default(false),
  surahRepeat: z.enum(["all", "one", "off"]).catch("all").default("all"),
  /** Where the surah player last was, for "continue listening". */
  resume: z
    .object({ id: z.number().int().min(1).max(114), reciter: z.enum(["7", "1", "8"]), t: z.number().min(0) })
    .nullable()
    .catch(null)
    .default(null),
  /** Memorised ayahs ("2:255") in Leitner boxes, with the next review day. */
  hifz: z
    .record(z.string(), z.object({ box: z.number().int().min(0).max(6), due: z.string() }))
    .catch({})
    .default({}),
  hifzSurah: z.number().int().min(1).max(114).catch(1).default(1),
  tafsir: z.enum(["ahsanul", "zakaria", "mokhtasar", "ibnkathir", "fathulmajid"]).catch("ahsanul").default("ahsanul"),
  attempts: z.number().default(0),
  correct: z.number().default(0),
});
export type Progress = z.infer<typeof schema>;
export type ReciterId = Progress["reciter"];
export type SurahRepeat = Progress["surahRepeat"];
/** Spotify order: keep playing → repeat this surah → stop after this surah. */
export const nextSurahRepeat = (mode: SurahRepeat): SurahRepeat =>
  mode === "all" ? "one" : mode === "one" ? "off" : "all";
export const initial = schema.parse({});
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function streak(days: string[]) {
  const d = new Date();
  if (!days.includes(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.includes(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
export const add = (a: string[], v: string) => Array.from(new Set([...a, v]));

/** Days until the next review for each Leitner box. */
export const hifzIntervals = [1, 1, 3, 7, 14, 30, 60];
export function addDays(day: string, days: number) {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}
