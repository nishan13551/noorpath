import data from "@/data/today-hadith.json";
import type { HadithId, Text } from "./today";

/** A hadith as shown on the Today page. `told` marks a Companion's report about the Prophet ﷺ. */
export type Hadith = { ar: string; bn: string; en: string; told?: boolean; source: Text; grade: Text; url: string };
type Entry = { book: string; ref: string; told?: boolean; grades?: string[]; ar: string; bn: string; en: string };

const books: Record<string, Text> = {
  bukhari: { bn: "সহিহ বুখারি", en: "Sahih al-Bukhari" }, muslim: { bn: "সহিহ মুসলিম", en: "Sahih Muslim" },
  abudawud: { bn: "সুনান আবু দাউদ", en: "Sunan Abi Dawud" }, tirmidhi: { bn: "জামে তিরমিজি", en: "Jami at-Tirmidhi" },
  nasai: { bn: "সুনান নাসাঈ", en: "Sunan an-Nasa'i" }, ibnmajah: { bn: "সুনান ইবনে মাজাহ", en: "Sunan Ibn Majah" },
};
const graders: Record<string, Text> = {
  "Al-Albani": { bn: "আলবানি", en: "al-Albani" }, "Ahmad Muhammad Shakir": { bn: "আহমাদ শাকির", en: "Ahmad Shakir" },
  "Shuaib Al Arnaut": { bn: "শুআইব আরনাউত", en: "Shuaib al-Arnaut" }, "Bashar Awad Maarouf": { bn: "বাশার আওয়াদ", en: "Bashar Awad" },
  "Zubair Ali Zai": { bn: "যুবাইর আলী যাই", en: "Zubair Ali Zai" }, "Abu Ghuddah": { bn: "আবু গুদ্দাহ", en: "Abu Ghuddah" },
};
const gradeNames: Record<string, Text> = {
  "Sahih": { bn: "সহিহ", en: "sahih" }, "Isnaad Sahih": { bn: "সনদ সহিহ", en: "sound chain" },
  "Sahih Lighairihi": { bn: "সহিহ লিগাইরিহি", en: "sahih li-ghayrihi" }, "Hasan Sahih": { bn: "হাসান সহিহ", en: "hasan sahih" },
  "Hasan": { bn: "হাসান", en: "hasan" }, "Isnaad Hasan": { bn: "সনদ হাসান", en: "hasan chain" }, "Daif": { bn: "দুর্বল", en: "weak" },
};

/** Every scholar's grade, so a disagreement is seen; Bukhari and Muslim are sahih as a whole. */
function gradeOf(grades: string[] | undefined): Text {
  if (!grades) return { bn: "সহিহ", en: "Sahih" };
  const all = grades.flatMap((item) => {
    const [who, grade] = item.split(": ");
    return graders[who] && gradeNames[grade] ? [{ who: graders[who], grade: gradeNames[grade] }] : [];
  });
  const line = (language: "bn" | "en") => Array.from(new Set(all.map(({ grade }) => grade)))
    .map((grade) => `${grade[language]} (${all.filter((item) => item.grade === grade).map(({ who }) => who[language]).join(", ")})`).join(" · ");
  return { bn: line("bn"), en: line("en") };
}

const bnDigits = (value: string) => value.replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

/** Outside the six books, so it is not in the data file; the translations are ours. */
const kahfFriday: Hadith = {
  ar: "مَنْ قَرَأَ سُورَةَ الْكَهْفِ فِي يَوْمِ الْجُمُعَةِ أَضَاءَ لَهُ مِنَ النُّورِ مَا بَيْنَ الْجُمُعَتَيْنِ",
  bn: "যে ব্যক্তি জুমার দিনে সূরা কাহফ পড়বে, তার জন্য দুই জুমার মধ্যবর্তী সময় নূরে আলোকিত হবে।",
  en: "Whoever recites Surah Al-Kahf on Friday will have a light shining for him between the two Fridays.",
  source: { bn: "হাকিম ৩৩৯২, মিশকাত ২১৭৫", en: "al-Hakim 3392, Mishkat 2175" },
  grade: {
    bn: "সহিহ (হাকিম, আলবানি) · কারো মতে দুর্বল বা সাহাবির উক্তি",
    en: "sahih (al-Hakim, al-Albani) · others: weak, or a Companion's words",
  },
  url: "https://sunnah.com/mishkat:2175",
};

export function hadith(id: HadithId): Hadith {
  if (id === "kahfFriday") return kahfFriday;
  const { book, ref, grades, ...text } = data[id] as Entry;
  return {
    ...text,
    source: { bn: `${books[book].bn} ${bnDigits(ref)}`, en: `${books[book].en} ${ref}` },
    grade: gradeOf(grades), url: `https://sunnah.com/${book}:${ref}`,
  };
}
