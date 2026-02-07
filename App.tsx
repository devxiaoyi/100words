
import React, { useState, useEffect, useRef } from 'react';
import { Mode, Topic, Skill, Language, DailyStats, HistoryEntry } from './types';
import { INITIAL_EMBODIED_AI_AXIOMS, MOCK_SKILL_HISTORY, TRANSLATIONS, LOADING_MESSAGES } from './constants';
import { generateNewPath, evaluateAnalogy, extendTopicPath } from './services/geminiService';
import AxiomCard from './components/AxiomCard';
import SkillTimer from './components/SkillTimer';
import StatsChart from './components/StatsChart';
import ActivityHeatmap from './components/ActivityHeatmap';
import ConstellationGraph from './components/ConstellationGraph';
import FloatingFey from './components/FloatingFey';
import { Sprout, Brain, Activity, Loader2, PlusCircle, Layers, Zap, Menu, X, Globe, ChevronRight, Timer as TimerIcon, RotateCcw, User, BarChart3, Network } from 'lucide-react';

const App: React.FC = () => {
  // --- Persistent State Initialization ---
  
  const [lang, setLang] = useState<Language>(() => {
     return (localStorage.getItem('axiom_lang') as Language) || 'zh';
  });

  const [mode, setMode] = useState<Mode>(Mode.KNOWLEDGE);
  
  // Topics Management
  const [topics, setTopics] = useState<Topic[]>(() => {
      const saved = localStorage.getItem('axiom_topics');
      if (saved) return JSON.parse(saved);
      return [{
        id: 'embodied-ai',
        name: 'Embodied AI', 
        axioms: INITIAL_EMBODIED_AI_AXIOMS,
        totalUnlocked: 1,
        themeColor: 'from-emerald-500 to-teal-500'
      }];
  });

  const [currentTopicId, setCurrentTopicId] = useState<string>(() => {
      return localStorage.getItem('axiom_current_topic_id') || 'embodied-ai';
  });

  // Daily Stats & History Tracking
  const [dailyStats, setDailyStats] = useState<DailyStats>(() => {
      const saved = localStorage.getItem('axiom_daily_stats');
      const todayStr = new Date().toDateString();
      if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.date === todayStr) return parsed;
      }
      return { date: todayStr, count: 0 };
  });

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
      const saved = localStorage.getItem('axiom_history');
      if (saved) return JSON.parse(saved);
      return [];
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Skill State
  const [skill, setSkill] = useState<Skill>(() => {
      const saved = localStorage.getItem('axiom_skill');
      if (saved) return JSON.parse(saved);
      return {
        id: 'meditation',
        name: 'Meditation',
        totalMinutes: 100,
        sessions: MOCK_SKILL_HISTORY,
        goalMinutes: 600000,
      };
  });

  // --- Global Timer State ---
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [sessionAddedResult, setSessionAddedResult] = useState<number | null>(null);

  // UI States
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [newTopicInput, setNewTopicInput] = useState('');
  const [showNewTopicModal, setShowNewTopicModal] = useState(false);
  
  // Modal States
  const [showTimerCheckModal, setShowTimerCheckModal] = useState(false);
  const [showDailyLimitModal, setShowDailyLimitModal] = useState(false);
  
  // Review Mode Logic
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewCardId, setReviewCardId] = useState<number | null>(null);
  const [reviewCountInSession, setReviewCountInSession] = useState(0); 

  // --- Effects for Persistence ---
  useEffect(() => { localStorage.setItem('axiom_lang', lang); }, [lang]);
  useEffect(() => { localStorage.setItem('axiom_topics', JSON.stringify(topics)); }, [topics]);
  useEffect(() => { localStorage.setItem('axiom_current_topic_id', currentTopicId); }, [currentTopicId]);
  useEffect(() => { localStorage.setItem('axiom_skill', JSON.stringify(skill)); }, [skill]);
  useEffect(() => { localStorage.setItem('axiom_daily_stats', JSON.stringify(dailyStats)); }, [dailyStats]);
  useEffect(() => { localStorage.setItem('axiom_history', JSON.stringify(history)); }, [history]);

  // --- Global Timer Logic ---
  useEffect(() => {
    let interval: any = null;
    if (isTimerActive) {
        interval = setInterval(() => {
            setTimerSeconds((prev) => {
                const newValue = prev + 1;
                if (newValue > 0 && newValue % 2700 === 0) {
                    setIsTimerActive(false); 
                    setShowTimerCheckModal(true); 
                }
                return newValue;
            });
        }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerActive]);

  // Loading Message Cycler
  useEffect(() => {
      let interval: any;
      if (isGenerating) {
          let idx = 0;
          const msgs = LOADING_MESSAGES[lang];
          setLoadingMsg(msgs[0]);
          interval = setInterval(() => {
              idx = (idx + 1) % msgs.length;
              setLoadingMsg(msgs[idx]);
          }, 2000);
      }
      return () => clearInterval(interval);
  }, [isGenerating, lang]);

  const currentTopic = topics.find(t => t.id === currentTopicId) || topics[0];
  const t = TRANSLATIONS[lang];

  // --- Helpers to Update History ---
  const updateHistory = (words: number, minutes: number) => {
      const todayStr = new Date().toDateString();
      setHistory(prev => {
          let newHist = [...prev];
          const idx = newHist.findIndex(h => h.date === todayStr);
          
          if (idx >= 0) {
              newHist[idx] = {
                  ...newHist[idx],
                  wordsLearned: newHist[idx].wordsLearned + words,
                  minutesPracticed: newHist[idx].minutesPracticed + minutes
              };
          } else {
              newHist.push({ date: todayStr, wordsLearned: words, minutesPracticed: minutes });
          }
          // Limit to 100 entries
          if (newHist.length > 100) {
              newHist = newHist.slice(newHist.length - 100);
          }
          return newHist;
      });
  };

  const handleAxiomComplete = (id: number) => {
    // 1. Update Topic Progress
    setTopics(prevTopics => prevTopics.map(topic => {
        if (topic.id === currentTopicId) {
            if (id === topic.totalUnlocked) {
                 return { ...topic, totalUnlocked: topic.totalUnlocked + 1 };
            }
        }
        return topic;
    }));

    // 2. Update Daily Stats & History
    const newCount = dailyStats.count + 1;
    setDailyStats({ ...dailyStats, count: newCount });
    updateHistory(1, 0);

    // 3. Check Daily Limit
    if (newCount > 0 && newCount % 5 === 0) {
        setShowDailyLimitModal(true);
    }
  };

  const handleContinueLearning = async () => {
      if (isGenerating) return; // Protection against clicks

      // Check if we need to extend the topic
      if (currentTopic.totalUnlocked > currentTopic.axioms.length) {
          setIsGenerating(true);
          try {
              const moreAxioms = await extendTopicPath(currentTopic.name, currentTopic.axioms, lang);
              
              setTopics(prev => prev.map(topic => {
                  if (topic.id === currentTopicId) {
                      return {
                          ...topic,
                          axioms: [...topic.axioms, ...moreAxioms]
                      };
                  }
                  return topic;
              }));
          } catch (e) {
              alert("Failed to extend topic. Check connectivity.");
          } finally {
              setIsGenerating(false);
          }
      }
      
      setShowDailyLimitModal(false);
  };

  const handleTimerToggle = () => {
    setIsTimerActive(!isTimerActive);
    setSessionAddedResult(null);
  };

  const handleTimerReset = () => {
    setIsTimerActive(false);
    setTimerSeconds(0);
    setSessionAddedResult(null);
  };

  const handleTimerFinish = () => {
    const minutes = Math.ceil(timerSeconds / 60);
    if (minutes > 0) {
        const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });
        setSkill(prev => {
            const newSessions = [...prev.sessions];
            const todayIndex = newSessions.findIndex(s => s.date === today);
            if (todayIndex >= 0) {
                newSessions[todayIndex].minutes += minutes;
            } else {
                if(newSessions.length >= 7) newSessions.shift();
                newSessions.push({ date: today, minutes });
            }
            return {
                ...prev,
                totalMinutes: prev.totalMinutes + minutes,
                sessions: newSessions
            };
        });
        setSessionAddedResult(minutes);
        updateHistory(0, minutes);
    }
    setIsTimerActive(false);
    setTimerSeconds(0);
  };

  const startReviewSession = () => {
    setShowDailyLimitModal(false);
    setIsReviewing(true);
    setReviewCountInSession(0);
    setMode(Mode.KNOWLEDGE); 
    pickRandomReviewCard();
  };

  const pickRandomReviewCard = () => {
     const maxCompletedId = currentTopic.totalUnlocked - 1;
     if (maxCompletedId < 1) {
         alert("Nothing to review yet!");
         setIsReviewing(false);
         return;
     }
     
     // Weighted random? For now simple random
     const randomId = Math.floor(Math.random() * maxCompletedId) + 1;
     setReviewCardId(randomId);
  };

  const handleReviewAction = (remembered: boolean) => {
      const newCount = reviewCountInSession + 1;
      setReviewCountInSession(newCount);
      
      // Update the review count for the card
      if (reviewCardId) {
          setTopics(prev => prev.map(t => {
              if (t.id === currentTopicId) {
                  return {
                      ...t,
                      axioms: t.axioms.map(a => 
                          a.id === reviewCardId 
                          ? { ...a, reviewCount: (a.reviewCount || 0) + 1 }
                          : a
                      )
                  }
              }
              return t;
          }));
      }

      // Simple loop: Keep reviewing until user exits
      pickRandomReviewCard();
  };
  
  const handleExitReview = () => {
      setIsReviewing(false);
      setReviewCardId(null);
      setShowDailyLimitModal(true); 
  };

  const handleGenerateTopic = async () => {
    if (!newTopicInput.trim() || isGenerating) return;
    setIsGenerating(true);
    try {
      const newAxioms = await generateNewPath(newTopicInput, lang);
      if (newAxioms.length > 0) {
        const newId = newTopicInput.toLowerCase().replace(/\s+/g, '-');
        const newTopic: Topic = {
          id: newId,
          name: newTopicInput,
          axioms: newAxioms,
          totalUnlocked: 1,
          themeColor: 'from-blue-500 to-indigo-500'
        };
        
        setTopics(prev => [...prev, newTopic]);
        setCurrentTopicId(newId);
        setShowNewTopicModal(false);
        setNewTopicInput('');
        setIsSidebarOpen(false);
        setMode(Mode.KNOWLEDGE);
      }
    } catch (e) {
      alert("Could not generate topic. Please check API Key or try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleLang = () => {
    setLang(prev => prev === 'en' ? 'zh' : 'en');
  };

  // --- View Sorting ---
  const getSortedAxioms = () => {
      const activeId = currentTopic.totalUnlocked;
      const activeCard = currentTopic.axioms.find(a => a.id === activeId);
      const completedCards = currentTopic.axioms
        .filter(a => a.id < activeId)
        .sort((a, b) => b.id - a.id);
      const lockedCards = currentTopic.axioms
        .filter(a => a.id > activeId);
      return { activeCard, completedCards, lockedCards };
  };

  const { activeCard, completedCards, lockedCards } = getSortedAxioms();

  return (
    <div className="h-screen flex flex-col bg-axiom-dark text-axiom-text overflow-hidden">
      
      {/* --- Floating Fey --- */}
      <FloatingFey 
        lang={lang} 
        currentAxiom={isReviewing && reviewCardId ? currentTopic.axioms.find(a => a.id === reviewCardId) : activeCard}
      />

      {/* --- Sidebar --- */}
      <div className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity ${isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsSidebarOpen(false)} />
      <aside className={`fixed top-0 left-0 bottom-0 z-50 w-72 bg-gray-900 border-r border-gray-800 transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-6 h-full flex flex-col">
              <div className="flex justify-between items-center mb-8">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <Layers className="w-5 h-5 text-growth-primary" />
                      {t.myTopics}
                  </h2>
                  <button onClick={() => setIsSidebarOpen(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2">
                  {topics.map(tp => (
                      <button
                        key={tp.id}
                        onClick={() => { setCurrentTopicId(tp.id); setMode(Mode.KNOWLEDGE); setIsSidebarOpen(false); setIsReviewing(false); }}
                        className={`w-full text-left p-3 rounded-lg flex items-center justify-between group transition-all ${currentTopicId === tp.id ? 'bg-gray-800 text-white border border-gray-700' : 'text-gray-400 hover:bg-gray-800/50'}`}
                      >
                          <span className="font-medium truncate">{tp.name}</span>
                          <span className="text-xs bg-gray-900 px-2 py-1 rounded-full text-gray-500 group-hover:text-growth-primary">{tp.totalUnlocked}/{tp.axioms.length}</span>
                      </button>
                  ))}
              </div>
              <button onClick={() => { setShowNewTopicModal(true); setIsSidebarOpen(false); }} className="mt-4 flex items-center justify-center gap-2 w-full py-3 border border-dashed border-gray-600 rounded-lg text-gray-400 hover:text-white hover:border-growth-primary transition-colors">
                  <PlusCircle className="w-5 h-5" /> {t.createNew}
              </button>
               <div className="mt-6 pt-6 border-t border-gray-800 flex items-center justify-between">
                    <span className="text-sm text-gray-500">Language</span>
                    <button onClick={toggleLang} className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 rounded-full text-xs font-bold text-gray-300 hover:text-white"><Globe className="w-3 h-3" />{lang === 'en' ? 'English' : '中文'}</button>
               </div>
          </div>
      </aside>

      {/* --- Header --- */}
      <header className="flex-none sticky top-0 z-30 bg-axiom-dark/80 backdrop-blur-md border-b border-white/5 px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-gray-800 rounded-lg transition-colors">
                <Menu className="w-6 h-6 text-gray-300" />
            </button>
            <div className="flex items-center gap-3">
                <h1 className="font-bold text-lg tracking-tight flex items-center gap-2">
                    {t.title}
                </h1>
                {/* Global Timer Indicator */}
                {isTimerActive && mode !== Mode.SKILL && (
                    <div className="flex items-center gap-2 bg-skill-primary/10 border border-skill-primary/30 px-2 py-1 rounded-full animate-pulse">
                        <TimerIcon className="w-3 h-3 text-skill-primary" />
                        <span className="text-xs font-mono text-skill-primary">{Math.floor(timerSeconds/60)}:{String(timerSeconds%60).padStart(2,'0')}</span>
                    </div>
                )}
            </div>
        </div>
        <div className="bg-gray-900 p-1 rounded-full flex border border-gray-800">
            <button onClick={() => setMode(Mode.KNOWLEDGE)} className={`p-2 rounded-full transition-all ${mode === Mode.KNOWLEDGE ? 'bg-gray-800 text-growth-primary shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>
                <Brain className="w-4 h-4" />
            </button>
             <button onClick={() => setMode(Mode.SKILL)} className={`p-2 rounded-full transition-all ${mode === Mode.SKILL ? 'bg-gray-800 text-skill-primary shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>
                <Activity className="w-4 h-4" />
            </button>
            <button onClick={() => setMode(Mode.CONSTELLATION)} className={`p-2 rounded-full transition-all ${mode === Mode.CONSTELLATION ? 'bg-gray-800 text-indigo-400 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>
                <Network className="w-4 h-4" />
            </button>
            <button onClick={() => setMode(Mode.PROFILE)} className={`p-2 rounded-full transition-all ${mode === Mode.PROFILE ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>
                <User className="w-4 h-4" />
            </button>
        </div>
      </header>

      {/* --- Main Content --- */}
      <main className="flex-1 overflow-y-auto w-full relative scroll-smooth">
        <div className="max-w-xl mx-auto w-full p-4 pb-32 min-h-full">
            
            {/* KNOWLEDGE MODE */}
            {mode === Mode.KNOWLEDGE && (
                <div className="animate-grow space-y-8">
                    {/* Header Info - Hide in review */}
                    {!isReviewing && (
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-gray-800 to-gray-900 p-6 border border-white/5 mb-8">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-growth-primary/20 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
                            <div className="relative z-10">
                                <h2 className="text-2xl font-bold text-white mb-1">{currentTopic.name}</h2>
                                <div className="flex items-center justify-between mt-4">
                                    <div className="flex items-center gap-2 text-growth-primary">
                                        <Sprout className="w-5 h-5" />
                                        <span className="font-mono text-sm font-bold">{t.growth}: {currentTopic.totalUnlocked} / {currentTopic.axioms.length}</span>
                                    </div>
                                    <button onClick={() => setIsSidebarOpen(true)} className="text-xs text-gray-400 flex items-center hover:text-white transition-colors">
                                        {t.switchTopic} <ChevronRight className="w-3 h-3 ml-1" />
                                    </button>
                                </div>
                                <div className="w-full h-1.5 bg-gray-700/50 rounded-full mt-3 overflow-hidden">
                                    <div className="h-full bg-growth-primary transition-all duration-1000 ease-out" style={{ width: `${(currentTopic.totalUnlocked / currentTopic.axioms.length) * 100}%` }} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Review Mode UI */}
                    {isReviewing && reviewCardId && (
                         <div className="mb-4">
                            <div className="flex justify-between items-center mb-4">
                                <div className="flex items-center gap-2">
                                    <RotateCcw className="w-4 h-4 text-blue-400" />
                                    <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">{t.review} ({reviewCountInSession})</span>
                                </div>
                                <button onClick={handleExitReview} className="text-xs px-3 py-1 bg-gray-800 rounded-full text-gray-300 hover:text-white border border-gray-700">{t.finishReview}</button>
                            </div>
                            <AxiomCard 
                                key={`review-${reviewCardId}`} 
                                axiom={currentTopic.axioms.find(a => a.id === reviewCardId)!}
                                isLocked={false}
                                isCompleted={true}
                                isActive={false}
                                onComplete={() => {}}
                                lang={lang}
                                isReviewMode={true}
                                onReviewAction={handleReviewAction}
                                onEvaluate={(axiom, text) => evaluateAnalogy(axiom, text, lang)}
                            />
                         </div>
                    )}

                    {/* Regular List Mode */}
                    {!isReviewing && (
                        <div className="flex flex-col gap-4">
                            {/* Generation Loader */}
                            {isGenerating && (
                                <div className="p-8 text-center bg-gray-900/50 rounded-2xl border border-dashed border-growth-primary/30 animate-pulse">
                                    <Loader2 className="w-8 h-8 text-growth-primary animate-spin mx-auto mb-3" />
                                    <h4 className="text-white font-bold">{loadingMsg}</h4>
                                    <p className="text-gray-400 text-xs mt-1">{t.extendingDesc}</p>
                                </div>
                            )}

                            {/* Active Card */}
                            {activeCard && !isGenerating && (
                                <div className="mb-4">
                                    <div className="flex items-center gap-2 mb-2 px-1">
                                        <div className="w-2 h-2 rounded-full bg-growth-primary animate-pulse"></div>
                                        <span className="text-xs font-bold text-growth-primary uppercase tracking-widest">Current Focus</span>
                                    </div>
                                    <AxiomCard 
                                        key={activeCard.id}
                                        axiom={activeCard}
                                        isLocked={false}
                                        isCompleted={false}
                                        isActive={true}
                                        onComplete={handleAxiomComplete}
                                        lang={lang}
                                    />
                                </div>
                            )}

                            {/* History */}
                            {completedCards.length > 0 && (
                                <div className="space-y-3">
                                    <span className="text-xs font-bold text-gray-600 uppercase tracking-widest px-1 block mb-1">History</span>
                                    {completedCards.map((axiom) => (
                                        <AxiomCard 
                                            key={axiom.id}
                                            axiom={axiom}
                                            isLocked={false}
                                            isCompleted={true}
                                            isActive={false}
                                            onComplete={handleAxiomComplete}
                                            lang={lang}
                                        />
                                    ))}
                                </div>
                            )}

                            {currentTopic.totalUnlocked > currentTopic.axioms.length && !isGenerating && (
                                <div className="p-8 text-center border border-dashed border-gray-700 bg-gray-800/30 rounded-2xl animate-slide-in">
                                    <Sprout className="w-12 h-12 text-growth-primary mx-auto mb-4" />
                                    <p className="text-gray-300 font-medium">{t.pathComplete}</p>
                                </div>
                            )}

                            {/* Locked */}
                            {lockedCards.length > 0 && !isGenerating && (
                                <div className="space-y-3 opacity-60 mt-4 grayscale transition-all hover:grayscale-0 hover:opacity-100">
                                    <span className="text-xs font-bold text-gray-600 uppercase tracking-widest px-1 block mb-1">Upcoming</span>
                                    {lockedCards.map((axiom) => (
                                        <AxiomCard 
                                            key={axiom.id}
                                            axiom={axiom}
                                            isLocked={true}
                                            isCompleted={false}
                                            isActive={false}
                                            onComplete={handleAxiomComplete}
                                            lang={lang}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* SKILL MODE */}
            {mode === Mode.SKILL && (
                <div className="animate-grow pb-10">
                    <div className="text-center mb-10 mt-4">
                        <div className="inline-block p-3 rounded-2xl bg-gray-800/50 mb-4 border border-white/5">
                            <Activity className="w-8 h-8 text-skill-primary" />
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-1">{skill.name}</h2>
                        <p className="text-gray-400 text-sm">{t.practice}</p>
                        <div className="text-6xl font-bold text-skill-primary mt-6 tracking-tighter flex items-baseline justify-center gap-1">
                            {Math.floor(skill.totalMinutes / 60)}<span className="text-xl text-gray-600 font-medium">{t.hours}</span> 
                            {skill.totalMinutes % 60}<span className="text-xl text-gray-600 font-medium">{t.minutes}</span>
                        </div>
                        <p className="text-xs text-gray-600 mt-2 font-mono uppercase tracking-widest">{t.target}: 10,000 {t.hours}</p>
                    </div>

                    <div className="bg-axiom-card/40 backdrop-blur-sm rounded-3xl border border-white/5 p-8 shadow-2xl relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-skill-primary to-transparent opacity-50"></div>
                        <SkillTimer 
                            skillName={skill.name}
                            seconds={timerSeconds}
                            isActive={isTimerActive}
                            onToggle={handleTimerToggle}
                            onStop={handleTimerFinish}
                            onReset={handleTimerReset}
                            sessionAdded={sessionAddedResult}
                            lang={lang}
                        />
                    </div>
                    <StatsChart sessions={skill.sessions} />
                </div>
            )}

            {/* CONSTELLATION MODE */}
            {mode === Mode.CONSTELLATION && (
                <div className="animate-grow h-full flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                             <div className="p-3 bg-indigo-950/50 rounded-full border border-indigo-500/30">
                                 <Network className="w-6 h-6 text-indigo-400" />
                             </div>
                             <div>
                                 <h2 className="text-xl font-bold text-white">{t.modeConstellation}</h2>
                                 <p className="text-gray-500 text-xs">{currentTopic.name}</p>
                             </div>
                         </div>
                    </div>
                    <div className="flex-1">
                        <ConstellationGraph 
                            topic={currentTopic}
                            onNodeClick={(id) => {
                                // Scroll to card logic or simple alert for now
                                // In a real app we might switch mode and scroll
                                setMode(Mode.KNOWLEDGE);
                            }}
                        />
                    </div>
                </div>
            )}

            {/* PROFILE MODE */}
            {mode === Mode.PROFILE && (
                <div className="animate-grow space-y-8">
                     <div className="flex items-center gap-3 mb-6">
                         <div className="p-3 bg-gray-800 rounded-full border border-gray-700">
                             <User className="w-8 h-8 text-white" />
                         </div>
                         <div>
                             <h2 className="text-2xl font-bold text-white">{t.modeProfile}</h2>
                             <p className="text-gray-500 text-sm">Overview</p>
                         </div>
                     </div>

                     <ActivityHeatmap history={history} lang={lang} />

                     <div>
                        <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-widest flex items-center gap-2">
                             <BarChart3 className="w-4 h-4" /> {t.totalProgress}
                        </h3>
                        <div className="grid gap-3">
                            {topics.map(topic => (
                                <div key={topic.id} className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 flex items-center justify-between group hover:border-growth-primary/30 transition-all cursor-pointer" onClick={() => { setCurrentTopicId(topic.id); setMode(Mode.KNOWLEDGE); }}>
                                    <div>
                                        <h4 className="font-bold text-white mb-1 group-hover:text-growth-primary transition-colors">{topic.name}</h4>
                                        <div className="text-xs text-gray-500 font-mono">
                                            {topic.totalUnlocked} / {topic.axioms.length} Axioms
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="text-xl font-bold text-gray-700">
                                            {Math.round((topic.totalUnlocked / topic.axioms.length) * 100)}%
                                        </div>
                                        <ChevronRight className="w-5 h-5 text-gray-600" />
                                    </div>
                                </div>
                            ))}
                        </div>
                     </div>
                </div>
            )}
        </div>
      </main>

      {/* --- MODALS --- */}

      {/* 1. New Topic Modal */}
      {showNewTopicModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
              <div className="bg-gray-900 border border-gray-700 rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
                   <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-growth-primary/20 blur-3xl rounded-full pointer-events-none"></div>
                  <h3 className="text-xl font-bold text-white mb-2 relative z-10">{t.exploreTitle}</h3>
                  <p className="text-gray-400 mb-6 text-sm leading-relaxed relative z-10">{t.exploreDesc}</p>
                  <input type="text" value={newTopicInput} onChange={(e) => setNewTopicInput(e.target.value)} placeholder={t.placeholder} className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-growth-primary focus:ring-1 focus:ring-growth-primary mb-6 transition-all" />
                  <div className="flex gap-3">
                      <button onClick={() => setShowNewTopicModal(false)} className="flex-1 px-4 py-3 text-gray-400 font-medium hover:text-white transition-colors bg-gray-800 rounded-xl hover:bg-gray-700">{t.cancel}</button>
                      <button onClick={handleGenerateTopic} disabled={!newTopicInput || isGenerating} className="flex-1 bg-growth-primary hover:bg-emerald-400 text-axiom-dark font-bold rounded-xl px-4 py-3 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-growth-primary/20">{isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}{t.generate}</button>
                  </div>
              </div>
          </div>
      )}

      {/* 2. Timer Check Modal (45min) */}
      {showTimerCheckModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg animate-fade-in">
              <div className="bg-gray-900 border border-skill-primary/50 rounded-2xl p-8 max-w-sm w-full shadow-2xl text-center">
                  <div className="w-16 h-16 bg-skill-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <TimerIcon className="w-8 h-8 text-skill-primary" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">{t.timerCheckTitle}</h3>
                  <p className="text-gray-400 mb-8">{t.timerCheckDesc}</p>
                  <div className="flex flex-col gap-3">
                       <button 
                            onClick={() => { setIsTimerActive(true); setShowTimerCheckModal(false); }}
                            className="w-full py-4 bg-skill-primary hover:bg-violet-500 text-white font-bold rounded-xl shadow-lg shadow-skill-primary/25 transition-all"
                        >
                          {t.continue}
                      </button>
                      <button 
                            onClick={() => { handleTimerFinish(); setShowTimerCheckModal(false); }}
                            className="w-full py-3 bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 font-medium rounded-xl transition-all"
                        >
                          {t.stop}
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* 3. Daily Limit Reached / Review Hub Modal */}
      {showDailyLimitModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
              <div className="bg-gray-900 border border-growth-primary/30 rounded-2xl p-8 max-w-md w-full shadow-2xl relative text-center">
                   <div className="absolute top-0 left-0 w-full h-1 bg-growth-primary"></div>
                   <h3 className="text-xl font-bold text-white mb-2 mt-2">{t.dailyLimitTitle}</h3>
                   <p className="text-gray-400 mb-8 leading-relaxed">{t.dailyLimitDesc}</p>
                   <div className="flex gap-4">
                        <button 
                            onClick={() => startReviewSession()}
                            className="flex-1 py-3 bg-gray-800 border border-gray-600 hover:bg-gray-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                             <RotateCcw className="w-4 h-4" />
                             {t.review}
                        </button>
                        <button 
                            onClick={() => handleContinueLearning()}
                            disabled={isGenerating}
                            className="flex-1 py-3 bg-growth-primary hover:bg-emerald-400 disabled:opacity-50 text-axiom-dark font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                             {isGenerating ? <Loader2 className="w-4 h-4 animate-spin"/> : <Brain className="w-4 h-4" />}
                             {isGenerating ? "Loading..." : t.learnNew}
                        </button>
                   </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default App;
