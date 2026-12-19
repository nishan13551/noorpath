import { chapter } from "@/lib/provider";
import { chapters } from "@/lib/content";

const complete = "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400";
const partial = "public, max-age=60, s-maxage=300";

/** One ayah (for the verse of the day), so the home page does not load a whole long surah. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; ayah: string }> }) {
  const { id, ayah } = await params;
  const surah = Number(id);
  const number = Number(ayah);
  if (!chapters[surah - 1] || !Number.isInteger(number) || number < 1 || number > chapters[surah - 1].count)
    return Response.json({ error: "Not found" }, { status: 404 });
  try {
    const verse = (await chapter(surah, new URL(req.url).searchParams.get("reciter") || "7"))[number - 1];
    if (!verse) throw Error();
    return Response.json(verse, { headers: { "Cache-Control": verse.audio?.timing || !verse.audio ? complete : partial } });
  } catch {
    return Response.json({ error: "আয়াতটি এখন লোড করা যায়নি।" }, { status: 503 });
  }
}
