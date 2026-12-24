import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import KanjiInk, { ROLE_LABELS, ROLE_PALETTE } from './KanjiInk';

const SPEEDS = [0.5, 1, 2];

function formatPartDescription(part, char) {
  const base = part.base || part.glyph;
  if (part.role === 'both') {
    return `Meaning and sound · ${part.clue}${part.shared?.length ? ` · ${part.shared.join(', ')}` : ''}`;
  }
  if (part.role === 'meaning') {
    return `Meaning · ${part.clue || 'Semantic component'}`;
  }
  if (part.shared?.length) {
    return `Sound · ${part.shared.join(' / ')} in both ${base} and ${char}`;
  }
  if (part.role === 'sound') {
    return 'Sound · Modern readings may differ.';
  }
  if (part.glyph !== base) {
    return `Shape · Form of ${base}`;
  }
  if (part.standalone) {
    const shortGloss = part.standalone.split(',')[0].split(' radical')[0];
    return `Shape · On its own, ${shortGloss}`;
  }
  return 'Shape · Visual component';
}

export function cleanIsolatedReading(reading) {
  return String(reading || '').replaceAll('.', '').replace(/^-+|-+$/g, '');
}

/**
 * Interactive single-character guide with SVG stroke animation, readings, part highlighting, and memory aid.
 */
