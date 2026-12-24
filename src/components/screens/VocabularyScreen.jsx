import React, { useState, useMemo, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import {
  Search, Volume2, Bookmark, BookmarkCheck,
  X, SlidersHorizontal, Sparkles, BookOpen, ChevronUp
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { speakJapanese } from '../../utils/tts';
import { categoryOf, categories, VocabularyList, WordExamples, WordForms } from './VocabDetails';

const LEVELS = ['All', 'N5', 'N4', 'N3'];
const SRS_STATES = ['All', 'New', 'Learning', 'Review', 'Mastered'];

function getSrsState(prog) {
  if (!prog || !prog.learningState || prog.learningState === 'NEW') return 'New';
  if (prog.learningState === 'MASTERED') return 'Mastered';
  if (prog.learningState === 'REVIEW') return 'Review';
  return 'Learning';
}

const SRS_BADGE = {
  New: 'srs-new',
  Learning: 'srs-learning',
  Review: 'srs-review',
  Mastered: 'srs-mastered',
};

const LEVEL_COLORS = { N5: '#52D68A', N4: '#64B5F6', N3: '#CE93D8' };
const PAGE_BATCH = 120;

export default function VocabularyScreen() {
  const { vocabList, vocabSrsMap, toggleVocabBookmark, settings } = useData();
  const [view,setView]=useState(()=>{try{return localStorage.getItem('nihongo_vocab_view')==='list'?'list':'blocks'}catch{return 'blocks'}});
  useEffect(()=>{try{localStorage.setItem('nihongo_vocab_view',view)}catch{}},[view]);
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('All');
  const [srsFilter, setSrsFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('level');
  const [displayLimit, setDisplayLimit] = useState(PAGE_BATCH);
  const [gridCols, setGridCols] = useState(1);

  const gridRef = useRef(null);
  const cardRefs = useRef(new Map());
  const prevRectsRef = useRef(new Map());
  const prevExpandedRef = useRef(null);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measureCols = () => {
      const tracks = window.getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
      if (tracks.length > 0) setGridCols(tracks.length);
    };
    measureCols();
    const ro = new ResizeObserver(measureCols);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  useEffect(() => {
    setDisplayLimit(PAGE_BATCH);
    setExpandedId(null);
  }, [query, levelFilter, srsFilter, sortBy, categoryFilter]);

  const filtered = useMemo(() => {
    let list = vocabList;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(w =>
        w.word?.toLowerCase().includes(q) ||
        w.meaning?.toLowerCase().includes(q) ||
        w.reading?.toLowerCase().includes(q)
      );
    }
    if (levelFilter !== 'All') list = list.filter(w => w.level === levelFilter);
    if (categoryFilter !== 'All') list = list.filter(w => categoryOf(w) === categoryFilter);
    if (srsFilter !== 'All') list = list.filter(w => getSrsState(vocabSrsMap[String(w.id)]) === srsFilter);

    if (sortBy === 'level') {
      const ORDER = { N5: 0, N4: 1, N3: 2 };
      list = [...list].sort((a, b) => (ORDER[a.level] ?? 9) - (ORDER[b.level] ?? 9));
    } else if (sortBy === 'mastery') {
      list = [...list].sort((a, b) => {
        const ai = vocabSrsMap[String(a.id)]?.intervalDays ?? -1;
        const bi = vocabSrsMap[String(b.id)]?.intervalDays ?? -1;
        return bi - ai;
      });
    }

    return list;
  }, [vocabList, query, levelFilter, srsFilter, vocabSrsMap, sortBy, categoryFilter]);

  const toggleExpand = useCallback((id) => {
    const rects = new Map();
    cardRefs.current.forEach((el, key) => {
      if (el) rects.set(key, el.getBoundingClientRect());
    });
    prevRectsRef.current = rects;
    setExpandedId(prev => {
      prevExpandedRef.current = prev;
      return prev === id ? null : id;
    });
  }, []);

  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    if (!prevRects || prevRects.size === 0) return;

    // Clear any in-flight transforms before reading target grid rects
    cardRefs.current.forEach((el) => {
      if (!el) return;
      el.style.transition = 'none';
      el.style.transform = '';
    });

    const animatedEls = [];
    cardRefs.current.forEach((el, key) => {
      if (!el) return;
      const prev = prevRects.get(key);
      if (!prev) return;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      const isToggledCard = key === expandedId || key === prevExpandedRef.current;

      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && !isToggledCard) return;

      if (isToggledCard) {
        const sx = prev.width / Math.max(next.width, 1);
        const sy = prev.height / Math.max(next.height, 1);
        el.style.transformOrigin = 'top left';
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${Math.max(0.5, Math.min(1.5, sx))}, ${Math.max(0.5, Math.min(1.5, sy))})`;
      } else {
        el.style.transformOrigin = 'center center';
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      }
      animatedEls.push(el);
    });

    prevRectsRef.current = new Map();
    if (animatedEls.length === 0) return;

    document.body.getBoundingClientRect();

    const raf = requestAnimationFrame(() => {
      animatedEls.forEach((el) => {
        el.style.transition = 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = '';
      });
    });

    const cleanupTimer = setTimeout(() => {
      animatedEls.forEach((el) => {
        el.style.transition = '';
        el.style.transformOrigin = '';
      });
    }, 360);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(cleanupTimer);
    };
  }, [expandedId]);

  const visibleWords = useMemo(() => filtered.slice(0, displayLimit), [filtered, displayLimit]);

  return (
    <div className="vocab-workspace relative min-h-screen pb-14">
      {/* Ambient */}
      <div className="ambient-bg" aria-hidden>
        <div className="ambient-orb" style={{ width: 600, height: 600, top: -120, right: -120, background: '#9ECAFE' }} />
        <div className="ambient-orb" style={{ width: 500, height: 500, bottom: -140, left: -120, background: '#D7B8EE' }} />
      </div>

      <div className="relative z-10 w-full">

        {/* ── TOP SEARCH & FILTER BAR (FULL WIDTH) ── */}
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 mb-4">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/35" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search in Japanese, reading, or meaning…"
              className="input-glass pl-10 pr-10 py-2.5"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 icon-btn w-7 h-7 text-white/35 hover:text-white"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Level filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar flex-shrink-0">
            {LEVELS.map(lvl => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                  levelFilter === lvl
                    ? 'text-[#002B4C]'
                    : 'text-white/55 hover:text-white'
                }`}
                style={levelFilter === lvl
                  ? { background: LEVEL_COLORS[lvl] || 'linear-gradient(135deg, #9ECAFE, #68A7F8)', boxShadow: `0 0 20px ${LEVEL_COLORS[lvl] || '#9ECAFE'}55` }
                  : { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }
                }
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 ml-auto lg:ml-0">
            <div className="vocab-view-toggle" role="group" aria-label="Vocabulary view">{[["blocks","Blocks"],["list","List"]].map(([k,label])=><button key={k} aria-pressed={view===k} className={view===k?"active":""} onClick={()=>{setView(k);setExpandedId(null)}}>{label}</button>)}</div><span className="section-label px-2">
              {filtered.length.toLocaleString()} words
            </span>
            {(query || levelFilter !== 'All' || srsFilter !== 'All' || categoryFilter !== 'All') && (
              <button
                onClick={() => { setQuery(''); setLevelFilter('All'); setSrsFilter('All'); setCategoryFilter('All'); }}
                className="text-xs text-primary hover:underline flex items-center gap-1 px-2"
              >
                <X size={12} /> Clear
              </button>
            )}
            <button
              onClick={() => setShowFilters(f => !f)}
              className={`icon-btn ${showFilters ? 'bg-primary/15 text-primary' : 'text-white/45 hover:text-white'}`}
              title="More filters & sorting"
              aria-label="More filters & sorting"
            >
              <SlidersHorizontal size={17} />
            </button>
          </div>
        </div>

        {view==='list'&&<div className="flex flex-wrap items-center gap-1.5 mb-3" role="group" aria-label="List word category">{['All',...categories].map(c=><button key={c} aria-pressed={categoryFilter===c} className={'px-3 py-1 rounded-full text-xs font-semibold '+(categoryFilter===c?'bg-primary text-[#002B4C]':'bg-white/5 text-white/60')} onClick={()=>setCategoryFilter(c)}>{c==='All'?'All types':c}</button>)}</div>}
        {/* Extra filters drawer */}
        {showFilters && (
          <div
            className="p-4 rounded-2xl mb-4 animate-in"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="section-label mb-2">SRS State</div>
                <div className="flex flex-wrap gap-1.5">
                  {SRS_STATES.map(s => (
                    <button
                      key={s}
                      onClick={() => setSrsFilter(s)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                        srsFilter === s ? 'bg-primary text-[#002B4C]' : 'text-white/55 hover:text-white'
                      }`}
                      style={srsFilter !== s ? { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' } : {}}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
                <div>
                  <div className="section-label mb-2">Part of speech</div>
                  <div className="flex flex-wrap gap-1.5 mb-3">{['All',...categories].map(c=><button key={c} onClick={()=>setCategoryFilter(c)} className={'px-3 py-1 rounded-full text-xs font-semibold '+(categoryFilter===c?'bg-primary text-[#002B4C]':'bg-white/5 text-white/60')}>{c}</button>)}</div>
                  <div className="section-label mb-2">Sort by</div>
                <div className="flex flex-wrap gap-1.5">
                  {[['level', 'Level'], ['mastery', 'Mastery']].map(([val, txt]) => (
                    <button
                      key={val}
                      onClick={() => setSortBy(val)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                        sortBy === val ? 'bg-primary text-[#002B4C]' : 'text-white/55 hover:text-white'
                      }`}
                      style={sortBy !== val ? { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' } : {}}
                    >
                      {txt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── RESPONSIVE BENTO CARD GRID (3x2 EXPANSION + DENSE REFLOW) ── */}
        <div className="vocab-scroll">{view==='list'?<VocabularyList words={visibleWords} srsMap={vocabSrsMap} onBookmark={toggleVocabBookmark} rate={settings?.speechRate}/>:<div
          ref={gridRef}
          className="vocab-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 grid-flow-dense md:auto-rows-[minmax(148px,auto)]"
        >
          {visibleWords.map((word, idx) => {
            const isExpanded = expandedId === word.id;
            const wordSrs = vocabSrsMap[String(word.id)];
            const srsState = getSrsState(wordSrs);
            const isBookmarked = !!wordSrs?.isBookmarked;
            const levelColor = LEVEL_COLORS[word.level] || '#9ECAFE';
            const radicals = word.radicals || word.subKanjis || [];
            const relatedWords = word.relatedWords || [];

            let expandedGridStyle = {};
            if (isExpanded && gridCols > 1) {
              const spanCols = gridCols >= 4 ? 3 : 2;
              const spanRows = gridCols >= 3 ? 2 : 1;
              const naturalCol = (idx % gridCols) + 1;
              const naturalRow = Math.floor(idx / gridCols) + 1;
              const expandLeft = naturalCol + spanCols - 1 > gridCols || naturalCol > Math.ceil(gridCols / 2);
              const colStart = expandLeft
                ? Math.max(1, Math.min(gridCols - spanCols + 1, naturalCol - spanCols + 1))
                : Math.min(gridCols - spanCols + 1, naturalCol);
              expandedGridStyle = {
                gridColumn: `${colStart} / span ${spanCols}`,
                gridRow: `${naturalRow} / span ${spanRows}`,
              };
            }

            if (!isExpanded) {
              return (
                <div
                  key={word.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(word.id, el);
                    else cardRefs.current.delete(word.id);
                  }}
                  onClick={() => toggleExpand(word.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleExpand(word.id);
                    }
                  }}
                  className="glass-card card-shine rounded-2xl p-4 flex flex-col justify-between cursor-pointer select-none min-h-[148px] group hover:-translate-y-0.5"
                >
                  {/* Top Row: Level + SRS + Quick Audio */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      {word.level && (
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                          style={{
                            background: `${levelColor}1E`,
                            color: levelColor,
                            border: `1px solid ${levelColor}38`
                          }}
                        >
                          {word.level}
                        </span>
                      )}
                      <span className={SRS_BADGE[srsState]}>{srsState}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      {isBookmarked && <BookmarkCheck size={13} className="text-yellow-400" />}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          speakJapanese(word.word, settings?.speechRate || 1.0);
                        }}
                        className="icon-btn w-7 h-7 text-white/35 hover:text-primary hover:bg-primary/10"
                        title="Pronounce"
                        aria-label={`Pronounce ${word.word}`}
                      >
                        <Volume2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Center: Japanese Word & Reading */}
                  <div className="my-2">
                    <div className="jp text-2xl sm:text-3xl font-normal text-white leading-tight truncate group-hover:text-primary transition-colors">
                      {word.word}
                    </div>
                    {word.reading && word.reading !== word.word && (
                      <div className="jp text-xs font-normal text-primary/85 mt-0.5 truncate">
                        {word.reading}
                      </div>
                    )}
                  </div>

                  {/* Bottom: Meaning */}
                  <div className="text-xs text-white/60 line-clamp-2 leading-snug">
                    {word.meaning}
                  </div>
                </div>
              );
            }

            /* ── EXPANDED CARD (3x2 BLOCK ON DESKTOP, FLUENTLY REARRANGING OTHERS) ── */
            return (
              <div
                key={word.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(word.id, el);
                  else cardRefs.current.delete(word.id);
                }}
                onClick={() => {
                  if (window.getSelection()?.toString()) return;
                  toggleExpand(word.id);
                }}
                className="rounded-3xl p-5 flex flex-col justify-between gap-4 cursor-pointer"
                style={{
                  ...expandedGridStyle,
                  background: 'linear-gradient(150deg, rgba(16,24,40,0.98) 0%, rgba(8,12,22,0.99) 100%)',
                  border: `1px solid ${levelColor}55`,
                  boxShadow: `0 0 0 1px rgba(158,202,254,0.12), 0 20px 50px rgba(0,0,0,0.8), 0 0 36px ${levelColor}18`
                }}
              >
                {/* Header & Actions */}
                <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2 flex-wrap">
                    {word.level && (
                      <span
                        className="text-xs px-2.5 py-0.5 rounded-full font-extrabold"
                        style={{
                          background: `${levelColor}22`,
                          color: levelColor,
                          border: `1px solid ${levelColor}45`
                        }}
                      >
                        {word.level}
                      </span>
                    )}
                    {word.partOfSpeech && (
                      <span
                        className="text-xs px-2.5 py-0.5 rounded-full font-semibold"
                        style={{
                          background: 'rgba(215,184,238,0.12)',
                          color: '#D7B8EE',
                          border: '1px solid rgba(215,184,238,0.28)'
                        }}
                      >
                        {word.partOfSpeech}
                      </span>
                    )}
                    <span className={SRS_BADGE[srsState]}>{srsState}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakJapanese(word.word, settings?.speechRate || 1.0);
                      }}
                      className="btn btn-tonal px-3 py-1.5 text-xs"
                    >
                      <Volume2 size={14} /> Speak
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleVocabBookmark(word.id);
                      }}
                      className="btn btn-ghost px-3 py-1.5 text-xs"
                    >
                      {isBookmarked
                        ? <BookmarkCheck size={14} className="text-yellow-400" />
                        : <Bookmark size={14} />}
                      <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(word.id);
                      }}
                      className="icon-btn w-8 h-8 text-white/45 hover:text-white bg-white/[0.05] hover:bg-white/[0.12]"
                      title="Collapse card"
                      aria-label="Collapse card"
                    >
                      <ChevronUp size={16} />
                    </button>
                  </div>
                </div>

                {/* Expanded 2-Column Body */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 items-start min-h-0">
                  {/* Left: Word, Reading, Meaning, SRS */}
                  <div className="md:col-span-5 flex flex-col justify-between gap-3 h-full md:border-r md:border-white/[0.07] md:pr-4">
                    <div>
                      <div className="jp text-3xl lg:text-4xl font-normal text-white leading-tight break-words">
                        {word.word}
                      </div>
                      {word.reading && word.reading !== word.word && (
                        <div className="jp text-base lg:text-lg font-normal text-primary mt-1">
                          {word.reading}
                        </div>
                      )}
                      <div className="text-sm lg:text-base font-semibold text-white/85 mt-2 leading-relaxed">
                        {word.meaning}
                      </div>
                    </div>

                    {wordSrs && (
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06]">
                        <div className="p-2 rounded-xl bg-white/[0.03] text-center">
                          <div className="mono text-xs font-bold text-primary">{wordSrs.intervalDays || 0}d</div>
                          <div className="text-[10px] text-white/35">Interval</div>
                        </div>
                        <div className="p-2 rounded-xl bg-white/[0.03] text-center">
                          <div className="mono text-xs font-bold" style={{ color: '#FFD180' }}>{wordSrs.streak || 0}</div>
                          <div className="text-[10px] text-white/35">Streak</div>
                        </div>
                        <div className="p-2 rounded-xl bg-white/[0.03] text-center">
                          <div className="mono text-xs font-bold" style={{ color: '#75F0BA' }}>
                            {(wordSrs.difficulty || 2.5).toFixed(1)}
                          </div>
                          <div className="text-[10px] text-white/35">Ease</div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right: Radicals, Mnemonic, Related Words */}
                  <div className="md:col-span-7 space-y-2.5 overflow-y-auto max-h-[260px] pr-1">
                    {radicals.length > 0 && (
                      <div>
                        <div className="section-label mb-1.5 text-primary/80">Radical Breakdown</div>
                        <div className="flex flex-wrap gap-1.5">
                          {radicals.map((r, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl"
                              style={{
                                background: 'rgba(158,202,254,0.08)',
                                border: '1px solid rgba(158,202,254,0.2)',
                                color: '#D1E4FF'
                              }}
                            >
                              <span className="jp text-base font-normal">{r.kanji}</span>
                              <span className="text-[11px] text-white/60">({r.meaning})</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {word.conjugation && (
                      <div className="p-3 rounded-2xl border border-white/10">
                        <div className="section-label mb-2 text-white/50">Conjugation · {word.sourceKey}</div>
                        <WordForms word={word} rate={settings?.speechRate} />
                      </div>
                    )}
                    <div className="p-3 rounded-xl border border-white/10"><div className="section-label mb-2">Usage examples</div><WordExamples word={word} rate={settings?.speechRate}/></div>
                    {word.collectiveMeaning && (
                      <div
                        className="p-2.5 rounded-2xl"
                        style={{
                          background: 'rgba(215,184,238,0.07)',
                          border: '1px solid rgba(215,184,238,0.2)'
                        }}
                      >
                        <div className="section-label mb-1 text-tertiary flex items-center gap-1">
                          <BookOpen size={10} /> Mnemonic & Composition
                        </div>
                        <p className="jp text-xs text-white/85 leading-relaxed">
                          {word.collectiveMeaning}
                        </p>
                      </div>
                    )}

                    {relatedWords.length > 0 && (
                      <div>
                        <div className="section-label mb-1.5 text-white/50 flex items-center gap-1">
                            <Sparkles size={10} className="text-primary" /> Related Words ({relatedWords.length})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {relatedWords.map((rw, i) => (
                            <div
                              key={i}
                              className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                            >
                              <div className="flex items-baseline gap-1.5 truncate">
                                <span className="jp text-sm font-normal text-white">{rw.word}</span>
                                {rw.reading && (
                                  <span className="jp text-[10px] text-primary truncate">{rw.reading}</span>
                                )}
                              </div>
                              <div className="text-[11px] text-white/55 truncate mt-0.5">{rw.meaning}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {radicals.length === 0 && !word.collectiveMeaning && relatedWords.length === 0 && (
                      <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-xs text-white/40 italic">
                        Click Speak to hear pronunciation or Save to bookmark this word for review.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>}

        {/* Load more / Empty states */}
        {filtered.length > displayLimit && (
          <div className="flex justify-center pt-6">
            <button
              onClick={() => setDisplayLimit(d => d + PAGE_BATCH)}
              className="btn btn-tonal px-6 py-2.5 text-xs"
            >
              Show More ({(filtered.length - displayLimit).toLocaleString()} remaining)
            </button>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="text-center py-16 text-white/35">
            <Search size={34} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No words match your filters.</p>
          </div>
        )}
      </div></div>
    </div>
  );
}


