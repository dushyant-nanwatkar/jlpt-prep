import React from 'react';
import {
  Menu, SlidersHorizontal, PanelLeftClose, PanelLeftOpen,
<<<<<<< HEAD
  Home, GraduationCap, BookOpen, Layers, CheckSquare, Maximize2
=======
  Home, GraduationCap, BookOpen, BookOpenText, Layers, CheckSquare, Maximize2
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
} from 'lucide-react';
import { useData } from '../../context/DataContext';

const PAGE_TITLES = {
  home: { title: 'Today', sub: 'Your focused study plan' },
  curriculum: { title: 'Learning Path', sub: 'Beginner to N3 guided course' },
  study: { title: 'Anki Studio', sub: 'Spaced repetition flashcards' },
  vocabulary: { title: 'Vocabulary', sub: '3,521 words with radical breakdown' },
  grammar: { title: 'Grammar', sub: 'Grammar patterns and natural examples' },
<<<<<<< HEAD
  tests: { title: 'Practice Tests', sub: 'JLPT multiple-choice quizzes' },
=======
  reading: { title: 'Reading', sub: 'Japanese passages and conversations' },
  tests: { title: 'Practice Tests', sub: 'JLPT practice by level and skill' },
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
  results: { title: 'Analytics', sub: 'Test history & performance' },
  settings: { title: 'Settings', sub: 'Preferences & data management' },
};

const TOP_NAV_ITEMS = [
  { id: 'home',       label: 'Home',    icon: Home },
  { id: 'curriculum', label: 'Learn',   icon: GraduationCap },
  { id: 'study',      label: 'Study',   icon: GraduationCap, badge: 'due' },
  { id: 'vocabulary', label: 'Vocab',   icon: BookOpen },
  { id: 'grammar',    label: 'Grammar', icon: Layers },
  { id: 'reading',    label: 'Reading', icon: BookOpenText },
  { id: 'tests',      label: 'Tests',   icon: CheckSquare },
];

export default function Navbar({ activeRoute, onNavigate, onFocus }) {
  const {
    rightShelfOpen,
    setRightShelfOpen,
    sandwichDrawerOpen,
    setSandwichDrawerOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    dueVocabCount,
    stats,
  } = useData();

  const handleToggleSidebar = () => {
    if (window.innerWidth >= 1024) {
      setSidebarCollapsed(prev => !prev);
    } else {
      setSandwichDrawerOpen(!sandwichDrawerOpen);
    }
  };

  const page = PAGE_TITLES[activeRoute] || PAGE_TITLES.home;

  return (
    <header className="glass-nav sticky top-0 z-30 h-16 px-4 flex items-center justify-between gap-4">
      {/* Left: Hamburger + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="btn-sandwich-menu"
          onClick={handleToggleSidebar}
          className="icon-btn text-white/70 hover:text-primary flex-shrink-0"
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          <Menu size={21} className="lg:hidden" />
          {sidebarCollapsed ? (
            <PanelLeftOpen size={20} className="hidden lg:block" />
          ) : (
            <PanelLeftClose size={20} className="hidden lg:block" />
          )}
        </button>

        <div className="min-w-0 hidden xl:block">
          <h1 className="text-base font-bold text-white leading-tight tracking-tight truncate">
            {page.title}
          </h1>
          <p className="text-[11px] text-white/40 leading-tight truncate">{page.sub}</p>
        </div>
      </div>

      {/* Center: Top Navigation Bar */}
      <nav className={`${sidebarCollapsed?'flex':'flex lg:hidden'} items-center gap-1 overflow-x-auto no-scrollbar py-1`} aria-label="Primary navigation">
        {TOP_NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => {
          const isActive = activeRoute === id;
          const badgeVal = badge === 'due' && dueVocabCount > 0 ? dueVocabCount : null;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex-shrink-0 ${
                isActive
                  ? 'bg-primary/15 text-primary border border-primary/30 shadow-[0_0_14px_rgba(158,202,254,0.15)]'
                  : 'text-white/55 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
              title={label}
            >
              <Icon size={15} />
              <span className="hidden sm:inline">{label}</span>
              {badgeVal && (
                <span
                  className="text-[9px] px-1.5 py-0.2 rounded-full font-black mono"
                  style={{ background: '#FFD180', color: '#000' }}
                >
                  {badgeVal > 99 ? '99+' : badgeVal}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Chips + Shelf */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button type="button" className="focus-entry-button" onClick={onFocus} title="Focus mode (F8)" aria-label="Enter focus mode"><Maximize2 size={16}/><span>Focus</span><kbd>F8</kbd></button>
        {/* Due cards chip */}
        {dueVocabCount > 0 && (
          <button
            onClick={() => onNavigate('study')}
            className="glow-chip hidden xl:flex"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
            <span>{dueVocabCount} due</span>
          </button>
        )}

        {/* Streak pill */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <span className="text-orange-400 text-sm">🔥</span>
          <span className="text-white font-bold">{stats.streakDays || 0}</span>
        </div>

        {/* Tune / Right shelf button */}
        <button
          id="btn-right-shelf"
          onClick={() => setRightShelfOpen(!rightShelfOpen)}
          className={`icon-btn transition-all ${
            rightShelfOpen
              ? 'bg-primary text-[#002B4C]'
              : 'text-white/60 hover:text-white'
          }`}
          aria-label="Toggle quick shelf"
        >
          <SlidersHorizontal size={19} />
        </button>
      </div>
    </header>
  );
}
