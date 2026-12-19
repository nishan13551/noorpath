"use client";
import { chapters, reciters } from "@/lib/content";
import { nextSurahRepeat, type ReciterId } from "@/lib/progress";
import { useApp, useUI } from "../store";

export function clock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * What the Pulse bar and the Bento orb show and do. With nothing loaded they
 * offer the surah the listener left off at, from where they stopped.
 */
export function useDeck() {
  const app = useApp();
  const { p, set, ready, playerOpen, playerSurah, playerReciter, surahTrack, surahAyah, active, playing, time, duration } = app;
  const { t, number, surah } = useUI();
  const id = playerOpen ? playerSurah : p.resume?.id ?? (+p.last.split(":")[0] || 1);
  const reciter: ReciterId = playerOpen ? playerReciter : p.resume?.reciter ?? p.reciter;
  const resumeFrom = !playerOpen && p.resume?.id === id && p.resume.reciter === reciter ? p.resume.t : 0;
  const chapter = chapters[id - 1] ?? chapters[0];
  const title = surah(id);
  const detail = surahTrack
    ? surahAyah ? `${t("আয়াত", "Ayah")} ${number(surahAyah)} / ${number(chapter.count)}` : `${number(chapter.count)} ${t("আয়াত", "ayahs")}`
    : active ? `${t("আয়াত", "Ayah")} ${number(active.split(":")[1])}` : resumeFrom
      ? t(`${number(clock(resumeFrom))} থেকে চলবে`, `Continues from ${clock(resumeFrom)}`)
      : `${number(chapter.count)} ${t("আয়াত", "ayahs")}`;
  const reciterName = t(reciters[reciter].name, reciters[reciter].en);
  const elapsed = playerOpen ? time : resumeFrom;
  const total = playerOpen ? duration : 0;
  const percent = total ? Math.min(100, (elapsed / total) * 100) : 0;
  const isPlaying = playerOpen && playing;

  function toggle() {
    if (!ready) return;
    if (playerOpen) app.togglePlayback();
    else app.playSurah(id, reciter, true, true, resumeFrom);
  }
  const canStep = (direction: 1 | -1) => ready && (playerOpen ? app.canStep(direction) : direction === 1 ? id < chapters.length : id > 1);
  function step(direction: 1 | -1) {
    if (playerOpen) app.step(direction);
    else app.playSurah(id + direction, reciter, false);
  }
  function chooseReciter(next: ReciterId) {
    set((state) => ({ ...state, reciter: next }));
    if (surahTrack && next !== surahTrack.reciter) app.playSurah(surahTrack.id, next, isPlaying);
  }
  const cycleRepeat = () => set((state) => ({ ...state, surahRepeat: nextSurahRepeat(state.surahRepeat) }));
  const toggleShuffle = () => set((state) => ({ ...state, shuffle: !state.shuffle }));

  return { ...app, id, reciter, chapter, title, detail, reciterName, elapsed, total, percent, isPlaying, toggle, canStep, step, chooseReciter, cycleRepeat, toggleShuffle };
}
