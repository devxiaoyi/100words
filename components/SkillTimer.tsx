
import React from 'react';
import { Play, Pause, RotateCcw, Award } from 'lucide-react';
import { Language } from '../types';
import { TRANSLATIONS } from '../constants';

interface SkillTimerProps {
  seconds: number;
  isActive: boolean;
  onToggle: () => void;
  onStop: () => void;
  onReset: () => void;
  sessionAdded?: number | null; // If number, shows session added message
  skillName: string;
  lang: Language;
}

const SkillTimer: React.FC<SkillTimerProps> = ({ 
    seconds, 
    isActive, 
    onToggle, 
    onStop, 
    onReset, 
    sessionAdded, 
    skillName,
    lang
}) => {
  const t = TRANSLATIONS[lang];

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h > 0 ? h + ':' : ''}${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="flex flex-col items-center justify-center py-12">
        {/* Breathing Circle */}
        <div className="relative w-64 h-64 flex items-center justify-center mb-8">
            {isActive && (
                <div className="absolute inset-0 rounded-full bg-skill-primary/20 animate-pulse-slow blur-2xl"></div>
            )}
             {/* Progress Ring (Simplified visual) */}
            <div className={`absolute inset-0 rounded-full border-4 transition-colors duration-500 ${isActive ? 'border-skill-primary' : 'border-gray-800'}`}></div>
            
            <div className="z-10 flex flex-col items-center">
                <span className="text-6xl font-mono font-light tracking-tighter text-white">
                    {formatTime(seconds)}
                </span>
                <span className="text-skill-primary mt-2 text-sm font-medium uppercase tracking-widest">
                    {isActive ? t.deepWork : t.ready}
                </span>
            </div>
        </div>

        <div className="flex gap-6">
            {!isActive && seconds === 0 ? (
                <button 
                    onClick={onToggle}
                    className="flex items-center gap-3 px-8 py-4 bg-skill-primary hover:bg-violet-500 text-white rounded-full font-bold transition-all transform hover:scale-105 shadow-lg shadow-skill-primary/20"
                >
                    <Play className="w-5 h-5 fill-current" />
                    {t.startPractice}
                </button>
            ) : (
                <>
                     <button 
                        onClick={onToggle}
                        className={`p-4 rounded-full border-2 transition-all ${isActive ? 'border-yellow-500 text-yellow-500 hover:bg-yellow-500/10' : 'border-green-500 text-green-500 hover:bg-green-500/10'}`}
                        title={isActive ? t.pausePractice : t.resumePractice}
                    >
                        {isActive ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
                    </button>
                    
                    <button 
                        onClick={onStop}
                        className="flex items-center gap-2 px-6 py-4 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white rounded-full font-medium transition-all"
                    >
                        <Award className="w-5 h-5 text-skill-primary" />
                        {t.finishSession}
                    </button>
                    
                     <button 
                        onClick={onReset}
                        className="p-4 rounded-full border-2 border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-all"
                    >
                        <RotateCcw className="w-6 h-6" />
                    </button>
                </>
            )}
        </div>

        {sessionAdded && (
            <div className="mt-6 p-4 bg-skill-primary/10 border border-skill-primary/30 rounded-lg animate-grow flex items-center gap-3">
                <Award className="w-6 h-6 text-skill-primary" />
                <div>
                    <p className="text-white font-bold">{t.sessionRecorded}</p>
                    <p className="text-sm text-gray-400">Added {sessionAdded} {t.minutes} to {skillName}.</p>
                </div>
            </div>
        )}
    </div>
  );
};

export default SkillTimer;
