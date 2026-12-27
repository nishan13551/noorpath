import type hadiths from "../data/today-hadith.json";

/**
 * What a Muslim can do on a given day: chosen from the weekday and the Hijri date.
 *
 * Hadiths are named by their id in data/today-hadith.json (copied from the published
 * collections by scripts/today-hadith.mjs) and verses by their key, so no Quran or hadith
 * text is written here. Practices without an authentic report are said to be so.
 */
export type HadithId = keyof typeof hadiths | "kahfFriday";
export type Text = { bn: string; en: string };
export type Task = Text & { id: string; detail?: Text; hadith?: HadithId; verse?: string; href?: string };
export type Occasion = Text & { id: string; about: Text; moon?: boolean };
export type FastKind = "obligatory" | "forbidden" | "avoid" | "sunnah" | "open";
export type Fast = { kind: FastKind; title: Text; detail: Text; hadith?: HadithId; verse?: string };
export type HijriDay = { year: number; month: number; day: number };
/** weekday: 0 Sunday … 6 Saturday. `index` counts days, for the rotating daily picks. */
export type DayInfo = { weekday: number; hijri: HijriDay; next: HijriDay; index: number };
export type Plan = {
  occasions: Occasion[];
  fast: Fast;
  tasks: Task[];
  avoid: Task[];
  verses: string[];
  hadiths: HadithId[];
  notes: Text[];
  tonight: Task[];
};

export const hijriMonths: (Text & { ar: string })[] = [
  { bn: "মুহাররম", en: "Muharram", ar: "محرّم" }, { bn: "সফর", en: "Safar", ar: "صفر" },
  { bn: "রবিউল আউয়াল", en: "Rabi al-Awwal", ar: "ربيع الأول" }, { bn: "রবিউস সানি", en: "Rabi al-Thani", ar: "ربيع الآخر" },
  { bn: "জুমাদাল উলা", en: "Jumada al-Ula", ar: "جمادى الأولى" }, { bn: "জুমাদাল আখিরাহ", en: "Jumada al-Akhirah", ar: "جمادى الآخرة" },
  { bn: "রজব", en: "Rajab", ar: "رجب" }, { bn: "শাবান", en: "Sha'ban", ar: "شعبان" }, { bn: "রমজান", en: "Ramadan", ar: "رمضان" },
  { bn: "শাওয়াল", en: "Shawwal", ar: "شوّال" }, { bn: "জিলকদ", en: "Dhul-Qa'dah", ar: "ذو القعدة" }, { bn: "জিলহজ", en: "Dhul-Hijjah", ar: "ذو الحجة" },
];

const [MUHARRAM, SAFAR, RABI_AWWAL, RAJAB, SHABAN, RAMADAN, SHAWWAL, DHUL_QADAH, DHUL_HIJJAH] = [1, 2, 3, 7, 8, 9, 10, 11, 12];
const [MONDAY, THURSDAY, FRIDAY, SATURDAY] = [1, 4, 5, 6];
const sacred = [MUHARRAM, RAJAB, DHUL_QADAH, DHUL_HIJJAH];

