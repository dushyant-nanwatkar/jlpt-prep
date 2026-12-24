import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { chapterQuestions, convertedChapter, textbookRoute, textbookSeries, textbookTracks } from '../../data/bookPractice';
import { fetchCheckpointIndex, isCorrect } from '../../utils/practiceTests';
import { QuestionReview, TestSession } from './TestsScreen';
import './practice-tests.css';
import './book-practice.css';

const levels = { N5: 'Beginner', N4: 'Elementary', N3: 'Intermediate' };
const progressKey = (book, test) => `nihongo:textbook-result:${book}:${test}`;

function completed(book, test) {
  try { return Boolean(localStorage.getItem(progressKey(book, test))); }
  catch { return false; }
}

export function TextbookPaths({ level = 'All', onNavigate }) {
  return <section className="textbook-paths" aria-label="Textbook learning paths">
    <h2>Textbook learning paths</h2>
    <p>Follow the chapter order of each book and practise its topics in the app.</p>
    <div className="book-path-grid">
      {textbookTracks.filter(track => level === 'All' || track.level === level).map(track => (
        <article key={track.id} className="practice-session-card">
          <h3>{track.title}</h3>
          <p className="book-muted">{track.level} · {track.units.length} stages</p>
          <ol className="book-method">{track.method.map(step => <li key={step}>{step}</li>)}</ol>
          <button type="button" className="practice-button" onClick={() => onNavigate(textbookRoute(track.level, track.id))}>
            Open chapter practice <ArrowRight size={15} />
          </button>
        </article>
      ))}
    </div>
  </section>;
}

function TextbookCatalog({ level, onNavigate }) {
  const series = textbookSeries.filter(item => item.level === level);
  return <>
    <button type="button" className="practice-button" onClick={() => onNavigate('tests')}><ArrowLeft size={16} /> All tests</button>
    <header className="practice-header book-header">
      <h1>Textbook tests and papers</h1>
      <p>Answer digitized questions in the app and review your results by source.</p>
    </header>
    <div className="practice-levels" role="group" aria-label="Choose textbook level">
      {Object.entries(levels).map(([id, label]) => <button key={id} type="button" aria-pressed={level === id}
        onClick={() => onNavigate(textbookRoute(id))}><strong>{id}</strong><span>{label}</span></button>)}
    </div>
    {series.length > 0 && <section className="book-series" aria-label="Digitized book questions">
      <h2>{level} digitized questions</h2>
      <div className="book-path-grid">
        {series.map(book => <article key={book.id} className="practice-session-card">
          <h3>{book.title}</h3>
          <p className="book-muted">{book.tests.length} {book.tests.length === 1 ? 'set' : 'sets'} · {book.tests.reduce((total, test) => total + test.supplied, 0)} questions</p>
          <button type="button" className="practice-button primary" onClick={() => onNavigate(textbookRoute(level, book.id))}>
            <BookOpen size={16} /> Choose a test
          </button>
        </article>)}
      </div>
    </section>}
    <TextbookPaths level={level} onNavigate={onNavigate} />
  </>;
}

function BookOutline({ track, series, level, onNavigate }) {
  const book = track ?? series;
  const tests = series?.tests ?? [];
  const chapters = track?.units ?? [];
  const extraTests = track ? tests.filter(test => !chapters.some(chapter => chapter.id === test.id)) : tests;
  const back = () => onNavigate(textbookRoute(level));

  function list(items, textFor) {
    return <ol className="book-outline-list">{items.map(item => <li key={item.id}>
      <button type="button" className="practice-button" onClick={() => onNavigate(textbookRoute(level, book.id, item.id))}>
        <span>{item.title}</span>
        <small>{completed(book.id, item.id) ? 'Completed' : textFor(item)}</small>
      </button>
    </li>)}</ol>;
  }

  return <>
    <button type="button" className="practice-button" onClick={back}><ArrowLeft size={16} /> All {level} books</button>
    <header className="practice-header book-header">
      <h1>{book.title}</h1>
      <p>{book.level} · {chapters.length ? `${chapters.length} stages in book order` : 'Digitized exam practice'}</p>
    </header>
    {track && <>
      <ol className="book-method book-outline-method">{track.method.map(step => <li key={step}>{step}</li>)}</ol>
      <h2>Chapter practice</h2>
      {list(chapters, chapter => convertedChapter(track, chapter) ? 'Digitized questions' : 'Topic practice')}
    </>}
    {extraTests.length > 0 && <>
      <h2>Question sets</h2>
      {list(extraTests, test => `${test.supplied} questions`)}
    </>}
  </>;
}

