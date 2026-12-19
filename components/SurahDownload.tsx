"use client";
import { useEffect, useState } from "react";
import { CloudDownload, CloudOff, Check } from "lucide-react";
import { surahStream } from "@/lib/content";
import { canDownload, download, removeDownload, useDownloads } from "@/lib/offline";
import type { ReciterId } from "@/lib/progress";
import { useApp, useUI } from "./store";

/** Saves the whole surah recording (and its page and text) for listening without internet. */
export default function SurahDownload({ id, reciter }: { id: number; reciter: ReciterId }) {
  const { notify } = useApp();
  const { t, number, surah } = useUI();
  const downloads = useDownloads();
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(canDownload()), []);
  const url = surahStream(id, reciter);
  const state = downloads[url];
  if (!supported) return null;

  async function toggle() {
    if (state !== undefined) {
      await removeDownload(url);
      if (state === "done") notify(t("ডাউনলোড মুছে ফেলা হয়েছে।", "Download removed."));
      return;
    }
    try {
      const done = await download(url, [
        "/",
        `/surah/${id}`,
        `/api/chapter/${id}?reciter=${reciter}`,
        `/api/recitation-text/${id}?reciter=${reciter}`,
      ]);
      if (done) notify(t(`${surah(id)} অফলাইনে শোনার জন্য সংরক্ষিত।`, `${surah(id)} saved for offline listening.`));
    } catch {
      notify(t("ডাউনলোড করা যায়নি। ইন্টারনেট ও ফোনের জায়গা পরীক্ষা করুন।", "Download failed. Check your connection and storage."));
    }
  }

  const label =
    state === "done"
      ? t("অফলাইনে আছে · মুছুন", "Offline · remove")
      : typeof state === "number"
        ? `${t("ডাউনলোড হচ্ছে", "Downloading")} ${number(Math.round(state * 100))}% · ${t("বাতিল", "cancel")}`
        : t("অফলাইনের জন্য ডাউনলোড", "Download for offline");
  return (
    <button className="btn btn-ghost btn-sm surah-download" aria-pressed={state === "done"} onClick={toggle}>
      {state === "done" ? <Check size={16} /> : typeof state === "number" ? <CloudOff size={16} /> : <CloudDownload size={16} />} {label}
    </button>
  );
}