/** Done every day, whatever the date. */
const everyDay: Task[] = [
  { id: "prayers", bn: "পাঁচ ওয়াক্ত নামাজ সময়মতো পড়ুন", en: "Pray the five prayers on time", hadith: "prayerOnTime" },
  { id: "rawatib", bn: "দিনে ১২ রাকাত সুন্নত নামাজ", en: "Pray the 12 sunnah rak'ahs of the day", hadith: "twelveRakah",
    detail: { bn: "ফজরের আগে ২, জোহরের আগে ৪ ও পরে ২, মাগরিবের পরে ২, এশার পরে ২।", en: "2 before Fajr, 4 before and 2 after Dhuhr, 2 after Maghrib, 2 after Isha." } },
  { id: "tasbih", bn: "প্রতি নামাজের পর তাসবিহ", en: "Tasbih after each prayer", hadith: "afterPrayer",
    detail: { bn: "সুবহানাল্লাহ ৩৩, আলহামদুলিল্লাহ ৩৩, আল্লাহু আকবার ৩৩ বার, এরপর একবার লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু…", en: "SubhanAllah 33, Alhamdulillah 33, Allahu Akbar 33, then La ilaha illallahu wahdah… once." } },
];
/** Two or three of these each day, in turn. */
const rotating: Task[] = [
  { id: "subhan100", bn: "১০০ বার ‘সুবহানাল্লাহি ওয়া বিহামদিহি’", en: "Say ‘SubhanAllahi wa bihamdihi’ 100 times", hadith: "subhan100" },
  { id: "istighfar", bn: "সাইয়িদুল ইস্তিগফার পড়ুন", en: "Read Sayyid al-Istighfar", hadith: "istighfar", detail: { bn: "সকালে ও সন্ধ্যায় একবার।", en: "Once in the morning and once in the evening." } },
  { id: "duha", bn: "চাশতের (দুহা) নামাজ, কমপক্ষে ২ রাকাত", en: "Pray Duha, at least 2 rak'ahs", hadith: "duha", detail: { bn: "সূর্য ভালোভাবে ওঠার পর থেকে জোহরের কিছু আগ পর্যন্ত।", en: "From when the sun is well up until shortly before Dhuhr." } },
  { id: "quls", bn: "সকাল-সন্ধ্যায় তিন কুল, তিনবার করে", en: "The three Quls, three times, morning and evening", hadith: "threeQuls", href: "/surah/112" },
  { id: "baqarah", bn: "রাতে সূরা বাকারার শেষ দুই আয়াত", en: "The last two ayahs of Al-Baqarah at night", hadith: "lastBaqarah", href: "/surah/2#a285" },
  { id: "witr", bn: "রাতের শেষ নামাজ হোক বিতর", en: "End the night's prayers with Witr", hadith: "witr" },
  { id: "tahajjud", bn: "শেষ রাতে তাহাজ্জুদ ও দোয়া", en: "Tahajjud and dua in the last third of the night", hadith: "lastThird" },
  { id: "jamaah", bn: "এশা ও ফজর জামাতে পড়ুন", en: "Pray Isha and Fajr in congregation", hadith: "jamaah" },
  { id: "charity", bn: "সামান্য হলেও দান করুন", en: "Give something in charity, however small", hadith: "charityNoLoss" },
  { id: "smile", bn: "হাসিমুখে মানুষের সাথে দেখা করুন", en: "Meet people with a cheerful face", hadith: "cheerfulFace" },
];
const rotatingAvoid: Task[] = [
  { id: "backbiting", bn: "গীবত করবেন না", en: "Do not backbite", hadith: "backbiting" },
  { id: "lying", bn: "মিথ্যা বলবেন না", en: "Do not lie", hadith: "lying" },
  { id: "anger", bn: "রাগ নিয়ন্ত্রণ করুন", en: "Hold back your anger", hadith: "anger" },
  { id: "grudges", bn: "হিংসা ও বিদ্বেষ রাখবেন না", en: "Do not envy or hold grudges", hadith: "grudges" },
  { id: "gossip", bn: "একজনের কথা আরেকজনকে লাগাবেন না", en: "Do not carry tales between people", hadith: "gossip" },
  { id: "kinship", bn: "আত্মীয়তার সম্পর্ক ছিন্ন করবেন না", en: "Do not cut off your relatives", hadith: "kinship" },
  { id: "oppression", bn: "কারো ওপর জুলুম করবেন না", en: "Do not wrong anyone", hadith: "oppression" },
  { id: "cheating", bn: "লেনদেনে ধোঁকা দেবেন না", en: "Do not cheat in dealings", hadith: "cheating" },
  { id: "pride", bn: "অহংকার করবেন না", en: "Do not be arrogant", hadith: "pride" },
];
const dailyHadiths: HadithId[] = [
  "steadyDeeds", "learnQuran", "goodWord", "twoPhrases", "loveBrother", "heartsDeeds", "jointCharity",
  "twoBlessings", "oneBody", "salawatTen", "charityNoLoss", "threeAdvice", "cheerfulFace",
];
const dailyVerses = ["2:186", "14:7", "39:53", "13:28", "2:153", "33:41", "49:12", "17:23", "3:134", "65:3", "94:5", "29:45", "16:90", "20:14"];

const pick = <T>(items: readonly T[], index: number) => items[((index % items.length) + items.length) % items.length];

const isTashriq = ({ month, day }: HijriDay) => month === DHUL_HIJJAH && day >= 11 && day <= 13;
const isWhite = ({ day }: HijriDay) => day >= 13 && day <= 15;

