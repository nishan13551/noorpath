// Export Quran.com's chapter audio URLs and their matching timestamps.
import { writeFileSync } from "node:fs";

const results = {};
for (const reciter of [1, 7, 97]) {
  for (const surah of [1, 103, 108, 112, 113, 114]) {
    const response = await fetch(`https://api.quran.com/api/v4/chapter_recitations/${reciter}/${surah}?segments=true`);
    if (!response.ok) throw new Error(`Reciter ${reciter}, surah ${surah}: ${response.status}`);
    const { audio_file: audio } = await response.json();
    if (!audio.audio_url || !audio.timestamps.length) throw new Error(`Missing timestamps: ${reciter}/${surah}`);
    results[`${reciter}:${surah}`] = {
      audio_url: audio.audio_url,
      timestamps: audio.timestamps.map(({ verse_key, timestamp_from, timestamp_to, segments }) =>
        ({ verse_key, timestamp_from, timestamp_to, segments })),
    };
  }
}

const lines = Object.entries(results).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
writeFileSync(new URL("../data/recitations.json", import.meta.url), `{\n${lines.join(",\n")}\n}\n`);
