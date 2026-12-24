import React, { useState } from 'react';

/**
 * Attribution and notation disclosure for the Kanji reference dataset.
 */
export default function KanjiSources({ dictionary = '2026-12-23', defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="pt-2 border-t border-white/10 text-xs text-white/60 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-white/55 font-medium">AI-authored study aids · Unreviewed</span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="min-h-[36px] px-2.5 py-1 rounded-lg text-primary hover:bg-white/10 transition-colors font-medium"
          aria-expanded={open}
        >
          {open ? 'Hide sources' : 'Sources and notation'}
        </button>
      </div>
      {open && (
        <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2 leading-relaxed text-white/70">
          <p>
            On and kun are possible readings. A dot separates the okurigana ending. A shape or memory aid does not establish a character’s historical origin.
          </p>
          <p>
            Meanings, readings and radical numbers adapted from{' '}
            <a
              href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              KANJIDIC2
            </a>{' '}
            (snapshot {dictionary}), © Electronic Dictionary Research and Development Group.{' '}
            <a
              href="https://www.edrdg.org/edrdg/licence.html"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              EDRDG licence and update requirements
            </a>.
          </p>
          <p>
            Paths, outer groups and phonetic annotations adapted from{' '}
            <a
              href="https://kanjivg.tagaini.net/"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              KanjiVG
            </a>
            , © Ulrich Apel,{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              CC BY-SA 3.0
            </a>.
          </p>
          <p>
            The adapted kanji reference is provided under{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              CC BY-SA 4.0
            </a>. Changes include selecting glosses, grouping paths, cross-checking readings and adding teaching annotations.
          </p>
        </div>
      )}
    </div>
  );
}