/** Whether to fast on a day, strongest rule first. */
export function fastFor({ weekday, hijri }: Pick<DayInfo, "weekday" | "hijri">): Fast {
  const { month, day } = hijri;
  if (month === RAMADAN) return {
    kind: "obligatory", verse: "2:183", hadith: "ramadanFast",
    title: { bn: "আজ রমজানের রোজা — ফরজ", en: "Ramadan fast — obligatory today" },
    detail: { bn: "অসুস্থ ও মুসাফির পরে কাজা করতে পারবেন (সূরা বাকারা ১৮৫)। হায়েজ-নেফাসের সময় রোজা রাখা যায় না; পরে কাজা করতে হয়।", en: "The ill and travellers may make it up later (Al-Baqarah 185). Women do not fast during menstruation or post-natal bleeding, and make the days up." },
  };
  if ((month === SHAWWAL && day === 1) || (month === DHUL_HIJJAH && day === 10)) return {
    kind: "forbidden", hadith: "eidNoFast",
    title: { bn: "আজ ঈদ — রোজা রাখা নিষেধ", en: "Eid today — fasting is forbidden" },
    detail: { bn: "দুই ঈদের দিনে কোনো রোজাই রাখা যায় না।", en: "No fast of any kind may be kept on the two Eid days." },
  };
  if (isTashriq(hijri)) return {
    kind: "forbidden", hadith: "tashriq",
    title: { bn: "আইয়ামে তাশরিক — রোজা রাখবেন না", en: "Days of Tashriq — do not fast" },
    detail: { bn: "১১, ১২ ও ১৩ জিলহজ খাওয়া-দাওয়া ও আল্লাহর জিকিরের দিন।", en: "11, 12 and 13 Dhul-Hijjah are days of eating, drinking and remembering Allah." },
  };
  if (month === DHUL_HIJJAH && day === 9) return {
    kind: "sunnah", hadith: "arafahFast",
    title: { bn: "আরাফার দিনের রোজা", en: "Fast of the Day of Arafah" },
    detail: { bn: "যারা হজে নেই তাদের জন্য সুন্নত। আরাফায় অবস্থানরত হাজিরা রাখবেন না।", en: "Sunnah for those not on Hajj. Pilgrims standing at Arafah do not fast." },
  };
  if (month === MUHARRAM && day >= 9 && day <= 11) return {
    kind: "sunnah", hadith: day === 9 ? "ashuraNinth" : "ashuraYear",
    title: day === 10 ? { bn: "আজ আশুরার রোজা", en: "Fast of Ashura today" }
      : { bn: "আশুরার সাথে মিলিয়ে রোজা", en: "A fast to go with Ashura" },
    detail: { bn: "১০ মুহাররমের সাথে ৯ বা ১১ তারিখ মিলিয়ে দুটি রোজা রাখা উত্তম।", en: "It is best to fast two days: the 10th with the 9th or the 11th." },
  };
  if (month === SHABAN && day >= 28) return {
    kind: "avoid", hadith: "beforeRamadan",
    title: { bn: "রমজানের আগের এক-দুই দিন — নফল রোজা রাখবেন না", en: "Just before Ramadan — no voluntary fast" },
    detail: { bn: "তবে যার নিয়মিত রোজার দিন (যেমন সোম বা বৃহস্পতিবার) আজ পড়েছে, তিনি রাখতে পারবেন।", en: "Unless today is a day you regularly fast, such as Monday or Thursday." },
  };
  const friday = weekday === FRIDAY
    ? { bn: " শুধু শুক্রবার একা না রেখে আগের বা পরের দিনও রাখুন।", en: " Do not fast Friday on its own: add the day before or after." } : { bn: "", en: "" };
  const sunnah = (bn: string, en: string, detailBn: string, detailEn: string, hadith: HadithId): Fast =>
    ({ kind: "sunnah", hadith, title: { bn, en }, detail: { bn: detailBn + friday.bn, en: detailEn + friday.en } });
  if (isWhite(hijri)) return sunnah("আইয়ামে বিজের রোজা", "White-days fast",
    `প্রতি চান্দ্রমাসের ১৩, ১৪ ও ১৫ তারিখের সুন্নত রোজা।`, "The sunnah fast of the 13th, 14th and 15th of each lunar month.", "whiteDays");
  if (month === DHUL_HIJJAH && day < 9) return sunnah("জিলহজের প্রথম দশকের নফল রোজা", "Voluntary fast in the first days of Dhul-Hijjah",
    "এই দিনগুলোর নেক আমল আল্লাহর কাছে সবচেয়ে প্রিয়; রোজাও তার একটি।", "Good deeds are most beloved to Allah in these days, and fasting is one of them.", "tenDays");
  if (weekday === MONDAY || weekday === THURSDAY) return sunnah(
    weekday === MONDAY ? "সোমবারের সুন্নত রোজা" : "বৃহস্পতিবারের সুন্নত রোজা",
    weekday === MONDAY ? "Monday's sunnah fast" : "Thursday's sunnah fast",
    "নবী ﷺ সোম ও বৃহস্পতিবারের রোজা পছন্দ করতেন।", "The Prophet ﷺ loved to be fasting on Mondays and Thursdays.", "deedsShown");
  if (month === SHAWWAL) return sunnah("শাওয়ালের ছয় রোজা", "Six fasts of Shawwal",
    "এ মাসে যেকোনো ছয় দিন, একটানা বা ভেঙে ভেঙে রাখা যায়।", "Any six days this month, in a row or spread out.", "shawwalSix");
  if (month === MUHARRAM) return sunnah("মুহাররমের নফল রোজা", "Voluntary fast in Muharram",
    "রমজানের পর সবচেয়ে উত্তম রোজা এ মাসের।", "The best fasts after Ramadan are in this month.", "muharramFast");
  if (month === SHABAN) return sunnah("শাবানের নফল রোজা", "Voluntary fast in Sha'ban",
    "রমজান ছাড়া নবী ﷺ এ মাসেই সবচেয়ে বেশি রোজা রাখতেন।", "Outside Ramadan the Prophet ﷺ fasted most in this month.", "shabanFast");
  if (weekday === FRIDAY) return {
    kind: "avoid", hadith: "fridayFast",
    title: { bn: "শুধু শুক্রবার একা রোজা রাখবেন না", en: "Do not single out Friday for fasting" },
    detail: { bn: "আগের দিন বা পরের দিনের সাথে মিলিয়ে রাখা যায়।", en: "You may fast it together with the day before or after." },
  };
  return {
    kind: "open", hadith: "threeAdvice",
    title: { bn: "আজ নির্দিষ্ট কোনো সুন্নত রোজা নেই", en: "No particular sunnah fast today" },
    detail: { bn: "চাইলে সাধারণ নফল বা কাজা রোজা রাখতে পারেন।", en: "You may still keep an ordinary voluntary fast or make one up." },
  };
}

const kahf: Task = {
  id: "kahf", bn: "সূরা কাহফ পড়ুন বা শুনুন", en: "Read or listen to Surah Al-Kahf", hadith: "kahfFriday", href: "/surah/18",
  detail: { bn: "সময়: বৃহস্পতিবার সূর্যাস্ত থেকে শুক্রবার সূর্যাস্ত পর্যন্ত।", en: "Any time from Thursday's sunset to Friday's sunset." },
};
const takbir: Task = {
  id: "takbir", bn: "প্রতি ফরজ নামাজের পর তাকবিরে তাশরিক", en: "Takbir after every obligatory prayer", verse: "2:203",
  detail: {
    bn: "“আল্লাহু আকবার আল্লাহু আকবার, লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার, আল্লাহু আকবার ওয়া লিল্লাহিল হামদ।” হানাফি মতে ৯ জিলহজ ফজর থেকে ১৩ জিলহজ আসর পর্যন্ত, একবার করে।",
    en: "“Allahu Akbar, Allahu Akbar, la ilaha illallahu wallahu Akbar, Allahu Akbar wa lillahil hamd.” In the Hanafi school: once after each, from Fajr on the 9th to Asr on the 13th.",
  },
};

