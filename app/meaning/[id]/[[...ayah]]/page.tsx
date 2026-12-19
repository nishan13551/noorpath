import { notFound } from "next/navigation";
import type { Metadata } from "next";
import MeaningReader from "@/components/MeaningReader";
import { chapters } from "@/lib/content";
import { bengaliMeaning } from "@/lib/bengali-translation";
import { tanzilText } from "@/lib/tanzil";
import { metadataFor } from "@/lib/page-meta";

type Props = { params: Promise<{ id: string; ayah?: string[] }> };

/** The surah and ayah numbers, or null for an address that is not a real ayah. */
function address(id: string, ayah: string[] = []) {
  if (!/^[1-9]\d*$/.test(id) || ayah.length > 1 || (ayah[0] !== undefined && !/^[1-9]\d*$/.test(ayah[0]))) return null;
  const surah = chapters[+id - 1];
  const number = Number(ayah[0] ?? 1);
  return surah && number <= surah.count ? { id: +id, ayah: number } : null;
}

// Rendered on first visit and then served from the cache.
export function generateStaticParams() {
  return [{ id: "1", ayah: [] }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, ayah } = await params;
  return address(id, ayah) ? metadataFor(["meaning", id, ...(ayah ?? [])]) : {};
}

export default async function MeaningPage({ params }: Props) {
  const { id: rawId, ayah: rawAyah } = await params;
  const found = address(rawId, rawAyah);
  if (!found) notFound();
  const { id, ayah } = found;
  const [arabic, passage] = await Promise.all([tanzilText(id), bengaliMeaning(id, ayah)]);
  return <MeaningReader id={id} ayah={ayah} arabic={arabic[ayah - 1].text_uthmani} passage={passage} />;
}
