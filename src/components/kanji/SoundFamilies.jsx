import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import KanjiInk from './KanjiInk';
import StudyDialog from './StudyDialog';
import { cleanIsolatedReading } from './CharacterGuide';
import ExplorerDialog from './ExplorerDialog';

const PRACTICE_STORAGE_KEY = 'nihongo_kanji_family_practice_v1';

function readSavedRound() {
  try {
    const raw = sessionStorage.getItem(PRACTICE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.questions) || parsed.questions.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveRound(state) {
  try {
    sessionStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

/**
 * Displays phonetic families for a kanji entry, highlighting the shared component and reading matches/variations.
 */
export function FamilyPanel({ kanjiRef, entry, speak, visit }) {
  const [practiceBase, setPracticeBase] = useState(null);

  if (!kanjiRef || !entry) return null;

  const candidateBases = [
    entry.literal,
    ...(entry.parts || [])
      .filter((p) => p.role === 'sound' || p.role === 'both')
      .map((p) => p.base),
  ];
  const bases = [...new Set(candidateBases)].filter((b) => kanjiRef.index.family[b]);

  return (
    <div className="space-y-4">
      {bases.length === 0 && (
        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-3">
          <p className="text-sm text-white/75">
            No sound family with multiple members is listed for <span lang="ja" className="jp font-bold">{entry.literal}</span>.
          </p>
          <button
            type="button"
            onClick={() => setPracticeBase('')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-primary text-black text-xs font-bold hover:opacity-90 transition-opacity"
          >
            Practice all families
          </button>
        </div>
      )}

      {bases.map((base) => {
        const baseEntry = kanjiRef.entry(base);
        const baseReadings = new Set(baseEntry?.on || []);
        const members = [base, ...(kanjiRef.index.family[base] || [])];
        const canPractice = kanjiRef.practiceBases.includes(base);

        return (
          <div key={base} className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">
                  <span lang="ja" className="jp text-primary">{base}</span> family
                </h3>
                <p className="text-xs text-white/60">
                  Compare the highlighted part. Modern on-readings can differ, and a family does not predict every word’s pronunciation.
                </p>
              </div>
              {canPractice && (
                <button
                  type="button"
                  onClick={() => setPracticeBase(base)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-primary text-black text-xs font-bold hover:opacity-90 transition-opacity"
                >
                  Practice {base} family
                </button>
              )}
            </div>

            <div className="space-y-2">
              {members.map((c) => {
                const item = kanjiRef.entry(c);
                if (!item) return null;
                const shared = (item.on || []).filter((r) => baseReadings.has(r));
                const highlightIndex = (item.parts || []).findIndex((p) => p.base === base);
                const firstExample = item.examples?.[0];

                return (
                  <div
                    key={c}
                    className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-black/35 border border-white/10 p-1.5 shrink-0">
                        <KanjiInk entry={item} focus={highlightIndex} size={60} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span lang="ja" className="jp text-lg font-bold text-white">{c}</span>
                          <span className="text-sm font-semibold text-white/85">{item.gloss}</span>
                        </div>
                        <p
                          className={`text-xs font-semibold ${
                            c === base
                              ? 'text-primary'
                              : shared.length > 0
                              ? 'text-[#75F0BA]'
                              : 'text-[#FFD180]'
                          }`}
                        >
                          {c === base
                            ? 'Sound component'
                            : shared.length > 0
                            ? `Exact match · ${shared.join(', ')}`
                            : 'Variation · No exact match listed'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => visit(c)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold text-primary hover:bg-white/10 transition-colors"
                      >
                        Open {c}
                      </button>
                      {(item.on || []).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => speak?.(cleanIsolatedReading(r))}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-primary/15 text-xs jp text-white/90 transition-colors"
                        >
                          <span lang="ja">{r}</span>
                          <Volume2 size={12} className="text-primary/80" />
                        </button>
                      ))}
                    </div>

                    {firstExample && (
                      <button
                        type="button"
                        onClick={() => speak?.(firstExample.reading || firstExample.word)}
                        className="w-full text-left rounded-lg px-2.5 py-1.5 bg-white/[0.02] hover:bg-white/[0.06] text-xs text-white/75 flex items-center gap-2 transition-colors"
                      >
                        <Volume2 size={13} className="text-primary shrink-0" />
                        <span lang="ja" className="jp font-semibold text-white">
                          {firstExample.word}
                        </span>
                        <span>·</span>
                        <span lang="ja" className="jp text-primary">{firstExample.reading}</span>
                        <span>·</span>
                        <span className="truncate">{firstExample.meaning}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {practiceBase !== null && (
        <FamilyPractice
          kanjiRef={kanjiRef}
          speak={speak}
          initialBase={practiceBase}
          onClose={() => setPracticeBase(null)}
        />
      )}
    </div>
  );
}

/**
 * Sound-family multiple-choice practice modal with sessionStorage persistence (no SRS writes).
 */
export function FamilyPractice({ kanjiRef, speak, initialBase = '', onClose }) {
  const [state, setState] = useState(() => {
    const saved = readSavedRound();
    if (saved && saved.base === initialBase) {
      return saved;
    }
    const questions = kanjiRef.round(initialBase);
    return {
      base: initialBase,
      questions,
      index: 0,
      chosen: null,
      missed: [],
      score: 0,
    };
  });

  const [inspectChar, setInspectChar] = useState(null);

  useEffect(() => {
    saveRound(state);
  }, [state]);

  const startNewRound = (nextBase = state.base) => {
    const questions = kanjiRef.round(nextBase);
    setState({
      base: nextBase,
      questions,
      index: 0,
      chosen: null,
      missed: [],
      score: 0,
    });
  };

  const { base, questions, index, chosen, missed, score } = state;
  const finished = index >= questions.length;
  const q = !finished ? questions[index] : null;
  const progressRatio = questions.length
    ? (index + (chosen !== null ? 1 : 0)) / questions.length
    : 0;

  return (
    <>
      <StudyDialog title="Sound family practice" onClose={onClose}>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-white/70">
              <span>Family:</span>
              <select
                value={base}
                onChange={(e) => startNewRound(e.target.value)}
                className="rounded-xl bg-[#131a26] border border-white/15 px-3 py-2 text-xs text-white jp"
                aria-label="Select sound family"
              >
                <option value="">Mixed ({kanjiRef.practiceBases.length} families)</option>
                {kanjiRef.practiceBases.map((b) => (
                  <option key={b} value={b}>
                    {b} ({kanjiRef.entry(b)?.gloss?.split(',')[0] || b})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => startNewRound(base)}
              className="min-h-[36px] px-3 py-1 rounded-xl border border-white/10 text-xs text-white/75 hover:bg-white/10 transition-colors"
            >
              New round
            </button>
          </div>

          {finished ? (
            <div className="space-y-4 py-2">
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5 text-center space-y-2">
                <div className="text-3xl font-extrabold text-primary">
                  {score} / {questions.length} correct
                </div>
                <p className="text-sm text-white/70">
                  {missed.length === 0 ? 'Round complete — every pair matched.' : 'Review missed pairs below.'}
                </p>
              </div>

              {missed.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/60">
                    Missed pairs
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {missed.map((wrongIdx) => {
                      const item = questions[wrongIdx];
                      if (!item) return null;
                      return (
                        <button
                          key={wrongIdx}
                          type="button"
                          onClick={() => setInspectChar(item.pair[0])}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/10 text-sm jp transition-colors"
                        >
                          <span lang="ja">{item.pair.join('  ')}</span> · <span className="text-primary">{item.correct}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => startNewRound(base)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-primary text-black text-sm font-bold hover:opacity-90 transition-opacity"
              >
                New round
              </button>
            </div>
          ) : q ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-white/65">
                  <span>Question {index + 1} of {questions.length}</span>
                  <span>{score} correct</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.round(progressRatio * 100)}%` }}
                  />
                </div>
              </div>

              <h3 className="text-lg font-bold text-white">Which on-reading do both share?</h3>

              <div className="grid grid-cols-2 gap-3">
                {q.pair.map((c) => {
                  const item = kanjiRef.entry(c);
                  if (!item) return null;
                  const focusIdx = (item.parts || []).findIndex((p) => p.base === q.base);
                  return (
                    <div
                      key={c}
                      className="rounded-2xl bg-white/[0.04] border border-white/10 py-3 px-2 flex flex-col items-center gap-2"
                    >
                      <KanjiInk entry={item} focus={focusIdx} size={112} />
                      <span lang="ja" className="jp text-lg font-bold text-white">{c}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {q.choices.map((value) => {
                  const isChosen = chosen === value;
                  const isCorrect = value === q.correct;
                  let btnClass =
                    'border-white/15 bg-white/[0.04] text-white hover:bg-white/10';
                  if (chosen !== null) {
                    if (isCorrect) {
                      btnClass = 'border-[#75F0BA]/60 bg-[#75F0BA]/15 text-[#75F0BA]';
                    } else if (isChosen) {
                      btnClass = 'border-[#FFB4AB]/60 bg-[#FFB4AB]/15 text-[#FFB4AB]';
                    } else {
                      btnClass = 'border-white/10 bg-white/[0.02] text-white/45';
                    }
                  }

                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={chosen !== null}
                      onClick={() => {
                        if (chosen !== null) return;
                        const hit = value === q.correct;
                        setState((prev) => ({
                          ...prev,
                          chosen: value,
                          score: hit ? prev.score + 1 : prev.score,
                          missed: hit ? prev.missed : [...prev.missed, prev.index],
                        }));
                      }}
                      className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-base jp font-bold transition-colors ${btnClass}`}
                    >
                      <span lang="ja">{isChosen ? `• ${value}` : value}</span>
                    </button>
                  );
                })}
              </div>

              {chosen !== null && (
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-3">
                  <div>
                    <div
                      className={`text-base font-bold ${
                        chosen === q.correct ? 'text-[#75F0BA]' : 'text-[#FFD180]'
                      }`}
                    >
                      {chosen === q.correct ? `Correct · ${q.correct}` : `Answer · ${q.correct}`}
                    </div>
                    <p className="text-xs text-white/70 mt-1">
                      Both use <span lang="ja" className="jp text-white font-semibold">{q.base}</span> as a sound clue. Other readings are possible.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          index: prev.index + 1,
                          chosen: null,
                        }))
                      }
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-primary text-black text-xs font-bold hover:opacity-90 transition-opacity"
                    >
                      {index + 1 === questions.length ? 'Results' : 'Next pair'}
                    </button>
                    <button
                      type="button"
                      onClick={() => speak?.(cleanIsolatedReading(q.correct))}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 text-xs text-primary hover:bg-white/10 transition-colors"
                    >
                      <Volume2 size={14} />
                      <span>Listen</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1 border-t border-white/10">
                    {q.pair.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setInspectChar(c)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs text-primary hover:bg-white/10 transition-colors"
                      >
                        <span lang="ja" className="jp font-bold">{c}</span> · {kanjiRef.entry(c)?.gloss}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </StudyDialog>

      {inspectChar && (
        <ExplorerDialog
          kanjiRef={kanjiRef}
          root={inspectChar}
          speak={speak}
          onClose={() => setInspectChar(null)}
        />
      )}
    </>
  );
}
