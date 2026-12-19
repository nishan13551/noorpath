import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Reader from "@/components/Reader";
import { chapters } from "@/lib/content";
import { live } from "@/lib/provider";
import { metadataFor, readerPreview } from "@/lib/page-meta";

type Props = { params: Promise<{ id: string }> };
const valid = (id: string) => /^\d+$/.test(id) && +id >= 1 && +id <= chapters.length;

export function generateStaticParams() {
  return chapters.map((_, index) => ({ id: String(index + 1) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return valid(id) ? metadataFor(["surah", id]) : {};
}

export default async function SurahPage({ params }: Props) {
  const { id } = await params;
  if (!valid(id)) notFound();
  return <Reader key={id} id={+id} demo={!live} preview={await readerPreview(+id)} />;
}
