"use client";
import Link from "next/link";
import { AudioLines } from "lucide-react";
import useSWR from "swr";
import { plain } from "@/lib/content";
import { useApp, useUI } from "./store";

type Caption = {
  ayah: number;
  arabic: string;
  bengali: string;
  timing: { start: number; end: number } | null;
};

function captionAt(captions: Caption[], time: number, duration: number) {
  const milliseconds = time * 1000;
  return captions.find(({ timing }, index) => {
    if (!timing || milliseconds < timing.start) return false;
    if (milliseconds < timing.end) return true;
    if (index === captions.length - 1) return duration > 0 && time >= duration;

    // Keep the verse readable through a short breath, without bridging missing
    // timings or claiming that a longer silence is part of a verse.
    const next = captions[index + 1].timing;
    return next && next.start - timing.end <= 1500 && milliseconds < next.start;
  });
}

export default function NowReciting() {
  const { surahTrack, active, time, duration, playing } = useApp();
  const { t, number, surah } = useUI();
  const [chapter, verse] = active.split(":").map(Number);
  const id = surahTrack?.id ?? chapter;
  const { data, error } = useSWR<Caption[]>(
    id ? `/api/recitation-text/${id}${surahTrack ? `?reciter=${surahTrack.reciter}` : ""}` : null,
    async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Recitation text unavailable");
      return response.json();
    },
    { errorRetryCount: 2 },
  );
  const caption = data && (surahTrack ? captionAt(data, time, duration) : data[verse - 1]);
  let message = t("এই অবস্থানে কোনো আয়াত নেই।", "There’s no ayah at this playback position.");
  if (!id) message = t("তিলাওয়াত চালু করলে এখানে আয়াত ও বাংলা অর্থ দেখা যাবে।", "Press play to see each ayah and its Bengali meaning here.");
  else if (error || (surahTrack && data && !data.some(({ timing }) => timing))) {
    message = t("এই তিলাওয়াতের সঙ্গে আয়াত মেলানো যাচ্ছে না।", "Ayah sync is unavailable for this recording.");
  } else if (!data) message = t("আয়াত লোড হচ্ছে…", "Loading ayahs…");
  else if (playing) message = t("এই মুহূর্তে কোনো আয়াত দেখানো যাচ্ছে না।", "No ayah to display at this moment.");

  return (
    <section className="now-reciting" aria-labelledby="now-reciting-title">
      <header>
        <h2 id="now-reciting-title"><AudioLines size={17} aria-hidden="true" /> {t("তিলাওয়াতের সঙ্গে পড়ুন", "Follow the recitation")}</h2>
        {id > 0 && <p>{surah(id)}{caption && ` · ${t("আয়াত", "Ayah")} ${number(caption.ayah)}`}</p>}
      </header>
      {caption ? (
        <>
          <p className="now-reciting-arabic arabic" lang="ar" dir="rtl">{caption.arabic}</p>
          <p className="now-reciting-bengali" lang="bn">{plain(caption.bengali)}</p>
          <Link className="daily-ref" href={`/meaning/${id}/${caption.ayah}`} prefetch={false}>
            {t("অনুবাদ ও টীকা · ড. আবু বকর যাকারিয়া", "Translation & notes · Dr. Abu Bakr Zakaria")}
          </Link>
        </>
      ) : (
        <p className="now-reciting-message">{message}</p>
      )}
    </section>
  );
}
