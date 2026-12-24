import paths from './textbookPaths.json';
import convertedTests from './textbookQuestions.json';
import { checkpointQuestions, shuffle } from '../utils/practiceTests';

// One row per chapter, in the order of the edition used for the learning path.
const chapterTopics = {
  'genki-1': [
    'n5-social n5-copula', 'n5-demonstratives n5-shopping', 'n5-verbs n5-wo n5-invite',
    'n5-existence n5-tense', 'n5-adjectives n5-invite', 'n5-te n5-requests',
    'n5-progressive n5-adjectives', 'n4-plain n4-report', 'n4-relative n5-tense',
    'n5-compare n5-invite', 'n4-experience n5-frequency', 'n4-nodesu n4-dialogue',
  ],
  'genki-2': [
    'n4-ability n4-limitation', 'n4-giving n4-volitional', 'n4-volitional n4-auxiliary',
    'n4-giving n4-register', 'n4-evidence n4-conditionals', 'n4-transitivity n4-auxiliary',
    'n3-keigo n4-register', 'n3-keigo n4-register', 'n4-passive n4-auxiliary',
    'n4-causative n4-obligation', 'n4-causative n3-decision',
  ],
  'minna-1': [
    'n5-social n5-copula', 'n5-demonstratives n5-particles', 'n5-navigation n5-shopping',
    'n5-time-order n5-tense', 'n5-navigation n5-ni-de', 'n5-wo n5-invite',
    'n5-ni-de n4-giving', 'n5-adjectives', 'n5-reasons n5-wa-ga',
    'n5-existence n5-ni-de', 'n5-counting n5-numbers', 'n5-tense n5-compare',
    'n5-invite n4-purpose', 'n5-te n5-progressive', 'n5-requests n5-progressive',
    'n5-te n4-adverbials', 'n4-obligation n5-requests', 'n4-ability n4-nominal',
    'n4-experience n4-change', 'n4-plain n5-tense', 'n4-report n4-plain',
    'n4-relative', 'n4-conditionals n3-time', 'n4-giving', 'n4-conditionals n3-concession',
  ],
  'minna-2': [
    'n4-nodesu n4-register', 'n4-ability', 'n4-contrast n5-progressive', 'n4-transitivity n4-auxiliary',
    'n4-auxiliary n4-transitivity', 'n4-volitional n3-decision', 'n5-advice n4-evidence',
    'n4-imperative n4-report', 'n4-experience n4-negation', 'n4-conditionals n4-conditional-form',
    'n4-purpose n4-change', 'n4-passive', 'n4-nominal', 'n4-contrast n3-reason',
    'n3-abstract-questions n4-auxiliary', 'n4-giving n4-register', 'n4-purpose',
    'n4-evidence n4-auxiliary', 'n4-limitation', 'n4-conditionals n4-contrast',
    'n3-time n3-expectation', 'n4-evidence n4-report', 'n4-causative',
    'n3-keigo n4-register', 'n3-keigo n4-register',
  ],
  'minna-3': [
    'n3-keigo n3-nounlink', 'n3-abstract-questions n4-report', 'n3-decision n3-output',
    'n3-speech-markers n3-formal', 'n3-intent n3-expectation', 'n3-intent n3-degree',
    'n3-output n3-concession', 'n3-time n3-abstract', 'n3-degree n3-contrast',
    'n3-expectation n3-compounds', 'n3-tendency n3-output', 'n3-reason n3-workplace',
  ],
  '500-mon-n3': [
    'n3-wordformation n3-time', 'n3-degree n3-compounds', 'n3-abstract n3-contrast', 'n3-onomatopoeia n3-reasoning',
  ],
  'nihongo-soumatome-n3-bunpou': [
    'n3-time n4-obligation', 'n3-degree n3-abstract', 'n3-concession n3-intent',
    'n3-contrast n3-reasoning', 'n3-reason n3-expectation', 'n3-restrict n3-decision',
  ],
  'shin-kanzen-master-n3-bunpou': [
    'n3-time n3-degree n3-concession', 'n3-reasoning n3-nounlink', 'n3-reading n3-formal',
    'n3-time n3-reasoning n3-expectation', 'n3-abstract n3-nounlink n3-speech-markers',
  ],
};

export const textbookTracks = paths.map(track => ({
  ...track,
  units: track.units.map((unit, index) => ({
    ...unit, topics: chapterTopics[track.id][index].split(' '),
  })),
}));

const seriesBySource = new Map();
for (const test of convertedTests) {
  if (!seriesBySource.has(test.sourceId)) {
    seriesBySource.set(test.sourceId, { id: test.sourceId, title: test.source, level: test.level, tests: [] });
  }
  seriesBySource.get(test.sourceId).tests.push(test);
}
export const textbookSeries = [...seriesBySource.values()];

export const textbookRoute = (level, book, unit) => ['tests', 'books', level, book, unit].filter(Boolean).join('/');

export function convertedChapter(track, unit) {
  return convertedTests.find(test => test.sourceId === track.id && test.id === unit.id) ?? null;
}

export async function chapterQuestions(unit, lessonIndex, signal) {
  const lessons = unit.topics.map(id => lessonIndex.lessons.find(lesson => lesson.lessonId === id));
  if (lessons.some(lesson => !lesson)) throw new Error('This chapter’s practice bank is currently unavailable.');
  const pools = await Promise.all(lessons.map(lesson => checkpointQuestions(lesson, signal)));
  const selected = [];
  const seen = new Set();
  for (const category of ['grammar', 'typed']) {
    const byTopic = pools.map(pool => shuffle(pool.filter(question => question.category === category)));
    for (let i = 0; i < 6; i++) {
      const topic = byTopic[i % byTopic.length];
      const question = topic.find(candidate => !seen.has(candidate.context));
      if (!question) continue;
      seen.add(question.context);
      selected.push(question);
    }
  }
  return shuffle(selected);
}
