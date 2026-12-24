import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Clock, ExternalLink, Headphones, PencilLine, Volume2 } from 'lucide-react';
import { useData } from '../../context/DataContext';
import JapaneseInput from '../ui/JapaneseInput';
import { practiceContent } from '../../data/practiceContent';
import { resourcesForLevel } from '../../data/practiceResources';
import { fetchCheckpointIndex, isCorrect, makePracticeQuestions, practiceModes } from '../../utils/practiceTests';
import { speakJapanese, stopSpeaking } from '../../utils/tts';
import './practice-tests.css';

const levels = { N5: 'Beginner', N4: 'Elementary', N3: 'Intermediate' };
const categories = {
  vocabulary: 'Vocabulary', kanji: 'Kanji readings', grammar: 'Grammar & usage',
  reading: 'Reading', listening: 'Listening', typed: 'Typed answer',
};

function formatTime(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

function PracticeLibrary({ level }) {
  return <section className="practice-library" aria-label="Online practice resources">
    <h2>Online practice resources</h2>
    {resourcesForLevel(level).map(group => <section key={group.title} className="practice-resource-group">
      <h3>{group.title}</h3>
      {group.note && <p>{group.note} {group.status && <a href={group.status} target="_blank" rel="noreferrer">Japan Foundation notice <ExternalLink size={13} aria-hidden="true" /></a>}</p>}
      <ul>{group.resources.map(item => <li key={item.title}>
        <a href={item.url} target="_blank" rel="noreferrer">{item.title}<ExternalLink size={13} aria-hidden="true" /></a>
        <p>{item.detail}</p>
      </li>)}</ul>
    </section>)}
  </section>;
}

function ListeningPlayer({ text, level }) {
  const [audioError, setAudioError] = useState(false);
  const [transcript, setTranscript] = useState(false);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => { live.current = false; stopSpeaking(); };
  }, []);

  function play() {
    setAudioError(false);
    const started = speakJapanese(text, { N5: .75, N4: .87, N3: 1 }[level], {
      requireJapaneseVoice: true,
      onError: () => { if (live.current) setAudioError(true); },
    });
    if (!started) setAudioError(true);
  }

  return <div className="practice-listening">
    <button type="button" className="practice-button primary" onClick={play}><Volume2 size={18} /> Play Japanese audio</button>
    <button type="button" className="practice-button" aria-expanded={transcript} onClick={() => setTranscript(open => !open)}>
      {transcript ? 'Hide transcript' : 'Read transcript'}
    </button>
    {audioError && <p role="status">A Japanese speech voice is unavailable. Use the transcript or try the recorded listening tests in Online practice resources.</p>}
    {transcript && <p className="practice-passage" lang="ja">{text}</p>}
  </div>;
}

