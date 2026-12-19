"use client";
import Link from "next/link";
import { BookOpen, House, List } from "lucide-react";
import { useUI } from "./store";

export default function NotFound() {
  const { t } = useUI();
  return (
    <div className="container empty not-found">
      <BookOpen aria-hidden="true" />
      <h1>{t("পাতাটি পাওয়া যায়নি", "Page not found")}</h1>
      <p>{t("ঠিকানাটি ভুল হতে পারে, অথবা পাতাটি সরানো হয়েছে।", "The address may be wrong, or the page has moved.")}</p>
      <div className="not-found-actions">
        <Link href="/" className="btn btn-primary"><House size={18} /> {t("হোমে ফিরুন", "Go home")}</Link>
        <Link href="/quran" className="btn btn-secondary"><List size={18} /> {t("সব সূরা", "All surahs")}</Link>
      </div>
    </div>
  );
}
