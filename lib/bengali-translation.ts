import { readFile } from "node:fs/promises";
import path from "node:path";

type Edition = {
  metadata: { translator: string; version: string; publisher: string; source: string };
  verses: [translation: string, notes: string][][];
};

let edition: Promise<Edition> | undefined;

function readEdition() {
  edition ??= readFile(path.join(process.cwd(), "data", "translations", "bengali-zakaria.json"), "utf8")
    .then((text): Edition => JSON.parse(text))
    .catch((error) => {
      edition = undefined;
      throw error;
    });
  return edition;
}

export async function bengaliMeaning(chapter: number, verse: number) {
  const { metadata, verses } = await readEdition();
  const [translation, notes] = verses[chapter - 1][verse - 1];
  return { metadata, translation, notes };
}

export async function bengaliTranslations(chapter: number) {
  const { verses } = await readEdition();
  return verses[chapter - 1].map(([translation]) => translation);
}