function ResponsePractice({ level, onBack }) {
  const prompts = practiceContent[level].responses;
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`nihongo:practice-responses:${level}`)) ?? {}; }
    catch { return {}; }
  });
  const [showModel, setShowModel] = useState(false);
  const question = prompts[index];
  const draft = drafts[question.title] ?? '';

  function move(next) {
    setIndex(next);
    setShowModel(false);
  }

  function updateDraft(value) {
    const next = { ...drafts, [question.title]: value };
    setDrafts(next);
    try { localStorage.setItem(`nihongo:practice-responses:${level}`, JSON.stringify(next)); }
    catch { /* Draft remains available for the current session. */ }
  }

  return <>
    <div className="practice-session-head">
      <button type="button" className="practice-button" onClick={onBack}><ArrowLeft size={16} /> All tests</button>
      <span>{level} · {question.kind} · {index + 1} of {prompts.length}</span>
    </div>
    <section className="practice-session-card" aria-labelledby="practice-response-title">
      <h1 id="practice-response-title">{question.title}</h1>
      <p>{question.prompt}</p>
      <ol className="practice-rubric" aria-label="Self-assessment criteria">
        {question.criteria.map(criterion => <li key={criterion}>{criterion}</li>)}
      </ol>
      <label htmlFor="practice-response" className="practice-label">{question.kind === 'Speaking' ? 'What you said in Japanese' : 'Your response in Japanese'}</label>
      <JapaneseInput key={question.title} id="practice-response" as="textarea" rows={5} value={draft}
        onValueChange={updateDraft} className="practice-field jp" placeholder="Type in Japanese or romaji…" spellCheck={false} />
      <button type="button" className="practice-button" aria-expanded={showModel} onClick={() => setShowModel(value => !value)}>
        {showModel ? 'Hide model response' : 'Show model response'}
      </button>
      {showModel && <div className="practice-feedback">
        <h2>Model response</h2>
        <p lang="ja">{question.model}</p>
        <p>Use the checklist to review your own response. More than one answer can meet the task.</p>
      </div>}
    </section>
    <div className="practice-navigation">
      <button type="button" className="practice-button" disabled={index === 0} onClick={() => move(index - 1)}><ArrowLeft size={16} /> Previous prompt</button>
      {index + 1 < prompts.length
        ? <button type="button" className="practice-button primary" onClick={() => move(index + 1)}>Next prompt <ArrowRight size={16} /></button>
        : <button type="button" className="practice-button primary" onClick={onBack}>Finish practice</button>}
    </div>
  </>;
}

function SentenceOrder({ question, review = false }) {
  const [before, after] = question.context.split('{slots}');
  const { order, starIndex } = question.sentenceOrder;

  return <p className={review ? 'practice-context' : 'practice-passage'} lang="ja">
    {before}
    {review ? order.map(index => question.options[index]).join('') :
      <span className="practice-order-slots" role="img"
        aria-label={'Four empty blanks. The star marks blank ' + (starIndex + 1) + '.'}>
        {order.map((_, index) => <span key={index} className="practice-order-slot" aria-hidden="true">
          {index === starIndex ? '★' : ''}
        </span>)}
      </span>}
    {after}
  </p>;
}

export function QuestionReview({ questions, answers, elapsed, level, title, onBack, onNavigate }) {
  const score = questions.filter((question, index) => isCorrect(question, answers[index])).length;
  return <>
    <div className="practice-session-head">
      <button type="button" className="practice-button" onClick={onBack}><ArrowLeft size={16} /> All tests</button>
      <button type="button" className="practice-button" onClick={() => onNavigate('results')}>Test history <ArrowRight size={16} /></button>
    </div>
    <div className="practice-session-card">
      <p>{level} · {title}</p>
      <h1>{score} / {questions.length} correct</h1>
      <p>{Math.round(score * 100 / questions.length)}% practice score · {formatTime(elapsed)}</p>
    </div>
    <h2 className="practice-review-title">Review answers</h2>
    <ol className="practice-review">
      {questions.map((question, index) => {
        const correct = isCorrect(question, answers[index]);
        return <li key={index}>
          <div className="practice-review-heading">
            <span>{index + 1}. {categories[question.category]}</span>
            <span className={correct ? 'correct' : 'incorrect'}>{correct ? 'Correct' : 'Incorrect'}</span>
          </div>
          <p className="practice-prompt">{question.prompt}</p>
          {question.passage && <p className="practice-context" lang="ja">{question.passage}</p>}
          {question.sentenceOrder ? <SentenceOrder question={question} review /> :
            question.context && <p className="practice-context" lang={['vocabulary', 'kanji', 'reading', 'listening'].includes(question.category) ? 'ja' : undefined}>{question.context}</p>}
          <p>Your answer <strong>{answers[index]}</strong></p>
          <p>Expected answer <strong>{question.answer}</strong></p>
          {question.explanation && <p className="practice-explanation">{question.explanation}</p>}
          {question.source && <p className="practice-explanation">{question.source}</p>}
        </li>;
      })}
    </ol>
  </>;
}

