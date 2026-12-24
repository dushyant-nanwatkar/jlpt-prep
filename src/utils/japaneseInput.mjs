const rows = {
  '': 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと',
  n: 'なにぬねの', h: 'はひふへほ', m: 'まみむめも', r: 'らりるれろ',
  g: 'がぎぐげご', z: 'ざじずぜぞ', d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
};
const syllables = {
  shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ',
  ya: 'や', yu: 'ゆ', yo: 'よ', wa: 'わ', wo: 'を', wi: 'うぃ', we: 'うぇ',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', she: 'しぇ', je: 'じぇ',
  che: 'ちぇ', thi: 'てぃ', dhi: 'でぃ', twu: 'とぅ', dwu: 'どぅ',
  tsa: 'つぁ', tsi: 'つぃ', tse: 'つぇ', tso: 'つぉ',
  va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ',
};
for (const [consonant, kana] of Object.entries(rows)) {
  [...'aiueo'].forEach((vowel, i) => { syllables[consonant + vowel] ??= kana[i]; });
}
for (const [prefix, kana] of Object.entries({
  ky: 'き', sh: 'し', sy: 'し', ch: 'ち', cy: 'ち', ty: 'ち', ny: 'に', hy: 'ひ',
  my: 'み', ry: 'り', gy: 'ぎ', jy: 'じ', j: 'じ', zy: 'じ', dy: 'ぢ', by: 'び', py: 'ぴ',
  fy: 'ふ', vy: 'ゔ',
})) {
  [...'auo'].forEach((vowel, i) => { syllables[prefix + vowel] = kana + 'ゃゅょ'[i]; });
}
for (const prefix of ['x', 'l']) {
  Object.assign(syllables, Object.fromEntries(
    Object.entries({ a: 'ぁ', i: 'ぃ', u: 'ぅ', e: 'ぇ', o: 'ぉ', ya: 'ゃ', yu: 'ゅ', yo: 'ょ', tsu: 'っ', tu: 'っ', wa: 'ゎ' })
      .map(([key, kana]) => [prefix + key, kana]),
  ));
}
Object.assign(syllables, { si: 'し', ci: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ' });

export const toHiragana = text => text.normalize('NFKC').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
export const toKatakana = text => text.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
const isKana = text => /^[ぁ-ゖー]+$/.test(text);
const isRomaji = text => /^[a-zāīūēō'-]+$/i.test(text);
const aliases = { konnichiwa: 'こんにちは', konbanwa: 'こんばんは', watashiwa: 'わたしは' };
const romajiKeys = [...Object.keys(syllables)].sort((a, b) => b.length - a.length);
const vowelsByKana = new Map(Object.entries(syllables).filter(([key]) => /[aiueo]$/.test(key))
  .map(([key, kana]) => [kana.at(-1), rows['']['aiueo'.indexOf(key.at(-1))]]));

function longVowelKatakana(reading) {
  const kana = [...reading].map((character, index) => character === vowelsByKana.get(reading[index - 1]) ? 'ー' : character);
  return toKatakana(kana.join(''));
}

export function romajiToHiragana(text, finalizeN = true) {
  const source = text.toLowerCase().replace(/[āīūēō]/g, c => ({ ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ee', ō: 'ou' })[c]);
  if (aliases[source]) return aliases[source];
  let result = '';
  for (let i = 0; i < source.length;) {
    const char = source[i];
    const next = source[i + 1];
    if (char === '-' && result) {
      result += 'ー';
      i++;
    } else if (char === 'n' && (next === "'" || (next === 'n' && (!source[i + 2] || !/[aiueoy]/.test(source[i + 2]))))) {
      result += 'ん';
      i += 2;
    } else if ((char === 'n' && (next ? !/[aiueoy]/.test(next) : finalizeN)) || (char === 'm' && /[bmp]/.test(next ?? ''))) {
      result += 'ん';
      i++;
    } else if ((char === next && /[bcdfghjklmpqrstvwxyz]/.test(char)) || source.startsWith('tch', i)) {
      result += 'っ';
      i++;
    } else {
      const key = romajiKeys.find(key => source.startsWith(key, i));
      result += key ? syllables[key] : char;
      i += key?.length ?? 1;
    }
  }
  return result;
}

const dictionaryCache = new WeakMap();
const commonReadings = ['こんにちは', 'こんばんは', 'ありがとう', 'おはよう', 'すみません', 'よろしくおねがいします', 'ありがとうございます'];

function getDictionary(vocabulary) {
  if (dictionaryCache.has(vocabulary)) return dictionaryCache.get(vocabulary);
  const readings = new Map();
  const words = new Map();
  for (const { word, reading } of [
    ...commonReadings.map(reading => ({ word: reading, reading })),
    ...vocabulary,
  ]) {
    if (!word || !reading) continue;
    const kana = toHiragana(reading);
    if (!isKana(kana)) continue;
    if (!readings.has(kana)) readings.set(kana, new Set());
    readings.get(kana).add(word);
    if (!words.has(word)) words.set(word, new Set());
    words.get(word).add(kana);
  }
  const sortedReadings = [...readings.keys()].sort((a, b) => a.length - b.length);
  const dictionary = { readings, words, sortedReadings };
  dictionaryCache.set(vocabulary, dictionary);
  return dictionary;
}

const wordRun = /[a-zāīūēōａ-ｚＡ-Ｚ’'\-]+|[\p{Script=Han}ぁ-ゖァ-ヺー々ｦ-ﾟ]+/giu;
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;

export function getCandidates(value, start, end, vocabulary) {
  const dictionary = getDictionary(vocabulary);
  let token = value.slice(start, end);
  if (start === end) {
    const run = [...value.matchAll(wordRun)].find(match => match.index <= start && start <= match.index + match[0].length);
    if (!run) return null;
    const runStart = run.index;
    const runText = run[0];
    const segment = !isRomaji(runText.normalize('NFKC').replaceAll('’', "'")) && !dictionary.words.has(runText) && !dictionary.readings.has(toHiragana(runText))
      ? segmenter?.segment(runText).containing(Math.max(0, start - runStart - 1))
      : null;
    token = segment?.segment ?? runText;
    start = runStart + (segment?.index ?? 0);
    end = start + token.length;
  }
  const normalized = token.normalize('NFKC').replaceAll('’', "'");
  const roman = isRomaji(normalized);
  const reading = roman ? romajiToHiragana(normalized) : toHiragana(normalized);
  const readings = isKana(reading) ? [reading]
    : [...(dictionary.words.get(normalized) ?? [])].sort((a, b) => a.length - b.length);
  const candidates = new Set();
  const add = candidate => { if (candidate !== token) candidates.add(candidate); };
  for (const kana of readings) {
    add(kana);
    if (roman) {
      const loanword = longVowelKatakana(kana);
      if (dictionary.words.has(loanword)) add(loanword);
      add(toKatakana(kana));
      add(loanword);
    } else {
      add(toKatakana(kana));
    }
    dictionary.readings.get(kana)?.forEach(add);
  }
  if (roman || isKana(reading)) {
    const fragment = roman ? romajiToHiragana(normalized, false) : reading;
    for (const kana of dictionary.sortedReadings) {
      if (candidates.size >= 9) break;
      if (kana !== fragment && kana.startsWith(fragment)) {
        add(kana);
        add(toKatakana(kana));
        dictionary.readings.get(kana)?.forEach(add);
      }
    }
    // Complete a partially typed syllable, such as "nih" → にほん.
    if (roman && !isKana(fragment)) {
      const tail = fragment.match(/[a-z]+$/)?.[0] ?? '';
      if (tail) {
        const prefix = fragment.slice(0, -tail.length);
        const possibleStarts = [...new Set(romajiKeys.filter(key => key.startsWith(tail)).map(key => prefix + syllables[key]))];
        for (const kana of dictionary.sortedReadings) {
          if (candidates.size >= 9) break;
          if (possibleStarts.some(start => kana.startsWith(start))) {
            add(kana);
            add(toKatakana(kana));
            dictionary.readings.get(kana)?.forEach(add);
          }
        }
      }
    }
  }
  return { start, end, token, candidates: [...candidates].slice(0, 9) };
}
