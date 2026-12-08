import { mkdir, readFile, writeFile } from "node:fs/promises";

// Confirm the edition version at https://quranenc.com/en/home before refreshing.
const version = "1.1.1";
const source = "https://quranenc.com";
const edition = "bengali_zakaria";
const chapters = JSON.parse(await readFile(new URL("../data/chapters.json", import.meta.url), "utf8"));
const verses = [];

// Limit parallel requests to the publisher and validate every numbered ayah.
for (let offset = 0; offset < chapters.length; offset += 4) {
  const batch = await Promise.all(chapters.slice(offset, offset + 4).map(async ({ id, count }) => {
    const response = await fetch(`${source}/api/v1/translation/sura/${edition}/${id}`, {
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`QuranEnc surah ${id}: HTTP ${response.status}`);
    const { result } = await response.json();
    if (!Array.isArray(result) || result.length !== count) throw new Error(`Unexpected verse count for surah ${id}`);
    return result.map(({ sura, aya, translation, footnotes }, index) => {
      if (Number(sura) !== id || Number(aya) !== index + 1 ||
          typeof translation !== "string" || !/\p{Script=Bengali}/u.test(translation) ||
          typeof footnotes !== "string") {
        throw new Error(`Invalid Bengali source entry for ${id}:${index + 1}`);
      }
      return [translation, footnotes];
    });
  }));
  verses.push(...batch);
}

const directory = new URL("../data/translations/", import.meta.url);
await mkdir(directory, { recursive: true });
const metadata = {
  translator: "Dr. Abu Bakr Muhammad Zakaria",
  edition,
  version,
  publisher: "Encyclopedia of the Noble Quran (QuranEnc.com)",
  source: `${source}/en/browse/${edition}`,
};
const body = verses.map((chapter) => JSON.stringify(chapter)).join(",\n");
await writeFile(new URL("bengali-zakaria.json", directory), `{"metadata":${JSON.stringify(metadata)},"verses":[\n${body}\n]}\n`);
console.log(`Saved ${verses.flat().length} ayahs in ${verses.length} surahs from QuranEnc v${version}.`);
