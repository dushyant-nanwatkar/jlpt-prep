const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const curriculum = require('../public/data/curriculum.json');
const seeds = {...require('./checkpoint-seeds.cjs'), ...require('./checkpoint-seeds-n4.cjs'), ...require('./checkpoint-seeds-n3.cjs')};
const dir = path.join(__dirname,'../public/data/checkpoints');
fs.mkdirSync(dir,{recursive:true});
const unique = a => [...new Set(a)];
const rotate = (a,n) => a.slice(n%a.length).concat(a.slice(0,n%a.length));
const fallback = ['は','が','を','に','で','の','です','ます','ない','た','て'];
const manifest = [];
for(const l of curriculum.lessons){
  assert.equal(seeds[l.id]?.length,10,l.id);
  const models = seeds[l.id].map((s,i)=>{
    const match=s.match(/^(.*?)\[([^\]]+)\](.*?)~(.+)$/);
    assert.ok(match,l.id+': '+s);
    const [,before,answer,after,cue]=match;
    return {i,answer,cue,blank:before.replace(/^\?\s*/,'')+'＿＿'+after,model:(before+answer+after).replace(/^\?\s*/,''),before:before.replace(/^\?\s*/,''),after};
  });
  const questions=[];
  for(let round=0;round<5;round++)for(const m of models){
    const other=rotate(models,m.i+1).filter(x=>x.i!==m.i);
    const wrong=unique([...other.map(x=>x.answer),...fallback]).filter(x=>x!==m.answer).slice(0,3);
    const opts=(answer,others)=>rotate([answer,...unique(others).filter(x=>x!==answer).slice(0,3)],(m.i+round)%4);
    let q={type:'fill',prompt:'Fill in the missing model expression.',context:m.blank,cue:m.cue,answer:m.answer};
    if(round===1)q={...q,type:'mcq',prompt:'Choose the missing model expression.',options:opts(m.answer,wrong)};
    if(round===2)q={...q,type:'mcq',prompt:'Choose the matching meaning or description.',context:m.model,cue:'',answer:m.cue,options:opts(m.cue,other.map(x=>x.cue))};
    if(round===3)q={...q,prompt:'Replace the expression in brackets with the correct model expression.',context:m.before+'【'+wrong[0]+'】'+m.after};
    if(round===4){
      if(m.i<5)q={...q,type:'mcq',prompt:'Choose the model sentence or statement that matches the cue.',context:'',answer:m.model,options:opts(m.model,other.filter(x=>x.cue!==m.cue).map(x=>x.model))};
      else q={...q,prompt:'Recall the missing expression using the cue and character count.',cue:m.cue+' · '+Array.from(m.answer).length+' characters'};
    }
    q.id=l.id+':'+(round*10+m.i+1);
    q.lessonId=l.id;
    q.accepted=[q.answer];
    q.explanation='Model: '+m.model+'\nMeaning / context: '+m.cue+'\nWhy: '+l.rule;
    if(q.type==='mcq'){assert.equal(q.options.length,4,q.id);assert.equal(new Set(q.options).size,4,q.id);assert.ok(q.options.includes(q.answer),q.id);}
    questions.push(q);
  }
  assert.equal(questions.length,50);assert.equal(questions.filter(q=>q.type==='mcq').length,25);
  const bank={lessonId:l.id,level:l.level,title:l.title,questions};
  fs.writeFileSync(path.join(dir,l.id+'.json'),JSON.stringify(bank));
  manifest.push({lessonId:l.id,level:l.level,title:l.title,count:50,mcq:25,fill:25});
}
fs.writeFileSync(path.join(dir,'index.json'),JSON.stringify({total:manifest.length*50,lessons:manifest},null,2));
console.log('Validated '+manifest.length+' checkpoints, '+manifest.length*50+' items, equal MCQ and fill mix.');
