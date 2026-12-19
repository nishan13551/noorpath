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
import { createClient } from "@supabase/supabase-js";
import { initial, Progress, schema, add, dayKey, ReciterId, nextSurahRepeat } from "@/lib/progress";
import { Verse, stream, reciters, chapters, surahStream } from "@/lib/content";
import { interfaceLanguage } from "@/lib/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pause, Play, SkipBack, SkipForward, Repeat, X } from "lucide-react";
import { SurahRepeatButton } from "./SurahRepeatButton";
export const db =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      )
    : null;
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
type Store = {
  p: Progress;
  ready: boolean;
  set: Dispatch<SetStateAction<Progress>>;
  study: (key: string) => void;
  toggle: (field: "saved" | "bookmarks" | "learned", key: string) => void;
  play: (list: Verse[], at: number, continuous?: boolean, reciter?: ReciterId) => void;
  surahTrack: { id: number; reciter: ReciterId } | null;
  playSurah: (id: number, reciter: ReciterId, autoplay?: boolean) => void;
  playing: boolean;
  time: number;
  duration: number;
  togglePlayback: () => void;
  seek: (seconds: number) => void;
  wordAudio: (url: string) => void;
  active: string;
  word: number;
  notice: string;
  notify: (s: string) => void;
  user: string | null;
};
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
  const pathname = usePathname();
  const [mediaReciter, setMediaReciter] = useState<ReciterId>("7");
  const { t, number, surah } = interfaceLanguage(p.language);
  const localKey = user ? `noor:${user}` : "noor:guest";
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, session) =>
      setUser(session?.user.id || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    try {
      set(schema.parse(JSON.parse(localStorage.getItem(localKey) || "{}")));
    } catch {
      set(initial);
    }
    setLoadedKey(localKey);
  }, [localKey]);
  useEffect(() => {
    if (loadedKey !== localKey) return;
    document.documentElement.dataset.theme = p.dark ? "dark" : "light";
    document.documentElement.lang = p.language;
    try {
      localStorage.setItem(localKey, JSON.stringify(p));
    } catch {
      notify(p.language === "en" ? "Progress cannot be saved in this browser." : "এই ব্রাউজারে অগ্রগতি সংরক্ষণ করা যাচ্ছে না।");
    }
  }, [p, loadedKey, localKey]);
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
    audio.current.currentTime = windowStart + target;
    setTime(target);
  }
  function playSurah(id: number, reciter: ReciterId, autoplay = true) {
    const el = audio.current;
    if (!el || !chapters[id - 1]) return;
    advanceOnEnd.current = false;
    activeTrack.current = null;
    initialSeek.current = null;
    setList([]);
    setSurahTrack({ id, reciter });
    setWindowStart(0);
    setTime(0);
    setWord(0);
    const url = surahStream(id, reciter);
    el.pause();
    setPlaying(false);
    el.muted = p.volume === 0;
    if (el.src !== url) {
      setDuration(0);
      el.src = url;
    } else {
      el.currentTime = 0;
      setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    }
    el.playbackRate = p.speed;
    if (autoplay) resumeRecitation();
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
  const current = list[at];
  const active = current?.verse_key || "";
  const timing = current?.audio.timing;
  const playerSurah = surahTrack?.id ?? Number(active.split(":")[0]);
  const playerReciter = surahTrack?.reciter ?? mediaReciter;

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
      if (updateSlider) setTime(el.currentTime);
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
  useEffect(() => {
    if (!playing || surahTrack) return;
    let frame = 0;
    const tick = () => {
      trackFrame();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, surahTrack]);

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
        playing,
        time,
        duration,
        togglePlayback,
        seek,
        wordAudio,
        active,
        word: playing ? word : 0,
        notice,
        notify,
        user,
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
          // The browser also fires pause immediately before a natural ended event.
          if (!event.currentTarget.ended) advanceOnEnd.current = false;
          setPlaying(false);
        }}
        onWaiting={() => setWord(0)}
        onTimeUpdate={(e) => syncPlayback(e.currentTarget, true)}
        onSeeked={(event) => {
          if (initialSeek.current === null) event.currentTarget.muted = p.volume === 0;
          syncPlayback(event.currentTarget, true);
        }}
        onDurationChange={(e) => {
          if (!activeTrack.current?.audio.timing && Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
        }}
        onError={() => {
          setPlaying(false);
          notify(t("অডিও চালানো যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।", "Could not play the audio. Check your connection."));
        }}
        onEnded={(event) => {
          const el = event.currentTarget;
          if (!el.ended) return;
          if (surahTrack) {
            const mode = p.surahRepeat;
            if (advanceOnEnd.current && mode === "one") {
              playSurah(surahTrack.id, surahTrack.reciter);
            } else if (advanceOnEnd.current && mode === "all") {
              playSurah(surahTrack.id < chapters.length ? surahTrack.id + 1 : 1, surahTrack.reciter);
            } else {
              setPlaying(false);
              setTime(el.currentTime);
            }
          } else finishVerse(el);
        }}
      />
      {(current || (surahTrack && pathname !== "/")) && (
        <aside className="player" aria-label={t("তিলাওয়াত প্লেয়ার", "Recitation player")}>
          <div className="player-info">
            <strong className="player-title">
              <Link href={`/surah/${surahTrack?.id ?? active.replace(":", "#a")}`}>{surah(playerSurah)}{active && ` · ${number(active)}`}</Link>
            </strong>
            <small className="player-reciter">{t(reciters[playerReciter].name, reciters[playerReciter].en)}</small>
          </div>
          <div className="player-controls">
            <button
              className="player-btn"
              disabled={surahTrack ? playerSurah <= 1 : !at}
              aria-label={surahTrack ? t("আগের সূরা", "Previous surah") : t("আগের আয়াত", "Previous verse")}
              onClick={() => surahTrack ? playSurah(playerSurah - 1, playerReciter, playing) : play(list, at - 1, continuous.current)}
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
              disabled={surahTrack ? playerSurah >= chapters.length : at === list.length - 1}
              aria-label={surahTrack ? t("পরের সূরা", "Next surah") : t("পরের আয়াত", "Next verse")}
              onClick={() => surahTrack ? playSurah(playerSurah + 1, playerReciter, playing) : play(list, at + 1, continuous.current)}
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
            <button
              className="player-btn"
              aria-label={t("প্লেয়ার বন্ধ করুন", "Close player")}
              onClick={() => {
                audio.current?.pause();
                activeTrack.current = null;
                setSurahTrack(null);
                setList([]);
              }}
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
