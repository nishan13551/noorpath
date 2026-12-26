// Builds data/today-hadith.json: the hadiths quoted on the Today page.
// Every Arabic, Bengali and English passage is cut from the published editions
// (github.com/fawazahmed0/hadith-api, which carries sunnah.com's texts) and never
// typed here. A passage that cannot be found stops the build.
//
//   node scripts/today-hadith.mjs            download the editions and rebuild
//   HADITH_DIR=/path node scripts/today-hadith.mjs   use local copies ({lang}-{book}.json)
//   node scripts/today-hadith.mjs --check    only compare with the checked-in file
import { readFile, writeFile } from "node:fs/promises";

const books = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"];
const langs = ["ara", "ben", "eng"];

// id: [book, number in the edition, number on sunnah.com, options]
// Options cut the passage: ar/bn/en = [first words, last words]; "" keeps the default end.
// By default Arabic is the quoted speech, Bengali and English what follows "said".
// `told` marks a Companion's report about the Prophet ﷺ rather than his own words.
const spec = {
  // Friday
  fridayBest: ["muslim", 1977, "854", { bn: ["সূর্য উদিত", "সংঘটিত হবে।"] }],
  fridayGhusl: ["bukhari", 883, "883"],
  fridayHour: ["bukhari", 935, "935", { bn: ["এ দিনে এমন", "থাকেন"], en: ["There is an hour", "meet his demand."], ar: ["فيه ساعة", "اياه"] }],
  fridayLastHour: ["abudawud", 1048, "1048", { ar: ["يوم الجمعة ثنتا", "بعد العصر"], bn: ["জুমু‘আহর দিনের বার", "অনুসন্ধান করো।"] }],
  fridaySalawat: ["abudawud", 1047, "1047", { ar: ["ان من افضل", "معروضة على"], bn: ["তোমাদের দিনসমূহের", "আমার কাছে পেশ করা হয়।"], en: ["Among the most excellent", "will be submitted to me."] }],
  fridaySilence: ["bukhari", 934, "934", { bn: ["জুমু‘আহর দিন যখন", ""] }],
  fridayFast: ["bukhari", 1985, "1985", { bn: ["তোমাদের কেউ যেন", "পালন করা যায়)।"] }],
  fridayNight: ["muslim", 2684, "1144"],
  kahfTen: ["muslim", 1883, "809"],
  // Monday, Thursday, Saturday
  mondayBorn: ["muslim", 2750, "1162", { bn: ["ঐদিন আমি", "হয়েছে।"], en: ["It is (the day)", ""] }],
  deedsShown: ["tirmidhi", 747, "747", { bn: ["প্রতি সোমবার", "পছন্দনীয়।"] }],
  deedsPardon: ["muslim", 6547, "2565", { bn: ["মানুষের আমল", ""], en: ["The deeds of people", ""] }],
  thursdayTravel: ["bukhari", 2950, "2950", { told: true, ar: ["ان النبي صلى الله عليه وسلم خرج", "يخرج يوم الخميس"], bn: ["নবী সাল্লাল্লাহু", "পছন্দ করতেন।"], en: ["The Prophet", ""] }],
  saturdayQuba: ["bukhari", 1193, "1193", { told: true, ar: ["كان النبي", "ماشيا وراكبا"], bn: ["নবী সাল্লাল্লাহু", "কখনো সওয়ারীতে।"], en: ["The Prophet", "(sometimes) riding."] }],
  // Monthly fasts
  whiteDays: ["tirmidhi", 761, "761", { ar: ["يا ابا ذر", "وخمس عشرة"], bn: ["হে আবু যার!", "পালন কর।"], en: ["O Abu Dharr!", ""] }],
  threeAdvice: ["bukhari", 1981, "1981", { told: true, ar: ["اوصاني خليلي", "قبل ان انام"], bn: ["আমার বন্ধু", "আদায় করা।"], en: ["My friend", ""] }],
  // The year
  sacredMonths: ["bukhari", 3197, "3197", { ar: ["السنة اثنا عشر", "وشعبان"], bn: ["বারো মাসে এক বছর।", ""], en: ["The year is of twelve", ""] }],
  muharramFast: ["muslim", 2755, "1163"],
  ashuraYear: ["muslim", 2746, "1162", { ar: ["وصيام يوم عاشوراء", "السنة التي قبله"], bn: ["আশুরার সওম", ""], en: ["I seek from Allah that fasting on the day of Ashura", ""] }],
  ashuraNinth: ["muslim", 2667, "1134", { bn: ["আমি যদি", "পালন করব।"], en: ["If I live", "on the 9th"] }],
  ashuraMusa: ["bukhari", 2004, "2004", { told: true, ar: ["قدم النبي", "وامر بصيامه"], bn: ["আল্লাহর রাসূল সাল্লাল্লাহু", ""], en: ["The Prophet", ""] }],
  noOmen: ["bukhari", 5707, "5707", { ar: ["لا عدوى", "من الاسد"], bn: ["রোগের কোন সংক্রমণ", "দূরে থাক।"], en: ["(There is) no", "from a lion."] }],
  mirajPrayer: ["bukhari", 349, "349", { ar: ["هي خمس وهى", "القول لدى"], bn: ["এই পাঁচই", "রদবদল হয় না।"], en: ["These are five prayers", "does not change."] }],
  salawatTen: ["muslim", 912, "408", { en: ["He who blesses", ""] }],
  shabanFast: ["bukhari", 1969, "1969", { told: true, ar: ["فما رايت", "في شعبان"], bn: ["আমি আল্লাহর রাসূল সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম -কে রমাযান", "পালন করতে দেখিনি।"], en: ["I never saw", ""] }],
  shabanDeeds: ["nasai", 2357, "2357", { bn: ["শা'বান মাস রজব", "পালনরত অবস্থায়।"], en: ["That is a month", ""] }],
  midShaban: ["ibnmajah", 1390, "1390", { ar: ["ان الله ليطلع", "مشاحن"], bn: ["আল্লাহ মধ্য", "ক্ষমা করেন।"], en: ["Allah looks down", "Mushahin."] }],
  beforeRamadan: ["bukhari", 1914, "1914"],
  moonRamadan: ["muslim", 2498, "1080", { bn: ["তোমরা (রমাযানের)", "পূর্ণ কর।"], en: ["Do not fast till", ""] }],
  // Ramadan
  ramadanFast: ["bukhari", 38, "38"],
  ramadanNight: ["bukhari", 37, "37", { bn: ["যে ব্যক্তি", "করে দেয়া হয়।"], en: ["Whoever establishes", ""] }],
  suhoor: ["bukhari", 1923, "1923"],
  iftarEarly: ["bukhari", 1957, "1957", { bn: ["লোকেরা যতদিন শীঘ্র", "উপর থাকবে।"] }],
  falseSpeech: ["bukhari", 1903, "1903"],
  feedFasting: ["tirmidhi", 807, "807", { bn: ["কোন রোযা", "কমানো হবে না।"] }],
  lastTen: ["bukhari", 2024, "2024", { told: true, ar: ["كان النبي", "وايقظ اهله"], bn: ["যখন রমাযানের", "জাগিয়ে দিতেন।"], en: ["With the start", ""] }],
  itikaf: ["bukhari", 2026, "2026", { told: true, ar: ["ان النبي", "حتى توفاه الله"], bn: ["নবী সাল্লাল্লাহু", "নিয়মই ছিল।"], en: ["The Prophet (ﷺ) used", "till he died"] }],
  qadrOdd: ["bukhari", 2017, "2017", { bn: ["তোমরা রমাযানের", "অনুসন্ধান কর।"] }],
  qadrDua: ["tirmidhi", 3513, "3513", { ar: ["قولي اللهم", "فاعف عني"], bn: ["তুমি বল", "করে দাও"], en: ["Say: “O Allah", ""] }],
  // Eid al-Fitr and Shawwal
  fitrah: ["bukhari", 1503, "1503", { told: true, ar: ["فرض رسول الله", "الى الصلاة"], bn: ["প্রত্যেক গোলাম", "নির্দেশ দিয়েছেন।"], en: ["Allah's Messenger", "the `Id prayer."] }],
  eidDates: ["bukhari", 953, "953", { told: true, ar: ["كان رسول الله", "تمرات"], bn: ["আল্লাহর রাসূল", "বের হতেন না।"], en: ["Allah's Messenger", "some dates."] }],
  eidRoute: ["bukhari", 986, "986", { told: true, ar: ["كان النبي", "خالف الطريق"], bn: ["নবী সাল্লাল্লাহু", "পথে আসতেন।"], en: ["On the Day of", ""] }],
  eidPrayer: ["bukhari", 989, "989", { told: true, ar: ["ان النبي", "ولا بعدها"], bn: ["নবী সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম বিলাল", "আদায় করেননি।"], en: ["The Prophet (ﷺ) went", ""] }],
  eidNoFast: ["muslim", 2672, "1138", { told: true, ar: ["ان رسول الله", "ويوم الفطر"], bn: ["রসূলুল্লাহ সাল্লাল্লাহু", "ঈদুল ফিতরের দিন।"], en: ["the Messenger of Allah", ""] }],
  twoEids: ["abudawud", 1134, "1134", { ar: ["ان الله قد ابدلكم", "ويوم الفطر"], bn: ["মহান আল্লাহ", "ঈদুল ফিত্বরের দিন।"], en: ["Allah has substituted", ""] }],
  shawwalSix: ["muslim", 2758, "1164", { bn: ["রমযান মাসের", "করার মত।"] }],
  hajjPure: ["bukhari", 1521, "1521"],
  // Dhul Hijjah
  tenDays: ["tirmidhi", 757, "757", { ar: ["ما من ايام", "الايام العشر"], bn: ["এমন কোন দিন", "বেশি প্রিয়।"], en: ["There are no days", "ten days."] }],
  hairNails: ["muslim", 5119, "1977", { ar: ["اذا دخلت العشر", "وبشره شيئا"], bn: ["যখন (যিলহাজ্জ", "কর্তন না করে)।"], en: ["When any one of you", "touched (cut)."] }],
  arafahFast: ["muslim", 2746, "1162", { ar: ["صيام يوم عرفة", "السنة التي بعده"], bn: ["আরাফাহ দিবসের সওম", "ক্ষতিপূরণ হয়ে যাবে।"], en: ["I seek from Allah that fasting on the day of 'Arafa", "coming years"] }],
  arafahFree: ["muslim", 3288, "1348", { bn: ["আরাফাহ দিবসের", "মুক্তি দান করেন।"], en: ["There is no day", "Day of 'Arafa."], ar: ["ما من يوم", "من يوم عرفة"] }],
  arafahDua: ["tirmidhi", 3585, "3585", { ar: ["خير الدعاء", "شيء قدير"], bn: ["আরাফাতের দিনের", "সর্বশক্তিমান”"], en: ["The best of supplication", "over all things."] }],
  adhaPrayerFirst: ["bukhari", 5545, "5545", { ar: ["ان اول", "في شىء"], bn: ["আমাদের এ দিনে", "গণ্য নয়।"], en: ["The first thing", "Nusak (sacrifice)."] }],
  adhaEat: ["ibnmajah", 1756, "1756", { told: true, ar: ["ان رسول الله", "حتى يرجع"], bn: ["রাসূলুল্লাহ সাল্লাল্লাহু", "আহার করতেন না।"], en: ["The Messenger of Allah", ""] }],
  adhaSacrifice: ["bukhari", 5565, "5565", { told: true, ar: ["ضحى النبي", "على صفاحهما"], bn: ["নবী সাল্লাল্লাহু", "যবহ্ করেন।"], en: ["The Prophet", ""] }],
  tashriq: ["muslim", 2677, "1141", { bn: ["আইয়্যামে", "করার দিন।"] }],
  // Every day: to do
  prayerOnTime: ["bukhari", 527, "527", { ar: ["الصلاة على", "وقتها"], bn: ["যথা সময়ে", "সালাত আদায় করা।"], en: ["To offer the prayers", "fixed times."] }],
  twelveRakah: ["muslim", 1695, "728", { bn: ["যে ব্যক্তি", "নির্মাণ করা হয়"], en: ["He who observed", ""] }],
  jamaah: ["muslim", 1491, "656", { bn: ["যে ব্যক্তি", "রাত জেগে সালাত আদায় করল।"], en: ["He who observed", ""] }],
  afterPrayer: ["muslim", 1352, "597"],
  subhan100: ["bukhari", 6405, "6405"],
  twoPhrases: ["bukhari", 6406, "6406"],
  istighfar: ["bukhari", 6306, "6306", { ar: ["اللهم انت ربي", "الذنوب الا انت"], bn: ["হে আল্লাহ! তুমি আমার", "ক্ষমা কর।"], en: ["Allahumma anta", "illa anta."] }],
  lastBaqarah: ["bukhari", 5009, "5009", { bn: ["কেউ যদি", "যথেষ্ট।"] }],
  witr: ["bukhari", 998, "998"],
  duha: ["muslim", 1671, "720"],
  lastThird: ["bukhari", 1145, "1145", { bn: ["মহামহিম", ""], en: ["Our Lord", ""] }],
  threeQuls: ["abudawud", 5082, "5082", { ar: ["قل هو الله", "من كل شىء"], bn: ["তুমি সন্ধ্যায়", "রক্ষা পাবে।"], en: ["Say: \"Say, He is", ""] }],
  learnQuran: ["bukhari", 5027, "5027", { ar: ["خيركم", "وعلمه"], bn: ["তোমাদের মধ্যে", "শিখায়।"] }],
  steadyDeeds: ["bukhari", 6464, "6464"],
  jointCharity: ["bukhari", 2989, "2989", { bn: ["মানুষের প্রত্যেক", "করাও সদাকাহ।"] }],
  cheerfulFace: ["muslim", 6690, "2626", { en: ["Don't consider", ""] }],
  charityNoLoss: ["muslim", 6592, "2588", { bn: ["সদাকাহ করাতে", "করে দেন।"] }],
  heartsDeeds: ["muslim", 6543, "2564"],
  oneBody: ["bukhari", 6011, "6011"],
  loveBrother: ["bukhari", 13, "13", { bn: ["তোমাদের কেউ", "পছন্দ করে।"] }],
  goodWord: ["bukhari", 6018, "6018"],
  twoBlessings: ["bukhari", 6412, "6412", { ar: ["نعمتان", "والفراغ"], bn: ["এমন দু’টি", "আর অবসর।"], en: ["There are two", ""] }],
  // Every day: to avoid
  lying: ["bukhari", 6094, "6094"],
  anger: ["bukhari", 6116, "6116", { told: true, ar: ["ان رجلا قال", "تغضب"], bn: ["এক ব্যক্তি", "রাগ করো না।"], en: ["A man said", ""] }],
  grudges: ["bukhari", 6065, "6065"],
  gossip: ["bukhari", 6056, "6056", { ar: ["لا يدخل", "قتات"], bn: ["চোগলখোর", "প্রবেশ করবে না।"], en: ["A Qattat", ""] }],
  kinship: ["bukhari", 5984, "5984", { bn: ["আত্মীয়তার", "করবে না।"] }],
  oppression: ["bukhari", 2447, "2447", { bn: ["জুলুম কিয়ামতের", "ধারণ করবে।"], en: ["Oppression", ""] }],
  backbiting: ["muslim", 6593, "2589"],
  cheating: ["muslim", 284, "102", { ar: ["من غش", "فليس مني"], bn: ["যে ব্যক্তি ধোকাবাজি", "কোন সম্পর্ক নেই।"], en: ["He who deceives", ""] }],
  pride: ["muslim", 265, "91", { ar: ["لا يدخل الجنة", "من كبر"], bn: ["যার অন্তরে", "প্রবেশ করবে না।"], en: ["He who has", "enter Paradise."] }],
  prayerTimesForbidden: ["muslim", 1929, "831", { told: true, ar: ["ثلاث ساعات", "حتى تغرب"], bn: ["রসূলুল্লাহ সাল্লাল্লাহু", ""], en: ["There were three", ""] }],
};

