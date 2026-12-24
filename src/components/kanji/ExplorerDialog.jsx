import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import StudyDialog from './StudyDialog';
import KanjiInk, { ROLE_LABELS, ROLE_PALETTE } from './KanjiInk';
import CharacterGuide from './CharacterGuide';
import { FamilyPanel } from './SoundFamilies';
import KanjiSources from './KanjiSources';

const EXPLORER_TABS = ['Learn', 'Understand', 'Explore', 'Family'];

/**
 * Breadcrumb-navigable Kanji Explorer dialog with Learn, Understand, Explore, and Family views.
 */
export default function ExplorerDialog({
  kanjiRef,
  root,
  speak,
  context = [],
  onClose,
}) {
  const [path, setPath] = useState([root]);
  const [page, setPage] = useState('Learn');

  useEffect(() => {
    setPath([root]);
    setPage('Learn');
  }, [root]);

  const current = path[path.length - 1];
  const entry = kanjiRef?.entry(current);
  if (!entry) return null;

  const back = () => {
    if (path.length <= 1) onClose();
    else setPath((p) => p.slice(0, -1));
  };

  const visit = (c) => {
    setPath((prev) => {
      const idx = prev.indexOf(c);
      if (idx >= 0) return prev.slice(0, idx + 1);
      if (prev.length < 10 && kanjiRef.entry(c)) return [...prev, c];
      return prev;
    });
  };

  const canOpen = (c) => path.length < 10 && !path.includes(c) && Boolean(kanjiRef.entry(c));

  return (
    <StudyDialog
      title="Kanji Explorer"
      onBack={path.length > 1 ? back : undefined}
      onClose={onClose}
    >
      <div className="space-y-2.5 shrink-0 pb-2 border-b border-white/10">
        {context.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {context.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPath([c])}
                className={`min-h-[36px] px-3 py-1 rounded-xl text-sm jp font-bold border transition-colors ${
                  current === c
                    ? 'bg-primary/20 border-primary/50 text-primary'
                    : 'bg-white/[0.04] border-white/10 text-white/75 hover:bg-white/10'
                }`}
              >
                <span lang="ja">{c}</span>
              </button>
            ))}
          </div>
        )}

        {path.length > 1 && (
          <div className="flex items-center gap-1 overflow-x-auto text-xs">
            {path.map((c, i) => (
              <React.Fragment key={`${c}-${i}`}>
                {i > 0 && <span className="text-white/40 px-0.5">›</span>}
                <button
                  type="button"
                  onClick={() => setPath((p) => p.slice(0, i + 1))}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg jp font-bold transition-colors ${
                    i === path.length - 1
                      ? 'bg-primary/15 text-primary'
                      : 'text-white/75 hover:bg-white/10'
                  }`}
                >
                  <span lang="ja">{c}</span>
                </button>
              </React.Fragment>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto" role="tablist" aria-label="Explorer sections">
          {EXPLORER_TABS.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={page === name}
              onClick={() => setPage(name)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors shrink-0 ${
                page === name
                  ? 'bg-primary text-black border-primary'
                  : 'bg-white/[0.04] border-white/10 text-white/75 hover:bg-white/10'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {path.length >= 10 && (
          <p className="text-xs text-[#FFD180]">
            Depth limit reached (10 entries). Go back to explore another part.
          </p>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto py-3 space-y-4 pr-1">
        {page === 'Family' && (
          <FamilyPanel kanjiRef={kanjiRef} entry={entry} speak={speak} visit={visit} />
        )}

        {page === 'Understand' && (
          <div className="space-y-3">
            <div>
              <h3 className="text-xl font-bold text-white">
                <span lang="ja" className="jp text-primary mr-2">{current}</span>
                {entry.gloss}
              </h3>
              <p className="text-xs text-white/65 mt-1">
                Meaning clues suggest a theme. Sound clues can point to a reading. Shapes describe writing only.
              </p>
            </div>

            {(entry.parts || []).map((part, i) => {
              const baseEntry = kanjiRef.entry(part.base);
              const roleColor = ROLE_PALETTE[part.role] || '#e2e8f0';
              const roleLabel = ROLE_LABELS[part.role] || 'Shape';
              return (
                <div
                  key={`${part.glyph}-${i}`}
                  className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex items-center gap-3"
                >
                  <div className="rounded-xl bg-black/35 border border-white/10 p-1.5 shrink-0">
                    <KanjiInk entry={entry} focus={i} size={68} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-xs sm:text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span lang="ja" className="jp text-lg font-bold" style={{ color: roleColor }}>
                        {part.glyph}
                      </span>
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                        style={{
                          color: roleColor,
                          backgroundColor: `${roleColor}1f`,
                          border: `1px solid ${roleColor}44`,
                        }}
                      >
                        {roleLabel}
                      </span>
                    </div>
                    {baseEntry && (
                      <p className="text-white/80">
                        On its own · <span lang="ja" className="jp font-semibold">{part.base}</span> {baseEntry.gloss}
                      </p>
                    )}
                    {part.clue && <p className="text-white/85">{part.clue}</p>}
                    {(part.role === 'sound' || part.role === 'both') && (
                      <p className="text-white/65">
                        {part.shared?.length
                          ? `Shared on-reading · ${part.shared.join(', ')}`
                          : 'No matching on-reading listed.'}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            <p className="text-xs text-white/60">
              Look for the meaning in the whole word. A part’s standalone meaning may be unrelated.
            </p>
          </div>
        )}

        {(page === 'Learn' || page === 'Explore') && (
          <CharacterGuide
            entry={entry}
            speak={speak}
            detail
            explore={page === 'Explore' ? visit : null}
            canOpen={canOpen}
          />
        )}

        {page !== 'Family' && entry.examples?.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-white/10">
            <h3 className="text-sm font-bold text-white/90">Related words</h3>
            <div className="space-y-2">
              {entry.examples.map((example, idx) => {
                const wordNote = kanjiRef.note(example.word, example.reading);
                const chars = kanjiRef.characters(example.word);
                return (
                  <div
                    key={`${example.word}-${idx}`}
                    className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                      <span lang="ja" className="jp text-lg font-bold text-white">
                        {example.word}
                      </span>
                      <span lang="ja" className="jp text-xs text-primary">
                        {example.reading}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-white/80">{example.meaning}</p>
                    {wordNote && (
                      <p className="text-xs text-white/65">
                        <span className="font-semibold text-primary">Study note · </span>
                        {wordNote}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => speak?.(example.reading || example.word)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-primary hover:bg-white/10 transition-colors"
                      >
                        <Volume2 size={14} />
                        <span>Listen</span>
                      </button>
                      {chars.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => visit(c)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/10 text-xs jp font-bold text-white transition-colors"
                        >
                          <span lang="ja">{c}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {page !== 'Family' && (
          <KanjiSources dictionary={kanjiRef.index?.dictionary} />
        )}
      </div>
    </StudyDialog>
  );
}
