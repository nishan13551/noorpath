import { chapter } from "@/lib/provider";

// Surah text only changes with a new deploy, so browsers keep it for a day and
// Vercel's edge keeps it until the next deploy. If the recitation timings could
// not be fetched this time, cache briefly so the next visit tries again.
const complete = "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400";
const partial = "public, max-age=60, s-maxage=300";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const verses = await chapter(
      Number((await params).id),
      new URL(req.url).searchParams.get("reciter") || "7",
    );
    return Response.json(verses, {
      headers: { "Cache-Control": verses.some((verse) => verse.audio?.timing) ? complete : partial },
    });
  } catch {
    return Response.json(
      { error: "সূরাটি এখন লোড করা যায়নি।" },
      { status: 503 },
    );
  }
}
