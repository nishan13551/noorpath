import type { DayInfo, HijriDay } from "./today";

/** Dates in Bangladesh: the civil day and the Hijri day. No imports, so tests can load it as is. */
const DAY = 86_400_000;
const zone = "Asia/Dhaka";
const hijri = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric", timeZone: zone });
const civil = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: zone });

/** The calendar date in Bangladesh, as YYYY-MM-DD. */
export const dhakaDay = (date: Date) => civil.format(date);
/** Noon in Bangladesh on a YYYY-MM-DD day. */
export const dhakaNoon = (key: string) => new Date(`${key}T12:00:00+06:00`);
export const shiftDay = (key: string, days: number) => dhakaDay(new Date(dhakaNoon(key).getTime() + days * DAY));

/**
 * The Hijri date. Bangladesh follows its own moon sighting, usually a day after the
 * Umm al-Qura calendar, hence `shift`.
 */
export function hijriDay(date: Date, shift: number): HijriDay {
  const parts = Object.fromEntries(hijri.formatToParts(new Date(date.getTime() - shift * DAY)).map(({ type, value }) => [type, value]));
  return { day: Number(parts.day), month: Number(parts.month), year: Number(parts.year) };
}

/** Everything the Today page needs to know about a YYYY-MM-DD day. */
export function dayInfo(key: string, shift: number): DayInfo {
  const noon = dhakaNoon(key);
  const index = Math.round(new Date(key).getTime() / DAY);
  return {
    weekday: new Date(key).getUTCDay(), index,
    hijri: hijriDay(noon, shift),
    next: hijriDay(new Date(noon.getTime() + DAY), shift),
  };
}

/** The next time each landmark comes round after `key`, soonest first. */
export function upcoming<T extends { month: number; day: number }>(landmarks: readonly T[], key: string, shift: number) {
  const found: (T & { key: string; days: number })[] = [];
  const start = dhakaNoon(key).getTime();
  const left = new Set(landmarks);
  for (let days = 1; days < 400 && left.size; days++) {
    const date = new Date(start + days * DAY);
    const { month, day } = hijriDay(date, shift);
    for (const item of left) if (item.month === month && item.day === day) {
      found.push({ ...item, key: dhakaDay(date), days });
      left.delete(item);
    }
  }
  return found;
}
