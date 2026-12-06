import { chapter } from "@/lib/provider";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    return Response.json(
      await chapter(
        Number((await params).id),
        new URL(req.url).searchParams.get("reciter") || "7",
      ),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "সূরাটি এখন লোড করা যায়নি।" },
      { status: 503 },
    );
  }
}
