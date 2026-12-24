import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useKanjiReference } from '../../hooks/useKanjiReference';
import ExplorerDialog from './ExplorerDialog';
import { FamilyPractice } from './SoundFamilies';
import KanjiSources from './KanjiSources';

const PAGE_SIZE = 60;

/**
 * Searchable Kanji Explorer catalog and Sound Family Practice launcher.
 */
export default function ExplorerCatalog({ level = 'All', query = '', speak }) {
  const { ref, loading, error, retry } = useKanjiReference(true);
  const [selected, setSelected] = useState(null);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [level, query]);

  const matches = useMemo(() => {
    if (!ref) return [];
    return ref.search(query, level);
  }, [ref, query, level]);

  if (loading && !ref) {
    return (
      <div className="study-panel rounded-2xl border border-white/10 bg-white/[0.035] p-6 text-sm text-white/70">
        Loading Kanji Explorer…
      </div>
    );
  }

  if (error && !ref) {
    return (
      <div className="study-panel rounded-2xl border border-red-500/30 bg-red-500/10 p-6 space-y-3">
        <p className="text-sm text-red-200">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-primary text-black text-xs font-bold"
        >
          Retry loading
        </button>
      </div>
    );
  }

  if (!ref) return null;

  const visible = matches.slice(0, limit);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Kanji Explorer</h2>
          <p className="text-xs text-white/60">
            {matches.length.toLocaleString()} {matches.length === 1 ? 'match' : 'matches'} · Search by kanji, reading, meaning or part
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPracticeOpen(true)}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-black text-xs font-bold hover:opacity-90 transition-opacity"
        >
          <Sparkles size={15} />
          <span>Sound family practice</span>
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="study-panel rounded-2xl border border-white/10 bg-white/[0.035] p-6 text-sm text-white/60">
          No matching kanji. Try another level or search term.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {visible.map((item) => (
            <button
              key={item.c}
              type="button"
              onClick={() => setSelected(item.c)}
              className="study-panel text-left rounded-2xl border border-white/10 bg-white/[0.035] hover:bg-white/[0.07] hover:border-primary/40 p-3.5 flex items-center gap-3.5 transition-colors"
            >
              <span lang="ja" className="jp text-4xl font-bold text-primary w-11 text-center shrink-0">
                {item.c}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">{item.gloss}</div>
                <div className="text-xs text-white/60 truncate mt-0.5 jp">
                  {[item.level, ...(item.on || []).slice(0, 3)].join(' · ')}
                </div>
              </div>
              <span className="text-xs font-semibold text-primary shrink-0">Open</span>
            </button>
          ))}
        </div>
      )}

      {matches.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE_SIZE)}
          className="min-h-[40px] rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/10 transition-colors"
        >
          Load more kanji ({(matches.length - limit).toLocaleString()} remaining)
        </button>
      )}

      <KanjiSources dictionary={ref.index?.dictionary} />

      {practiceOpen && (
        <FamilyPractice
          kanjiRef={ref}
          speak={speak}
          initialBase=""
          onClose={() => setPracticeOpen(false)}
        />
      )}

      {selected && (
        <ExplorerDialog
          kanjiRef={ref}
          root={selected}
          speak={speak}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
