"use client";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, ListMusic, ListPlus, Pause, Pencil, Play, Plus, Trash2, X } from "lucide-react";
import { chapters } from "@/lib/content";
import { dayKey } from "@/lib/progress";
import { useApp, useUI } from "./store";
import { SurahArt } from "./designs/PulseShell";

const MAX_LIST = 60;
const newId = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

/** Adds a surah to Up next (or plays it, when nothing is loaded). */
export function PlayNextButton({ id, className = "icon-btn", size = 18 }: { id: number; className?: string; size?: number }) {
  const { queueAdd } = useApp();
  const { t, surah } = useUI();
  return (
    <button type="button" className={className} aria-label={`${t("পরে বাজান", "Play next")}: ${surah(id)}`} onClick={() => queueAdd(id)}>
      <ListPlus size={size} />
    </button>
  );
}

/** The surahs lined up to play after this one. */
export function UpNext() {
  const { p, ready, queueRemove, queueClear, playAll, set } = useApp();
  const { t, number, surah } = useUI();
  const [saved, setSaved] = useState(false);
  if (!p.queue.length) return null;
  function saveAsPlaylist() {
    const name = t(`আমার তালিকা ${number(p.playlists.length + 1)}`, `My playlist ${p.playlists.length + 1}`);
    set((old) => ({ ...old, playlists: [{ id: newId(), name, surahs: old.queue.slice(0, MAX_LIST) }, ...old.playlists].slice(0, 20) }));
    setSaved(true);
  }
  return (
    <section className="pulse-upnext" aria-labelledby="upnext-title">
      <div className="pulse-upnext-head">
        <h3 id="upnext-title"><ListMusic size={16} aria-hidden="true" /> {t("পরে বাজবে", "Up next")} <span>{number(p.queue.length)}</span></h3>
        <button className="chip" disabled={saved} onClick={saveAsPlaylist}>{saved ? t("সংরক্ষিত", "Saved") : t("তালিকা হিসেবে রাখুন", "Save as playlist")}</button>
        <button className="chip" onClick={queueClear}>{t("সব মুছুন", "Clear")}</button>
      </div>
      <ol>
        {p.queue.map((id, index) => (
          <li key={`${id}-${index}`}>
            <SurahArt id={id} size="sm" />
            <button className="pulse-upnext-name" disabled={!ready} onClick={() => playAll(p.queue.slice(index), p.reciter)}>
              <strong>{surah(id)}</strong><small>{number(chapters[id - 1].count)} {t("আয়াত", "ayahs")}</small>
            </button>
            <button className="icon-btn" aria-label={`${t("সরান", "Remove")}: ${surah(id)}`} onClick={() => queueRemove(index)}><X /></button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** On Fridays, a one-tap way to Surah Al-Kahf. */
export function KahfCard() {
  const { ready, playSurah, p, set, surahTrack, playing, togglePlayback } = useApp();
  const { t } = useUI();
  // Decided after mount so the server and browser agree on the first paint.
  const [today, setToday] = useState<{ friday: boolean; key: string } | null>(null);
  useEffect(() => {
    const now = new Date();
    queueMicrotask(() => setToday({ friday: now.getDay() === 5, key: dayKey(now) }));
  }, []);
  if (!today?.friday) return null;
  const done = p.kahfDone === today.key;
  const current = surahTrack?.id === 18;
  return (
    <section className={`pulse-kahf${done ? " done" : ""}`} aria-labelledby="kahf-title">
      <span className="pulse-kahf-art"><SurahArt id={18} /></span>
      <div>
        <h2 id="kahf-title">{t("আজ জুমা — সূরা কাহফ শুনুন", "It's Friday — listen to Al-Kahf")}</h2>
        <p>{done ? t("আজকের কাহফ শেষ হয়েছে। মাশাআল্লাহ!", "You finished Al-Kahf today. Masha'Allah!") : t("জুমার দিনের সুন্নাহ — ১১০ আয়াত", "A Friday sunnah — 110 ayahs")}</p>
        <button className="pulse-kahf-mark" onClick={() => set((old) => ({ ...old, kahfDone: done ? "" : today.key }))}>
          {done ? t("শেষ চিহ্ন সরান", "Undo") : t("পড়েছি — শেষ চিহ্ন দিন", "I read it — mark as done")}
        </button>
      </div>
      {done ? <span className="pulse-kahf-done" role="img" aria-label={t("শেষ", "Done")}><Check /></span> : (
        <button className="pulse-kahf-play" disabled={!ready}
          aria-label={current && playing ? t("বিরতি", "Pause") : t("সূরা কাহফ শুনুন", "Play Al-Kahf")}
          onClick={() => (current ? togglePlayback() : playSurah(18, p.reciter))}>
          {current && playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
      )}
    </section>
  );
}

const presetLists = [
  { id: "morning", bn: "সকাল", en: "Morning", surahs: [1, 36, 55] },
  { id: "sleep", bn: "ঘুমের আগে", en: "Before sleep", surahs: [67, 32, 112, 113, 114] },
  { id: "car", bn: "পথে", en: "On the road", surahs: [18, 56, 78, 87] },
  { id: "short", bn: "ছোট সূরা", en: "Short surahs", surahs: [103, 105, 107, 108, 109, 110, 111, 112, 113, 114] },
];

type Own = { id: string; name: string; surahs: number[] };

/** Rename a playlist, reorder it, and add or remove surahs. */
function PlaylistEditor({ list, onDone }: { list: Own; onDone: () => void }) {
  const { set, surahTrack } = useApp();
  const { t, number, surah } = useUI();
  const update = (change: (old: Own) => Own) =>
    set((old) => ({ ...old, playlists: old.playlists.map((x) => (x.id === list.id ? change(x) : x)) }));
  const move = (index: number, by: number) => update((old) => {
    const surahs = [...old.surahs];
    [surahs[index], surahs[index + by]] = [surahs[index + by], surahs[index]];
    return { ...old, surahs };
  });
  const add = (id: number) => update((old) => ({ ...old, surahs: [...old.surahs, id].slice(0, MAX_LIST) }));
  return (
    <div className="pulse-list-editor">
      <label htmlFor={`name-${list.id}`}>{t("নাম", "Name")}</label>
      <input id={`name-${list.id}`} value={list.name} maxLength={40} onChange={(e) => update((old) => ({ ...old, name: e.target.value }))}
        onBlur={(e) => { if (!e.target.value.trim()) update((old) => ({ ...old, name: t("আমার তালিকা", "My playlist") })); }} />
      <ol>
        {list.surahs.map((id, index) => (
          <li key={`${id}-${index}`}>
            <span className="pulse-list-editor-name">{number(index + 1)}. {surah(id)}</span>
            <button className="icon-btn" disabled={index === 0} aria-label={`${t("উপরে নিন", "Move up")}: ${surah(id)}`} onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
            <button className="icon-btn" disabled={index === list.surahs.length - 1} aria-label={`${t("নিচে নিন", "Move down")}: ${surah(id)}`} onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
            <button className="icon-btn" aria-label={`${t("সরান", "Remove")}: ${surah(id)}`} onClick={() => update((old) => ({ ...old, surahs: old.surahs.filter((_, i) => i !== index) }))}><X size={16} /></button>
          </li>
        ))}
      </ol>
      <div className="pulse-list-editor-add">
        <label htmlFor={`add-${list.id}`}>{t("সূরা যোগ করুন", "Add a surah")}</label>
        <select id={`add-${list.id}`} value="" onChange={(e) => { if (e.target.value) add(Number(e.target.value)); }}>
          <option value="">{t("বেছে নিন…", "Choose…")}</option>
          {chapters.map((c) => <option key={c.id} value={c.id}>{number(c.id)}. {surah(c.id)}</option>)}
        </select>
        {surahTrack && (
          <button className="chip" onClick={() => add(surahTrack.id)}><Plus size={15} /> {t(`এখন বাজছে: ${surah(surahTrack.id)}`, `Now playing: ${surah(surahTrack.id)}`)}</button>
        )}
      </div>
      <button className="pulse-list-save" onClick={onDone}>{t("হয়ে গেছে", "Done")}</button>
    </div>
  );
}

/** Ready-made lists plus the listener's own, each played with one tap. */
export function Playlists() {
  const { ready, playAll, p, set, surahTrack } = useApp();
  const { t, number, surah } = useUI();
  const [naming, setNaming] = useState(false);
  const [editing, setEditing] = useState("");
  const [name, setName] = useState("");
  const draft = [...(surahTrack ? [surahTrack.id] : []), ...p.queue];
  const lists = [
    ...p.playlists.map((list) => ({ ...list, own: true })),
    ...presetLists.map(({ id, bn, en, surahs }) => ({ id, name: t(bn, en), surahs, own: false })),
  ];
  function create(event: React.FormEvent) {
    event.preventDefault();
    const id = newId();
    const title = name.trim() || t(`আমার তালিকা ${number(p.playlists.length + 1)}`, `My playlist ${p.playlists.length + 1}`);
    set((old) => ({ ...old, playlists: [{ id, name: title.slice(0, 40), surahs: draft.slice(0, MAX_LIST) }, ...old.playlists].slice(0, 20) }));
    setName("");
    setNaming(false);
    // An empty list opens straight in the editor so surahs can be added.
    if (!draft.length) setEditing(id);
  }
  return (
    <section className="pulse-shelf pulse-playlists" aria-labelledby="lists-title">
      <div className="pulse-shelf-head">
        <h2 id="lists-title">{t("প্লেলিস্ট", "Playlists")}</h2>
        <button className="view-all pulse-new" aria-expanded={naming} onClick={() => setNaming(!naming)}><Plus size={16} /> {t("নতুন", "New")}</button>
      </div>
      {naming && (
        <form className="pulse-list-form" onSubmit={create}>
          <label htmlFor="list-name">{t("নাম", "Name")}</label>
          <input id="list-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("যেমন: গাড়িতে", "e.g. Car")} autoFocus />
          <p>{draft.length
            ? `${t("শুরুতে থাকবে", "Starts with")}: ${draft.map((id) => surah(id)).join(" · ")}`
            : t("খালি তালিকা — পরে সূরা যোগ করতে পারবেন।", "An empty list — you can add surahs next.")}</p>
          <button className="pulse-list-save" type="submit">{t("তৈরি করুন", "Create")}</button>
        </form>
      )}
      <ul className="pulse-lists">
        {lists.map((list) => (
          <li key={list.id} className={`pulse-list${editing === list.id ? " editing" : ""}`} style={{ "--hue": ((list.surahs[0] ?? 1) * 47) % 360 } as React.CSSProperties}>
            <div className="pulse-list-row">
              <button className="pulse-list-play" disabled={!ready || !list.surahs.length} onClick={() => playAll(list.surahs, p.reciter)}
                aria-label={`${t("চালান", "Play")}: ${list.name}`}>
                <span className="pulse-list-icon"><ListMusic aria-hidden="true" /></span>
                <strong>{list.name}</strong>
                <small>{number(list.surahs.length)} {t("সূরা", "surahs")}{list.surahs.length > 0 && ` · ${list.surahs.slice(0, 3).map((id) => surah(id)).join(", ")}`}</small>
                <Play className="pulse-list-go" size={18} fill="currentColor" aria-hidden="true" />
              </button>
              {list.own && (
                <>
                  <button className="icon-btn" aria-expanded={editing === list.id} aria-label={`${t("সম্পাদনা", "Edit")}: ${list.name}`}
                    onClick={() => setEditing(editing === list.id ? "" : list.id)}><Pencil size={16} /></button>
                  <button className="icon-btn" aria-label={`${t("মুছুন", "Delete")}: ${list.name}`}
                    onClick={() => { if (confirm(t(`"${list.name}" মুছবেন?`, `Delete "${list.name}"?`))) set((old) => ({ ...old, playlists: old.playlists.filter((x) => x.id !== list.id) })); }}>
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
            {list.own && editing === list.id && <PlaylistEditor list={list} onDone={() => setEditing("")} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Repeat a range of ayahs of the playing surah, for memorising. */
export function AyahRepeat() {
  const { ready, surahTrack, surahAyah, captions, loop, startLoop, stopLoop } = useApp();
  const { t, number } = useUI();
  const count = chapters[(surahTrack?.id ?? 1) - 1]?.count ?? 1;
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(0);
  const [times, setTimes] = useState(3);
  if (!surahTrack || !captions?.length) return null;
  const start = from || surahAyah || 1;
  const end = to || Math.min(count, start + 2);
  const options = Array.from({ length: count }, (_, index) => <option key={index} value={index + 1}>{number(index + 1)}</option>);
  return (
    <section className="pulse-repeat" aria-labelledby="pulse-repeat-title">
      <h3 id="pulse-repeat-title">{t("আয়াত রিপিট", "Repeat ayahs")}</h3>
      {loop ? (
        <div className="pulse-repeat-on">
          <p role="status">{t("আয়াত", "Ayah")} {number(loop.from)}–{number(loop.to)} · {loop.times ? `${number(loop.done + 1)}/${number(loop.times)}` : "∞"}</p>
          <button className="chip" onClick={stopLoop}>{t("রিপিট বন্ধ", "Stop repeating")}</button>
        </div>
      ) : (
        <form className="pulse-repeat-form" onSubmit={(event) => {
          event.preventDefault();
          startLoop(Math.min(start, end), Math.max(start, end), times);
        }}>
          <label>{t("থেকে", "From ayah")}<select value={start} onChange={(event) => setFrom(+event.target.value)}>{options}</select></label>
          <label>{t("পর্যন্ত", "To ayah")}<select value={end} onChange={(event) => setTo(+event.target.value)}>{options}</select></label>
          <label>{t("কতবার", "Times")}
            <select value={times} onChange={(event) => setTimes(+event.target.value)}>
              {[2, 3, 5, 7, 10].map((value) => <option key={value} value={value}>{number(value)}</option>)}
              <option value={0}>{t("থামানো পর্যন্ত", "Until stopped")}</option>
            </select>
          </label>
          <button className="chip" disabled={!ready}>{t("শুরু করুন", "Start")}</button>
        </form>
      )}
    </section>
  );
}
