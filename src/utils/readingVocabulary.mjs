import { toHiragana } from './japaneseInput.mjs';

const words = new Intl.Segmenter('ja', { granularity: 'word' });
const formFields = ['present', 'past', 'negative_present', 'negative_past',
  'polite_present', 'polite_past', 'polite_negative_present', 'polite_negative_past'];
const particles = new Set(['は', 'が', 'を', 'に', 'へ', 'で', 'と', 'も', 'の', 'や', 'か', 'ね', 'よ', 'て',
  'し', 'ば', 'た', 'から', 'まで', 'より', 'です', 'ます']);
const japaneseRun = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー]+$/u;

export function indexReadingVocabulary(vocabulary) {
  const entries = new Map();
  let longest = 0;

  function add(surface, word, rank) {
    const spelling = surface?.trim();
    if (!spelling || !japaneseRun.test(spelling) || particles.has(spelling)) return;
    const key = toHiragana(spelling);
    const matches = entries.get(key) ?? new Map();
    const id = word.sourceKey ?? word.wordId ?? word.word;
    const previous = matches.get(id);
    if (!previous || rank < previous.rank) matches.set(id, { word, rank });
    entries.set(key, matches);
    longest = Math.max(longest, spelling.length);
  }

  for (const word of vocabulary) {
    add(word.word, word, 0);
    for (const reading of word.reading?.split(/[;/、]/) ?? []) add(reading, word, 2);
    for (const field of formFields) add(word.conjugation?.[field], word, 1);
    for (const [field, form] of Object.entries(word.conjugation?.extended ?? {})) {
      if (field !== 'stem') add(form, word, 1);
    }
    for (const related of word.relatedWords ?? []) {
      add(related.word, related, 3);
      for (const reading of related.reading?.split(/[;/、]/) ?? []) add(reading, related, 4);
    }
  }

  return { entries, longest };
}

export function tokenizeReading(text, { entries, longest }) {
  const segments = [...words.segment(text)];
  const tokens = [];
  for (let i = 0; i < segments.length;) {
    const { segment, index, isWordLike } = segments[i];
    if (!isWordLike) {
      tokens.push({ text: segment, index });
      i++;
      continue;
    }

    let hit;
    let surface = '';
    for (let j = i; j < segments.length && segments[j].isWordLike; j++) {
      surface += segments[j].segment;
      if (surface.length > longest || !japaneseRun.test(surface)) break;
      const matches = entries.get(toHiragana(surface));
      if (matches) hit = { surface, end: j + 1, matches };
    }

    const matches = hit ? [...hit.matches.values()].sort((a, b) => a.rank - b.rank) : [];
    // Prefer real vocabulary records over the same spelling stored as a related word.
    const unique = new Map();
    for (const { word } of matches) {
      const key = word.word + '|' + word.reading + '|' + word.meaning;
      if (!unique.has(key)) unique.set(key, word);
    }
    tokens.push({ text: hit?.surface ?? segment, index, words: [...unique.values()] });
    i = hit?.end ?? i + 1;
  }
  return tokens;
}
