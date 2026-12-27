import { readFile, writeFile } from "node:fs/promises";

const source = "https://api.quran.com/api/v4/quran/translations/19?fields=verse_key";
const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
if (!response.ok) throw new Error(`Could not download Pickthall translation: ${response.status}`);
const { translations } = await response.json();
const chapters = JSON.parse(await readFile(new URL("../data/chapters.json", import.meta.url), "utf8"));
let offset = 0;
const surahs = chapters.map(({ id, count }) => Array.from({ length: count }, (_, index) => {
  const ayah = translations[offset++];
  if (ayah?.verse_key !== `${id}:${index + 1}` || ayah.resource_id !== 19 || !ayah.text?.trim()) {
    throw new Error(`Invalid Pickthall entry for ${id}:${index + 1}`);
  }
  return ayah.text;
}));
if (translations.length !== offset) throw new Error("Unexpected extra translations");
await writeFile(new URL("../data/share-pickthall.json", import.meta.url),
  `{"source":${JSON.stringify(source)},"surahs":[\n${surahs.map((surah) => JSON.stringify(surah)).join(",\n")}\n]}\n`);
