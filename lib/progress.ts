import { z } from "zod/mini";
import { cityIds } from "./cities";

// zod/mini keeps the browser download small; each field falls back to its default.
const d = <T extends z.core.$ZodType>(schema: T, value: z.core.util.NoUndefined<z.core.output<T>>) => z._default(schema, value);
const safe = <T extends z.core.$ZodType>(schema: T, value: z.core.util.NoUndefined<z.core.output<T>>) => z._default(z.catch(schema, value), value);
const reciter = z.enum(["7", "3", "10", "8", "6", "9", "2", "1", "4", "5", "12", "168"]);
export const schema = z.object({
  bookmarks: d(z.array(z.string()), []),
  saved: d(z.array(z.string()), []),
  learned: d(z.array(z.string()), []),
  studied: d(z.array(z.string()), []),
  days: d(z.array(z.string()), []),
  last: d(z.string(), "1:1"),
  dark: d(z.boolean(), false),
  /** Colour theme: Iznik by default, or one picked by the shuffle button. */
  palette: safe(z.enum(["iznik", "rose", "olive", "amethyst", "slate", "saffron"]), "iznik"),
  language: d(z.enum(["bn", "en"]), "bn"),
  reciter: d(reciter, "7"),
  speed: d(z.number(), 1),
  volume: safe(z.number().check(z.minimum(0), z.maximum(1)), 1),
  repeat: d(z.boolean(), false),
  shuffle: d(z.boolean(), false),
  surahRepeat: safe(z.enum(["all", "one", "off"]), "all"),
  /** Where the surah player last was, for "continue listening". */
  resume: safe(
    z.nullable(z.object({ id: z.number().check(z.int(), z.minimum(1), z.maximum(114)), reciter, t: z.number().check(z.minimum(0)) })),
    null,
  ),
  /** The last surahs played, newest first, each with where it stopped. */
  recent: safe(
    z.array(z.object({ id: z.number().check(z.int(), z.minimum(1), z.maximum(114)), reciter, t: z.number().check(z.minimum(0)) })),
    [],
  ),
  /** Surahs lined up to play next ("Up next"). */
  queue: safe(z.array(z.number().check(z.int(), z.minimum(1), z.maximum(114))), []),
  /** The listener's own playlists. */
  playlists: safe(z.array(z.object({ id: z.string(), name: z.string(), surahs: z.array(z.number().check(z.int(), z.minimum(1), z.maximum(114))) })), []),
  /** The day (YYYY-MM-DD) Al-Kahf was last listened to the end, for the Friday card. */
  kahfDone: safe(z.string(), ""),
  /** Memorised ayahs ("2:255") in Leitner boxes, with the next review day. */
  hifz: safe(z.record(z.string(), z.object({ box: z.number().check(z.int(), z.minimum(0), z.maximum(6)), due: z.string() })), {}),
  hifzSurah: safe(z.number().check(z.int(), z.minimum(1), z.maximum(114)), 1),
  /** Colour the Arabic by tajweed rule on the surah page. */
  tajweed: safe(z.boolean(), false),
  tafsir: safe(z.enum(["ahsanul", "zakaria", "mokhtasar", "ibnkathir", "fathulmajid"]), "ahsanul"),
  /** Finish the whole Quran in `days` days, counted from `start` (ayahs already read: `base`). */
  goal: safe(
    z.nullable(z.object({ days: z.number().check(z.int(), z.minimum(1), z.maximum(3650)), start: z.string(), base: z.number().check(z.int(), z.minimum(0)) })),
    null,
  ),
  /** Daily reading reminder: local time, and whether this device shows notifications. */
  reminder: safe(z.nullable(z.object({ time: z.string().check(z.regex(/^([01]\d|2[0-3]):[0-5]\d$/)), notify: z.boolean() })), null),
  /** Ramadan: city for sehri/iftar, moon-sighting shift in days, and the juz read in Ramadan `year` (Hijri). */
  ramadan: safe(
    z.object({
      city: z.enum(cityIds),
      shift: z.number().check(z.int(), z.minimum(-1), z.maximum(2)),
      year: z.number(),
      juz: z.array(z.number().check(z.int(), z.minimum(1), z.maximum(30))),
    }),
    { city: "dhaka", shift: 1, year: 0, juz: [] },
  ),
  /** The Today page's checklist: the tasks ticked on `day` (YYYY-MM-DD). */
  today: safe(z.object({ day: z.string(), done: z.array(z.string()) }), { day: "", done: [] }),
  /** The home player's moving background: shuffled every 30 minutes, kept on one, or plain. */
  art: safe(
    z.object({ mode: z.enum(["shuffle", "keep", "plain"]), theme: z.string(), at: z.number() }),
    { mode: "shuffle", theme: "", at: 0 },
  ),
  /** The home card offering to install the app was closed. */
  installDismissed: safe(z.boolean(), false),
  attempts: d(z.number(), 0),
  correct: d(z.number(), 0),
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

export const totalAyahs = 6236;
export type Goal = NonNullable<Progress["goal"]>;
const dayNumber = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};
/** How a khatm goal is going: today's share, what is left and whether the reader is behind. */
export function goalStatus(goal: Goal, read: number, today = dayKey()) {
  const target = Math.max(1, totalAyahs - goal.base);
  const done = Math.min(target, Math.max(0, read - goal.base));
  const day = Math.min(goal.days, Math.max(1, dayNumber(today) - dayNumber(goal.start) + 1));
  const expected = Math.ceil((target * day) / goal.days);
  const daysLeft = Math.max(1, goal.days - day + 1);
  const overdue = dayNumber(today) - dayNumber(goal.start) + 1 > goal.days;
  return {
    target,
    done,
    day,
    percent: Math.floor((done / target) * 100),
    perDay: Math.ceil((target - done) / daysLeft),
    behind: Math.max(0, expected - done),
    finished: done >= target,
    overdue: overdue && done < target,
  };
}
/** The same ayah all day, a different one each day. */
export function dailyPick<T>(items: readonly T[], today = dayKey()) {
  return items[((dayNumber(today) % items.length) + items.length) % items.length];
}