function BookQuiz({ track, test, chapter, level, onBack, onNavigate }) {
  const [questions, setQuestions] = useState(() => test?.questions ?? null);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const { saveTestResult } = useData();
  const title = test?.title ?? chapter.title;
  const source = test?.source ?? track.title;
  const sourceId = test?.sourceId ?? track.id;
  const unitId = test?.id ?? chapter.id;
  const actualLevel = test?.level ?? track.level;

  useEffect(() => {
    if (test) return;
    const controller = new AbortController();
    fetchCheckpointIndex(controller.signal)
      .then(index => chapterQuestions(chapter, index, controller.signal))
      .then(items => {
        if (items.length === 0) throw new Error('This chapter has no practice questions.');
        if (!controller.signal.aborted) setQuestions(items);
      })
      .catch(error => { if (error.name !== 'AbortError') setError('This chapter’s questions could not be loaded.'); });
    return () => controller.abort();
  }, [test, chapter, retry]);

  function finish(answers, elapsed) {
    const total = questions.length;
    const correct = questions.filter((question, i) => isCorrect(question, answers[i])).length;
    saveTestResult({
      date: new Date().toISOString(), level: actualLevel, type: `${source} · ${title}`,
      score: correct, correct, total, totalQuestions: total, elapsedSeconds: elapsed, timeSec: elapsed, passed: correct / total >= .7,
    });
    try { localStorage.setItem(progressKey(sourceId, unitId), 'true'); }
    catch { /* The score still appears in the current results view. */ }
    setResults({ answers, elapsed });
    window.scrollTo(0, 0);
  }

  if (error) return <>
    <button type="button" className="practice-button" onClick={onBack}><ArrowLeft size={16} /> All sessions</button>
    <p className="practice-error" role="alert">{error}</p>
    <button type="button" className="practice-button" onClick={() => { setError(''); setRetry(value => value + 1); }}>Retry</button>
  </>;
  if (!questions) return <p role="status">Loading textbook practice…</p>;
  if (results) return <QuestionReview questions={questions} {...results} level={actualLevel}
    title={title} onBack={onBack} onNavigate={onNavigate} />;
  return <>
    <p className="book-source-note">{source} · {test?.description ?? 'Chapter-aligned site exercises'}</p>
    <TestSession questions={questions} title={title} level={actualLevel ?? level} onBack={onBack} onFinish={finish} />
  </>;
}

export default function BookPracticeScreen({ route, onNavigate }) {
  const [, , requestedLevel, bookId, unitId] = route;
  const level = Object.hasOwn(levels, requestedLevel) ? requestedLevel : 'N5';
  const track = textbookTracks.find(item => item.id === bookId);
  const series = textbookSeries.find(item => item.id === bookId);
  const chapter = track?.units.find(unit => unit.id === unitId);
  const test = series?.tests.find(item => item.id === unitId);
  return <div className="practice-workspace book-workspace">
    {(chapter || test) ? <BookQuiz key={`${bookId}:${unitId}`} track={track} chapter={chapter} test={test}
      level={level} onBack={() => onNavigate(textbookRoute(level, bookId))} onNavigate={onNavigate} />
      : (track || series) ? <BookOutline track={track} series={series} level={level} onNavigate={onNavigate} />
      : <TextbookCatalog level={level} onNavigate={onNavigate} />}
  </div>;
}
