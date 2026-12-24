import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Languages, Volume2, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import readingPassages from '../../data/readingPassages.mjs';
import { indexReadingVocabulary, tokenizeReading } from '../../utils/readingVocabulary.mjs';
import { speakJapanese } from '../../utils/tts';
import { WordExamples, WordForms } from './VocabDetails';
import KanjiGuide, { InspectText } from '../kanji/KanjiGuide';
import './reading.css';

const levels = ['N5', 'N4', 'N3'];

function translatedSelection(container, selection) {
  if (!container || !selection?.rangeCount || selection.isCollapsed) return [];
  const range = selection.getRangeAt(0);
  if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) return [];
  if (!selection.toString().trim()) return [];

  const prefix = container.ownerDocument.createRange();
  prefix.selectNodeContents(container);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  prefix.setEnd(range.endContainer, range.endOffset);
  const end = prefix.toString().length;

  return [...container.querySelectorAll('[data-sentence]')].filter(node => {
    prefix.setEndBefore(node);
    const offset = prefix.toString().length;
    return offset < end && offset + node.textContent.length > start;
  }).map(node => Number(node.dataset.sentence));
}

function WordEntry({ word, rate }) {
  return <div className="reading-entry">
    <div className="reading-word-heading">
      <strong lang="ja">{word.word}</strong>
      <button type="button" onClick={() => speakJapanese(word.word, rate)}
        aria-label={'Pronounce ' + word.word}><Volume2 size={17} /></button>
    </div>
    {word.reading && word.reading !== word.word && <p lang="ja" className="reading-accent">{word.reading}</p>}
    <p>{word.meaning}</p>
    {(word.level || word.partOfSpeech || word.category) &&
      <p className="reading-muted">{[word.level, word.partOfSpeech ?? word.category].filter(Boolean).join(' · ')}</p>}
    <KanjiGuide word={word.word} reading={word.reading} speak={text => speakJapanese(text, rate)} />
    {word.relatedWords?.length > 0 &&
      <details className="reading-entry-details">
        <summary>Related words</summary>
        <dl>{word.relatedWords.map(related => <React.Fragment key={related.wordId ?? related.word}>
          <dt lang="ja">{related.word} {related.reading}</dt>
          <dd>{related.meaning}</dd>
        </React.Fragment>)}</dl>
      </details>}
    {word.conjugation && <details className="reading-entry-details">
      <summary>Conjugation</summary>
      <WordForms word={word} rate={rate} />
    </details>}
    {(word.usageExamples?.length > 0 || word.conjugation?.present_example_ja) &&
      <details className="reading-entry-details">
        <summary>Usage examples</summary>
        <WordExamples word={word} rate={rate} />
      </details>}
  </div>;
}

function ReadingPanel({ inspection, paragraphs, onClose, rate }) {
  const isWord = inspection?.type === 'word';
  const heading = isWord ? 'Vocabulary' : inspection ? 'English translation' : 'Reading tools';
  return <aside className="reading-panel" aria-labelledby="reading-panel-title">
    <div className="reading-panel-header">
      <h2 id="reading-panel-title">{heading}</h2>
      {inspection && <button type="button" onClick={onClose} aria-label="Close reading details"><X size={18} /></button>}
    </div>
    <div className="sr-only" role="status">
      {isWord ? (inspection.words.length ? 'Vocabulary for ' : 'No vocabulary entry for ') + inspection.text
        : inspection ? 'English translation is available in the reading panel.' : ''}
    </div>
    {!inspection && <p className="reading-muted">Click a word for its vocabulary entry. Drag to select a sentence for its English translation.</p>}
    {isWord && <>
      <p lang="ja" className="reading-selection">{inspection.text}</p>
      {inspection.words.length ? inspection.words.map(word =>
        <WordEntry key={word.sourceKey ?? word.wordId ?? [word.word, word.reading, word.meaning].join('|')}
          word={word} rate={rate} />)
        : <div className="space-y-2">
            <p className="reading-muted">This word has no entry in the site vocabulary.</p>
            <InspectText text={inspection.text} speak={text => speakJapanese(text, rate)} />
          </div>}
    </>}
    {inspection?.type === 'sentences' && inspection.sentences.map(({ id, ja, en }) =>
      <div key={id} className="reading-entry">
        <p lang="ja" className="reading-accent">{ja}</p>
        <p lang="en">{en}</p>
      </div>)}
    {inspection?.type === 'full' && <div lang="en" className="reading-full-english">
      {paragraphs.map(({ speaker, sentences }, i) => <p key={i}>
        {speaker && <strong lang="ja">{speaker}　</strong>}
        {sentences.map(sentence => sentence.en).join(' ')}
      </p>)}
    </div>}
  </aside>;
}

