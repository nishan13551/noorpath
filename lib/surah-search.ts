import { chapters, matchesSurah } from "./content";

function latinKey(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
}

function phoneticKey(text: string) {
  return text.replace(/dh|th/g, "z").replace(/[aeiou]/g, "").replace(/q/g, "k").replace(/(.)\1+/g, "$1");
}

export async function loadPronunciationIndex() {
  const { surahs } = await import("../data/ayah-transliteration.json");
  return surahs.map((verses) => {
    const exact = latinKey(verses.join(" "));
    return { exact, phonetic: phoneticKey(exact) };
  });
}

export function searchSurahs(query: string, index?: Awaited<ReturnType<typeof loadPronunciationIndex>>) {
  const exact = latinKey(query);
  const phonetic = phoneticKey(exact);
  const direct: typeof chapters = [];
  const transliterated: typeof chapters = [];
  const approximate: typeof chapters = [];
  for (const chapter of chapters) {
    const verseText = index?.[chapter.id - 1];
    if (matchesSurah(chapter, query)) direct.push(chapter);
    else if (verseText && exact.length >= 3 && verseText.exact.includes(exact)) transliterated.push(chapter);
    else if (verseText && phonetic.length >= 5 && verseText.phonetic.includes(phonetic)) approximate.push(chapter);
  }
  return [...direct, ...transliterated, ...approximate];
}
