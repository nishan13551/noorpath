import { readFile, writeFile } from "node:fs/promises";

const url = "https://api.alquran.cloud/v1/quran/en.transliteration";
const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
if (!response.ok) throw new Error(`Transliteration download failed: ${response.status}`);
const { data: { surahs } } = await response.json();
const chapters = JSON.parse(await readFile(new URL("../data/chapters.json", import.meta.url), "utf8"));
if (surahs.length !== chapters.length) throw new Error("Unexpected surah count");
const verses = chapters.map(({ id, count }, index) => {
  const { number, ayahs } = surahs[index];
  if (number !== id || ayahs.length !== count) throw new Error(`Unexpected surah ${id}`);
  return ayahs.map(({ numberInSurah, text }, ayah) => {
    if (numberInSurah !== ayah + 1 || typeof text !== "string" || !/[a-z]/i.test(text)) {
      throw new Error(`Invalid transliteration for ${id}:${ayah + 1}`);
    }
    return text;
  });
});
const source = "Quran411.com English transliteration via Al Quran Cloud (en.transliteration)";
const body = verses.map((chapter) => JSON.stringify(chapter)).join(",\n");
await writeFile(new URL("../data/ayah-transliteration.json", import.meta.url), `{\n"source": ${JSON.stringify(source)},\n"surahs": [\n${body}\n]\n}\n`);
