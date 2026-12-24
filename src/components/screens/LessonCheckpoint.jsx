<<<<<<< HEAD
import React,{useEffect,useId,useRef,useState} from 'react';
=======
<<<<<<< HEAD
import React,{useEffect,useState} from 'react';
=======
import React,{useEffect,useId,useState} from 'react';
>>>>>>> d28bfe5f697415396c62c47c3f4a2a25ef7c4f87
import JapaneseInput from '../ui/JapaneseInput';
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
import {CheckCircle, ChevronLeft, ChevronRight, RotateCcw} from 'lucide-react';

const btn='rounded-xl border border-white/15 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-40 transition';
const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s。．.!！?？]+/g,'');
const keyFor=id=>'nihongo_checkpoint_v1:'+id;
function load(id){try{return JSON.parse(localStorage.getItem(keyFor(id))||'{}')}catch{return {}}}
export default function LessonCheckpoint({lesson,onBack,onContinue,isLast}){
<<<<<<< HEAD
=======
 const answerId=useId();
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
 const [bank,setBank]=useState(null),[error,setError]=useState('');
 const [records,setRecords]=useState(()=>load(lesson.id));
 const [index,setIndex]=useState(0),[answer,setAnswer]=useState(''),[review,setReview]=useState(false),[summary,setSummary]=useState(false);
 const answerInput=useRef(null), lastEnterAt=useRef(0);
 useEffect(()=>{let live=true;fetch('/data/checkpoints/'+lesson.id+'.json').then(r=>{if(!r.ok)throw Error('Could not load checkpoint.');return r.json()}).then(b=>{if(live){setBank(b);const next=b.questions.findIndex(q=>!records[q.id]);setIndex(next<0?0:next);setSummary(next<0)}}).catch(e=>live&&setError(e.message));return()=>{live=false}},[lesson.id]);
 useEffect(()=>{try{localStorage.setItem(keyFor(lesson.id),JSON.stringify(records))}catch{}},[records,lesson.id]);
 const all=bank?.questions||[], answered=all.filter(q=>records[q.id]),correct=answered.filter(q=>records[q.id].correct).length;
 const q=all[index],result=q&&records[q.id],missed=answered.filter(q=>!records[q.id].correct);
 useEffect(()=>{lastEnterAt.current=0;if(q&&q.type!=='mcq'&&!summary){const id=requestAnimationFrame(()=>answerInput.current?.focus({preventScroll:true}));return()=>cancelAnimationFrame(id)}},[index,q?.id,q?.type,summary]);
 const go=i=>{setIndex(i);setAnswer('');setSummary(false)};
 const checkAnswer=()=>{if(!q||!answer.trim()||result)return;const ok=q.accepted.some(a=>normalize(a)===normalize(answer));setRecords(r=>({...r,[q.id]:{answer,correct:ok}}))};
 const check=e=>{e.preventDefault();if(result)next();else checkAnswer()};
 const next=()=>{if(review){const n=all.findIndex((x,i)=>i>index&&records[x.id]&&!records[x.id].correct);if(n>=0)go(n);else setSummary(true)}else if(index+1<all.length)go(index+1);else setSummary(true)};
 const handleTypedEnter=()=>{if(result){lastEnterAt.current=0;next();return}const now=performance.now();if(now-lastEnterAt.current<500){lastEnterAt.current=0;checkAnswer()}else{lastEnterAt.current=now}};
 const restart=()=>{if(window.confirm('Reset answers for this checkpoint only?')){setRecords({});setReview(false);go(0)}};
 return <div className="checkpoint-shell study-panel rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:p-7 space-y-4">
  <div className="flex flex-wrap items-center gap-2 justify-between"><button className={btn} onClick={onBack}><ChevronLeft size={14} className="inline"/> Back to lesson</button><span className="text-xs text-primary uppercase tracking-wider">{lesson.level} · Topic checkpoint</span><button className={btn} onClick={onContinue}>{isLast?'Finish course':'Skip to next lesson'} <ChevronRight size={14} className="inline"/></button></div>
  <h2 className="font-bold text-2xl">{lesson.title}</h2><p className="text-sm text-white/60">50 exercises · 25 multiple choice · 25 fill in the blank · progress saved on this device</p>
  {error?<p role="alert" className="text-red-300">{error}</p>:!bank?<p>Loading your checkpoint…</p>:<>
   <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{answered.length}/{all.length} checked</span><span className="text-emerald-300">{correct} correct · {answered.length?Math.round(correct/answered.length*100):0}% accuracy</span></div>
   <div className="studio-progress-track"><div style={{width:answered.length/all.length*100+'%'}}/></div>
   <div className="checkpoint-grid" aria-label="Question navigation">{all.map((x,i)=><button key={x.id} aria-label={'Question '+(i+1)} aria-current={i===index&&!summary?'step':undefined} className={(i===index&&!summary?'current ':'')+(records[x.id]?(records[x.id].correct?'correct':'incorrect'):'')} onClick={()=>{setReview(false);go(i)}}>{i+1}</button>)}</div>
   {summary?<div className="rounded-xl border border-white/10 p-5 space-y-4"><h3 className="text-xl font-bold">{answered.length===all.length?'Checkpoint complete!':'Checkpoint progress'}</h3><p>{correct} correct, {missed.length} incorrect, {all.length-answered.length} unanswered.</p><div className="flex flex-wrap gap-2">{answered.length<all.length&&<button className={btn} onClick={()=>{setReview(false);go(all.findIndex(x=>!records[x.id]))}}>Resume unanswered</button>}{missed.length>0&&<button className={btn} onClick={()=>{setReview(true);go(all.findIndex(x=>records[x.id]&&!records[x.id].correct))}}>Review incorrect ({missed.length})</button>}<button className={btn} onClick={restart}><RotateCcw size={14} className="inline"/> Restart checkpoint</button><button className="btn-m3 btn-primary rounded-xl px-4 py-2" onClick={onContinue}>{isLast?'Finish course':'Continue to next lesson'}</button></div></div>:
    q&&<form onSubmit={check} className="space-y-4">
      <div className="rounded-xl bg-black/25 border border-white/10 p-4 sm:p-5 space-y-3"><div className="flex justify-between text-xs text-white/55"><span>{review?'Review · ':''}Question {index+1} of {all.length}</span><span>{q.type==='mcq'?'Multiple choice':'Fill in the blank'}</span></div><h3 className="font-semibold text-lg">{q.prompt}</h3>{q.context&&<p className="jp text-2xl leading-relaxed break-words">{q.context}</p>}{q.cue&&<p className="text-white/70 text-sm">Cue: {q.cue}</p>}
<<<<<<< HEAD
      {q.type==='mcq'?<div className="grid sm:grid-cols-2 gap-2" role="group" aria-label="Answer choices">{q.options.map((o,i)=><button type="button" key={o} disabled={!!result} aria-pressed={(result?.answer??answer)===o} onClick={()=>setAnswer(o)} className={'checkpoint-option jp '+(result?(o===q.answer?'correct':o===result.answer?'incorrect':''):(answer===o?'chosen':''))}><span className="text-xs opacity-60">{String.fromCharCode(65+i)}.</span> {o}</button>)}</div>:<><label htmlFor={answerId} className="block text-sm text-white/70">Your answer</label><JapaneseInput key={q.id} ref={answerInput} id={answerId} autoComplete="off" spellCheck={false} className="block w-full jp text-lg mt-2 rounded-xl bg-black/40 border border-white/20 px-4 py-3 outline-none focus:border-primary" value={result?.answer??answer} readOnly={!!result} onEnterWithoutSuggestion={handleTypedEnter} onValueChange={setAnswer} placeholder="Type the missing expression"/></>}
=======
<<<<<<< HEAD
      {q.type==='mcq'?<div className="grid sm:grid-cols-2 gap-2" role="group" aria-label="Answer choices">{q.options.map((o,i)=><button type="button" key={o} disabled={!!result} aria-pressed={(result?.answer??answer)===o} onClick={()=>setAnswer(o)} className={'checkpoint-option jp '+(result?(o===q.answer?'correct':o===result.answer?'incorrect':''):(answer===o?'chosen':''))}><span className="text-xs opacity-60">{String.fromCharCode(65+i)}.</span> {o}</button>)}</div>:<label className="block text-sm text-white/70">Your answer<input aria-label="Your answer" autoComplete="off" spellCheck={false} className="block w-full jp text-lg mt-2 rounded-xl bg-black/40 border border-white/20 px-4 py-3 outline-none focus:border-primary" value={result?.answer??answer} disabled={!!result} onChange={e=>setAnswer(e.target.value)} placeholder="Type the missing expression"/></label>}
=======
      {q.type==='mcq'?<div className="grid sm:grid-cols-2 gap-2" role="group" aria-label="Answer choices">{q.options.map((o,i)=><button type="button" key={o} disabled={!!result} aria-pressed={(result?.answer??answer)===o} onClick={()=>setAnswer(o)} className={'checkpoint-option jp '+(result?(o===q.answer?'correct':o===result.answer?'incorrect':''):(answer===o?'chosen':''))}><span className="text-xs opacity-60">{String.fromCharCode(65+i)}.</span> {o}</button>)}</div>:<><label htmlFor={answerId} className="block text-sm text-white/70">Your answer</label><JapaneseInput key={q.id} id={answerId} autoComplete="off" spellCheck={false} className="block w-full jp text-lg mt-2 rounded-xl bg-black/40 border border-white/20 px-4 py-3 outline-none focus:border-primary" value={result?.answer??answer} disabled={!!result} onValueChange={setAnswer} placeholder="Type the missing expression"/></>}
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
>>>>>>> d28bfe5f697415396c62c47c3f4a2a25ef7c4f87
      {!result&&<button type="submit" disabled={!answer.trim()} className="btn-m3 btn-primary rounded-xl px-5 py-2 disabled:opacity-40">Check answer</button>}
      {result&&<div role="status" className={'rounded-xl p-4 border '+(result.correct?'bg-emerald-500/10 border-emerald-500/30':'bg-amber-500/10 border-amber-500/30')}><h4 className={'font-bold '+(result.correct?'text-emerald-300':'text-amber-300')}>{result.correct?'Correct!':'Not the model answer'}</h4><p className="jp mt-2">Correct answer: <strong>{q.answer}</strong></p><p className="text-sm text-white/80 whitespace-pre-line mt-2 leading-relaxed">{q.explanation}</p>{!result.correct&&q.type==='fill'&&<p className="text-xs text-white/55 mt-2">A valid alternative may exist; compare your wording with the model.</p>}</div>}</div>
      <div className="flex flex-wrap gap-2 items-center"><button type="button" className={btn} disabled={index===0} onClick={()=>go(index-1)}>Previous question</button><button type="button" className={btn} onClick={next}>{index===all.length-1?'View results':'Next question'} <ChevronRight size={14} className="inline"/></button><button type="button" className={btn} onClick={()=>setSummary(true)}>Results</button>{answered.length===all.length&&<span className="text-emerald-300 text-sm flex items-center gap-1"><CheckCircle size={16}/> All checked</span>}</div>
    </form>}
  </>}
 </div>
}