export function planFor(info: DayInfo): Plan {
  const { weekday, hijri, next, index } = info;
  const { month, day } = hijri;
  const occasions: Occasion[] = [];
  const tasks: Task[] = [];
  const avoid: Task[] = [];
  const verses: string[] = [];
  const hadiths: HadithId[] = [];
  const notes: Text[] = [];
  const fast = fastFor(info);
  const ramadan = month === RAMADAN;
  const eid = (month === SHAWWAL && day === 1) || (month === DHUL_HIJJAH && day === 10);

  // The date in the Hijri year.
  if (month === MUHARRAM) {
    if (day === 1) occasions.push({ id: "new-year", moon: true, bn: "হিজরি নববর্ষ", en: "Islamic new year", about: { bn: `১ মুহাররম, নতুন হিজরি বছরের শুরু। এ দিনের জন্য আলাদা কোনো নামাজ বা দোয়া সহিহ সূত্রে নেই; নতুন করে তওবা ও ভালো কাজের সংকল্প করুন।`, en: "1 Muharram begins the Hijri year. No special prayer or dua is authentically reported for it; renew your repentance and good intentions." } });
    if (day === 10) occasions.push({ id: "ashura", moon: true, bn: "আশুরা", en: "Day of Ashura", about: { bn: "এ দিনে আল্লাহ মূসা (আ.) ও বনি ইসরাইলকে ফেরাউনের কাছ থেকে মুক্তি দেন। নবী ﷺ এ দিনে রোজা রেখেছেন ও রাখতে বলেছেন।", en: "On this day Allah saved Musa and the Children of Israel from Pharaoh. The Prophet ﷺ fasted it and told others to." } });
    if (day >= 9 && day <= 11) { verses.push("26:63"); hadiths.push("ashuraMusa", "ashuraYear", "ashuraNinth"); }
    else hadiths.push("muharramFast");
  }
  if (month === SAFAR) {
    hadiths.push("noOmen"); verses.push("9:51");
    avoid.push({ id: "omens", bn: "সফর মাসকে অশুভ ভাববেন না", en: "Do not think Safar is unlucky", hadith: "noOmen" });
  }
  if (month === RABI_AWWAL) {
    tasks.push({ id: "salawat", bn: "বেশি বেশি দরুদ পড়ুন ও নবীজির জীবনী জানুন", en: "Send salawat and learn the Prophet's life", hadith: "salawatTen", verse: "33:56" });
    verses.push("21:107", "33:21"); hadiths.push("salawatTen");
    if (day === 12) occasions.push({ id: "rabi12", moon: true, bn: "১২ রবিউল আউয়াল", en: "12 Rabi al-Awwal", about: { bn: "বাংলাদেশে ঈদে মিলাদুন্নবী হিসেবে পালিত হয়। নবী ﷺ-এর জন্ম সোমবারে, এটি সহিহ মুসলিমে আছে; তবে তারিখ নিয়ে আলেমদের মতভেদ আছে, আর এ দিনের জন্য নির্দিষ্ট কোনো ইবাদত হাদিসে বর্ণিত হয়নি।", en: "Observed in Bangladesh as Eid-e-Miladunnabi. Sahih Muslim reports that the Prophet ﷺ was born on a Monday; scholars differ on the date, and no particular worship is reported for this day." } });
  }
  if (month === RAJAB && day === 27) {
    occasions.push({ id: "miraj", moon: true, bn: "২৭ রজব — মেরাজ স্মরণ", en: "27 Rajab — remembering the Mi'raj", about: { bn: "ইসরা ও মেরাজ কুরআন ও সহিহ হাদিসে প্রমাণিত, আর এ সফরেই পাঁচ ওয়াক্ত নামাজ ফরজ হয়। তবে ঘটনাটি ২৭ রজবেই হয়েছিল কি না, তা নিয়ে আলেমদের মতভেদ আছে। এ রাত বা দিনের জন্য নির্দিষ্ট নামাজ বা রোজা সহিহ সূত্রে প্রমাণিত নয়।", en: "The Night Journey is established in the Quran and authentic hadith, and the five prayers were made obligatory on it. Scholars differ on whether it was on 27 Rajab, and no special prayer or fast for it is authentically reported." } });
    verses.push("17:1"); hadiths.push("mirajPrayer");
  }
  if (month === SHABAN) {
    hadiths.push("shabanDeeds", "shabanFast");
    if (day === 15) occasions.push({ id: "mid-shaban", moon: true, bn: "১৫ শাবান", en: "15 Sha'ban", about: { bn: "গত রাতটি ছিল মধ্য শাবানের রাত (শবে বরাত)। আজ আইয়ামে বিজেরও শেষ দিন।", en: "Last night was the night of mid-Sha'ban (Shab-e-Barat). Today is also the last of the white days." } });
    if (day >= 28) hadiths.unshift("beforeRamadan", "moonRamadan");
    if (day >= 20) tasks.push({ id: "prepare", bn: "রমজানের প্রস্তুতি নিন ও বাকি থাকা রোজা কাজা করুন", en: "Prepare for Ramadan and make up any missed fasts", verse: "2:185", href: "/ramadan" });
  }
  if (ramadan) {
    const lastTen = day >= 21;
    occasions.push({ id: "ramadan", moon: true, bn: `রমজানের ${lastTen ? "শেষ দশক" : "রোজা"}`, en: lastTen ? "The last ten days of Ramadan" : "Ramadan", about: lastTen
      ? { bn: "লাইলাতুল কদর খোঁজার সময়। নবী ﷺ এ দশকে রাত জেগে ইবাদত করতেন ও পরিবারকে জাগাতেন।", en: "The time to seek Laylat al-Qadr. The Prophet ﷺ spent these nights in worship and woke his family." }
      : { bn: "কুরআন নাজিলের মাস। দিনে রোজা, রাতে তারাবিহ, আর কুরআন ও দান বেশি বেশি।", en: "The month the Quran was revealed: fast by day, pray by night, and give and recite more." } });
    tasks.push(
      { id: "suhoor", bn: "সাহরি খান", en: "Eat suhoor", hadith: "suhoor", href: "/ramadan" },
      { id: "iftar", bn: "সূর্যাস্ত হলেই দেরি না করে ইফতার করুন", en: "Break your fast as soon as the sun sets", hadith: "iftarEarly", href: "/ramadan" },
      { id: "tarawih", bn: "রাতে তারাবিহ ও কিয়াম", en: "Tarawih and night prayer", hadith: "ramadanNight" },
      { id: "juz", bn: "আজকের পারা পড়ুন", en: "Read today's juz", verse: "2:185", href: "/ramadan" },
      { id: "feed", bn: "একজন রোজাদারকে ইফতার করান", en: "Feed a fasting person", hadith: "feedFasting" },
    );
    avoid.push({ id: "false-speech", bn: "রোজা রেখে মিথ্যা, ঝগড়া ও অশ্লীল কথা বলবেন না", en: "No lies, quarrels or foul talk while fasting", hadith: "falseSpeech" });
    if (lastTen) {
      tasks.unshift({ id: "itikaf", bn: "সম্ভব হলে ইতিকাফ করুন", en: "Make i'tikaf if you can", hadith: "itikaf" });
      tasks.push({ id: "fitrah", bn: "ঈদের নামাজের আগেই ফিতরা আদায় করুন", en: "Pay sadaqat al-fitr before the Eid prayer", hadith: "fitrah" });
      verses.push("97:1", "97:3"); hadiths.push("qadrOdd", "lastTen", "qadrDua");
    } else { verses.push("2:183", "2:185"); hadiths.push("ramadanFast", "ramadanNight"); }
  }
  if (month === SHAWWAL) {
    if (day === 1) {
      occasions.push({ id: "fitr", moon: true, bn: "ঈদুল ফিতর", en: "Eid al-Fitr", about: { bn: "ঈদ মোবারক! তাকাব্বালাল্লাহু মিন্না ওয়া মিনকুম। চাঁদ দেখার ঘোষণা অনুযায়ী ঈদ এক দিন আগে-পরে হতে পারে।", en: "Eid Mubarak! Taqabbalallahu minna wa minkum. Eid may fall a day earlier or later with the moon sighting." } });
      tasks.push(
        { id: "fitrah", bn: "নামাজের আগে ফিতরা দিয়ে দিন", en: "Pay sadaqat al-fitr before the prayer", hadith: "fitrah" },
        { id: "dates", bn: "বের হওয়ার আগে বিজোড় সংখ্যক খেজুর খান", en: "Eat an odd number of dates before you leave", hadith: "eidDates" },
        { id: "eid-prayer", bn: "ঈদের দুই রাকাত নামাজ পড়ুন", en: "Pray the two rak'ahs of Eid", hadith: "eidPrayer" },
        { id: "route", bn: "এক পথে গিয়ে অন্য পথে ফিরুন", en: "Go one way and return another", hadith: "eidRoute" },
      );
      verses.push("2:185"); hadiths.push("twoEids", "eidDates", "eidNoFast");
    } else hadiths.push("shawwalSix");
  }
  if (month === DHUL_QADAH || (month === SHAWWAL && day > 1)) { verses.push("2:197"); if (month === DHUL_QADAH) hadiths.push("hajjPure"); }
  if (month === DHUL_HIJJAH) {
    if (day <= 10) hadiths.push("tenDays");
    if (day < 9) {
      occasions.push({ id: "ten-days", moon: true, bn: "জিলহজের শ্রেষ্ঠ দশ দিন", en: "The best ten days of the year", about: { bn: "বছরের সবচেয়ে উত্তম দিনগুলো। নামাজ, রোজা, দান, জিকির—সব নেক আমল বাড়িয়ে দিন।", en: "The best days of the year. Increase every good deed: prayer, fasting, charity and dhikr." } });
      tasks.push({ id: "dhikr", bn: "বেশি বেশি তাকবির, তাহমিদ ও তাহলিল পড়ুন", en: "Say takbir, tahmid and tahlil often", verse: "22:28", detail: { bn: "আল্লাহু আকবার, আলহামদুলিল্লাহ, লা ইলাহা ইল্লাল্লাহ।", en: "Allahu Akbar, Alhamdulillah, La ilaha illallah." } });
      verses.push("22:28");
    }
    if (day < 10) avoid.push({ id: "hair", bn: "কুরবানি দেবেন? কুরবানি পর্যন্ত চুল-নখ কাটবেন না", en: "Offering a sacrifice? Leave hair and nails until it is done", hadith: "hairNails" });
    if (day === 9) {
      occasions.push({ id: "arafah", moon: true, bn: "আরাফার দিন", en: "Day of Arafah", about: { bn: "দোয়া, ক্ষমা ও জাহান্নাম থেকে মুক্তির দিন। এ দিনেই দ্বীন পূর্ণ হওয়ার আয়াত নাজিল হয়।", en: "A day of dua, forgiveness and freedom from the Fire. The verse of the perfected religion came down on this day." } });
      tasks.push({ id: "arafah-dua", bn: "আজ বেশি বেশি দোয়া করুন", en: "Make much dua today", hadith: "arafahDua" });
      verses.push("5:3"); hadiths.push("arafahFast", "arafahDua", "arafahFree");
    }
    if (day === 10) {
      occasions.push({ id: "adha", moon: true, bn: "ঈদুল আজহা", en: "Eid al-Adha", about: { bn: "ঈদ মোবারক! আগে ঈদের নামাজ, তারপর কুরবানি।", en: "Eid Mubarak! The Eid prayer first, then the sacrifice." } });
      tasks.push(
        { id: "adha-eat", bn: "নামাজের আগে না খেয়ে ফিরে এসে খান", en: "Eat after returning from the prayer", hadith: "adhaEat" },
        { id: "adha-order", bn: "ঈদের নামাজের পর কুরবানি করুন", en: "Sacrifice after the Eid prayer", hadith: "adhaPrayerFirst", verse: "108:2" },
        { id: "adha-share", bn: "কুরবানির গোশত নিজে খান ও গরিবকে খাওয়ান", en: "Eat from the meat and feed the poor", verse: "22:28" },
        { id: "route", bn: "এক পথে গিয়ে অন্য পথে ফিরুন", en: "Go one way and return another", hadith: "eidRoute" },
      );
      verses.push("108:2", "22:37"); hadiths.push("adhaPrayerFirst", "adhaSacrifice", "eidNoFast");
      avoid.push({ id: "early-sacrifice", bn: "ঈদের নামাজের আগে কুরবানি করবেন না", en: "Do not sacrifice before the Eid prayer", hadith: "adhaPrayerFirst" });
    }
    if (isTashriq(hijri)) {
      occasions.push({ id: "tashriq", moon: true, bn: "আইয়ামে তাশরিক", en: "Days of Tashriq", about: { bn: "খাওয়া-দাওয়া ও আল্লাহর জিকিরের দিন। হানাফি মতে কুরবানি ১২ জিলহজ সূর্যাস্ত পর্যন্ত করা যায়।", en: "Days of eating, drinking and remembering Allah. In the Hanafi school the sacrifice may be made until sunset on the 12th." } });
      verses.push("2:203"); hadiths.push("tashriq");
    }
    if (day >= 9 && day <= 13) tasks.unshift(takbir);
  }
  // The day of the week.
  if (weekday === FRIDAY) {
    occasions.push({ id: "friday", bn: "জুমার দিন", en: "Friday — Jumu'ah", about: { bn: "সপ্তাহের সেরা দিন। গোসল, আগে আগে মসজিদে যাওয়া, মন দিয়ে খুতবা শোনা, দরুদ ও আসরের পর দোয়া—এগুলো আজকের মূল আমল।", en: "The best day of the week: bathe, go early, listen to the khutbah, send salawat and make dua after Asr." } });
    if (!eid) tasks.push(
      { id: "ghusl", bn: "গোসল করুন, পরিষ্কার কাপড় ও সুগন্ধি ব্যবহার করুন", en: "Bathe, dress well and use perfume", hadith: "fridayGhusl" });
    tasks.push(
      { id: "jumuah", bn: "আগে আগে জুমায় যান ও মন দিয়ে খুতবা শুনুন", en: "Go early to Jumu'ah and listen to the khutbah", verse: "62:9", hadith: "fridayGhusl" },
      kahf,
      { id: "friday-salawat", bn: "নবী ﷺ-এর ওপর বেশি বেশি দরুদ পড়ুন", en: "Send plenty of salawat on the Prophet ﷺ", hadith: "fridaySalawat", verse: "33:56" },
      { id: "friday-dua", bn: "আসরের পর থেকে মাগরিব পর্যন্ত দোয়া করুন", en: "Make dua between Asr and Maghrib", hadith: "fridayLastHour", detail: { bn: "আজ এমন একটি মুহূর্ত আছে যখন দোয়া কবুল হয়।", en: "Friday holds an hour in which dua is answered." } },
    );
    avoid.push(
      { id: "khutbah-talk", bn: "খুতবার সময় কথা বলবেন না, কাউকে ‘চুপ করুন’ও না", en: "Do not talk during the khutbah, even to say ‘be quiet’", hadith: "fridaySilence" },
      { id: "trade", bn: "জুমার আজানের পর বেচাকেনা বন্ধ রাখুন", en: "Stop buying and selling once the Jumu'ah adhan is called", verse: "62:9" },
    );
    if (!ramadan && !eid) avoid.push({ id: "single-friday", bn: "শুধু জুমার রাতকে নামাজের জন্য বা শুধু জুমার দিনকে রোজার জন্য বেছে নেবেন না", en: "Do not single out Friday's night for prayer or its day for fasting", hadith: "fridayNight" });
    verses.push("62:9", "62:10", "33:56");
    hadiths.push("fridayBest", "fridayGhusl", "fridayHour", "fridayLastHour", "fridaySalawat", "kahfFriday", "kahfTen");
  }
  if (weekday === MONDAY || weekday === THURSDAY) {
    const monday = weekday === MONDAY;
    occasions.push(monday
      ? { id: "monday", bn: "সোমবার", en: "Monday", about: { bn: "এ দিনে নবী ﷺ-এর জন্ম এবং এ দিনেই তাঁর ওপর ওহি নাজিল হয়। সোম ও বৃহস্পতিবার বান্দার আমল আল্লাহর কাছে পেশ করা হয়।", en: "The Prophet ﷺ was born, and revelation came to him, on a Monday. Deeds are presented to Allah on Mondays and Thursdays." } }
      : { id: "thursday", bn: "বৃহস্পতিবার", en: "Thursday", about: { bn: "সোম ও বৃহস্পতিবার বান্দার আমল আল্লাহর কাছে পেশ করা হয়। আজ সূর্যাস্তের পর থেকে জুমার রাত শুরু।", en: "Deeds are presented to Allah on Mondays and Thursdays. Friday's night begins at sunset today." } });
    tasks.push({ id: "reconcile", bn: "কারো সাথে মনোমালিন্য থাকলে মিটিয়ে ফেলুন", en: "Make peace with anyone you have fallen out with", hadith: "deedsPardon" });
    hadiths.push(...(monday ? ["mondayBorn"] as const : []), "deedsShown", "deedsPardon", ...(monday ? [] : ["thursdayTravel"] as const));
  }
  if (isWhite(hijri) && fast.kind === "sunnah") {
    occasions.push({ id: "white", moon: true, bn: "আইয়ামে বিজ", en: "White days", about: { bn: "চান্দ্রমাসের ১৩, ১৪ ও ১৫ তারিখ—প্রতি মাসের তিন রোজার জন্য নবী ﷺ-এর শেখানো দিন।", en: "The 13th, 14th and 15th of the lunar month: the days the Prophet ﷺ taught for the three monthly fasts." } });
    hadiths.push("whiteDays");
  }
  if (weekday === SATURDAY) hadiths.push("saturdayQuba");

  if (sacred.includes(month)) {
    occasions.push({ id: "sacred", moon: true, bn: `সম্মানিত মাস — ${hijriMonths[month - 1].bn}`, en: `Sacred month — ${hijriMonths[month - 1].en}`, about: { bn: "আল্লাহ যে চারটি মাসকে সম্মানিত করেছেন, এটি তার একটি। এ মাসে গুনাহ থেকে বিশেষভাবে বেঁচে থাকুন।", en: "One of the four months Allah made sacred. Take special care to stay away from sin." } });
    avoid.push({ id: "sacred-wrong", bn: "সম্মানিত মাসে নিজের ওপর জুলুম (গুনাহ) করবেন না", en: "Do not wrong yourselves by sinning in a sacred month", verse: "9:36" });
    verses.push("9:36"); hadiths.push("sacredMonths");
  }

  // Every day has its own share, so a quiet date is never empty.
  if (fast.kind === "sunnah" || fast.kind === "obligatory") tasks.unshift({ id: "fast", ...fast.title, detail: fast.detail, hadith: fast.hadith });
  if (fast.kind === "forbidden") avoid.unshift({ id: "no-fast", bn: "আজ রোজা রাখবেন না", en: "Do not fast today", detail: fast.detail, hadith: fast.hadith });
  if (fast.kind === "avoid" && weekday !== FRIDAY) avoid.unshift({ id: "no-fast", ...fast.title, detail: fast.detail, hadith: fast.hadith });
  tasks.push(...everyDay);
  // Eid morning has its own order: nothing is prayed before or after the Eid prayer.
  if (!eid) tasks.push(pick(rotating, index), pick(rotating, index + 3), pick(rotating, index + 6));
  if (!ramadan) tasks.push({ id: "quran", bn: "কুরআন পড়ুন, অল্প হলেও", en: "Read some Quran, even a little", hadith: "learnQuran", href: "/quran" });
  avoid.push(pick(rotatingAvoid, index), pick(rotatingAvoid, index + 4));
  verses.push(pick(dailyVerses, index));
  hadiths.push(pick(dailyHadiths, index));
  if (!occasions.length) notes.push({
    bn: "আজকের তারিখ বা বারের জন্য নির্দিষ্ট কোনো আমল সহিহ সূত্রে আমরা পাইনি। তাই নিচে আছে প্রতিদিনের সুন্নত—আল্লাহর কাছে প্রিয় আমল সেটাই, যা নিয়মিত করা হয়।",
    en: "We found no authentic practice tied to this particular date or weekday, so below are the everyday sunnahs. The deeds Allah loves most are the regular ones.",
  });

  return {
    occasions, fast, notes, tasks, avoid,
    verses: unique(verses), hadiths: unique(hadiths),
    tonight: tonightFor(info, next),
  };
}

