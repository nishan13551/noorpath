"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
  Dispatch,
  SetStateAction,
} from "react";
import useSWR from "swr";
import { createClient } from "@supabase/supabase-js";
import { initial, Progress, schema, add, dayKey, ReciterId } from "@/lib/progress";
import { Verse, stream, bn, title, reciters } from "@/lib/content";
import { Pause, Play, SkipBack, SkipForward, Repeat, X } from "lucide-react";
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
  wordAudio: (url: string) => void;
  active: string;
  word: number;
  notice: string;
  notify: (s: string) => void;
  user: string | null;
};
const C = createContext<Store | null>(null);
export const useApp = () => useContext(C)!;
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
    [duration, setDuration] = useState(0);
  const audio = useRef<HTMLAudioElement>(null),
    clip = useRef<HTMLAudioElement>(null),
    continuous = useRef(false);
  const [mediaReciter, setMediaReciter] = useState<ReciterId>("7");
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
    try {
      localStorage.setItem(localKey, JSON.stringify(p));
    } catch {
      notify("এই ব্রাউজারে অগ্রগতি সংরক্ষণ করা যাচ্ছে না।");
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
    void audio.current?.play().catch((error) => {
      if (error.name !== "AbortError") notify("অডিও চালানো যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।");
    });
  }
  function play(items: Verse[], index: number, full = false, reciter = mediaReciter) {
    const el = audio.current,
      v = items[index];
    if (!el || !v) return;
    continuous.current = full;
    setMediaReciter(reciter);
    setList(items);
    setAt(index);
    setTime(0);
    setDuration(0);
    el.src = stream(v.audio.url);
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
        if (error.name !== "AbortError") notify("শব্দের অডিও এখন পাওয়া যাচ্ছে না।");
      });
  }
  const current = list[at],
    active = current?.verse_key || "",
    word = playing
      ? current?.audio.segments?.find(
          (s) => time * 1000 >= s[2] && time * 1000 < s[3],
        )?.[1] || 0
      : 0;
  return (
    <C.Provider
      value={{
        p,
        ready: loadedKey === localKey,
        set,
        study,
        toggle,
        play,
        wordAudio,
        active,
        word,
        notice,
        notify,
        user,
      }}
    >
      {offline&&<div role="status" className="offline">আপনি অফলাইনে আছেন। খোলা পাঠ ও স্থানীয় অগ্রগতি ব্যবহার করতে পারবেন।</div>}
      {children}
      <audio ref={clip} preload="none" data-audio="word" />
      <audio
        ref={audio}
        data-audio="recitation"
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => {
          setPlaying(false);
          notify("অডিও চালানো যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।");
        }}
        onEnded={() => {
          if (p.repeat) play(list, at, continuous.current);
          else if (continuous.current && at + 1 < list.length)
            play(list, at + 1, true);
          else setPlaying(false);
        }}
      />
      {current && (
        <aside className="player" aria-label="তিলাওয়াত প্লেয়ার">
          <div className="player-info">
            <strong className="player-title">
              {title(+active.split(":")[0])} · {bn(active)}
            </strong>
            <small className="player-reciter">{reciters[mediaReciter].name}</small>
          </div>
          <div className="player-controls">
            <button
              className="player-btn"
              disabled={!at}
              aria-label="আগের আয়াত"
              onClick={() => play(list, at - 1, continuous.current)}
            >
              <SkipBack size={20} />
            </button>
            <button
              className="player-btn primary"
              aria-label={playing ? "বিরতি" : "শুনুন"}
              onClick={() => playing ? audio.current?.pause() : resumeRecitation()}
            >
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button
              className="player-btn"
              disabled={at === list.length - 1}
              aria-label="পরের আয়াত"
              onClick={() => play(list, at + 1, continuous.current)}
            >
              <SkipForward size={20} />
            </button>
            <input
              className="player-progress"
              aria-label="অডিওর অবস্থান"
              type="range"
              min="0"
              max={duration || 1}
              step=".1"
              value={time}
              onChange={(e) => {
                if (audio.current && duration) {
                  const seconds = +e.target.value;
                  audio.current.currentTime = seconds;
                  setTime(seconds);
                }
              }}
            />
            <select
              className="player-speed"
              aria-label="প্লেব্যাক গতি"
              value={p.speed}
              onChange={(e) => set((o) => ({ ...o, speed: +e.target.value }))}
            >
              {[0.75, 1, 1.25, 1.5].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
            <button
              className="player-btn player-repeat"
              aria-label="আয়াত পুনরাবৃত্তি"
              aria-pressed={p.repeat}
              onClick={() => set((o) => ({ ...o, repeat: !o.repeat }))}
            >
              <Repeat size={20} />
            </button>
            <button
              className="player-btn"
              aria-label="প্লেয়ার বন্ধ করুন"
              onClick={() => {
                audio.current?.pause();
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
