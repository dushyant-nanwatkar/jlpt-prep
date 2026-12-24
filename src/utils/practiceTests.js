import { practiceContent } from '../data/practiceContent';

export const practiceModes = [
  { id: 'mixed', title: 'Mixed mini-test', description: 'Vocabulary, kanji, grammar, reading and listening', count: '15 questions' },
  { id: 'vocabulary', title: 'Vocabulary', description: 'Choose what each Japanese word means', count: '15 questions' },
  { id: 'kanji', title: 'Kanji readings', description: 'Choose the correct reading for a kanji word', count: '15 questions' },
  { id: 'grammar', title: 'Grammar & usage', description: 'Choose the expression that fits the sentence', count: '12 questions' },
  { id: 'reading', title: 'Reading', description: 'Read notices, messages and short passages', count: '4 questions' },
  { id: 'listening', title: 'Listening', description: 'Listen to Japanese and choose an answer', count: '4 questions' },
  { id: 'typed', title: 'Typed answers', description: 'Fill the blank with the missing Japanese expression', count: '12 questions' },
  { id: 'response', title: 'Writing & speaking', description: 'Respond freely, then compare with a rubric and model', count: '6 prompts' },
];

export const checkpointIndexUrl = `${import.meta.env.BASE_URL}data/checkpoints/index.json`;

async function fetchJson(url, signal) {
  const result = await fetch(url, { signal });
  if (!result.ok) throw new Error('The question bank could not be loaded.');
  return result.json();
}

export const fetchCheckpointIndex = signal => fetchJson(checkpointIndexUrl, signal);

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function vocabularyQuestions(vocabList, level, category, count) {
  const isKanji = category === 'kanji';
  const answers = new Set();
  const pool = shuffle(vocabList.filter(word => word.level === level && word.word
    && (isKanji ? /\p{Script=Han}/u.test(word.word) && /^[ぁ-ゖァ-ヶー]+$/u.test(word.reading) : word.meaning.trim())))
    .filter(word => {
      const answer = isKanji ? word.reading : word.meaning.trim();
      if (answers.has(answer)) return false;
      answers.add(answer);
      return true;
    });
  if (pool.length < 4) return [];
  const usedWords = new Set();
  return pool.filter(word => {
    if (usedWords.has(word.word)) return false;
    usedWords.add(word.word);
    return true;
  }).slice(0, count).map(word => {
    const answer = isKanji ? word.reading : word.meaning.trim();
    const alternatives = shuffle(pool.filter(candidate => candidate.word !== word.word))
      .slice(0, 3).map(candidate => isKanji ? candidate.reading : candidate.meaning.trim());
    return {
      category,
      prompt: isKanji ? 'Choose the correct reading.' : 'Choose the meaning of this word.',
      context: word.word,
      cue: isKanji ? undefined : word.reading === word.word ? undefined : word.reading,
      answer,
      options: shuffle([answer, ...alternatives]),
      explanation: `${word.word}${word.reading && word.reading !== word.word ? `（${word.reading}）` : ''} · ${word.meaning}`,
    };
  });
}

function comprehensionQuestions(level, category, count = Infinity) {
  return shuffle(practiceContent[level][category]).slice(0, count).map(question => ({
    ...question, category, options: shuffle(question.options),
  }));
}

export async function checkpointQuestions(lesson, signal) {
  const bank = await fetchJson(`${import.meta.env.BASE_URL}data/checkpoints/${lesson.lessonId}.json`, signal);
  return bank.questions.map(question => ({
    ...question, category: question.type === 'fill' ? 'typed' : 'grammar', topic: lesson.title,
    options: question.options ? shuffle(question.options) : undefined,
  }));
}

async function sampledCheckpoints(lessons, type, count, signal) {
  const selected = shuffle(lessons).slice(0, 6);
  const banks = await Promise.all(selected.map(lesson => checkpointQuestions(lesson, signal)));
  const pools = banks.map(bank => shuffle(bank.filter(question => question.type === type)));
  const questions = [];
  const seen = new Set();
  while (questions.length < count && pools.some(pool => pool.length)) {
    for (const pool of pools) {
      if (questions.length >= count) break;
      const question = pool.shift();
      if (!question) continue;
      const key = JSON.stringify([question.context, question.cue, question.answer]);
      if (seen.has(key)) continue;
      seen.add(key);
      questions.push(question);
    }
  }
  return shuffle(questions);
}

export function normalizeAnswer(text) {
  return String(text).normalize('NFKC').toLowerCase().replace(/[\s。．.!！?？]+/g, '');
}

export function isCorrect(question, answer) {
  if (!answer?.trim()) return false;
  return question.options ? question.answer === answer
    : (question.accepted ?? [question.answer]).some(candidate => normalizeAnswer(candidate) === normalizeAnswer(answer));
}

export async function makePracticeQuestions({ level, mode, vocabList, lessons, topic, signal }) {
  const grammarLessons = lessons.filter(lesson => !/writing|sounds|punctuation|kanji|reading|listening|output|numbers|counting/.test(lesson.lessonId));
  switch (mode) {
    case 'topic': return checkpointQuestions(topic, signal);
    case 'vocabulary':
    case 'kanji': return vocabularyQuestions(vocabList, level, mode, 15);
    case 'reading':
    case 'listening': return comprehensionQuestions(level, mode);
    case 'typed': return sampledCheckpoints(lessons, 'fill', 12, signal);
    case 'grammar': return sampledCheckpoints(grammarLessons, 'mcq', 12, signal);
    case 'mixed': return [
      ...vocabularyQuestions(vocabList, level, 'vocabulary', 3),
      ...vocabularyQuestions(vocabList, level, 'kanji', 3),
      ...await sampledCheckpoints(grammarLessons, 'mcq', 5, signal),
      ...comprehensionQuestions(level, 'reading', 2),
      ...comprehensionQuestions(level, 'listening', 2),
    ];
    default: return [];
  }
}
