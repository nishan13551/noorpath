import { z } from "zod";
import bundled from "../data/recitations.json";
import { reciters, Verse, words } from "./content";
import type { ReciterId } from "./progress";

const chapterAudio = z.object({
  audio_url: z.url({ protocol: /^https$/ }),
  timestamps: z.array(z.object({
    verse_key: z.string(),
    timestamp_from: z.number().nonnegative(),
    timestamp_to: z.number().positive(),
    segments: z.array(z.array(z.number())).nullish(),
  })),
});

export async function recordingTimings(id: number, reciter: ReciterId) {
  const audioId = reciters[reciter].chapterAudioId;
  const key = `${audioId}:${id}`;
  let source = bundled[key as keyof typeof bundled] as unknown;
  if (!source) {
    try {
      const response = await fetch(`https://api.quran.com/api/v4/chapter_recitations/${audioId}/${id}?segments=true`, {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) return;
      source = (await response.json()).audio_file;
    } catch {
      return;
    }
  }
  const result = chapterAudio.safeParse(source);
  if (result.success) return result.data;
}

export async function attachTimings(verses: Verse[], id: number, reciter: ReciterId) {
  const recording = await recordingTimings(id, reciter);
  if (!recording) return;
  const { audio_url, timestamps } = recording;
  const byVerse = new Map(timestamps.map((stamp) => [stamp.verse_key, stamp]));
  for (const verse of verses) {
    const stamp = byVerse.get(verse.verse_key);
    if (!stamp || stamp.timestamp_to <= stamp.timestamp_from) continue;
    const positions = words(verse).map((word) => word.position);
    const segments: [number, number, number][] = [];
    for (const [position, start, end, extra] of stamp.segments ?? []) {
      if (extra === undefined && positions.includes(position) && start >= 0 && end > start) {
        segments.push([position, start, end]);
      }
    }
    // Incomplete annotations can point to the wrong word (e.g. a repeated phrase).
    const aligned = positions.every((position) => segments.some(([word]) => word === position));
    const start = aligned ? Math.min(stamp.timestamp_from, ...segments.map(([, time]) => time)) : stamp.timestamp_from;
    const end = aligned ? Math.max(stamp.timestamp_to, ...segments.map(([, , time]) => time)) : stamp.timestamp_to;
    verse.audio = { url: audio_url, timing: { start, end, words: aligned ? segments : [] } };
  }
}
