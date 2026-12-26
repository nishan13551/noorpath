"use client";
import { useEffect, useState } from "react";

/** The current time, refreshed every so many milliseconds; null until the page is in the browser. */
export function useNow(every: number) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
