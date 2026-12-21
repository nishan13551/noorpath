import { z } from "zod";

const source = z.object({ verses: z.array(z.object({ verse_key: z.string(), text_uthmani_tajweed: z.string() })) });

/** Tajweed markup for a surah, keyed by ayah ("2:255"), from Quran.com. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 114) return Response.json({ error: "Unknown surah" }, { status: 404 });
  try {
    const response = await fetch(`https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=${id}`, {
      next: { revalidate: 2_592_000 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw Error(String(response.status));
    const { verses } = source.parse(await response.json());
    return Response.json(Object.fromEntries(verses.map((verse) => [verse.verse_key, verse.text_uthmani_tajweed])), {
      headers: { "Cache-Control": "public, max-age=604800, s-maxage=31536000, stale-while-revalidate=86400" },
    });
  } catch {
    return Response.json({ error: "Tajweed text is not available right now." }, { status: 503 });
  }
}
