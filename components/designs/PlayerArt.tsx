"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../store";
import { artThemes, drawArt, pickArt, SHUFFLE_EVERY } from "./artThemes";

/** The home player's background: which theme shows, and a way to move to the next one. */
export function usePlayerArt() {
  const { p, set, ready } = useApp();
  const { mode, theme, at } = p.art;
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const known = artThemes.some(({ id }) => id === theme);
  // In shuffle mode a new theme comes every 30 minutes; any mode starts on a theme.
  useEffect(() => {
    if (!ready || !now || mode === "plain") return;
    if (!known || (mode === "shuffle" && now - at >= SHUFFLE_EVERY)) {
      set((o) => ({ ...o, art: { ...o.art, theme: pickArt(o.art.theme), at: Date.now() } }));
    }
  }, [ready, now, mode, at, known, set]);
  const current = ready && mode !== "plain" ? artThemes.find(({ id }) => id === theme) ?? null : null;
  const next = () => set((o) => ({ ...o, art: { ...o.art, theme: pickArt(o.art.theme), at: Date.now() } }));
  const setMode = (mode: "shuffle" | "plain") => set((o) => ({ ...o, art: { ...o.art, mode, at: mode === "shuffle" ? Date.now() : o.art.at } }));
  return { mode, ready, current, next, off: () => setMode("plain"), on: () => setMode("shuffle") };
}

/** Draws the theme behind the card, pausing while it is off screen or the tab is hidden. */
export default function PlayerArt({ id }: { id: string }) {
  const theme = artThemes.find((t) => t.id === id);
  const svg = useMemo(() => (theme ? drawArt(theme) : ""), [theme]);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = true;
    const update = () => el.toggleAttribute("data-paused", !visible || document.hidden);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);
  if (!theme) return null;
  return (
    <span ref={ref} className="player-art" aria-hidden="true">
      <svg key={id} viewBox="0 0 940 270" preserveAspectRatio="xMaxYMid slice" dangerouslySetInnerHTML={{ __html: svg }} />
    </span>
  );
}
