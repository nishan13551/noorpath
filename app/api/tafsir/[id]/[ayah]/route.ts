import { chapters } from "@/lib/content";
import { isTafsirId, tafsirText } from "@/lib/tafsir";

export async function GET(req: Request, { params }: { params: Promise<{ id: string; ayah: string }> }) {
  const { id: idParam, ayah: ayahParam } = await params;
  const id = Number(idParam);
  const ayah = Number(ayahParam);
  const edition = new URL(req.url).searchParams.get("edition") ?? "ahsanul";
  if (!Number.isInteger(id) || !chapters[id - 1] || !Number.isInteger(ayah) || ayah < 1 || ayah > chapters[id - 1].count || !isTafsirId(edition)) {
    return Response.json({ error: "Invalid ayah or edition" }, { status: 400 });
  }
  try {
    const text = await tafsirText(edition, id, ayah);
    return Response.json({ text }, { headers: { "Cache-Control": "public, max-age=86400, s-maxage=2592000" } });
  } catch {
    return Response.json({ error: "Tafsir unavailable" }, { status: 502 });
  }
}
