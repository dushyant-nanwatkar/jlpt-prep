import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Search, ChevronLeft, ChevronRight, X, Volume2,
  Bookmark, BookmarkCheck, LayoutGrid, Sparkles, BookOpen
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import JapaneseInput from '../ui/JapaneseInput';
import { speakJapanese } from '../../utils/tts';
import { InspectText } from '../kanji/KanjiGuide';

const LEVELS = ['All', 'N5', 'N4', 'N3', 'N2', 'N1'];
const LEVEL_COLORS = {
  N5: '#52D68A',
  N4: '#64B5F6',
  N3: '#CE93D8',
  N2: '#F6AD55',
  N1: '#FC8181'
};

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'they', 'will', 'would', 'have', 'been',
  'were', 'when', 'what', 'which', 'about', 'into', 'your', 'more', 'than',
  'then', 'also', 'used', 'something', 'someone', 'doing', 'make'
]);

function getPatternText(item) {
  return item?.grammar || item?.pattern || '';
}

function getGrammarKey(item, fallbackIdx = 0) {
  return item?.uniqueId || `${item?.level || 'all'}_${item?.id || fallbackIdx}`;
}

function findRelatedPatterns(current, allItems) {
  if (!current || !allItems?.length) return [];
  const currentKey = getGrammarKey(current);
  const currentPattern = getPatternText(current);
  const currentMeaningWords = new Set(
    (current.meaning || '')
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter(w => w.length >= 4 && !STOP_WORDS.has(w))
  );
  const stem = currentPattern.replace(/[〜～・\s]/g, '').slice(0, 2);

  const scored = [];
  for (let i = 0; i < allItems.length; i++) {
    const candidate = allItems[i];
    if (getGrammarKey(candidate, i) === currentKey) continue;

    let score = 0;
    const candPattern = getPatternText(candidate);
    const candClean = candPattern.replace(/[〜～・\s]/g, '');

    if (stem.length >= 2 && candClean.includes(stem)) score += 3;
    if (candidate.level === current.level) score += 1;

    if (currentMeaningWords.size > 0 && candidate.meaning) {
      const words = candidate.meaning.toLowerCase().split(/[^a-z]+/);
      for (const w of words) {
        if (w.length >= 4 && currentMeaningWords.has(w)) {
          score += 2;
        }
      }
    }

    if (score >= 3) {
      scored.push({ item: candidate, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map(s => s.item);
}

export default function GrammarScreen() {
  const { grammarList, grammarSrsMap, toggleGrammarBookmark, settings } = useData();
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('All');
  const [slideIndex, setSlideIndex] = useState(0);
  const [showIndex, setShowIndex] = useState(false);
  const touchStartXRef = useRef(null);

  const filtered = useMemo(() => {
    let list = grammarList;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(g =>
        getPatternText(g).toLowerCase().includes(q) ||
        g.reading?.toLowerCase().includes(q) ||
        g.meaning?.toLowerCase().includes(q) ||
        (g.usage || g.notes)?.toLowerCase().includes(q) ||
        g.examples?.some(e =>
          (e.japanese || e.sentence)?.toLowerCase().includes(q) ||
          (e.english || e.translation)?.toLowerCase().includes(q)
        )
      );
    }
    if (levelFilter !== 'All') list = list.filter(g => g.level === levelFilter);
    return list;
  }, [grammarList, query, levelFilter]);

  useEffect(() => {
    setSlideIndex(0);
  }, [query, levelFilter]);

  const safeIndex = filtered.length > 0 ? Math.min(slideIndex, filtered.length - 1) : 0;
  const current = filtered[safeIndex] || null;

  const goPrev = useCallback(() => {
    setSlideIndex(idx => (idx > 0 ? idx - 1 : idx));
  }, []);

  const goNext = useCallback(() => {
    setSlideIndex(idx => (idx < filtered.length - 1 ? idx + 1 : idx));
  }, [filtered.length]);

  const jumpToPattern = useCallback((targetItem) => {
    const targetKey = getGrammarKey(targetItem);
    const inFilteredIdx = filtered.findIndex((g, i) => getGrammarKey(g, i) === targetKey);
    if (inFilteredIdx !== -1) {
      setSlideIndex(inFilteredIdx);
      setShowIndex(false);
      return;
    }

    const globalIdx = grammarList.findIndex((g, i) => getGrammarKey(g, i) === targetKey);
    if (globalIdx !== -1) {
      setQuery('');
      setLevelFilter('All');
      setSlideIndex(globalIdx);
      setShowIndex(false);
    }
  }, [filtered, grammarList]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (showIndex) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowIndex(false);
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goPrev, goNext, showIndex]);

  const relatedPatterns = useMemo(
    () => findRelatedPatterns(current, grammarList),
    [current, grammarList]
  );

  const currentKey = current ? getGrammarKey(current, safeIndex) : '';
  const levelColor = LEVEL_COLORS[current?.level] || '#9ECAFE';
  const pattern = getPatternText(current);
  const examples = current?.examples || [];
  const notes = current?.usage || current?.notes || '';
  const isBookmarked = current ? !!(grammarSrsMap[currentKey]?.isBookmarked) : false;
  const progressPct = filtered.length > 0 ? Math.round(((safeIndex + 1) / filtered.length) * 100) : 0;

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.changedTouches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (endX == null) return;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
  };

  return (
    <div className="grammar-workspace relative w-full min-h-[calc(100vh-88px)] flex flex-col pb-14">
      <div className="ambient-bg" aria-hidden>
        <div className="ambient-orb" style={{ width: 600, height: 600, top: -120, left: -120, background: levelColor }} />
        <div className="ambient-orb" style={{ width: 550, height: 550, bottom: -150, right: -120, background: '#9ECAFE' }} />
      </div>

      <div className="relative z-10 w-full flex flex-col flex-1">

        {/* ── TOP TOOLBAR + SLIDE NAVIGATION ── */}
        <div className="flex-shrink-0 pb-4 mb-5 border-b border-white/[0.08]">
          <div className="flex flex-wrap xl:flex-nowrap items-center gap-3 mb-3">
            {/* Search */}
            <div className="flex-1 min-w-[220px]">
              <JapaneseInput
                japanese={false}
                value={query}
                onValueChange={setQuery}
                placeholder="Search grammar patterns, readings, meanings, or examples…"
                className="w-full rounded-xl bg-white/[0.05] focus:bg-white/[0.08] text-white text-sm placeholder-white/35 outline-none pl-10 pr-10 py-2.5 transition-colors"
                leading={<Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />}
                trailing={query && (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 icon-btn w-7 h-7 text-white/40 hover:text-white"
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              />
            </div>

            {/* Level Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 flex-shrink-0">
              {LEVELS.map(lvl => (
                <button
                  key={lvl}
                  onClick={() => setLevelFilter(lvl)}
                  className="flex-shrink-0 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all"
                  style={levelFilter === lvl
                    ? { background: LEVEL_COLORS[lvl] || 'linear-gradient(135deg, #9ECAFE, #68A7F8)', color: '#002B4C', boxShadow: `0 0 18px ${LEVEL_COLORS[lvl] || '#9ECAFE'}55` }
                    : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }
                  }
                >
                  {lvl}
                </button>
              ))}
            </div>

            {/* Top Slide Navigation Controls */}
            <div className="flex items-center gap-2 flex-shrink-0 ml-auto">
              <button
                onClick={goPrev}
                disabled={safeIndex === 0 || filtered.length === 0}
                className="btn btn-ghost px-3.5 py-2 text-xs sm:text-sm rounded-xl border-0 bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-30 disabled:pointer-events-none"
                title="Previous slide (←)"
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>

              <button
                onClick={() => setShowIndex(true)}
                disabled={filtered.length === 0}
                className="btn btn-tonal px-3.5 py-2 text-xs sm:text-sm rounded-xl border-0 font-mono disabled:opacity-40"
                title="Open slide index"
              >
                <LayoutGrid size={15} />
                <span>{filtered.length > 0 ? `${safeIndex + 1} / ${filtered.length}` : '0 / 0'}</span>
              </button>

              <button
                onClick={goNext}
                disabled={safeIndex >= filtered.length - 1 || filtered.length === 0}
                className="btn btn-filled px-3.5 py-2 text-xs sm:text-sm rounded-xl disabled:opacity-30 disabled:pointer-events-none"
                title="Next slide (→)"
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Slim Full-Width Progress Bar */}
          <div className="progress-bar" style={{ height: 4 }}>
            <div
              className="progress-fill"
              style={{
                width: `${progressPct}%`,
                background: `linear-gradient(90deg, ${levelColor}, #9ECAFE)`
              }}
            />
          </div>
        </div>

        {/* ═══ FULL-WINDOW BORDERLESS GRAMMAR SLIDE ═══ */}
        {current ? (
          <div
            key={currentKey}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="grammar-split animate-in flex-1 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
          >
            {/* ── LEFT COLUMN: ENTITY HERO, NOTES & RELATED PATTERNS ── */}
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5 lg:border-r lg:border-white/[0.08] lg:pr-7">
              {/* Metadata & Audio / Bookmark */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {current.level && (
                    <span
                      className="text-xs sm:text-sm px-3 py-1 rounded-full font-extrabold tracking-wide"
                      style={{
                        background: `${levelColor}22`,
                        color: levelColor
                      }}
                    >
                      {current.level}
                    </span>
                  )}
                  {current.id && (
                    <span className="text-xs sm:text-sm font-mono text-white/50 px-2.5 py-1 rounded-full bg-white/[0.05]">
                      #{current.id}
                    </span>
                  )}
                  {current.reading && (
                    <span className="text-xs sm:text-sm font-mono text-primary px-3 py-1 rounded-full bg-primary/10">
                      {current.reading}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => speakJapanese(pattern, settings?.speechRate || 1.0)}
                    className="btn btn-tonal px-3 py-1.5 text-xs sm:text-sm rounded-full border-0"
                    title="Pronounce grammar pattern"
                  >
                    <Volume2 size={16} />
                    <span>Listen</span>
                  </button>
                  <button
                    onClick={() => toggleGrammarBookmark(currentKey)}
                    className="icon-btn w-9 h-9 text-white/45 hover:text-yellow-400"
                    title={isBookmarked ? 'Remove bookmark' : 'Bookmark grammar pattern'}
                  >
                    {isBookmarked
                      ? <BookmarkCheck size={20} className="text-yellow-400" />
                      : <Bookmark size={20} />}
                  </button>
                </div>
              </div>

              {/* Hero Pattern & Meaning */}
              <div className="flex items-start gap-4 py-1">
                <div
                  className="w-1.5 self-stretch rounded-full flex-shrink-0 my-1"
                  style={{ background: levelColor, boxShadow: `0 0 18px ${levelColor}88` }}
                />
                <div className="min-w-0 flex-1">
                  <h2 className="jp text-4xl sm:text-5xl lg:text-5xl xl:text-6xl font-black text-white tracking-tight leading-tight break-words">
                    {pattern}
                  </h2>
                  <p className="text-lg sm:text-xl lg:text-2xl text-white/90 font-semibold mt-3 leading-relaxed">
                    {current.meaning}
                  </p>
                </div>
              </div>

              {/* Notes & Usage */}
              {notes && (
                <div
                  className="p-4 rounded-2xl"
                  style={{ background: 'rgba(215,184,238,0.08)' }}
                >
                  <div className="text-xs font-bold uppercase tracking-wider mb-1.5 text-[#D7B8EE] flex items-center gap-1.5">
                    <BookOpen size={13} />
                    <span>Notes & Usage</span>
                  </div>
                  <p className="jp text-sm sm:text-base text-white/85 leading-relaxed whitespace-pre-line">
                    {notes}
                  </p>
                </div>
              )}

              {/* Related Grammar Patterns */}
              {relatedPatterns.length > 0 && (
                <div className="pt-2 border-t border-white/[0.08]">
                  <div className="text-xs font-bold uppercase tracking-wider mb-3 text-white/55 flex items-center gap-1.5">
                    <Sparkles size={13} className="text-primary" />
                    <span>Related Patterns</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {relatedPatterns.map((rel, idx) => {
                      const relColor = LEVEL_COLORS[rel.level] || '#9ECAFE';
                      return (
                        <button
                          key={getGrammarKey(rel, idx)}
                          onClick={() => jumpToPattern(rel)}
                          className="p-3 rounded-2xl text-left transition-colors bg-white/[0.03] hover:bg-white/[0.08]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="jp text-sm sm:text-base font-bold text-white truncate">
                              {getPatternText(rel)}
                            </span>
                            <span
                              className="text-[11px] px-2 py-0.5 rounded-full font-bold flex-shrink-0"
                              style={{ background: `${relColor}22`, color: relColor }}
                            >
                              {rel.level}
                            </span>
                          </div>
                          <div className="text-xs text-white/55 truncate mt-1">
                            {rel.meaning}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {current.source && (
                <div className="text-xs text-white/40 font-mono truncate">
                  {current.source}
                </div>
              )}
            </div>

            {/* ── RIGHT COLUMN: EXAMPLE SENTENCES ── */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-bold uppercase tracking-wider text-white/60">
                  Example Sentences ({examples.length})
                </div>
                <div className="text-xs text-white/40 hidden sm:block">
                  Use ← / → keys or swipe to switch slides
                </div>
              </div>

              {examples.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {examples.map((ex, i) => {
                    const sentence = ex.japanese || ex.sentence;
                    const translation = ex.english || ex.translation;
                    return (
                      <div
                        key={i}
                        className="p-3.5 sm:p-4 rounded-2xl flex items-start gap-3 transition-colors bg-white/[0.03] hover:bg-white/[0.06]"
                      >
                        <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                          <span className="text-[11px] font-mono text-white/35">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <button
                            onClick={() => speakJapanese(sentence, settings?.speechRate || 1.0)}
                            className="icon-btn w-8 h-8 text-primary bg-primary/10 hover:bg-primary/20 rounded-xl"
                            title="Pronounce example sentence"
                          >
                            <Volume2 size={15} />
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="jp text-base sm:text-lg text-white/95 leading-relaxed font-medium">
                            {sentence}
                          </p>
                          {translation && (
                            <p className="text-xs sm:text-sm text-white/60 mt-1 italic leading-relaxed">
                              {translation}
                            </p>
                          )}
                          <div className="mt-1.5">
                            <InspectText
                              text={sentence}
                              speak={(text) => speakJapanese(text, settings?.speechRate || 1.0)}
                              className="-ml-2"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-white/[0.02] text-sm text-white/45 italic">
                  No example sentences available for this pattern yet.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-20 px-6 text-white/40 flex-1 flex flex-col items-center justify-center">
            <Search size={38} className="mx-auto mb-3 opacity-30" />
            <p className="text-base font-medium text-white/65">No grammar slides match your filter.</p>
            <button
              onClick={() => { setQuery(''); setLevelFilter('All'); }}
              className="btn btn-tonal px-5 py-2.5 text-sm mt-4"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* ═══ SLIDE INDEX MODAL (QUICK JUMP) ═══ */}
      {showIndex && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setShowIndex(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[84vh] flex flex-col rounded-3xl p-6"
            style={{ background: 'linear-gradient(155deg, #101424, #070911)', boxShadow: '0 25px 60px rgba(0,0,0,0.9)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
              <div>
                <h3 className="text-lg font-bold text-white">Grammar Slide Deck Index</h3>
                <p className="text-sm text-white/50">
                  Select any pattern to jump directly to its slide ({filtered.length} slides)
                </p>
              </div>
              <button
                onClick={() => setShowIndex(false)}
                className="icon-btn text-white/40 hover:text-white"
                aria-label="Close slide index"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pr-1">
              {filtered.map((item, idx) => {
                const isActive = idx === safeIndex;
                const itemColor = LEVEL_COLORS[item.level] || '#9ECAFE';
                return (
                  <button
                    key={getGrammarKey(item, idx)}
                    onClick={() => {
                      setSlideIndex(idx);
                      setShowIndex(false);
                    }}
                    className={`p-3.5 rounded-2xl text-left transition-all flex items-start gap-2.5 ${
                      isActive
                        ? 'bg-primary/15'
                        : 'bg-white/[0.03] hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="text-xs font-mono text-white/40 pt-0.5 w-9 flex-shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="jp text-base font-bold text-white truncate">
                          {getPatternText(item)}
                        </span>
                        <span
                          className="text-[11px] px-2 py-0.5 rounded-full font-bold flex-shrink-0"
                          style={{ background: `${itemColor}20`, color: itemColor }}
                        >
                          {item.level}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm text-white/60 truncate mt-0.5">{item.meaning}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

