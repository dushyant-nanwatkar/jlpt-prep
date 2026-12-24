import React, { useEffect, useState } from 'react';
import { Compass } from 'lucide-react';
import { useKanjiReference } from '../../hooks/useKanjiReference';
import CharacterGuide from './CharacterGuide';
import ExplorerDialog from './ExplorerDialog';
import StudyDialog from './StudyDialog';

const HAS_HAN_RE = /\p{Script=Han}/u;

/**
 * Inline contextual Kanji breakdown for a word, with character selector and Explorer launch.
 */
export default function KanjiGuide({
  word = '',
  reading = '',
  speak,
  className = '',
}) {
  const hasHan = HAS_HAN_RE.test(word);
  const { ref, loading, error, retry } = useKanjiReference(hasHan);
  const [selected, setSelected] = useState('');
  const [explorerOpen, setExplorerOpen] = useState(false);

  const available = ref && hasHan ? ref.characters(word) : [];
  const activeChar = available.includes(selected) ? selected : available[0] || '';

  useEffect(() => {
    setSelected('');
    setExplorerOpen(false);
  }, [word, reading]);

  if (!hasHan) return null;

  if (loading && !ref) {
    return (
      <div
        className={`rounded-2xl bg-white/[0.03] border border-white/10 p-3 text-xs text-white/55 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        Loading kanji breakdown…
      </div>
    );
  }

  if (error && !ref) {
    return (
      <div
        className={`rounded-2xl bg-white/[0.03] border border-white/10 p-3 flex items-center justify-between gap-2 text-xs text-white/65 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <span>Kanji breakdown unavailable.</span>
        <button
          type="button"
          onClick={retry}
          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-primary font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!ref || available.length === 0) return null;

  const entry = ref.entry(activeChar);
  if (!entry) return null;

  const wordNote = ref.note(word, reading);

  return (
    <div
      className={`rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2.5 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-primary/90">
          Kanji breakdown
        </div>
        <span className="text-[11px] text-white/50">AI-authored study aids · Unreviewed</span>
      </div>

      {wordNote && (
        <p className="text-xs sm:text-sm text-white/85 leading-relaxed rounded-xl bg-primary/10 border border-primary/20 px-3 py-2">
          <span className="font-bold text-primary">Study note · </span>
          {wordNote}
        </p>
      )}

      {available.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {available.map((c) => {
            const cEntry = ref.entry(c);
            const shortGloss = cEntry?.gloss?.split(',')[0] || '';
            const isSelected = activeChar === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setSelected(c)}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition-colors shrink-0 ${
                  isSelected
                    ? 'bg-primary/20 border-primary/50 text-primary'
                    : 'bg-white/[0.04] border-white/10 text-white/75 hover:bg-white/10'
                }`}
              >
                <span lang="ja" className="jp text-sm font-bold">{c}</span>
                {shortGloss && <span className="truncate max-w-[110px]">{shortGloss}</span>}
              </button>
            );
          })}
        </div>
      )}

      <CharacterGuide entry={entry} speak={speak} />

      <div className="pt-1">
        <button
          type="button"
          onClick={() => setExplorerOpen(true)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary/15 border border-primary/30 text-primary text-xs font-bold hover:bg-primary/25 transition-colors"
        >
          <Compass size={14} />
          <span>Explore {activeChar}</span>
        </button>
      </div>

      {explorerOpen && (
        <ExplorerDialog
          kanjiRef={ref}
          root={activeChar}
          speak={speak}
          context={available}
          onClose={() => setExplorerOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * Compact button that opens Kanji Explorer for any Japanese text containing supported kanji.
 */
export function InspectText({ text = '', speak, label = 'Explore kanji', className = '' }) {
  const hasHan = HAS_HAN_RE.test(text);
  const [open, setOpen] = useState(false);
  const { ref, loading, error, retry } = useKanjiReference(open && hasHan);

  if (!hasHan) return null;

  const chars = ref ? ref.characters(text) : [];
  const initial = chars[0] || null;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold text-primary hover:bg-white/10 transition-colors ${className}`}
      >
        <Compass size={14} />
        <span>{label}</span>
      </button>

      {open && loading && !ref && (
        <StudyDialog title="Kanji Explorer" onClose={() => setOpen(false)}>
          <p className="text-sm text-white/70 py-4">Loading Kanji reference…</p>
        </StudyDialog>
      )}

      {open && error && !ref && (
        <StudyDialog title="Kanji Explorer" onClose={() => setOpen(false)}>
          <div className="space-y-3 py-4">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-primary text-black text-xs font-bold"
            >
              Retry
            </button>
          </div>
        </StudyDialog>
      )}

      {open && ref && initial && (
        <ExplorerDialog
          kanjiRef={ref}
          root={initial}
          speak={speak}
          context={chars}
          onClose={() => setOpen(false)}
        />
      )}

      {open && ref && !initial && (
        <StudyDialog title="Kanji Explorer" onClose={() => setOpen(false)}>
          <p className="text-sm text-white/70 py-4">No entries for this text yet.</p>
        </StudyDialog>
      )}
    </>
  );
}
