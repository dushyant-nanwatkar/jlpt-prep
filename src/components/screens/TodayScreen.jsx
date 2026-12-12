import React,{useEffect,useState} from 'react';
import { ArrowRight,BookOpen,GraduationCap,Layers,Target,Clock,CheckCircle,Library,Headphones,Flame,ChevronRight } from 'lucide-react';
import { useData } from '../../context/DataContext';

const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
export default function TodayScreen({onNavigate}){
 const {vocabList,learnedVocabCount,dueVocabCount,stats}=useData();
 const [data,setData]=useState(null),[target,setTarget]=useState(()=>read('nihongo_daily_target',30));
 const completed=read('nihongo_curriculum_completed_v1',[]);
 const last=localStorage.getItem('nihongo_curriculum_resume');
 useEffect(()=>{fetch('/data/curriculum.json').then(r=>r.json()).then(setData).catch(()=>{})},[]);
 const lesson=data?.lessons.find(l=>l.id===last&&!completed.includes(l.id))||data?.lessons.find(l=>!completed.includes(l.id));
 const total=data?.lessons.length||88;
 const done=completed.filter(id=>!data||data.lessons.some(l=>l.id===id)).length;
 const pct=Math.round(done/total*100);
 const tasks=[
  {icon:GraduationCap,title:'Review vocabulary',sub:dueVocabCount?dueVocabCount+' cards due for review':'Review or learn new words',time:Math.ceil(target*.4),route:'study',color:'mint'},
  {icon:BookOpen,title:'Continue your course',sub:lesson?.title||'Explore the N5–N3 course',time:Math.ceil(target*.35),route:'curriculum',color:'blue'},
  {icon:Target,title:'Practice active recall',sub:'Use grammar or reference recall',time:Math.max(1,target-Math.ceil(target*.4)-Math.ceil(target*.35)),route:'curriculum/recall',color:'violet'}
 ];
 return <div className="studio-home">
  <div className="studio-intro"><div><div className="studio-eyebrow"><span className="studio-dot"/> YOUR STUDY SPACE</div><h1>Ready to learn Japanese?</h1><p>One small, focused session at a time.</p></div><div className="studio-goal"><Clock size={18}/><div><label htmlFor="daily-goal">Daily study target</label><select id="daily-goal" value={target} onChange={e=>{const v=Number(e.target.value);setTarget(v);localStorage.setItem('nihongo_daily_target',JSON.stringify(v))}}>{[15,30,45,60,90].map(n=><option value={n} key={n}>{n} minutes</option>)}</select></div></div></div>
  <div className="studio-home-grid"><section className="studio-card studio-continue"><div className="studio-eyebrow">CONTINUE LEARNING</div><div className="studio-lesson-tag">{lesson?.level||'N5'} · {lesson?.unit||'Foundations'}</div><h2>{lesson?.title||'Japanese Learning Path'}</h2><p>{lesson?.goal||'Learn at your own pace through guided lessons and practice.'}</p><div className="studio-progress-label"><span>{done} of {total} lessons complete</span><b>{pct}%</b></div><div className="studio-progress-track"><div style={{width:pct+'%'}}/></div><button className="studio-primary" onClick={()=>onNavigate('curriculum')}>Continue lesson <ArrowRight size={17}/></button><div className="studio-watermark jp" aria-hidden="true">学</div></section>
  <section className="studio-card studio-daily"><div className="studio-eyebrow">TODAY'S PLAN</div><h2>{target} minutes</h2><p>A suggested sequence, not a deadline.</p><div className="studio-task-list">{tasks.map(({icon:Icon,title,sub,time,route,color},i)=><button key={title} onClick={()=>onNavigate(route)} className="studio-task"><span className={'studio-task-icon '+color}><Icon size={20}/></span><span className="studio-task-text"><b>{title}</b><small>{sub}</small></span><span className="studio-task-time">{time}m</span><ChevronRight size={17}/></button>)}</div></section></div>
  <div className="studio-section-title"><h2>Your progress</h2><button onClick={()=>onNavigate('results')}>View analytics <ArrowRight size={14}/></button></div>
  <div className="studio-stats"><div className="studio-card"><BookOpen size={19}/><strong>{learnedVocabCount.toLocaleString()}</strong><span>Vocabulary studied / {vocabList.length.toLocaleString()}</span></div><div className="studio-card"><Clock size={19}/><strong>{dueVocabCount}</strong><span>Cards due</span></div><div className="studio-card"><CheckCircle size={19}/><strong>{done}</strong><span>Lessons complete</span></div><div className="studio-card"><Flame size={19}/><strong>{stats?.streakDays||0}</strong><span>Day streak</span></div></div>
  <div className="studio-section-title"><h2>Explore study tools</h2><span>N5 → N3</span></div>
  <div className="studio-tools">{[[BookOpen,'Vocabulary','Core words and conjugations','vocabulary'],[Layers,'Grammar','Patterns and examples','curriculum/grammar'],[Library,'Kanji','Characters in context','curriculum/kanji'],[Library,'Reference','Kana, counters, dates','curriculum/reference'],[Headphones,'Comprehension','Reading and listening','curriculum/practice'],[Target,'Practice tests','Timed JLPT quizzes','tests']].map(([Icon,title,sub,route])=><button className="studio-card studio-tool" key={title} onClick={()=>onNavigate(route)}><Icon size={21}/><span><b>{title}</b><small>{sub}</small></span><ChevronRight size={16}/></button>)}</div>
 </div>;
}
