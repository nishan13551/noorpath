import { bengaliTranslations } from "@/lib/bengali-translation";
import { chapters, reciterOrder, surahStream } from "@/lib/content";
import { recordingTimings } from "@/lib/recitations";
import { tanzilText } from "@/lib/tanzil";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: param } = await params;
  const id = Number(param);
  const requestedReciter = new URL(req.url).searchParams.get("reciter");
  const reciter = reciterOrder.find((option) => option === requestedReciter);
  if (!Number.isInteger(id) || !chapters[id - 1] || (requestedReciter !== null && !reciter)) {
    return Response.json({ error: "Invalid chapter or reciter" }, { status: 400 });
  }

  const [arabic, translations, recording] = await Promise.all([
    tanzilText(id),
    bengaliTranslations(id),
    reciter ? recordingTimings(id, reciter) : undefined,
  ]);
  if (reciter && recording?.audio_url !== surahStream(id, reciter)) {
    return Response.json({ error: "Recording timings unavailable" }, { status: 503 });
  }
  const timestamps = new Map(recording?.timestamps.map((stamp) => [stamp.verse_key, stamp]));
  return Response.json(arabic.map(({ verse_number, verse_key, text_uthmani }, index) => {
    const stamp = timestamps.get(verse_key);
    let timing = stamp && stamp.timestamp_to > stamp.timestamp_from
      ? { start: stamp.timestamp_from, end: stamp.timestamp_to }
      : null;
    // Alafasy 14:17 has a 131 ms verse marker, but its 16 words span
    // 406145–432340 ms in the same recording. Only override the known bad marker.
    if (id === 14 && verse_number === 17 && reciter === "7" &&
        timing?.start === 405131 && timing.end === 405262) {
      timing = { start: 406145, end: 432340 };
    }
    return {
      ayah: verse_number,
      arabic: text_uthmani,
      bengali: translations[index],
      timing,
    };
  }), { headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400" } });
}
