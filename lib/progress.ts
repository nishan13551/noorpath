import { z } from "zod";
export const schema = z.object({
  bookmarks: z.array(z.string()).default([]),
  saved: z.array(z.string()).default([]),
  learned: z.array(z.string()).default([]),
  studied: z.array(z.string()).default([]),
  days: z.array(z.string()).default([]),
  last: z.string().default("1:1"),
  dark: z.boolean().default(false),
  language: z.enum(["bn", "en"]).default("bn"),
  reciter: z.enum(["7", "1", "8"]).default("7"),
  speed: z.number().default(1),
  volume: z.number().min(0).max(1).catch(1).default(1),
  repeat: z.boolean().default(false),
  shuffle: z.boolean().default(false),
  surahRepeat: z.enum(["all", "one", "off"]).catch("all").default("all"),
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