export default function CharacterGuide({
  entry,
  speak,
  detail = false,
  explore = null,
  canOpen = () => false,
}) {
  const char = entry?.literal;
  const count = entry?.strokes?.length || 0;

  const [focus, setFocus] = useState(-1);
  const [showReadings, setShowReadings] = useState(detail);
  const [progress, setProgress] = useState(count);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    setFocus(-1);
    setProgress(count);
    setPlaying(false);
    setShowReadings(detail);
  }, [char, count, detail]);

  useEffect(() => {
    if (!playing || count === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setProgress(count);
      setPlaying(false);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;
      let done = false;
      setProgress((prev) => {
        const next = Math.min(count, prev + (dt / 400) * speed);
        if (next >= count) done = true;
        return next;
      });
      if (done) {
        setPlaying(false);
      } else {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed, count, char]);

  if (!entry) return null;

  const nextSpeed = () => {
    setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length]);
  };

  const handlePlayToggle = () => {
    setFocus(-1);
    if (progress >= count) setProgress(0);
    setPlaying((p) => !p);
  };

  const handleReplay = () => {
    setFocus(-1);
    setProgress(0);
    setPlaying(true);
  };

  const parts = entry.parts || [];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-black/35 border border-white/10 p-2 shrink-0">
          <KanjiInk entry={entry} focus={focus} size={detail ? 120 : 88} progress={progress} />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span lang="ja" className="jp text-2xl font-bold text-white">{char}</span>
            <span className="text-base font-semibold text-white/90">{entry.gloss}</span>
          </div>
          <div className="text-xs text-white/55 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{count === 1 ? '1 stroke' : `${count} strokes`}</span>
            {detail && entry.radical >= 1 && entry.radical <= 214 && (
              <span>
                Radical · <span lang="ja" className="jp text-white/85">{String.fromCodePoint(0x2eff + entry.radical)}</span> #{entry.radical}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowReadings((v) => !v)}
            className="min-h-[36px] px-2.5 py-1 -ml-2.5 rounded-lg text-xs font-semibold text-primary hover:bg-white/10 transition-colors"
            aria-expanded={showReadings}
          >
            {showReadings ? 'Hide readings' : 'Readings'}
          </button>
        </div>
      </div>

      {detail && count > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary/15 border border-primary/30 text-primary text-xs font-bold hover:bg-primary/25 transition-colors"
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            <span>{playing ? 'Pause' : progress < count ? 'Resume' : 'Play strokes'}</span>
          </button>
          <button
            type="button"
            onClick={handleReplay}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 text-white/80 text-xs font-semibold hover:bg-white/10 transition-colors"
          >
            <RotateCcw size={14} />
            <span>Replay</span>
          </button>
          <button
            type="button"
            onClick={nextSpeed}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/10 text-white/80 text-xs font-mono font-semibold hover:bg-white/10 transition-colors"
            aria-label={`Stroke animation speed ${speed}x`}
          >
            {speed}×
          </button>
        </div>
      )}

      {showReadings && (
        <div className="space-y-2 rounded-xl bg-white/[0.03] border border-white/10 p-2.5">
          {[
            ['On', entry.on || []],
            ['Kun', entry.kun || []],
          ].map(([label, list]) =>
            list.length > 0 ? (
              <div key={label} className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/50 w-8 shrink-0">
                  {label}
                </span>
                {list.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => speak?.(cleanIsolatedReading(r))}
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-primary/15 border border-white/10 text-xs jp text-white/90 transition-colors"
                    title={`Pronounce ${r}`}
                  >
                    <span lang="ja">{r}</span>
                    <Volume2 size={12} className="text-primary/80" />
                  </button>
                ))}
              </div>
            ) : null
          )}
          {!(entry.on?.length || entry.kun?.length) && (
            <p className="text-xs text-white/50">No Japanese readings listed for this supporting form.</p>
          )}
        </div>
      )}

      {parts.length > 0 ? (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-white/60">
            {explore ? 'Visual breakdown · Open a part to look inside' : 'Tap a part to highlight it'}
          </div>
          <div className="space-y-1.5">
            {parts.map((part, i) => {
              const isFocused = focus === i;
              const roleColor = ROLE_PALETTE[part.role] || '#e2e8f0';
              const roleLabel = ROLE_LABELS[part.role] || 'Shape';
              const base = part.base || part.glyph;
              const openable = explore && canOpen(base);

              return (
                <div key={`${part.glyph}-${i}`} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setProgress(count);
                      setFocus((prev) => (prev === i ? -1 : i));
                    }}
                    aria-pressed={isFocused}
                    className={`w-full text-left rounded-xl p-2.5 border transition-colors flex items-center gap-3 ${
                      isFocused
                        ? 'bg-primary/15 border-primary/45'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span
                      lang="ja"
                      className="jp text-2xl font-bold w-9 text-center shrink-0"
                      style={{ color: roleColor }}
                    >
                      {part.glyph}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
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
                        {(part.position || part.glyph !== base) && (
                          <span className="text-[11px] text-white/50">
                            {[part.position, part.glyph !== base ? `Variant of ${base}` : '']
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-white/90 leading-snug">
                        {formatPartDescription(part, char)}
                      </p>
                      {part.compare && (
                        <p className="text-xs text-primary/90 font-medium">
                          Compare {part.compare}
                        </p>
                      )}
                      {isFocused && part.standalone && part.role !== 'visual' && (
                        <p className="text-xs text-white/65">
                          On its own · <span lang="ja" className="jp">{base}</span> {part.standalone}
                        </p>
                      )}
                    </div>
                  </button>
                  {explore && (
                    <div className="pl-2">
                      {openable ? (
                        <button
                          type="button"
                          onClick={() => explore(base)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold text-primary hover:bg-white/10 transition-colors"
                        >
                          {part.stop ? `View ${base}` : `Explore ${base}`}
                        </button>
                      ) : (
                        <span className="text-[11px] text-white/45 px-2">
                          Stop here · <span lang="ja" className="jp">{part.glyph}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        detail && <p className="text-xs text-white/60">Keep <span lang="ja" className="jp">{char}</span> as one shape.</p>
      )}

      {entry.memory && (
        <div className="rounded-xl bg-purple-500/[0.08] border border-purple-400/20 p-3 text-xs sm:text-sm text-white/85 leading-relaxed">
          <span className="font-bold text-[#d7b6ff]">Memory aid · </span>
          {entry.memory}
        </div>
      )}
    </div>
  );
}
