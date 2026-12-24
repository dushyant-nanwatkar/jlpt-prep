<<<<<<< HEAD
import React, { useEffect, useState } from 'react';
=======
import React, { lazy, Suspense, useEffect, useState } from 'react';
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
import { Maximize2, Minimize2 } from 'lucide-react';
import { DataProvider, useData } from './context/DataContext';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import RightShelf from './components/layout/RightShelf';

import HomeScreen from './components/screens/HomeScreen';
import StudyScreen from './components/screens/StudyScreen';
import VocabularyScreen from './components/screens/VocabularyScreen';
import GrammarScreen from './components/screens/GrammarScreen';
import TestsScreen from './components/screens/TestsScreen';
import ResultsScreen from './components/screens/ResultsScreen';
import SettingsScreen from './components/screens/SettingsScreen';
import CurriculumScreen from './components/screens/CurriculumScreen';
import TodayScreen from './components/screens/TodayScreen';
import './studio.css';

<<<<<<< HEAD
const routes=['home','study','vocabulary','grammar','curriculum','tests','results','settings'];
=======
const BookPracticeScreen = lazy(() => import('./components/screens/BookPracticeScreen'));
const ReadingScreen = lazy(() => import('./components/screens/ReadingScreen'));
const routes=['home','study','vocabulary','grammar','curriculum','reading','tests','results','settings'];
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
const getRoute=()=>{const raw=window.location.hash.slice(1).replace(/^learn(?=\/|$)/,'curriculum');return routes.includes(raw.split('/')[0])?raw:'home'};

