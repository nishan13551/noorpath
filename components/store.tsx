"use client";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  ReactNode,
  Dispatch,
  SetStateAction,
} from "react";
import useSWR from "swr";
import { getDb } from "@/lib/db";
import { initial, Progress, schema, withDefaults, add, dayKey, ReciterId, nextSurahRepeat } from "@/lib/progress";
import { Verse, stream, reciters, chapters, surahStream } from "@/lib/content";
import { interfaceLanguage } from "@/lib/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListMusic, Pause, Play, SkipBack, SkipForward, Repeat, X } from "lucide-react";
import { UpNext } from "./Listening";
import { SurahRepeatButton } from "./SurahRepeatButton";
import { captionAt, useRecitationText, type Caption } from "./recitationText";
import { surahArtwork } from "./designs/artwork";
import { registerServiceWorker } from "@/lib/offline";
export function useChapter(id: number | null, reciter: ReciterId = "7", keepPreviousData = false) {
  return useSWR<Verse[]>(
    id === null ? null : `/api/chapter/${id}?reciter=${reciter}`,
    async (url: string) => {
      const r = await fetch(url);
      if (!r.ok) throw Error();
      return r.json();
    },
    { revalidateOnFocus: false, shouldRetryOnError: false, keepPreviousData },
  );
}
/** One ayah, e.g. for the verse of the day. */
export function useVerse(key: string | null, reciter: ReciterId = "7") {
  return useSWR<Verse>(
    key === null ? null : `/api/verse/${key.replace(":", "/")}?reciter=${reciter}`,
    async (url: string) => {
      const r = await fetch(url);
      if (!r.ok) throw Error();
      return r.json();
    },
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
}
export type SleepTimer = { kind: "time"; at: number } | { kind: "end" } | null;
/** Repeat ayahs from–to of the playing surah; times 0 means until stopped. */
export type AyahLoop = { id: number; from: number; to: number; times: number; done: number } | null;
type Store = {
  p: Progress;
  ready: boolean;
  set: Dispatch<SetStateAction<Progress>>;
  study: (key: string) => void;
  toggle: (field: "saved" | "bookmarks" | "learned", key: string) => void;
  play: (list: Verse[], at: number, continuous?: boolean, reciter?: ReciterId) => void;
  surahTrack: { id: number; reciter: ReciterId } | null;
  playSurah: (id: number, reciter: ReciterId, autoplay?: boolean, remember?: boolean, start?: number) => void;
  skipSurah: (direction: 1 | -1) => void;
  canSkip: (direction: 1 | -1) => boolean;
  /** Up next: add a surah, take one out, empty it, or play a list (the first now, the rest queued). */
  queueAdd: (id: number) => void;
  queueRemove: (index: number) => void;
  queueClear: () => void;
  playAll: (ids: number[], reciter?: ReciterId) => void;
  surahAyah: number;
  captions: Caption[] | undefined;
  sleep: SleepTimer;
  setSleep: (timer: SleepTimer) => void;
  loop: AyahLoop;
  startLoop: (from: number, to: number, times: number) => void;
  stopLoop: () => void;
  playing: boolean;
  time: number;
  duration: number;
  togglePlayback: () => void;
  seek: (seconds: number) => void;
  seekBy: (seconds: number) => void;
  wordAudio: (url: string) => void;
  active: string;
  word: number;
  notice: string;
  notify: (s: string) => void;
  user: string | null;
  /** The shared player: whether it has something loaded, and what. */
  playerOpen: boolean;
  playerSurah: number;
  playerReciter: ReciterId;
  /** Previous/next surah, or verse when single verses are playing. */
  canStep: (direction: 1 | -1) => boolean;
  step: (direction: 1 | -1) => void;
  closePlayer: () => void;
};
/** A random surah other than the current one, avoiding the last 20 heard. */
function pickRandomSurah(current: number, history: number[]) {
  const all = chapters.map((_, index) => index + 1);
  const recent = new Set([current, ...history.slice(-20)]);
  const fresh = all.filter((id) => !recent.has(id));
  const pool = fresh.length ? fresh : all.filter((id) => id !== current);
  return pool[Math.floor(Math.random() * pool.length)];
}
const C = createContext<Store | null>(null);
export const useApp = () => useContext(C)!;
export const useUI = () => interfaceLanguage(useApp().p.language);
export function Provider({ children }: { children: ReactNode }) {
  const [p, set] = useState(initial),
    [loadedKey, setLoadedKey] = useState(""),
    [offline, setOffline] = useState(false),
    [notice, notify] = useState(""),
    [user, setUser] = useState<string | null>(null);
  const [list, setList] = useState<Verse[]>([]),
    [at, setAt] = useState(0),
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [duration, setDuration] = useState(0),
    [windowStart, setWindowStart] = useState(0),
    [word, setWord] = useState(0);
  const audio = useRef<HTMLAudioElement>(null),
    clip = useRef<HTMLAudioElement>(null),
    continuous = useRef(false);
  const activeTrack = useRef<Verse | null>(null);
  const initialSeek = useRef<number | null>(null);
  const [surahTrack, setSurahTrack] = useState<Store["surahTrack"]>(null);
  const advanceOnEnd = useRef(false);
  // A surah keeps going on a weak connection: the listener wants it playing
  // until they pause, so a dropped stream is reloaded at the same place.
  const wantsPlay = useRef(false);
  const retries = useRef(0);
  const lastGood = useRef(0);
  const pathname = usePathname();
  const [mediaReciter, setMediaReciter] = useState<ReciterId>("7");
  const [sleep, setSleep] = useState<SleepTimer>(null);
  const [loop, setLoop] = useState<AyahLoop>(null);
  const [shuffleHistory, setShuffleHistory] = useState<number[]>([]);
  const { data: captions } = useRecitationText(surahTrack?.id ?? null, surahTrack?.reciter ?? null);
  const surahAyah = surahTrack && captions ? captionAt(captions, time, duration)?.ayah ?? 0 : 0;
  const { t, number, surah } = interfaceLanguage(p.language);
  const localKey = user ? `noor:${user}` : "noor:guest";
  useEffect(() => {
    const pending = getDb();
    if (!pending) return;
    let stop = () => {};
    let cancelled = false;
    void pending.then((db) => {
      if (cancelled) return;
      const { data } = db.auth.onAuthStateChange((_, session) => setUser(session?.user.id || null));
      stop = () => data.subscription.unsubscribe();
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);
  useEffect(() => {
    try {
      set(withDefaults(schema.parse(JSON.parse(localStorage.getItem(localKey) || "{}"))));
    } catch {
      set(initial);
    }
    setLoadedKey(localKey);
  }, [localKey]);
  useEffect(() => {
    if (loadedKey !== localKey) return;
    document.documentElement.dataset.theme = p.dark ? "dark" : "light";
    document.documentElement.dataset.palette = p.palette;
    document.documentElement.dataset.layout = p.layout;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
    document.documentElement.lang = p.language;
    try {
      localStorage.setItem(localKey, JSON.stringify(p));
      localStorage.setItem("noor:look", JSON.stringify({ dark: p.dark, palette: p.palette, layout: p.layout, chosen: p.layoutChosen }));
    } catch {
      notify(p.language === "en" ? "Progress cannot be saved in this browser." : "এই ব্রাউজারে অগ্রগতি সংরক্ষণ করা যাচ্ছে না।");
    }
  }, [p, loadedKey, localKey]);
  useEffect(() => registerServiceWorker(), []);
  // Remember the surah player's place (in 5-second steps) for "continue listening".
  const resumeAt = surahTrack ? (duration > 0 && time >= duration - 3 ? 0 : Math.floor(time / 5) * 5) : null;
  useEffect(() => {
    if (!surahTrack || resumeAt === null) return;
    const { id, reciter } = surahTrack;
    set((old) => {
      if (old.resume?.id === id && old.resume.reciter === reciter && old.resume.t === resumeAt) return old;
      const place = { id, reciter, t: resumeAt };
      return { ...old, resume: place, recent: [place, ...old.recent.filter((item) => item.id !== id)].slice(0, 8) };
    });
  }, [surahTrack, resumeAt]);
  useEffect(()=>{
    const update=()=>setOffline(!navigator.onLine);
    update();window.addEventListener("offline",update);window.addEventListener("online",update);
    return ()=>{window.removeEventListener("offline",update);window.removeEventListener("online",update)};
  },[]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = p.speed;
    if (clip.current) clip.current.playbackRate = p.speed;
  }, [p.speed]);
  useEffect(() => {
    for (const el of [audio.current, clip.current]) {
      if (!el) continue;
      el.volume = p.volume;
      if (el !== audio.current || !el.seeking && initialSeek.current === null) {
        el.muted = p.volume === 0;
      }
    }
  }, [p.volume]);
  const study = (key: string) =>
    set((old) => ({
      ...old,
      last: key,
      studied: add(old.studied, key),
      days: add(old.days, dayKey()),
    }));
  const toggle: Store["toggle"] = (field, key) =>
    set((old) => ({
      ...old,
      [field]: old[field].includes(key)
        ? old[field].filter((x) => x !== key)
        : add(old[field], key),
      days: field === "learned" ? add(old.days, dayKey()) : old.days,
    }));
  function resumeRecitation() {
    clip.current?.pause();
    const el = audio.current;
    if (!el) return;
    if (el.error) el.load();
    const timing = activeTrack.current?.audio.timing;
    if (el.ended || (timing && el.currentTime * 1000 >= timing.end)) {
      el.currentTime = timing ? timing.start / 1000 : 0;
    }
    void el.play().catch((error) => {
      if (error.name !== "AbortError") notify(t("অডিও চালানো যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।", "Could not play the audio. Check your connection."));
    });
  }
  function togglePlayback() {
    if (audio.current?.paused === false) audio.current.pause();
    else resumeRecitation();
  }
  function seek(seconds: number) {
    if (!audio.current || !duration || audio.current.readyState === 0) return;
    if (audio.current.paused) advanceOnEnd.current = false;
    const target = Math.max(0, Math.min(seconds, duration));
    initialSeek.current = null;
    audio.current.currentTime = windowStart + target;
    setTime(target);
  }
  function seekBy(seconds: number) {
    const el = audio.current;
    if (el) seek(el.currentTime - windowStart + seconds);
  }
  function playSurah(id: number, reciter: ReciterId, autoplay = true, remember = true, start = 0) {
    const el = audio.current;
    if (!el || !chapters[id - 1]) return;
    if (remember && surahTrack && surahTrack.id !== id) setShuffleHistory((history) => [...history, surahTrack.id].slice(-50));
    if (surahTrack?.id !== id) setLoop(null);
    advanceOnEnd.current = false;
    activeTrack.current = null;
    initialSeek.current = null;
    setList([]);
    setSurahTrack({ id, reciter });
    setWindowStart(0);
    setTime(start);
    setWord(0);
    const url = surahStream(id, reciter);
    el.pause();
    setPlaying(false);
    // A resumed position is applied once playback starts, like a verse start.
    initialSeek.current = start > 0 ? start : null;
    el.muted = initialSeek.current !== null || p.volume === 0;
    if (el.src !== url) {
      setDuration(0);
      el.src = url;
    } else {
      el.currentTime = start;
      initialSeek.current = null;
      el.muted = p.volume === 0;
      setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    }
    el.playbackRate = p.speed;
    if (autoplay) resumeRecitation();
  }
  const randomSurah = (current: number) => pickRandomSurah(current, shuffleHistory);
  function playNextInQueue(reciter: ReciterId, autoplay = true) {
    const [next, ...rest] = p.queue;
    if (!next) return false;
    set((old) => ({ ...old, queue: rest }));
    playSurah(next, reciter, autoplay);
    return true;
  }
  function queueAdd(id: number) {
    // With nothing loaded, "play next" simply means play.
    if (!surahTrack && !list.length) return playSurah(id, p.reciter);
    set((old) => ({ ...old, queue: [...old.queue, id].slice(-50) }));
    notify(t(`"${surah(id)}" পরে বাজবে`, `"${surah(id)}" added to Up next`));
  }
  function playAll(ids: number[], reciter: ReciterId = p.reciter) {
    const [first, ...rest] = ids;
    if (!first) return;
    set((old) => ({ ...old, queue: rest }));
    playSurah(first, reciter);
  }
  function canSkip(direction: 1 | -1) {
    const id = surahTrack?.id;
    if (!id) return false;
    if (direction === 1) return p.queue.length > 0 || p.shuffle || id < chapters.length;
    return (p.shuffle && shuffleHistory.length > 0) || id > 1;
  }
  function skipSurah(direction: 1 | -1) {
    if (!surahTrack) return;
    const { id, reciter } = surahTrack;
    // The element knows a just-requested play before React state does.
    const playing = Boolean(audio.current && !audio.current.paused);
    if (direction === 1) {
      if (p.queue.length) playNextInQueue(reciter, playing);
      else if (p.shuffle) playSurah(randomSurah(id), reciter, playing);
      else if (id < chapters.length) playSurah(id + 1, reciter, playing);
    } else if (p.shuffle && shuffleHistory.length) {
      const previous = shuffleHistory.at(-1)!;
      setShuffleHistory(shuffleHistory.slice(0, -1));
      playSurah(previous, reciter, playing, false);
    } else if (id > 1) playSurah(id - 1, reciter, playing);
  }
  function stopForSleep() {
    audio.current?.pause();
    clip.current?.pause();
    setSleep(null);
    notify(t("স্লিপ টাইমার: তিলাওয়াত থামানো হয়েছে।", "Sleep timer: playback stopped."));
  }
  const sleepDue = useEffectEvent(stopForSleep);
  useEffect(() => {
    if (sleep?.kind !== "time") return;
    const timer = setTimeout(() => sleepDue(), Math.max(0, sleep.at - Date.now()));
    return () => clearTimeout(timer);
  }, [sleep]);
  function startLoop(from: number, to: number, times: number) {
    const start = captions?.[from - 1]?.timing;
    if (!surahTrack || !start || !audio.current) return;
    setLoop({ id: surahTrack.id, from, to, times, done: 0 });
    audio.current.currentTime = start.start / 1000;
    setTime(start.start / 1000);
    resumeRecitation();
  }
  /** Keeps a surah inside the chosen ayah range; returns true when it jumped. */
  function checkLoop(el: HTMLAudioElement) {
    if (!loop || !surahTrack || loop.id !== surahTrack.id || !captions) return false;
    const start = captions[loop.from - 1]?.timing;
    const end = captions[loop.to - 1]?.timing;
    if (!start || !end || el.seeking || el.currentTime * 1000 < end.end) return false;
    if (loop.times === 0 || loop.done + 1 < loop.times) {
      setLoop({ ...loop, done: loop.done + 1 });
      el.currentTime = start.start / 1000;
      setTime(start.start / 1000);
    } else {
      el.pause();
      setLoop(null);
      notify(t("আয়াত পুনরাবৃত্তি শেষ হয়েছে।", "Ayah repetition finished."));
    }
    return true;
  }
  function play(items: Verse[], index: number, full = false, reciter = mediaReciter, startMode: "manual" | "advance" | "repeat" = "manual") {
    const el = audio.current,
      v = items[index];
    if (!el || !v) return;
    setSurahTrack(null);
    activeTrack.current = v;
    continuous.current = full;
    setMediaReciter(reciter);
    setList(items);
    setAt(index);
    setTime(0);
    setWord(0);
    const timing = v.audio.timing;
    const start = timing && !(full && index === 0 && startMode === "manual") ? timing.start / 1000 : 0;
    setWindowStart(start);
    setDuration(timing ? timing.end / 1000 - start : 0);
    const url = stream(v.audio.url);
    const keepPosition = startMode === "advance" && timing && !el.ended && el.src === url;
    const newSource = el.src !== url;
    // WebKit can stall if a cold media element is asked to seek before play starts.
    initialSeek.current = !keepPosition && start > 0 && (newSource || el.readyState === 0) ? start : null;
    el.muted = initialSeek.current !== null || p.volume === 0;
    if (newSource) el.src = url;
    if (!keepPosition && initialSeek.current === null) el.currentTime = start;
    el.playbackRate = p.speed;
    resumeRecitation();
    study(v.verse_key);
  }
  function wordAudio(url: string) {
    const el = clip.current;
    if (!el) return;
    audio.current?.pause();
    el.pause();
    el.src = stream(url);
    el.playbackRate = p.speed;
    void el
      .play()
      .catch((error) => {
        if (error.name !== "AbortError") notify(t("শব্দের অডিও এখন পাওয়া যাচ্ছে না।", "Word audio is unavailable."));
      });
  }
  /** Reloads a dropped surah stream at the last good position; false when giving up. */
  function reconnect(el: HTMLAudioElement) {
    if (!surahTrack || !wantsPlay.current || retries.current >= 8) return false;
    const src = el.src;
    retries.current += 1;
    if (retries.current === 1) notify(t("সংযোগ দুর্বল — আবার চালু হচ্ছে…", "Weak connection — reconnecting…"));
    setTimeout(() => {
      if (el.src !== src || !wantsPlay.current) return;
      if (!navigator.onLine) {
        // Wait for the connection, then try again.
        window.addEventListener("online", () => reconnect(el) || undefined, { once: true });
        retries.current -= 1;
        return;
      }
      initialSeek.current = lastGood.current > 0 ? lastGood.current : null;
      el.muted = initialSeek.current !== null || p.volume === 0;
      el.load();
      void el.play().catch(() => {
        if (!reconnect(el)) setPlaying(false);
      });
    }, Math.min(1500 * retries.current, 8000));
    return true;
  }
  const stuck = useEffectEvent(() => {
    const el = audio.current;
    if (!el || !surahTrack || !wantsPlay.current || el.paused || el.ended || el.seeking) return false;
    return true;
  });
  const reconnectStalled = useEffectEvent((el: HTMLAudioElement) => { reconnect(el); });
  // If a playing surah makes no progress for 20 seconds, the stream has stalled.
  useEffect(() => {
    if (!surahTrack) return;
    let previous = -1;
    let still = 0;
    const timer = setInterval(() => {
      const el = audio.current;
      if (!el || !stuck()) { still = 0; previous = -1; return; }
      if (el.currentTime === previous) still += 1;
      else still = 0;
      previous = el.currentTime;
      if (still >= 4) {
        still = 0;
        reconnectStalled(el);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [surahTrack]);

  const current = list[at];
  const active = current?.verse_key || "";
  const timing = current?.audio.timing;
  const playerSurah = surahTrack?.id ?? Number(active.split(":")[0]);
  const playerReciter = surahTrack?.reciter ?? mediaReciter;
  const playerOpen = Boolean(current || surahTrack);
  const canStep = (direction: 1 | -1) => surahTrack ? canSkip(direction) : direction === 1 ? at < list.length - 1 : at > 0;
  const step = (direction: 1 | -1) => surahTrack ? skipSurah(direction) : play(list, at + direction, continuous.current);
  function closePlayer() {
    audio.current?.pause();
    activeTrack.current = null;
    setSurahTrack(null);
    setList([]);
  }
  // The Pulse and Bento designs draw their own player.
  const ownPlayer = p.layout === "pulse" || p.layout === "bento";

  function finishVerse(el: HTMLAudioElement) {
    if (!current || activeTrack.current !== current) return;
    if (p.repeat) play(list, at, continuous.current, mediaReciter, "repeat");
    else if (continuous.current && at + 1 < list.length) play(list, at + 1, true, mediaReciter, "advance");
    else if (continuous.current && playerSurah < chapters.length) playSurah(playerSurah + 1, mediaReciter);
    else {
      el.pause();
      setPlaying(false);
      setWord(0);
    }
  }

  function syncPlayback(el: HTMLAudioElement, updateSlider = false) {
    if (surahTrack) {
      if (checkLoop(el)) return;
      // Until a resumed position is applied, keep showing that position.
      if (updateSlider && initialSeek.current === null) setTime(el.currentTime);
      return;
    }
    if (!current || activeTrack.current !== current) return;
    const milliseconds = el.currentTime * 1000;
    if (updateSlider) setTime(Math.max(0, Math.min(duration, el.currentTime - windowStart)));
    if (el.paused || el.seeking || initialSeek.current !== null) {
      setWord(0);
      return;
    }
    if (timing && milliseconds >= timing.end) {
      finishVerse(el);
      return;
    }
    if (timing) {
      setWord(timing.words.find(([, start, end]) => milliseconds >= start && milliseconds < end)?.[0] ?? 0);
    } else {
      setWord(current.audio.segments?.find((segment) => milliseconds >= segment[2] && milliseconds < segment[3])?.[1] ?? 0);
    }
  }

  const trackFrame = useEffectEvent(() => {
    if (audio.current) syncPlayback(audio.current);
  });
  const hasLoop = Boolean(loop);
  useEffect(() => {
    if (!playing || (surahTrack && !hasLoop)) return;
    let frame = 0;
    const tick = () => {
      trackFrame();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, surahTrack, hasLoop]);

  // Lock screen, notification and headset controls.
  const mediaTitle = surahTrack
    ? `${surah(surahTrack.id)}${surahAyah ? ` · ${t("আয়াত", "Ayah")} ${number(surahAyah)}` : ""}`
    : active ? `${surah(playerSurah)} · ${number(active)}` : "";
  const mediaArtist = t(reciters[playerReciter].name, reciters[playerReciter].en);
  const mediaAlbum = surahTrack ? `${surah(playerSurah)} · ${t("নূরপাঠ", "Noorpath")}` : "নূরপাঠ · Noorpath";
  useEffect(() => {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    const cover = mediaTitle ? surahArtwork(playerSurah) : null;
    navigator.mediaSession.metadata = mediaTitle
      ? new MediaMetadata({
          title: mediaTitle,
          artist: mediaArtist,
          album: mediaAlbum,
          artwork: [
            ...(cover ? [{ src: cover, sizes: "512x512", type: "image/png" }] : []),
            { src: "/icons/noorpath-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/noorpath-512.png", sizes: "512x512", type: "image/png" },
          ],
        })
      : null;
  }, [mediaTitle, mediaArtist, mediaAlbum, playerSurah]);
  const mediaAction = useEffectEvent((action: MediaSessionAction, details: MediaSessionActionDetails) => {
    const el = audio.current;
    if (!el) return;
    if (action === "play") resumeRecitation();
    else if (action === "pause") el.pause();
    else if (action === "nexttrack") {
      if (surahTrack) skipSurah(1);
      else if (at + 1 < list.length) play(list, at + 1, continuous.current);
    } else if (action === "previoustrack") {
      if (surahTrack) skipSurah(-1);
      else if (at > 0) play(list, at - 1, continuous.current);
    } else if (action === "seekto" && details.seekTime !== undefined) seek(details.seekTime);
    else if (action === "seekforward") seekBy(details.seekOffset ?? 10);
    else if (action === "seekbackward") seekBy(-(details.seekOffset ?? 10));
  });
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const actions: MediaSessionAction[] = ["play", "pause", "nexttrack", "previoustrack", "seekto", "seekforward", "seekbackward"];
    for (const action of actions) {
      try {
        navigator.mediaSession.setActionHandler(action, (details) => mediaAction(action, details));
      } catch {
        // Older browsers reject actions they do not know.
      }
    }
    return () => actions.forEach((action) => {
      try { navigator.mediaSession.setActionHandler(action, null); } catch {}
    });
  }, []);
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = playing ? "playing" : mediaTitle ? "paused" : "none";
  }, [playing, mediaTitle]);
  const wholeSecond = Math.floor(time);
  useEffect(() => {
    if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!(duration > 0) || !Number.isFinite(duration)) return;
    try {
      navigator.mediaSession.setPositionState({ duration, position: Math.min(Math.max(0, wholeSecond), duration), playbackRate: p.speed });
    } catch {}
  }, [wholeSecond, duration, p.speed]);

  return (
    <C.Provider
      value={{
        p,
        ready: loadedKey === localKey,
        set,
        study,
        toggle,
        play,
        surahTrack,
        playSurah,
        skipSurah,
        canSkip,
        queueAdd,
        queueRemove: (index: number) => set((old) => ({ ...old, queue: old.queue.filter((_, i) => i !== index) })),
        queueClear: () => set((old) => ({ ...old, queue: [] })),
        playAll,
        surahAyah,
        captions,
        sleep,
        setSleep,
        loop,
        startLoop,
        stopLoop: () => setLoop(null),
        playing,
        time,
        duration,
        togglePlayback,
        seek,
        seekBy,
        wordAudio,
        active,
        word: playing ? word : 0,
        notice,
        notify,
        user,
        playerOpen,
        playerSurah,
        playerReciter,
        canStep,
        step,
        closePlayer,
      }}
    >
      {offline && <div role="status" className="offline">{t("আপনি অফলাইনে আছেন। খোলা পাঠ ও স্থানীয় অগ্রগতি ব্যবহার করতে পারবেন।", "You’re offline. Open readings and saved progress are still available.")}</div>}
      {children}
      <audio ref={clip} preload="none" data-audio="word" />
      <audio
        ref={audio}
        data-audio="recitation"
        preload={surahTrack ? "metadata" : "none"}
        onPlay={() => {
          wantsPlay.current = true;
          advanceOnEnd.current = true;
          setPlaying(true);
        }}
        onPlaying={(event) => {
          const el = event.currentTarget;
          const start = initialSeek.current;
          if (start !== null) {
            initialSeek.current = null;
            if (Math.abs(el.currentTime - start) > 0.02) el.currentTime = start;
            else el.muted = p.volume === 0;
          }
          setPlaying(true);
        }}
        onPause={(event) => {
          if (!event.currentTarget.ended && !event.currentTarget.error) wantsPlay.current = false;
          // The browser also fires pause immediately before a natural ended event.
          if (!event.currentTarget.ended) advanceOnEnd.current = false;
          setPlaying(false);
        }}
        onWaiting={() => setWord(0)}
        onTimeUpdate={(e) => {
          if (surahTrack && initialSeek.current === null && e.currentTarget.currentTime > 0) {
            lastGood.current = e.currentTarget.currentTime;
            retries.current = 0;
          }
          syncPlayback(e.currentTarget, true);
        }}
        onSeeked={(event) => {
          if (initialSeek.current === null) event.currentTarget.muted = p.volume === 0;
          syncPlayback(event.currentTarget, true);
        }}
        onDurationChange={(e) => {
          if (!activeTrack.current?.audio.timing && Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
        }}
        onError={(event) => {
          if (reconnect(event.currentTarget)) return;
          setPlaying(false);
          notify(t("অডিও চালানো যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।", "Could not play the audio. Check your connection."));
        }}
        onEnded={(event) => {
          const el = event.currentTarget;
          if (!el.ended) return;
          if (surahTrack?.id === 18) set((old) => ({ ...old, kahfDone: dayKey() }));
          if (surahTrack) {
            const mode = p.surahRepeat;
            if (advanceOnEnd.current && sleep?.kind === "end") {
              setTime(el.currentTime);
              stopForSleep();
            } else if (advanceOnEnd.current && mode === "one") {
              playSurah(surahTrack.id, surahTrack.reciter, true, false);
            } else if (advanceOnEnd.current && p.queue.length) {
              playNextInQueue(surahTrack.reciter);
            } else if (advanceOnEnd.current && mode === "all") {
              const next = p.shuffle ? randomSurah(surahTrack.id) : surahTrack.id < chapters.length ? surahTrack.id + 1 : 1;
              playSurah(next, surahTrack.reciter);
            } else {
              setPlaying(false);
              setTime(el.currentTime);
            }
          } else finishVerse(el);
        }}
      />
      {!ownPlayer && (current || (surahTrack && pathname !== "/")) && (
        <aside className="player" aria-label={t("তিলাওয়াত প্লেয়ার", "Recitation player")}>
          <div className="player-info">
            <strong className="player-title">
              <Link href={`/surah/${surahTrack?.id ?? active.replace(":", "#a")}`}>{surah(playerSurah)}{active && ` · ${number(active)}`}{surahAyah > 0 && ` · ${t("আয়াত", "Ayah")} ${number(surahAyah)}`}</Link>
            </strong>
            <small className="player-reciter">{t(reciters[playerReciter].name, reciters[playerReciter].en)}</small>
          </div>
          <div className="player-controls">
            <button
              className="player-btn"
              disabled={surahTrack ? !canSkip(-1) : !at}
              aria-label={surahTrack ? t("আগের সূরা", "Previous surah") : t("আগের আয়াত", "Previous verse")}
              onClick={() => surahTrack ? skipSurah(-1) : play(list, at - 1, continuous.current)}
            >
              <SkipBack size={20} />
            </button>
            <button
              className="player-btn primary"
              aria-label={playing ? t("বিরতি", "Pause") : t("শুনুন", "Play")}
              onClick={togglePlayback}
            >
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button
              className="player-btn"
              disabled={surahTrack ? !canSkip(1) : at === list.length - 1}
              aria-label={surahTrack ? t("পরের সূরা", "Next surah") : t("পরের আয়াত", "Next verse")}
              onClick={() => surahTrack ? skipSurah(1) : play(list, at + 1, continuous.current)}
            >
              <SkipForward size={20} />
            </button>
            <input
              className="player-progress"
              aria-label={t("অডিওর অবস্থান", "Audio position")}
              type="range"
              min="0"
              max={duration || 1}
              step=".01"
              value={time}
              disabled={!duration}
              onChange={(e) => seek(+e.target.value)}
            />
            <select
              className="player-speed"
              aria-label={t("প্লেব্যাক গতি", "Playback speed")}
              value={p.speed}
              onChange={(e) => set((o) => ({ ...o, speed: +e.target.value }))}
            >
              {[0.75, 1, 1.25, 1.5].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
            {surahTrack && <SurahRepeatButton
              className="player-btn player-repeat"
              mode={p.surahRepeat}
              language={p.language}
              onChange={() => set((o) => ({ ...o, surahRepeat: nextSurahRepeat(o.surahRepeat) }))}
            />}
            {!surahTrack && <button
              className="player-btn player-repeat"
              aria-label={t("আয়াত পুনরাবৃত্তি", "Repeat verse")}
              aria-pressed={p.repeat}
              onClick={() => set((o) => ({ ...o, repeat: !o.repeat }))}
            >
              <Repeat size={20} />
            </button>}
            {p.queue.length > 0 && <>
              <button className="player-btn player-queue" popoverTarget="upnext-popover"
                aria-label={t(`পরে বাজবে: ${number(p.queue.length)}টি সূরা`, `Up next: ${p.queue.length} surah${p.queue.length === 1 ? "" : "s"}`)}>
                <ListMusic size={20} /><span className="player-queue-count" aria-hidden="true">{number(p.queue.length)}</span>
              </button>
              <div id="upnext-popover" className="upnext-popover" popover="auto"><UpNext tone="light" /></div>
            </>}
            <button
              className="player-btn"
              aria-label={t("প্লেয়ার বন্ধ করুন", "Close player")}
              onClick={closePlayer}
            >
              <X size={20} />
            </button>
          </div>
        </aside>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </C.Provider>
  );
}