const unique = <T>(items: T[]) => Array.from(new Set(items));

/** The Islamic day begins at sunset: what this evening brings, and what to get ready for. */
function tonightFor({ weekday, hijri }: DayInfo, next: HijriDay): Task[] {
  const items: Task[] = [];
  const tomorrow = (weekday + 1) % 7;
  if (hijri.day === 29) items.push({
    id: "moon", bn: `আজ সন্ধ্যায় ${hijriMonths[hijri.month % 12].bn} মাসের চাঁদ দেখুন`, en: `Look for the ${hijriMonths[hijri.month % 12].en} moon this evening`,
    hadith: hijri.month === SHABAN || hijri.month === RAMADAN ? "moonRamadan" : undefined,
    detail: { bn: "চাঁদ দেখা কমিটির ঘোষণা অনুযায়ী আগামীকালের তারিখ ঠিক হবে।", en: "The moon-sighting committee's announcement decides tomorrow's date." },
  });
  if (next.month === RAJAB && next.day === 27) items.push({
    id: "miraj-night", bn: "আজ রাত শবে মেরাজ হিসেবে পরিচিত", en: "Tonight is known as Shab-e-Meraj", verse: "17:1", hadith: "mirajPrayer",
    detail: { bn: "তারিখ নিয়ে মতভেদ আছে এবং এ রাতের নির্দিষ্ট কোনো নামাজ সহিহ সূত্রে নেই। অন্য রাতের মতোই নফল ইবাদত করতে পারেন।", en: "The date is disputed and no special prayer is authentically reported. Voluntary worship is good, as on any night." },
  });
  if (next.month === SHABAN && next.day === 15) items.push({
    id: "barat", bn: "আজ রাত মধ্য শাবানের রাত (শবে বরাত)", en: "Tonight is mid-Sha'ban (Shab-e-Barat)", hadith: "midShaban",
    detail: { bn: "এ রাতের ক্ষমার হাদিসটি অনেক আলেম হাসান বলেছেন, অনেকে দুর্বল। নির্দিষ্ট রাকাত বা নিয়মের নামাজ প্রমাণিত নয়; শিরক ও বিদ্বেষ ছেড়ে তওবা করুন।", en: "Many scholars grade the hadith of forgiveness on this night hasan, others weak. No set number or form of prayer is proven; repent, and let go of grudges." },
  });
  if (next.month === RAMADAN && next.day === 1) items.push({
    id: "first-tarawih", bn: "রমজানের চাঁদের ঘোষণা হলে আজ রাতে তারাবিহ ও শেষ রাতে সাহরি", en: "Once Ramadan is announced: Tarawih tonight and suhoor before dawn", hadith: "ramadanNight", href: "/ramadan" });
  if (next.month === RAMADAN && next.day === 21) items.push({
    id: "itikaf-begins", bn: "ইতিকাফ করলে আজ সূর্যাস্তের আগেই মসজিদে প্রবেশ করুন", en: "Making i'tikaf? Enter the mosque before sunset today", hadith: "itikaf" });
  if (next.month === RAMADAN && next.day >= 21) items.push(next.day % 2
    ? { id: "qadr", bn: "আজ বেজোড় রাত — লাইলাতুল কদর খুঁজুন", en: "An odd night — seek Laylat al-Qadr", hadith: "qadrDua", verse: "97:3", detail: { bn: "রাত জেগে নামাজ, কুরআন ও এই দোয়া বেশি বেশি পড়ুন।", en: "Spend the night in prayer and Quran, and repeat this dua." } }
    : { id: "last-ten-night", bn: "শেষ দশকের রাত — ইবাদতে কাটান", en: "A night of the last ten — spend it in worship", hadith: "lastTen" });
  if (next.month === SHAWWAL && next.day === 1) items.push({
    id: "eid-night", bn: "ঈদের চাঁদের ঘোষণা হলে তাকবির পড়ুন ও ফিতরা আদায় করুন", en: "Once Eid is announced: say takbir and pay sadaqat al-fitr", verse: "2:185", hadith: "fitrah" });
  if (next.month === DHUL_HIJJAH && next.day === 1) items.push({
    id: "ten-begin", bn: "জিলহজের চাঁদের ঘোষণা হলে শ্রেষ্ঠ দশ দিন শুরু", en: "Once Dhul-Hijjah is announced, the best ten days begin", hadith: "tenDays",
    detail: { bn: "যিনি কুরবানি দেবেন, তিনি চাঁদ দেখার আগেই চুল-নখ কেটে নিন।", en: "If you will offer a sacrifice, trim hair and nails before the moon is seen." } });
  if (next.month === DHUL_HIJJAH && next.day === 9) items.push({ ...takbir, id: "takbir-begins", bn: "আগামীকাল ফজর থেকে তাকবিরে তাশরিক শুরু", en: "Takbir after prayers begins at Fajr tomorrow" });
  if (tomorrow === FRIDAY) items.push({ ...kahf, id: "kahf-night", bn: "সূর্যাস্তের পর থেকে সূরা কাহফ ও দরুদ", en: "From sunset: Surah Al-Kahf and salawat" });
  const fast = fastFor({ weekday: tomorrow, hijri: next });
  if (fast.kind === "sunnah") items.push({
    id: "fast-tomorrow", hadith: fast.hadith,
    bn: `আগামীকাল: ${fast.title.bn.replace("আজ ", "")}`, en: `Tomorrow: ${fast.title.en.replace(" today", "")}`,
    detail: { bn: `রাখতে চাইলে আজ রাতে নিয়ত করুন ও সাহরি খান। ${fast.detail.bn}`, en: `To keep it, make your intention tonight and eat suhoor. ${fast.detail.en}` },
  });
  return items;
}

