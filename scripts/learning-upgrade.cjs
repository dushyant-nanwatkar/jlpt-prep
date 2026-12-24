const fs=require('node:fs');
const path=require('node:path');
const readLevel=(lv)=>new Map(fs.readFileSync(path.join(__dirname,'grammar-'+lv.toLowerCase()+'.txt'),'utf8').trim().split(/\r?\n/).map(line=>{
  const [id,construction,ja,en]=line.split('|');
  if(!id||!construction||!ja||!en)throw Error('Invalid grammar line: '+line);
  return [id,{construction,examples:[{ja,en}]}];
}));
function enrichGrammar(grammar,lessons){
  const sets=Object.fromEntries(['N5','N4','N3'].map(l=>[l,readLevel(l)]));
  const additional=new Map();
  for(const [level,id,ja,en] of require('./grammar-contrasts.cjs')){const key=level+':'+id;if(!additional.has(key))additional.set(key,[]);additional.get(key).push({ja,en});}
  return grammar.map(g=>{
    const curated=sets[g.level].get(String(g.originalIndex));if(!curated)throw Error('Missing grammar '+g.id);
    // Avoid copying mismatched examples out of the old synthetic dataset.
    const relatedLessons=lessons.filter(l=>l.patterns.some(p=>p===g.pattern||p.length>=3&&g.pattern.includes(p))).map(l=>l.id);
    return {...g,legacyExampleCount:g.examples.length,construction:curated.construction,notes:[curated.construction],examples:[...curated.examples,...(additional.get(g.level+':'+g.originalIndex)||[])],relatedLessons,reviewStatus:'authored_pattern_specific_not_native_reviewed'};
  });
}
const rows={
  u:{'う':['わ','い','え','お'],'く':['か','き','け','こ'],'ぐ':['が','ぎ','げ','ご'],'す':['さ','し','せ','そ'],'つ':['た','ち','て','と'],'ぬ':['な','に','ね','の'],'ぶ':['ば','び','べ','ぼ'],'む':['ま','み','め','も'],'る':['ら','り','れ','ろ']},
};
function extended(f){
 const w=f.present;
 if(!w||!f.past)return {};
 if(f.type==='i'){const stem=f.negative_present?.replace(/くない$/,'');if(!stem)return{};return {attributive:w,adverbial:stem+'く',linking:stem+'くて',conditional:stem+'ければ',concessive:stem+'くても',nominalization:stem+'さ'};}
 if(f.type==='na'){const s=w.replace(/だ$/,'');return {attributive:s+'な',adverbial:s+'に',linking:s+'で',conditional:s+'なら',concessive:s+'でも',nominalization:s+'さ'};}
 const te=f.past.endsWith('た')?f.past.slice(0,-1)+'て':f.past.endsWith('だ')?f.past.slice(0,-1)+'で':'';
 const result={te_form:te,tara:f.past+'ら',concessive:te?te+'も':'',progressive:te?te+'いる':'',negative_request:f.negative_present+'で'};
 if(f.type==='u'){
   const last=w.slice(-1),stem=w.slice(0,-1),r=rows.u[last];if(!r)return result;
   const [a,i,e,o]=r;Object.assign(result,{stem:stem+i,potential:stem+e+'る',passive:stem+a+'れる',causative:stem+a+'せる',causative_passive:stem+a+'せられる',volitional:stem+o+'う',conditional:stem+e+'ば',imperative:stem+e});
   if(['ある','有る','在る'].includes(w)){delete result.potential;delete result.passive;delete result.causative;delete result.causative_passive;delete result.imperative;delete result.volitional;delete result.progressive;}
 }else if(f.type==='ru'&&w.endsWith('る')){
   const s=w.slice(0,-1);Object.assign(result,{stem:s,potential:s+'られる',passive:s+'られる',causative:s+'させる',causative_passive:s+'させられる',volitional:s+'よう',conditional:s+'れば',imperative:s+'ろ'});
 }else if(w==='来る'||w==='くる'){
   Object.assign(result,{stem:w==='来る'?'来':'き',potential:w==='来る'?'来られる':'こられる',passive:w==='来る'?'来られる':'こられる',causative:w==='来る'?'来させる':'こさせる',causative_passive:w==='来る'?'来させられる':'こさせられる',volitional:w==='来る'?'来よう':'こよう',conditional:w==='来る'?'来れば':'くれば',imperative:w==='来る'?'来い':'こい'});
 }else if(w.endsWith('する')){
   const s=w.slice(0,-2);Object.assign(result,{stem:s+'し',volitional:s+'しよう',conditional:s+'すれば',imperative:s+'しろ'});
   // For single-kanji lexical suru verbs the potential/passive/causative
   // can be lexicalized or less natural. Avoid asserting an automatic form.
   if(s.length!==1||!/[一-龯]/.test(s)){Object.assign(result,{potential:s+'できる',passive:s+'される',causative:s+'させる',causative_passive:s+'させられる'});}
 }
 return result;
}
const patches={
 '出来る|できる':'V-ichi','上手く|うまく':'Adv','本当に|ほんとうに':'Adv','同時に|どうじに':'Adv','毎月|まいつき':'N','その後|そのあと':'N',
 '不明|ふめい':'な-A','不可能|ふかのう':'な-A','本気|ほんき':'N','通常|つうじょう':'N','素直|すなお':'な-A',
};
const nounWords='中国 生活 出来 一部 生き 学園 出演 週間 勝手 上げ 出し 日本人 資金 身体 動画 名古屋 付近 年度 低下 合わせ 時点 登場 体験 運動 下手 世代 見え 平成 地元 専用 発売 文書 初心者 所有 国内 事業 正義 採用 愛知 発生 開発 機関 目指し 自体 優先 経過 前回 外部 実家 交流 日本語 高校 制作 性能 支持 居酒屋 報道 知り合い 水着 計画 取引 付け 付き 北海道 月曜 初期 指定 導入 心配 特集 食事 食い 真面目 赤字 解説 伝説 割引 強化 機器 車両 危機 資料 資産 教師 入れ 入り 送料 書籍 作り 魔法 法人 皆様 冷凍 冷え 覚え 目覚め 発覚'.split(' ');
function enrichWords(words,inflections){
 const known=new Map();
 for(const w of words.filter(w=>w.origin==='original'&&w.category!=='unresolved')){const key=w.word+'|'+w.reading;if(!known.has(key))known.set(key,new Set());known.get(key).add(w.pos_tag);}
 const posCategory=p=>p.startsWith('V-')?'verb':p.endsWith('-A')?'adjective':p.startsWith('N')?'noun':'other';
 let newlyClassified=0;
 for(const w of words.filter(w=>w.category==='unresolved')){
  const key=w.word+'|'+w.reading;
  let p=patches[key],kind='curated_pos';
  if(!p&&nounWords.includes(w.word))p='N';
  if(!p&&known.get(key)?.size===1){p=[...known.get(key)][0];kind='exact_word_reading_match';}
  if(p){w.pos_tag=p;w.category=posCategory(p);w.classification_status=kind;newlyClassified++;
   // One specifically curated, previously missing ichidan verb.
   if(key==='出来る|できる'){
    const s='出来';inflections.push({...w,type:'ru',present:s+'る',future:s+'る',past:s+'た',negative_present:s+'ない',negative_future:s+'ない',negative_past:s+'なかった',polite_present:s+'ます',polite_future:s+'ます',polite_past:s+'ました',polite_negative_present:s+'ません',polite_negative_future:s+'ません',polite_negative_past:s+'ませんでした',conjugation_status:'rule_generated',example_status:'not_generated'});
   }
   if(p==='な-A'){
    const s=w.word;inflections.push({...w,type:'na',present:s+'だ',future:s+'だ',past:s+'だった',negative_present:s+'ではない',negative_future:s+'ではない',negative_past:s+'ではなかった',polite_present:s+'です',polite_future:s+'です',polite_past:s+'でした',polite_negative_present:s+'ではありません',polite_negative_future:s+'ではありません',polite_negative_past:s+'ではありませんでした',conjugation_status:'rule_generated',example_status:'not_generated'});
   }
  }
 }
 for(const f of inflections)f.extended=extended(f);
 return newlyClassified;
}
module.exports={enrichGrammar,enrichWords};
