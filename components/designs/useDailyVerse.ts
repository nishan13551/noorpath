"use client";
import { useEffect, useState } from "react";
import type { Verse } from "@/lib/content";
import { dailyAyahs } from "@/lib/daily";
import { dailyPick } from "@/lib/progress";
import { useApp, useVerse } from "../store";

/** Today's verse: the server's copy first, then the visitor's local day and reciter. */
export function useDailyVerse(daily?: Verse) {
  const { p, ready } = useApp();
  const [key, setKey] = useState<string | null>(daily?.verse_key ?? null);
  useEffect(() => setKey(dailyPick(dailyAyahs)), []);
  const { data, error } = useVerse(ready ? key : null, p.reciter);
  const prebuilt = daily && daily.verse_key === key ? daily : undefined;
  const verse = data ?? prebuilt;
  // The prebuilt verse carries Alafasy's audio; other reciters wait for theirs.
  const playable = data ?? (p.reciter === "7" ? prebuilt : undefined);
  const surah = Number((key ?? "1:1").split(":")[0]);
  return { verse, playable, surah, failed: Boolean(error && !verse) };
}

/** Art colour for a surah tile: a hue that differs from its neighbours. */
export const surahHue = (id: number) => (id * 47) % 360;
