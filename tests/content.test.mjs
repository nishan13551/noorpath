import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bnPronounce, wordReading} from '../lib/pronounce.ts';
const read=name=>JSON.parse(readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
test('official Tanzil text includes all 114 surahs with the expected ayah numbers', () => {
 const source = readFileSync(new URL('../data/tanzil-uthmani.txt', import.meta.url), 'utf8');
 assert.ok(/Copyright \(C\) 2007-\d{4} Tanzil Project/.test(source));
 const lines = source.split(/\r?\n/).filter((line) => /^\d+\|/.test(line));
 assert.equal(lines.length, 6236);
 let index = 0;
 for (const chapter of read('chapters')) {
  for (let verse = 1; verse <= chapter.count; verse++) {
   const [id, number, text] = lines[index++].split('|');
   assert.equal(Number(id), chapter.id);
   assert.equal(Number(number), verse);
   assert.match(text, /\p{Script=Arabic}/u);
  }
 }
 assert.equal(index, lines.length);
});
test('the QuranEnc Bengali edition covers every numbered ayah', () => {
 const { metadata, verses } = read('translations/bengali-zakaria');
 const chapters = read('chapters');
 assert.equal(metadata.source, 'https://quranenc.com/en/browse/bengali_zakaria');
 assert.match(metadata.version, /^\d+\.\d+\.\d+$/);
 assert.equal(verses.length, chapters.length);
 assert.equal(verses.flat().length, 6236);
 for (const { id, count } of chapters) {
  assert.equal(verses[id - 1].length, count);
  for (const [translation, notes] of verses[id - 1]) {
   assert.match(translation, /\p{Script=Bengali}/u);
   assert.equal(typeof notes, 'string');
  }
 }
});
test('all six demo chapters preserve verse order, text and word alignment',()=>{
 const chapters=read('chapters');assert.equal(chapters.length,114);
 for(const id of [1,112,113,114,108,103]){
  const {verses}=read(id);assert.equal(verses.length,chapters[id-1].count);
  for(const [i,v] of verses.entries()){
   assert.equal(v.verse_key,`${id}:${i+1}`);
   assert.equal(v.words.map(w=>w.text_uthmani).join(' '),v.text_uthmani);
   assert.match(v.translations[0].text,/\p{Script=Bengali}/u);
   for(const [n,w] of v.words.entries()){
    assert.equal(w.position,n+1);assert.match(w.translation.text,/\p{Script=Bengali}/u);
   }
  }
 }
});
test('Al-Fatihah learning references resolve by word position',()=>{
 const {verses}=read(1),facts=read('morphology');assert.ok(verses.every(v=>v.pronunciation));
 for(const v of verses)for(const w of v.words){
  const key=`${v.verse_key}:${w.position}`;assert.ok(facts[key]?.tags.length);
  if(facts[key].count){assert.ok(facts[key].examples.length);assert.ok(facts[key].concordance.startsWith('https://corpus.quran.com/'))}
 }
});
test('Bengali pronunciation aid renders every demo word in Bengali script',()=>{
 for(let id=1;id<=114;id++){
  for(const v of read(id).verses)for(const w of v.words){
   const hint=bnPronounce(w.text_uthmani);
   assert.match(hint,/\p{Script=Bengali}/u,`${w.text_uthmani} → "${hint}"`);
   assert.doesNotMatch(hint,/[\u0600-\u06FF]/u,`${w.text_uthmani} → "${hint}"`);
  }
 }
 assert.equal(bnPronounce('ٱللَّهِ'),'আল্লাহি');
 assert.equal(bnPronounce('ٱلرَّحْمَٰنِ'),'আর-রাহমানি');
 assert.equal(wordReading('ٱلْكَوْثَرَ','al-kawthara',true).bengali,'আল-কাউসার');
});
test('verse-end reading drops the short vowel only at a stop', () => {
 const word = read(1).verses[1].words.at(-1);
 const {text_uthmani: arabic, transliteration: {text}} = word;
 assert.equal(wordReading(arabic, text, false).bengali, 'আল-আলামীনা');
 assert.deepEqual(wordReading(arabic, text, true), {
  bengali: 'আল-আলামীন', latin: text.slice(0, -1), connected: 'আল-আলামীনা',
 });
 assert.equal(wordReading('أَحَدٌ', 'aḥadun', true).latin, 'aḥad');
 assert.equal(wordReading('أَحَدُۢ', 'ahadun', true).latin, 'ahad');
 assert.equal(wordReading('رَحْمَةٌ', 'raḥmatun', true).latin, 'raḥmah');
 assert.equal(wordReading('كِتَابًا', 'kitāban', true).latin, 'kitābā');
});
test('all 114 surahs carry study data that lines up with the chapter list',()=>{
 const chapters=read('chapters');
 const noGloss=new Set(['2:72','2:181','8:6','13:37','15:7','27:20','36:22','37:130','37:164','41:47']);
 const noPronunciation=new Set(['26:1','26:227']);
 for(const {id,count} of chapters){
  const {verses}=read(id);
  assert.equal(verses.length,count,`surah ${id}`);
  for(const v of verses){
   assert.ok(v.words.length&&v.translations[0]?.text,v.verse_key);
   assert.equal(v.words.every(w=>w.translation.text),!noGloss.has(v.verse_key),v.verse_key);
   assert.equal(Boolean(v.pronunciation),!noPronunciation.has(v.verse_key),v.verse_key);
  }
 }
});
