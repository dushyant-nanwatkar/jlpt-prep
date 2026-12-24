# Nihongo: beginner to N3 learning path

Run `npm run dev -- --host 127.0.0.1` inside this directory, or double-click `START_JLPT.cmd`. Open http://localhost:5174/#home. Keep the terminal open while studying. The existing SRS, vocabulary, grammar and test screens remain available. Port 5174 distinguishes this workspace copy from the earlier app; browser-local progress is origin-specific.

## Database

- `public/data/curriculum.json`: lessons, reference tables, comprehension passages, rewritten N5–N3 grammar records and a kanji-to-word index. Stable IDs are scoped by content type and level.
- `public/data/lexicon-relational.json`: all vocabulary occurrences, original IDs, relationship records, core and extended draft conjugation tables. The upstream CSVs remain unchanged.
- `public/data/vocabulary.json`: existing app vocabulary with the existing sequential ID intact for SRS. Added `sourceKey`, `originalIndex`, `category`, `classificationStatus`, exact parent-linked related words and a draft conjugation object when applicable.

To regenerate from the CSVs in the parent directory: `npm run build-curriculum`. To check integrity: `npm run validate-curriculum`. To compile: `npm run build`.

The new course groups lessons by level and learning unit. The resume point, completion status, grammar translation recall, searchable reference categories, and related-word links are accessible inside Learning Path. Recall Lab supports self-graded session practice, separately from existing SRS. Vocabulary Hub now displays all linked words and filters by part of speech.

The grammar source contained generic and misassigned examples; all 393 imported N5–N3 pattern IDs are preserved, but active examples are replaced with authored examples and usage constructions. Additional patterns have stable supplemental IDs. The original CSV is retained as an archive, not a trusted teaching source. N1/N2 records remain legacy material outside this curriculum.

## Research and limitations

Course organization draws on the Japan Foundation's Irodori and Marugoto learning scope and official JLPT descriptions and sample-test skills. The course explanations, exercises, example sentences and passages are original; no official listening recordings were copied. JLPT level assignments are pedagogical approximations, not an official exhaustive syllabus (the official JLPT FAQ explicitly explains why no item-by-item list is published). Speaking and writing are included for practical proficiency even though they are not tested directly. Listening uses browser speech synthesis, which requires an available Japanese voice. Authored grammar examples and lexicon tags have not been native-speaker reviewed. The kanji index is inferred from vocabulary occurrences, not official kanji levels. Related entries without sufficient POS evidence remain unresolved; the JMdict download was unavailable from this environment. Inflection forms and legacy inflection examples are explicitly marked as drafts, with lexical exceptions possible.

Lesson completion is stored locally in the browser. Automatic Supabase push is disabled in development mode to avoid unintended sync while testing.
