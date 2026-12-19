// Builds the local study data: Arabic + Bengali translation (quran-json 3.1.2) aligned
// word by word with the Bengali glosses and pronunciation from Khalid Hassan / al_quran.
//
//   node scripts/demo.mjs                 # downloads both sources
//   AL_QURAN_DART=path/full_quran_data.dart QURAN_JSON_DIR=path/package/dist/chapters/bn node scripts/demo.mjs
//
// An ayah whose glossary does not split into the same words keeps its Arabic, translation and
// pronunciation, but no word glosses: a gloss is never guessed onto the wrong word.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const get = (url) => execFileSync('curl', ['-fsSL', url], { encoding: 'utf8', maxBuffer: 80 * 1024 * 1024 });
const base = 'https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/chapters/bn';
const quranJson = (file) => process.env.QURAN_JSON_DIR
  ? readFileSync(`${process.env.QURAN_JSON_DIR}/${file}`, 'utf8')
  : get(`${base}/${file}`);
const source = process.env.AL_QURAN_DART
  ? readFileSync(process.env.AL_QURAN_DART, 'utf8')
  : get('https://raw.githubusercontent.com/Khalidhassan3011/al_quran/main/lib/src/data/full_quran_data.dart');
const glossary = JSON.parse(source.slice(source.indexOf('= [') + 2, source.lastIndexOf('];') + 1));
const chapters = JSON.parse(quranJson('index.json'));
writeFileSync('data/chapters.json', JSON.stringify(chapters.map((c) => ({ id: c.id, ar: c.name, en: c.transliteration, bn: c.translation, count: c.total_verses, place: c.type === 'meccan' ? 'makkah' : 'madinah' }))));

const unglossed = [];
for (const { id } of chapters) {
  const data = JSON.parse(quranJson(`${id}.json`));
  const verses = data.verses.map((v) => {
    const g = glossary[id - 1].ayahs[v.id - 1];
    if (g.numberInSurah !== v.id) throw Error(`Ayah numbering: ${id}:${v.id}`);
    const tokens = v.text.split(/\s+/), segments = g.words_arabic.split('//'), meanings = g.words_bangla.split('//');
    const aligned = tokens.length === segments.length && tokens.length === meanings.length;
    if (!aligned) unglossed.push(`${id}:${v.id}`);
    return {
      verse_key: `${id}:${v.id}`,
      verse_number: v.id,
      text_uthmani: v.text,
      ...(typeof g.pronunciation_bn === 'string' && g.pronunciation_bn.trim() ? { pronunciation: g.pronunciation_bn.trim() } : {}),
      words: tokens.map((text, i) => ({
        position: i + 1,
        char_type_name: 'word',
        text_uthmani: text,
        audio_url: null,
        translation: { text: aligned ? meanings[i] : '' },
        transliteration: { text: aligned ? segments[i].split('/')[2] || null : null },
      })),
      translations: [{ text: v.translation }],
      audio: { url: `https://everyayah.com/data/Alafasy_128kbps/${String(id).padStart(3, '0')}${String(v.id).padStart(3, '0')}.mp3` },
    };
  });
  writeFileSync(`data/${id}.json`, JSON.stringify({ verses }));
}
console.log(`Wrote ${chapters.length} surahs; ayahs without word glosses: ${unglossed.join(', ') || 'none'}`);
