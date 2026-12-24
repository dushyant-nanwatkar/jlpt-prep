const officialWorkbooks = 'https://www.jlpt.jp/e/samples/sampleindex.html';
const irodori = 'https://www.irodori.jpf.go.jp/en';

const resource = (title, detail, url, levels) => ({ title, detail, url, levels });

export const resourceGroups = [
  {
    title: 'Official JLPT',
    note: 'The official downloads may be unavailable during the JLPT website suspension.',
    status: 'https://www.jpf.go.jp/e/information/2026/notice_jlpt20261127.html',
    resources: [
      resource('2012 and 2018 official practice workbooks', 'Exam-length practice with PDFs, listening audio, scripts, answer keys and answer sheets.', officialWorkbooks),
      resource('Official sample questions by question type', 'Short examples for vocabulary, grammar, reading and listening.', 'https://www.jlpt.jp/e/samples/forlearners.html'),
      resource('JLPT sample question book', 'The original sample collection with downloadable questions and listening audio.', 'https://www.jlpt.jp/e/samples/sample09.html'),
    ],
  },
  {
    title: 'Independent mock exams and drills',
    resources: [
      resource('Bunpro practice tests', 'Five full mock exams per level with listening recordings and transcripts.', 'https://bunpro.jp/jlpt_practice_tests'),
      resource('Nihondex mock tests', 'Timed original exams with listening and answer explanations. Includes free and premium tests.',
        level => `https://nihondex.com/jlpt/${level.toLowerCase()}-mock-test`),
      resource('FreeTag practice questions', 'Vocabulary, grammar, reading and listening drills with answers.', 'https://freetag.jp/en/jlpt/practice/index.html'),
      resource('JLPT Pass quizzes', 'Teacher-written quizzes with explanations and optional furigana.', 'https://jlptpass.jp/en/'),
      resource('Nihongo Jouzu', 'Mock tests, vocabulary and kanji quizzes, and reading and listening lessons.', 'https://nihongojouzu.jp/'),
      resource('JLPT Test Hub', 'Short practice sets with explanations, plus a timed trial.', 'https://www.jlpttesthub.com/'),
      resource('JP Notes listening practice', 'Level and question-type filters for listening drills with audio and transcripts.', 'https://jpnotes.dev/listening/'),
      resource('JLPT Sensei practice and downloads', 'Level-specific practice downloads and study guides.', {
        N5: 'https://jlptsensei.com/downloads/jlpt-n5-practice-test/',
        N4: 'https://jlptsensei.com/downloads/jlpt-n4-practice-test/',
        N3: 'https://jlptsensei.com/downloads/',
      }),
    ],
  },
  {
    title: 'Japanese writing, conversation and reading',
    note: 'The levels here are suggested starting points. The publishers use their own level scales.',
    resources: [
      resource('Irodori lesson materials', 'Real-life writing, speaking and listening tasks with lesson PDFs and audio.', {
        N5: `${irodori}/starter/pdf.html`,
        N4: `${irodori}/elementary01/pdf.html`,
        N3: `${irodori}/pre-intermediate/pdf.html`,
      }),
      resource('Irodori Elementary 2', 'More everyday messages, instructions, conversations and Can-do tasks.', `${irodori}/elementary02/pdf.html`, ['N4']),
      resource('Marugoto Can-do checks and audio', 'Course audio, listening scripts and communicative self-assessments.', 'https://marugoto.jpf.go.jp/en/download/'),
      resource('JF Standard role-play test', 'Speaking tasks, assessment criteria, role cards and sample performances.', 'https://www.jfstandard.jpf.go.jp/roleplay/ja/render.do'),
      resource('JFT-Basic sample questions', 'Japan Foundation assessment of Japanese used in daily life, including audio.', 'https://www.jpf.go.jp/jft-basic/sample/q01.html', ['N5', 'N4']),
      resource('Erin’s Challenge', 'Japan Foundation video skits with transcripts and downloadable activities.', 'https://www.erin.jpf.go.jp/en/'),
      resource('Tadoku graded readers', 'Free graded books for comprehension practice. Choose a comfortable reading level.', 'https://tadoku.org/japanese/en/free-books-en/'),
      resource('JLPT Can-do self-evaluation', 'Self-assessment reference for listening, conversation, reading and writing by JLPT level.', 'https://www.jlpt.jp/sp/e/about/candolist.html'),
    ],
  },
];

export function resourcesForLevel(level) {
  return resourceGroups.map(group => ({
    ...group,
    resources: group.resources.filter(item => !item.levels || item.levels.includes(level)).map(item => ({
      ...item,
      url: typeof item.url === 'function' ? item.url(level) : typeof item.url === 'string' ? item.url : item.url[level],
    })),
  }));
}
