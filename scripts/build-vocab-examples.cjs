const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'../public/data');
const vocab=require('../public/data/vocabulary.json');
const curriculum=require('../public/data/curriculum.json');
const adverbs=require('./adverb-examples.cjs');
const sentences=[...curriculum.lessons.flatMap(l=>l.examples),...curriculum.grammar.flatMap(g=>g.examples),...curriculum.references.flatMap(r=>r.rows.filter(x=>x.ja&&x.en&&/[。！？]$/.test(x.ja)))];
const segmenter=new Intl.Segmenter('ja',{granularity:'word'});
const corpus=sentences.filter(e=>e.ja&&e.en).map(e=>({...e,tokens:new Set([...segmenter.segment(e.ja)].map(x=>x.segment))}));
const result={};
let matched=0,drafts=0;
for(const w of vocab){
 const term=w.japanese;
 const examples=corpus.filter(e=>e.tokens.has(term)).filter((e,i,a)=>a.findIndex(x=>x.ja===e.ja)===i).slice(0,3).map(({ja,en})=>({ja,en,kind:'curriculum'}));
 if(adverbs[w.sourceKey]){const [ja,en]=adverbs[w.sourceKey];examples.unshift({ja,en,kind:'authored'});}
 if(examples.length)matched++;
 if(!examples.length&&w.category==='noun'&&/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u.test(term)&&w.type!=='Pron'){
   examples.push({ja:term+'について調べました。',en:'I looked up information about the topic (gloss: '+w.meaning.split(/[,;]/)[0]+').',kind:'draft'});drafts++;
 }
 if(examples.length)result[w.sourceKey]=examples;
}
fs.writeFileSync(path.join(dir,'vocab-examples.json'),JSON.stringify(result));
console.log({matched,drafts,total:Object.keys(result).length});
