import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import { cities, type CityId } from "./cities";
import { dhakaDay, hijriDay } from "./hijri";
export { dhakaDay } from "./hijri";
export { cities, cityIds, type CityId } from "./cities";

/** Where each of the 30 juz begins (surah:ayah). */
export const juzStarts = [
  "1:1", "2:142", "2:253", "3:93", "4:24", "4:148", "5:82", "6:111", "7:88", "8:41",
  "9:93", "11:6", "12:53", "15:1", "17:1", "18:75", "21:1", "23:1", "25:21", "27:56",
  "29:46", "33:31", "36:28", "39:32", "41:47", "46:1", "51:31", "58:1", "67:1", "78:1",
] as const;

/** Minutes of safety margin: sehri ends before Fajr, iftar a little after sunset. */
export const margins = { sehri: 3, iftar: 2 };

const DAY = 86_400_000;
const zone = "Asia/Dhaka";
/**
 * The day of Ramadan in Bangladesh, or null outside it. Bangladesh follows its own
 * moon sighting, usually a day after the Umm al-Qura calendar, hence `shift`.
 */
export function ramadanDay(date: Date, shift: number) {
  const h = hijriDay(date, shift);
  return h.month === 9 ? { day: h.day, year: h.year } : null;
}

/** The first and last day of this Ramadan, or the next one if it has not begun. */
export function ramadanSpan(now: Date, shift: number) {
  let start = now;
  const today = ramadanDay(now, shift);
  if (today) start = new Date(now.getTime() - (today.day - 1) * DAY);
  else {
    for (let i = 1; i < 400; i++) {
      const day = new Date(now.getTime() + i * DAY);
      if (ramadanDay(day, shift)?.day === 1) { start = day; break; }
    }
  }
  let length = 29;
  if (ramadanDay(new Date(start.getTime() + 29 * DAY), shift)) length = 30;
  return { start, length, year: ramadanDay(start, shift)?.year ?? 0 };
}

/** The day's prayer times in a city (Karachi method and Hanafi Asr, as used in Bangladesh). */
export function prayerTimes(date: Date, cityId: CityId) {
  const city = cities.find(({ id }) => id === cityId) ?? cities[0];
  const [y, m, d] = dhakaDay(date).split("-").map(Number);
  const params = CalculationMethod.Karachi();
  params.madhab = Madhab.Hanafi;
  return new PrayerTimes(new Coordinates(city.lat, city.lng), new Date(y, m - 1, d), params);
}

/** Sehri ends and iftar begins on the given day in a city. */
export function fastTimes(date: Date, cityId: CityId) {
  const times = prayerTimes(date, cityId);
  return {
    sehri: new Date(times.fajr.getTime() - margins.sehri * 60_000),
    iftar: new Date(times.maghrib.getTime() + margins.iftar * 60_000),
  };
}

/** "5:01" style time in Bangladesh. */
export const dhakaTime = (date: Date, language: "bn" | "en") =>
  date.toLocaleTimeString(language === "bn" ? "bn-BD" : "en-US", { hour: "numeric", minute: "2-digit", timeZone: zone });
