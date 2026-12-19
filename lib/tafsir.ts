import { z } from "zod";

/**
 * Bengali tafsirs from the static Tafsir API (github.com/spa5k/tafsir_api),
 * pinned to one release. Text is shown as published, never edited here.
 */
export const tafsirRelease = "v1.2.3";
export const tafsirEditions = {
  ahsanul: { slug: "bn-tafsir-ahsanul-bayaan", bn: "তাফসীরে আহসানুল বায়ান", en: "Tafsir Ahsanul Bayaan", by: "Bayaan Foundation", source: "https://qul.tarteel.ai/resources/tafsir/32" },
  zakaria: { slug: "bn-tafsir-abu-bakr-zakaria", bn: "তাফসীরে আবু বকর যাকারিয়া", en: "Tafsir Abu Bakr Zakaria", by: "King Fahd Quran Printing Complex", source: "https://qul.tarteel.ai/resources/tafsir/33" },
  mokhtasar: { slug: "bengali-mokhtasar", bn: "আল-মুখতাসার (সংক্ষিপ্ত তাফসীর)", en: "Al-Mukhtasar (abridged explanation)", by: "Tafsir Center for Quranic Studies", source: "https://qul.tarteel.ai/resources/tafsir/267" },
  ibnkathir: { slug: "bn-tafseer-ibn-e-kaseer", bn: "তাফসীর ইবনে কাসীর", en: "Tafsir Ibn Kathir", by: "Tawheed Publication", source: "https://qul.tarteel.ai/resources/tafsir/31" },
  fathulmajid: { slug: "tafisr-fathul-majid-bn", bn: "তাফসীর ফাতহুল মাজীদ", en: "Tafsir Fathul Majid", by: "AbdulRahman Bin Hasan Al-Alshaikh", source: "https://qul.tarteel.ai/resources/tafsir/39" },
} as const;
export type TafsirId = keyof typeof tafsirEditions;
export const tafsirOrder = Object.keys(tafsirEditions) as TafsirId[];
export const isTafsirId = (value: unknown): value is TafsirId => tafsirOrder.includes(value as TafsirId);

/** The commentary for one ayah, or null when the edition gives it with a neighbouring ayah. */
export async function tafsirText(edition: TafsirId, surah: number, ayah: number): Promise<string | null> {
  const { slug } = tafsirEditions[edition];
  const response = await fetch(
    `https://raw.githubusercontent.com/spa5k/tafsir_api/${tafsirRelease}/tafsir/${slug}/${surah}/${ayah}.json`,
    { next: { revalidate: 60 * 60 * 24 * 30 } },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw Error("Tafsir unavailable");
  const { text } = z.object({ text: z.string() }).parse(await response.json());
  return text.trim() || null;
}
