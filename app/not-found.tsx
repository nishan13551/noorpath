import type { Metadata } from "next";
import NotFound from "@/components/NotFound";

export const metadata: Metadata = { title: "পাতাটি পাওয়া যায়নি | নূরপাঠ", robots: { index: false } };

export default function NotFoundPage() {
  return <NotFound />;
}