function Reader({ passage, dictionary, rate }) {
  const body = useRef(null);
  const [inspection, setInspection] = useState(null);
  const paragraphs = useMemo(() => {
    let id = 0;
    return passage.paragraphs.map(paragraph => ({
      speaker: paragraph.speaker,
      sentences: paragraph.sentences.map(([ja, en]) => ({
        id: id++, ja, en, tokens: tokenizeReading(ja, dictionary),
      })),
    }));
  }, [passage, dictionary]);
  const sentences = useMemo(() => paragraphs.flatMap(paragraph => paragraph.sentences), [paragraphs]);

  useEffect(() => {
    function readSelection() {
      const selected = translatedSelection(body.current, window.getSelection());
      if (!selected.length) return;
      setInspection(previous => {
        if (previous?.type === 'sentences' && previous.sentences.length === selected.length &&
          previous.sentences.every((sentence, i) => sentence.id === selected[i])) return previous;
        return { type: 'sentences', sentences: selected.map(index => sentences[index]) };
      });
    }
    document.addEventListener('selectionchange', readSelection);
    return () => document.removeEventListener('selectionchange', readSelection);
  }, [sentences]);

  function showWord(event, token, id) {
    if (event.detail > 0 && translatedSelection(body.current, window.getSelection()).length) return;
    window.getSelection()?.removeAllRanges();
    setInspection({ type: 'word', id, text: token.text, words: token.words });
  }

  function closeDetails() {
    window.getSelection()?.removeAllRanges();
    setInspection(null);
  }

  return <div className="reading-layout">
    <article className="reading-paper">
      <header className="reading-paper-header">
        <div>
          <p className="reading-muted">{passage.level} · {passage.kind}</p>
          <h2 lang="ja">{passage.title}</h2>
          <p className="reading-muted">{passage.titleEn}</p>
        </div>
        <button type="button" className="reading-english" aria-pressed={inspection?.type === 'full'}
          onClick={() => {
            if (inspection?.type === 'full') closeDetails();
            else {
              window.getSelection()?.removeAllRanges();
              setInspection({ type: 'full' });
            }
          }}><Languages size={18} /> English text</button>
      </header>
      <div className="reading-copy" lang="ja" ref={body}>
        {paragraphs.map(({ speaker, sentences: lines }, i) => <p key={i}>
          {speaker && <strong className="reading-speaker">{speaker}：</strong>}
          <span>{lines.map(sentence => <span key={sentence.id} data-sentence={sentence.id}>
            {sentence.tokens.map(token => {
              const id = sentence.id + '-' + token.index;
              return token.words ? <span role="button" tabIndex={0} key={id} className="reading-token"
                data-match={token.words.length > 0} aria-pressed={inspection?.type === 'word' && inspection.id === id}
                onClick={event => showWord(event, token, id)}
                onKeyDown={event => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  showWord(event, token, id);
                }}>{token.text}</span> : token.text;
            })}
          </span>)}</span>
        </p>)}
      </div>
      <footer className="reading-source">{passage.source} · PDF p. {passage.page}</footer>
    </article>
    <ReadingPanel inspection={inspection} paragraphs={paragraphs} onClose={closeDetails} rate={rate} />
  </div>;
}

export default function ReadingScreen({ slug, onNavigate }) {
  const { vocabList, settings } = useData();
  const dictionary = useMemo(() => indexReadingVocabulary(vocabList), [vocabList]);
  const passage = readingPassages.find(item => item.id === slug) ?? readingPassages[0];
  const options = readingPassages.filter(item => item.level === passage.level);
  const open = id => onNavigate('reading/' + id);

  return <div className="reading-workspace">
    <header className="reading-controls">
      <div>
        <h1>Reading</h1>
        <div className="reading-levels" role="group" aria-label="Reading level">
          {levels.map(level => <button type="button" key={level} aria-pressed={passage.level === level}
            onClick={() => open(readingPassages.find(item => item.level === level).id)}>{level}</button>)}
        </div>
      </div>
      <label className="reading-picker">
        <span>Choose a reading</span>
        <select value={passage.id} onChange={event => open(event.target.value)}>
          {options.map(item => <option key={item.id} value={item.id}>{item.title} · {item.titleEn}</option>)}
        </select>
      </label>
    </header>
    <Reader key={passage.id} passage={passage} dictionary={dictionary} rate={settings?.speechRate} />
  </div>;
}
