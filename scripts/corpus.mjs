// Import only attested morphology and concordance statistics, never infer a root.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const base='https://corpus.quran.com';
const get=url=>execFileSync('curl',['-fsSL','--max-time','20',url],{encoding:'utf8'});
const result={};
for(const v of JSON.parse(readFileSync('data/1.json')).verses){
 for(const w of v.words.filter(w=>w.char_type_name==='word')){
 const key=`${v.verse_key}:${w.position}`;
 const html=get(`${base}/wordmorphology.jsp?location=(${key})`);
 const cell=html.match(/class="morphologyCell">([\s\S]*?)<\/td>/)?.[1]||'';
 const tags=Array.from(cell.matchAll(/<b class="seg\w+">([A-Z]+)<\/b>/g),m=>m[1]);
 const root=html.match(/triliteral root is[^\n]+?<span class="at">([^<]+)<\/span>/)?.[1];
 const href=html.match(/href="([^"]+)">Concordance<\/a>/)?.[1];
 const entry={tags,root};
 if(href){const concordance=new URL(href,base).href,results=get(concordance);
 const count=results.match(/Results <b>\d+<\/b> to <b>\d+<\/b> of <b>([\d,]+)<\/b>/)?.[1];
 const examples=Array.from(new Set(Array.from(results.matchAll(/class="l">\((\d+:\d+):\d+\)/g),m=>m[1]))).slice(0,3);
 if(count&&examples.length)Object.assign(entry,{concordance,count:Number(count.replaceAll(',','')),examples});}
 result[key]=entry;
 }}
writeFileSync('data/morphology.json',JSON.stringify(result,null,2));