const strip = /[\u0610-\u061a\u064b-\u065f\u0670\u0640\u200e\u200f\u06d6-\u06ed]/;
const fold = (ch) => ("أإآٱ".includes(ch) ? "ا" : ch === "ى" ? "ى" : ch);
/** Finds words in vocalised Arabic, ignoring vowel marks, commas and quote marks. */
function plainArabic(text) {
  const at = [];
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (strip.test(text[i]) || /["،.‏]/.test(text[i])) continue;
    if (/\s/.test(text[i]) && out.endsWith(" ")) continue;
    out += /\s/.test(text[i]) ? " " : fold(text[i]);
    at.push(i);
  }
  return { out, at };
}
function cutArabic(text, [first, last], id) {
  const { out, at } = plainArabic(text);
  const from = out.indexOf(first);
  const to = last ? out.indexOf(last, from + (last === first ? 0 : first.length - 1)) : -1;
  if (from < 0 || (last && to < 0)) throw Error(`${id}: Arabic "${from < 0 ? first : last}" not found in: ${out.slice(-500)}`);
  let end = last ? at[to + last.length - 1] + 1 : text.length;
  while (end < text.length && strip.test(text[end])) end++;
  return text.slice(at[from], end);
}
function cut(text, words, id, tail) {
  const [first, last] = words.map((word) => word.normalize("NFC"));
  const from = text.indexOf(first);
  if (from < 0) throw Error(`${id}: "${first}" not found in: ${text}`);
  if (!last) return tail(text.slice(from));
  const to = text.indexOf(last, from);
  if (to < 0) throw Error(`${id}: "${last}" not found in: ${text}`);
  return text.slice(from, to + last.length);
}
// Drops the publisher's cross-reference numbers from the end of a passage.
const bnTail = (text) => text.replace(/\s*[([](?=[^()[\]]*(?:[০-৯]{2,}|ইসলাম|আধুনিক|মুসলিম|বুখারী)).*$/su, "").replace(/\s*(?:আধুনিক প্রকাশনী|—|–).*$/su, "");
const tidy = (text) => {
  const clean = text.replace(/[\u200e\u200f]/g, "").replace(/\[\d+\]|[{}]/g, "").replace(/\s+/g, " ").replace(/\s+([.,،।])/g, "$1").replace(/^[\s"'“”‘:]+|[\s"'“”‘’]+$/gu, "").trim();
  // Trimming can take the closing mark of a quotation inside the passage.
  const closed = clean.split("“").length > clean.split("”").length ? `${clean}”` : clean;
  return closed[0].toUpperCase() + closed.slice(1);
};

function build(editions) {
  return Object.fromEntries(Object.entries(spec).map(([id, [book, n, ref, cuts = {}]]) => {
    const [ar, bn, en] = langs.map((lang) => editions[`${lang}-${book}`].get(n));
    if (!ar || !bn || !en) throw Error(`${id}: ${book} ${n} missing`);
    let arabic;
    if (cuts.ar) arabic = cutArabic(ar.text, cuts.ar, id);
    else {
      const from = ar.text.indexOf('"');
      const to = ar.text.lastIndexOf('"');
      if (from < 0 || to <= from) throw Error(`${id}: no quoted Arabic`);
      arabic = ar.text.slice(from + 1, to);
    }
    const said = /(?:বলেছেনঃ|বলেনঃ|বলেছেন যে,|বলেছেন,|শুনেছিঃ|শুনেছেনঃ|করেনঃ)\s*/u.exec(bn.text);
    if (!cuts.bn && !said) throw Error(`${id}: Bengali start not found: ${bn.text}`);
    const bengali = cuts.bn ? cut(bn.text, cuts.bn, id, bnTail) : bnTail(bn.text.slice(said.index + said[0].length));
    const spoke = /(?:said|saying|saying that|observed)(?: \([^)]*\))?\s*[,:]\s*(?=\S)/.exec(en.text);
    if (!cuts.en && !spoke) throw Error(`${id}: English start not found: ${en.text}`);
    const english = cuts.en ? cut(en.text, cuts.en, id, (text) => text) : en.text.slice(spoke.index + spoke[0].length);
    const grades = [...new Set(en.grades.map(({ name, grade }) => `${name}: ${grade}`))];
    return [id, {
      book, ref, ...(cuts.told ? { told: true } : {}),
      ...(grades.length ? { grades } : {}),
      ar: tidy(arabic.replaceAll('"', " ")).replace(/[\s.]+$/, ""), bn: tidy(bengali), en: tidy(english),
    }];
  }));
}

async function edition(name) {
  const dir = process.env.HADITH_DIR;
  const text = dir
    ? await readFile(`${dir}/${name}.json`, "utf8")
    : await (await fetch(`https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/${name}.min.json`)).text();
  return [name, new Map(JSON.parse(text.normalize("NFC")).hadiths.map((hadith) => [hadith.hadithnumber, hadith]))];
}

const editions = Object.fromEntries(await Promise.all(books.flatMap((book) => langs.map((lang) => edition(`${lang}-${book}`)))));
const json = `${JSON.stringify(build(editions), null, 1)}\n`;
const file = new URL("../data/today-hadith.json", import.meta.url);
if (process.argv.includes("--check")) {
  if ((await readFile(file, "utf8")) !== json) throw Error("data/today-hadith.json differs from the published editions");
  console.log("data/today-hadith.json matches the published editions");
} else {
  await writeFile(file, json);
  console.log(`${Object.keys(spec).length} hadiths written`);
}
