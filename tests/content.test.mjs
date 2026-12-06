import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bnPronounce} from '../lib/pronounce.ts';
const read=name=>JSON.parse(readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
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
 const {verses}=read(1),facts=read('morphology');assert.equal(read('pronunciation').length,7);
 for(const v of verses)for(const w of v.words){
  const key=`${v.verse_key}:${w.position}`;assert.ok(facts[key]?.tags.length);
  if(facts[key].count){assert.ok(facts[key].examples.length);assert.ok(facts[key].concordance.startsWith('https://corpus.quran.com/'))}
 }
});
test('Bengali pronunciation aid renders every demo word in Bengali script',()=>{
 for(const id of [1,112,113,114,108,103]){
  for(const v of read(id).verses)for(const w of v.words){
   const hint=bnPronounce(w.text_uthmani);
   assert.match(hint,/\p{Script=Bengali}/u,`${w.text_uthmani} → "${hint}"`);
  }
 }
 assert.equal(bnPronounce('ٱللَّهِ'),'আল্লাহি');
 assert.equal(bnPronounce('ٱلرَّحْمَٰنِ'),'আর-রাহমানি');
 assert.equal(bnPronounce('ٱلْكَوْثَرَ'),'আল-কাউসার');
});