function MainAppContent() {
  const [route, setRoute] = useState(getRoute);
  const [focusMode,setFocusMode]=useState(()=>{try{return localStorage.getItem('nihongo_focus_mode')==='true'}catch{return false}});
  const [activeRoute, section] = route.split('/');
  useEffect(()=>{const change=()=>setRoute(getRoute());window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)},[]);
  const { loading, error, sidebarCollapsed } = useData();
  useEffect(()=>{try{localStorage.setItem('nihongo_focus_mode',String(focusMode))}catch{}},[focusMode]);
  useEffect(()=>{const handler=e=>{if(e.key==='F8'&&!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)){e.preventDefault();setFocusMode(v=>!v)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[]);

  const handleNavigate = (route) => {
    setRoute(route);
    window.location.hash=route.replace(/^curriculum(?=\/|$)/,'learn');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-black flex flex-col items-center justify-center text-center p-6 select-none">
        <div className="relative w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#0D1B2A] to-[#1E293B] border border-[var(--md-sys-color-outline-primary)] flex items-center justify-center font-bold text-[var(--md-sys-color-primary)] text-2xl shadow-2xl mb-4 pulse-glow">
          語
        </div>
        <h2 className="text-lg font-bold text-white tracking-tight">Loading Nihongo JLPT Engine</h2>
        <p className="text-xs text-gray-400 mt-1 max-w-xs">
          Ingesting correlated N5–N3 radical breakdowns and natural grammar examples...
        </p>
        <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden mt-6">
          <div className="h-full bg-gradient-to-r from-[var(--md-sys-color-primary)] to-[#75F0BA] animate-[shimmer_1.5s_infinite]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full min-h-screen bg-black flex flex-col items-center justify-center text-center p-6">
        <div className="p-6 rounded-3xl bg-red-500/10 border border-red-500/30 max-w-md">
          <h2 className="text-lg font-bold text-red-300">Data Ingestion Notice</h2>
          <p className="text-xs text-gray-300 mt-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="btn-m3 btn-primary px-5 py-2 text-xs font-bold mt-4"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`studio-shell ${focusMode?'studio-focus':''} min-h-screen text-white flex flex-col selection:bg-[var(--md-sys-color-primary)] selection:text-black`}>
      {/* Desktop & Mobile Navigation Sidebar */}
      {!focusMode&&<Sidebar activeRoute={activeRoute} onNavigate={handleNavigate} />}

      {/* Main Content Area (offset by sidebar on desktop when visible) */}
      <div className={`studio-frame flex-1 flex flex-col min-h-screen transition-[padding] duration-300 ease-in-out ${sidebarCollapsed||focusMode ? 'lg:pl-0' : 'lg:pl-[280px]'}`}>
        {/* Top App Bar */}
<<<<<<< HEAD
        {focusMode?<header className="focus-commandbar"><div className="focus-brand"><span>語</span><b>Nihongo</b></div><select aria-label="Navigate study workspace" value={activeRoute} onChange={e=>handleNavigate(e.target.value)}>{[['home','Today'],['curriculum','Learning Path'],['study','Flashcards'],['vocabulary','Vocabulary'],['grammar','Grammar'],['tests','Practice tests'],['results','Analytics'],['settings','Settings']].map(([id,label])=><option value={id} key={id}>{label}</option>)}</select><span className="focus-command-spacer"/><button className="focus-command-button" onClick={()=>setFocusMode(false)} title="Restore menus (F8)"><Minimize2 size={14}/> Restore menus <kbd>F8</kbd></button></header>:<Navbar activeRoute={activeRoute} onNavigate={handleNavigate} onFocus={()=>setFocusMode(true)} />}
=======
        {focusMode?<header className="focus-commandbar"><div className="focus-brand"><span>語</span><b>Nihongo</b></div><select aria-label="Navigate study workspace" value={activeRoute} onChange={e=>handleNavigate(e.target.value)}>{[['home','Today'],['curriculum','Learning Path'],['study','Flashcards'],['vocabulary','Vocabulary'],['grammar','Grammar'],['reading','Reading'],['tests','Practice tests'],['results','Analytics'],['settings','Settings']].map(([id,label])=><option value={id} key={id}>{label}</option>)}</select><span className="focus-command-spacer"/><button className="focus-command-button" onClick={()=>setFocusMode(false)} title="Restore menus (F8)"><Minimize2 size={14}/> Restore menus <kbd>F8</kbd></button></header>:<Navbar activeRoute={activeRoute} onNavigate={handleNavigate} onFocus={()=>setFocusMode(true)} />}
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030

        {/* Page Container */}
        <main key={activeRoute} data-route={activeRoute} className={`studio-main flex-1 w-full ${
          activeRoute === 'study'
            ? 'px-3 sm:px-5 lg:px-6 pt-2 pb-2 lg:pb-3'
            : activeRoute === 'grammar'
            ? 'px-4 sm:px-6 lg:px-8 pt-3 pb-12'
            : 'px-4 sm:px-6 lg:px-8 pt-6 pb-12'
        }`}>
          {activeRoute === 'home' && <TodayScreen onNavigate={handleNavigate} />}
          {activeRoute === 'study' && <StudyScreen onNavigate={handleNavigate} />}
          {activeRoute === 'vocabulary' && <VocabularyScreen onNavigate={handleNavigate} />}
          {activeRoute === 'grammar' && <GrammarScreen onNavigate={handleNavigate} />}
<<<<<<< HEAD
          {activeRoute === 'curriculum' && <CurriculumScreen key={section||'lessons'} initialTab={section||'lessons'} onNavigate={handleNavigate} focusMode={focusMode} />}
          {activeRoute === 'tests' && <TestsScreen onNavigate={handleNavigate} />}
=======
          {activeRoute === 'reading' && <Suspense fallback={<p role="status">Loading readings…</p>}>
            <ReadingScreen slug={section} onNavigate={handleNavigate} />
          </Suspense>}
          {activeRoute === 'curriculum' && <CurriculumScreen key={section||'lessons'} initialTab={section||'lessons'} onNavigate={handleNavigate} focusMode={focusMode} />}
          {activeRoute === 'tests' && (section === 'books'
            ? <Suspense fallback={<p role="status">Loading the textbook library…</p>}>
                <BookPracticeScreen route={route.split('/')} onNavigate={handleNavigate} />
              </Suspense>
            : <TestsScreen onNavigate={handleNavigate} />)}
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
          {activeRoute === 'results' && <ResultsScreen onNavigate={handleNavigate} />}
          {activeRoute === 'settings' && <SettingsScreen onNavigate={handleNavigate} />}
        </main>
      </div>

      {/* Right Shelf Slide-Over Panel */}
      <RightShelf onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <DataProvider>
      <MainAppContent />
    </DataProvider>
  );
}
