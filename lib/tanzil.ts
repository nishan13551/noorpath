import { readFile } from "node:fs/promises";
import path from "node:path";
import { chapters, verseTokens, Verse } from "./content";

let textByChapter: Promise<string[][]> | undefined;

export async function tanzilText(id: number) {
  textByChapter ??= readFile(path.join(process.cwd(), "data", "tanzil-uthmani.txt"), "utf8").then((text) => {
    const verses = chapters.map((): string[] => []);
    for (const line of text.split(/\r?\n/)) {
      const entry = /^(\d+)\|(\d+)\|(.+)$/u.exec(line);
      if (!entry) continue;
      verses[Number(entry[1]) - 1][Number(entry[2]) - 1] = entry[3];
    }
    return verses;
  }).catch((error) => {
    textByChapter = undefined;
    throw error;
  });
  const text = (await textByChapter)[id - 1];
  return text.map((line, index) => {
    // Tanzil's numbered text export prefixes the unnumbered basmala to the first ayah.
    const firstAyah = index === 0 && id !== 1 && id !== 9
      ? /^(ب[ِّ]+سْمِ \S+ \S+ ٱلرَّحِيمِ) (.+)$/u.exec(line)
      : null;
    return {
      verse_key: `${id}:${index + 1}`,
      verse_number: index + 1,
      preface: firstAyah?.[1],
      text_uthmani: firstAyah?.[2] ?? line,
    };
  });
}

export async function tanzilChapter(id: number, audioUrl: (verse: number) => string): Promise<Verse[]> {
  return (await tanzilText(id)).map((verse) => ({
    ...verse,
    words: verseTokens(verse.text_uthmani).filter(({ position }) => position !== 0).map(({ text, position }) => ({
      position,
      char_type_name: "word",
      text_uthmani: text,
      audio_url: null,
      translation: { text: "" },
      transliteration: { text: null },
    })),
    translations: [],
    audio: { url: audioUrl(verse.verse_number) },
  }));
}