export function TestSession({ questions, level, title, onBack, onFinish }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [checkedAnswers, setCheckedAnswers] = useState({});
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(Date.now());
  const heading = useRef(null);
  const nextButton = useRef(null);
  const typedInput = useRef(null);
  const lastEnterAt = useRef(0);
  const question = questions[index];
  const answer = answers[index] ?? '';
  const checked = checkedAnswers[index];
  const hasAnswer = Boolean(answer.trim());
  const numeric = question.category === 'typed' && /^\d+$/.test(question.answer);

  useEffect(() => {
    const interval = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    lastEnterAt.current = 0;
    if (!question.options) {
      const id = requestAnimationFrame(() => typedInput.current?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(id);
    }
  }, [index, question.options]);

  function move(next) {
    setIndex(next);
    if (questions[next]?.options) {
      heading.current?.focus({ preventScroll: true });
    }
  }

  function advanceOrFinish() {
    if (!answer.trim()) return;
    if (index + 1 < questions.length) move(index + 1);
    else onFinish(answers, Math.floor((Date.now() - startedAt.current) / 1000));
  }

  function submit(event) {
    event.preventDefault();
    advanceOrFinish();
  }

  function setAnswer(value) {
    setAnswers(previous => ({ ...previous, [index]: value }));
    if (checked !== undefined) setCheckedAnswers(previous => ({ ...previous, [index]: undefined }));
  }

  function checkAnswer() {
    if (!answer.trim()) return;
    setCheckedAnswers(previous => ({ ...previous, [index]: isCorrect(question, answer) }));
  }

  function handleTypedEnter() {
    if (checked !== undefined) {
      lastEnterAt.current = 0;
      advanceOrFinish();
      return;
    }
    const now = performance.now();
    if (now - lastEnterAt.current < 500) {
      lastEnterAt.current = 0;
      checkAnswer();
    } else {
      lastEnterAt.current = now;
    }
  }

  return <>
    <div className="practice-session-head">
      <button type="button" className="practice-button" onClick={onBack}><ArrowLeft size={16} /> Exit test</button>
      <span><Clock size={15} aria-label="Elapsed time" /> {formatTime(elapsed)}</span>
    </div>
    <div className="practice-progress">
      <span>{level} · {title}</span>
      <span>Question {index + 1} of {questions.length}</span>
      <progress aria-label="Questions answered" max={questions.length}
        value={Object.values(answers).filter(value => value.trim()).length} />
    </div>
    <form onSubmit={submit}>
      <section className="practice-session-card" aria-labelledby="practice-question">
        <p className="practice-category">{categories[question.category]}{question.topic && ` · ${question.topic}`}</p>
        <h1 id="practice-question" ref={heading} tabIndex={-1}
          lang={['listening', 'reading'].includes(question.category) ? 'ja' : undefined}>{question.prompt}</h1>
        {question.passage && <p className="practice-passage" lang="ja">{question.passage}</p>}
        {question.category === 'listening'
          ? <ListeningPlayer key={'audio-' + index} text={question.context} level={level} />
          : question.sentenceOrder ? <SentenceOrder question={question} />
          : question.context && <p className={`practice-passage ${['kanji', 'vocabulary'].includes(question.category) ? 'practice-word' : ''}`}
            lang={['kanji', 'vocabulary', 'reading'].includes(question.category) ? 'ja' : undefined}>{question.context}</p>}
        {question.cue && <p className="practice-cue">{question.cue}</p>}
        {question.options ? (
          <fieldset className="practice-choices" key={'choices-' + index}>
            <legend className="sr-only">Answer choices</legend>
            {question.options.map((option, optionIndex) => <label key={option}>
              <input type="radio" name="practice-answer" checked={answer === option} onChange={() => setAnswer(option)} />
              <span aria-hidden="true">{question.sentenceOrder ? optionIndex + 1 : String.fromCharCode(65 + optionIndex)}</span>
              <span lang={question.category === 'vocabulary' ? 'en' : undefined}>{option}</span>
            </label>)}
          </fieldset>
        ) : <>
          <label htmlFor="practice-typed" className="practice-label">{numeric ? 'Your answer in digits' : 'Your answer in Japanese'}</label>
          <JapaneseInput key={'typed-' + index} ref={typedInput} id="practice-typed" value={answer} onValueChange={setAnswer} japanese={!numeric}
            onEnterWithoutSuggestion={handleTypedEnter}
            inputMode={numeric ? 'numeric' : undefined} className="practice-field jp"
            placeholder={numeric ? 'Enter the number…' : 'Type the missing expression…'} autoComplete="off" spellCheck={false} />
        </>}
      </section>
      <p role="status" className="practice-check-feedback" data-correct={checked}>
        {checked === undefined ? '' : checked ? 'Correct!' : 'Incorrect. You can try again.'}
      </p>
      <div className="practice-navigation practice-test-navigation">
        <button type="button" className="practice-button" disabled={index === 0} onClick={() => move(index - 1)}><ArrowLeft size={16} /> Previous</button>
        <button type="button" className="practice-button" disabled={!hasAnswer} onClick={checkAnswer}>Check answer</button>
        <button ref={nextButton} type="submit" className="practice-button primary" disabled={!hasAnswer}
          onKeyDown={event => { if (event.key === 'Enter' && event.repeat) event.preventDefault(); }}>
          {index + 1 === questions.length ? 'Submit test' : 'Next question'} <ArrowRight size={16} />
        </button>
      </div>
    </form>
  </>;
}

export default function TestsScreen({ onNavigate }) {
  const { vocabList, saveTestResult } = useData();
  const [level, setLevel] = useState('N5');
  const [mode, setMode] = useState('mixed');
  const [topicId, setTopicId] = useState('');
  const [index, setIndex] = useState(null);
  const [indexRetry, setIndexRetry] = useState(0);
  const [indexError, setIndexError] = useState(false);
  const [startError, setStartError] = useState('');
  const [session, setSession] = useState(null);
  const [results, setResults] = useState(null);
  const [starting, setStarting] = useState(false);
  const startRequest = useRef(null);
  const container = useRef(null);
  const selectedMode = practiceModes.find(item => item.id === mode);
  const lessons = index?.lessons.filter(lesson => lesson.level === level) ?? [];
  const topic = lessons.find(lesson => lesson.lessonId === topicId);
  const needsBank = ['mixed', 'grammar', 'typed', 'topic'].includes(mode);

  useEffect(() => {
    const controller = new AbortController();
    fetchCheckpointIndex(controller.signal).then(setIndex).catch(error => {
      if (error.name !== 'AbortError') setIndexError(true);
    });
    return () => controller.abort();
  }, [indexRetry]);

  useEffect(() => () => startRequest.current?.abort(), []);

  function scrollToTests() {
    container.current?.scrollIntoView({ block: 'start' });
  }

  function changeLevel(next) {
    setLevel(next);
    setTopicId('');
    setStartError('');
    if (mode === 'topic') setMode('mixed');
  }

  async function start() {
    if (startRequest.current) return;
    if (mode === 'response') {
      setSession({ mode });
      scrollToTests();
      return;
    }
    const controller = new AbortController();
    startRequest.current = controller;
    setStarting(true);
    setStartError('');
    try {
      const questions = await makePracticeQuestions({ level, mode, vocabList, lessons, topic, signal: controller.signal });
      if (controller.signal.aborted) return;
      const expected = mode === 'topic' ? topic.count : Number.parseInt(selectedMode.count, 10);
      if (questions.length !== expected) throw new Error('This test is missing questions.');
      setSession({ mode, questions, title: mode === 'topic' ? topic.title : selectedMode.title });
      scrollToTests();
    } catch (error) {
      if (error.name !== 'AbortError') setStartError('This test could not be loaded. Try starting it again.');
    } finally {
      startRequest.current = null;
      if (!controller.signal.aborted) setStarting(false);
    }
  }

  function finish(answers, elapsed) {
    const { questions, title } = session;
    const correct = questions.filter((question, i) => isCorrect(question, answers[i])).length;
    saveTestResult({
      date: new Date().toISOString(), level, type: title, score: correct, correct, totalQuestions: questions.length,
      total: questions.length, passed: correct / questions.length >= .7, elapsedSeconds: elapsed, timeSec: elapsed,
    });
    setResults({ answers, elapsed });
    scrollToTests();
  }

  function back() {
    setSession(null);
    setResults(null);
    scrollToTests();
  }

  return <div ref={container} className="test-workspace practice-workspace">
    {session ? (
      session.mode === 'response' ? <ResponsePractice level={level} onBack={back} />
        : results ? <QuestionReview {...session} {...results} level={level} onBack={back} onNavigate={onNavigate} />
          : <TestSession {...session} level={level} onBack={back} onFinish={finish} />
    ) : <>
      <header className="practice-header">
        <h1>Japanese practice tests</h1>
        <p>Take a JLPT-style test or practice writing and speaking at your level.</p>
      </header>
      <div className="practice-levels" role="group" aria-label="Choose JLPT level">
        {Object.entries(levels).map(([id, label]) => <button
          key={id} type="button" aria-pressed={id === level} disabled={starting} onClick={() => changeLevel(id)}
        ><strong>{id}</strong><span>{label}</span></button>)}
      </div>
      <div className="practice-session-head">
        <button type="button" className="practice-button primary" onClick={() => onNavigate(`tests/books/${level}`)}>
          <BookOpen size={17} /> Open {level} textbook tests and papers <ArrowRight size={17} />
        </button>
      </div>
      <section aria-labelledby="practice-test-types" className="practice-catalog">
        <h2 id="practice-test-types">{level} tests</h2>
        <div className="practice-modes" role="group" aria-label="Test type">
          {practiceModes.map(item => <button key={item.id} type="button" aria-pressed={mode === item.id}
            disabled={starting} onClick={() => { setMode(item.id); setStartError(''); }}>
            <strong>{item.id === 'response' ? <PencilLine size={17} /> : item.id === 'listening' ? <Headphones size={17} /> : <BookOpen size={17} />}
              {item.title}</strong>
            <span>{item.description}</span><small>{item.count}</small>
          </button>)}
        </div>
        {index && <label className="practice-topic">
          <span>Lesson checkpoint <small>{lessons.length} topics · {lessons.reduce((total, lesson) => total + lesson.count, 0).toLocaleString()} questions</small></span>
          <select disabled={starting} value={mode === 'topic' ? topicId : ''} onChange={event => {
            setTopicId(event.target.value);
            setMode(event.target.value ? 'topic' : 'mixed');
            setStartError('');
          }}>
            <option value="">Choose a topic</option>
            {lessons.map(lesson => <option key={lesson.lessonId} value={lesson.lessonId}>{lesson.title} ({lesson.count})</option>)}
          </select>
        </label>}
        {indexError && <p role="alert" className="practice-error">The lesson question bank could not load. <button type="button"
          onClick={() => { setIndexError(false); setIndexRetry(value => value + 1); }}>Retry</button></p>}
        {startError && <p role="alert" className="practice-error">{startError}</p>}
        <button type="button" className="practice-button primary practice-start" onClick={start}
          disabled={starting || (needsBank && !index) || (mode === 'topic' && !topic)}>
          {starting ? 'Loading questions…' : `Start ${level} ${mode === 'topic' ? 'checkpoint' : selectedMode.title.toLowerCase()}`}
          <ArrowRight size={17} />
        </button>
        <p className="practice-format">Writing and speaking are extra Japanese practice. The JLPT assesses language knowledge, reading and listening.</p>
      </section>
      <PracticeLibrary level={level} />
    </>}
  </div>;
}

