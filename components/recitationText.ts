"use client";
import useSWR from "swr";
import type { ReciterId } from "@/lib/progress";

export type Caption = {
  ayah: number;
  arabic: string;
  bengali: string;
  timing: { start: number; end: number } | null;
};

/** Arabic, Bengali and (for a full-surah recording) per-ayah timestamps. */
export function useRecitationText(id: number | null, reciter: ReciterId | null) {
  return useSWR<Caption[]>(
    id ? `/api/recitation-text/${id}${reciter ? `?reciter=${reciter}` : ""}` : null,
    async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Recitation text unavailable");
      return response.json();
    },
    { errorRetryCount: 2, revalidateOnFocus: false },
  );
}

export function captionAt(captions: Caption[], time: number, duration: number) {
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
