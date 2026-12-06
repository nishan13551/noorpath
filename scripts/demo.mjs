import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const get=url=>execFileSync('curl',['-fsSL',url],{encoding:'utf8',maxBuffer:80*1024*1024});
const base='https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/chapters/bn';
const source=get('https://raw.githubusercontent.com/Khalidhassan3011/al_quran/main/lib/src/data/full_quran_data.dart');
const glossary=JSON.parse(source.slice(source.indexOf('= [')+2,source.lastIndexOf('];')+1));
const chapters=JSON.parse(get(`${base}/index.json`));
writeFileSync('data/chapters.json',JSON.stringify(chapters.map(c=>({id:c.id,ar:c.name,en:c.transliteration,bn:c.translation,count:c.total_verses,place:c.type==='meccan'?'makkah':'madinah'}))));
for(const id of [1,112,113,114,108,103]){
 const data=JSON.parse(get(`${base}/${id}.json`));
 const verses=data.verses.map(v=>{
 const g=glossary[id-1].ayahs[v.id-1],tokens=v.text.split(/\s+/),segments=g.words_arabic.split('//'),meanings=g.words_bangla.split('//');
 if(g.numberInSurah!==v.id||tokens.length!==segments.length||tokens.length!==meanings.length)throw Error(`Word alignment: ${id}:${v.id}`);
 return {verse_key:`${id}:${v.id}`,verse_number:v.id,text_uthmani:v.text,words:tokens.map((text,i)=>({position:i+1,char_type_name:'word',text_uthmani:text,audio_url:null,translation:{text:meanings[i]},transliteration:{text:segments[i].split('/')[2]||null}})),translations:[{text:v.translation}],audio:{url:`https://everyayah.com/data/Alafasy_128kbps/${String(id).padStart(3,'0')}${String(v.id).padStart(3,'0')}.mp3`}};
 });
 writeFileSync(`data/${id}.json`,JSON.stringify({verses},null,2));
 if(id===1)writeFileSync('data/pronunciation.json',JSON.stringify(glossary[0].ayahs.map(v=>v.pronunciation_bn),null,2));
}