/** Dates people wait for, found by walking the calendar forward. */
export const landmarks: (Text & { id: string; month: number; day: number })[] = [
  { id: "new-year", month: MUHARRAM, day: 1, bn: "হিজরি নববর্ষ", en: "Islamic new year" },
  { id: "ashura", month: MUHARRAM, day: 10, bn: "আশুরা", en: "Ashura" },
  { id: "rabi12", month: RABI_AWWAL, day: 12, bn: "১২ রবিউল আউয়াল", en: "12 Rabi al-Awwal" },
  { id: "miraj", month: RAJAB, day: 26, bn: "শবে মেরাজ (দিবাগত রাত)", en: "Shab-e-Meraj (that night)" },
  { id: "barat", month: SHABAN, day: 14, bn: "শবে বরাত (দিবাগত রাত)", en: "Shab-e-Barat (that night)" },
  { id: "ramadan", month: RAMADAN, day: 1, bn: "রমজান শুরু", en: "Ramadan begins" },
  { id: "last-ten", month: RAMADAN, day: 20, bn: "রমজানের শেষ দশক (দিবাগত রাত থেকে)", en: "Last ten nights of Ramadan (from that night)" },
  { id: "fitr", month: SHAWWAL, day: 1, bn: "ঈদুল ফিতর", en: "Eid al-Fitr" },
  { id: "ten-days", month: DHUL_HIJJAH, day: 1, bn: "জিলহজের শ্রেষ্ঠ দশ দিন শুরু", en: "The best ten days begin" },
  { id: "arafah", month: DHUL_HIJJAH, day: 9, bn: "আরাফার দিন", en: "Day of Arafah" },
  { id: "adha", month: DHUL_HIJJAH, day: 10, bn: "ঈদুল আজহা", en: "Eid al-Adha" },
];
