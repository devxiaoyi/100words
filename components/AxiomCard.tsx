
import React, { useState, useEffect } from 'react';
import { Axiom, Language } from '../types';
import { Lock, CheckCircle2, ChevronDown, ChevronUp, Sparkles, BrainCircuit, Eye, EyeOff, MessageSquare, Loader2, ThumbsUp, Factory, Atom, Repeat } from 'lucide-react';
import { TRANSLATIONS } from '../constants';

interface AxiomCardProps {
  axiom: Axiom;
  isLocked: boolean;
  isCompleted: boolean;
  isActive: boolean;
  onComplete: (id: number) => void;
  lang: Language;
  isReviewMode?: boolean; 
  onReviewAction?: (remembered: boolean) => void;
  onEvaluate?: (axiom: Axiom, text: string) => Promise<{isCorrect: boolean, feedback: string}>;
}

const AxiomCard: React.FC<AxiomCardProps> = ({ 
    axiom, isLocked, isCompleted, isActive, onComplete, lang, 
    isReviewMode = false, onReviewAction, onEvaluate 
}) => {
  const [userExpanded, setUserExpanded] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false); 
  
  // Review Mode States
  const [userAnswer, setUserAnswer] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<{isCorrect: boolean, feedback: string} | null>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (isReviewMode) {
        setUserExpanded(true);
        setIsRevealed(false);
        setUserAnswer('');
        setAiFeedback(null);
    }
  }, [isReviewMode, axiom.id]);

  const handleAiCheck = async () => {
      if (!userAnswer.trim() || !onEvaluate) return;
      setIsChecking(true);
      const result = await onEvaluate(axiom, userAnswer);
      setAiFeedback(result);
      setIsChecking(false);
      setIsRevealed(true); // Reveal content after check
  };

  const isExpanded = (isActive || userExpanded || isReviewMode) && !isLocked;
  const showContent = isLocked ? false : (isActive || isReviewMode ? true : userExpanded);

  if (isLocked) {
    return (
      <div className="relative w-full p-4 rounded-xl bg-axiom-card/40 border border-gray-800 flex items-center gap-4 h-20 text-gray-600 cursor-not-allowed overflow-hidden group">
        <div className="absolute inset-0 bg-slate-900/50"></div>
        <div className="z-10 bg-gray-800 p-2 rounded-full">
           <Lock className="w-4 h-4" />
        </div>
        <div className="z-10 flex flex-col">
          <span className="text-xs font-bold tracking-widest opacity-50">AXIOM {String(axiom.id).padStart(3, '0')}</span>
          <span className="text-sm font-medium">Locked</span>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`
        relative w-full rounded-2xl border transition-all duration-500 ease-out overflow-hidden flex flex-col
        ${isActive || isReviewMode
            ? 'bg-slate-900 border-growth-primary shadow-[0_0_30px_rgba(16,185,129,0.15)] scale-[1.02] z-10' 
            : 'bg-axiom-card border-gray-700 opacity-90'
        }
        ${isCompleted && !isReviewMode ? 'border-l-4 border-l-growth-primary' : ''}
      `}
    >
        {/* Background Decorative Gradient */}
        {(isActive || isReviewMode) && (
             <div className="absolute top-0 right-0 w-64 h-64 bg-growth-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        )}

      <div 
        className="p-5 flex flex-col gap-2 cursor-pointer"
        onClick={() => !isActive && !isReviewMode && setUserExpanded(!userExpanded)}
      >
        {/* Header Row */}
        <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
                <div className={`
                    flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm
                    ${(isCompleted && !isReviewMode) ? 'bg-growth-primary text-axiom-dark' : 'bg-gray-800 text-gray-400 border border-gray-700'}
                `}>
                    {isCompleted && !isReviewMode ? <CheckCircle2 className="w-6 h-6" /> : String(axiom.id)}
                </div>
                
                <div className="flex flex-col">
                    <h3 className={`font-bold leading-tight ${isActive || isReviewMode ? 'text-xl text-white' : 'text-lg text-gray-300'}`}>
                        {axiom.title}
                    </h3>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 font-serif">{axiom.enTitle}</span>
                        {axiom.reviewCount > 0 && (
                            <span className="text-[10px] bg-gray-800 text-growth-primary px-1.5 py-0.5 rounded-full flex items-center gap-1 border border-gray-700">
                                <Repeat className="w-3 h-3" /> x{axiom.reviewCount}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Expand/Collapse Indicator */}
            {!isActive && !isReviewMode && (
                <button className="text-gray-500">
                    {userExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>
            )}
        </div>

        {/* Content Area */}
        <div className={`grid transition-all duration-500 ease-in-out ${showContent ? 'grid-rows-[1fr] opacity-100 mt-2' : 'grid-rows-[0fr] opacity-0'}`}>
            <div className="overflow-hidden">
                
                {/* Review Mode Interaction */}
                {isReviewMode && !isRevealed ? (
                    <div className="mt-6 animate-fade-in">
                        <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700 mb-4">
                            <div className="flex items-center gap-2 text-growth-primary mb-2">
                                <MessageSquare className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase">{t.reviewPrompt}</span>
                            </div>
                            <p className="text-sm text-gray-300 mb-3">{t.reviewInstruction}</p>
                            <textarea 
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                                className="w-full bg-black/40 border border-gray-700 rounded-lg p-3 text-white text-sm focus:outline-none focus:border-growth-primary transition-colors"
                                rows={3}
                                placeholder={t.yourAnswer}
                            />
                        </div>

                        <div className="flex gap-3">
                             <button 
                                onClick={(e) => { e.stopPropagation(); setIsRevealed(true); }}
                                className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-bold border border-gray-600 transition-all flex items-center justify-center gap-2"
                            >
                                <Eye className="w-4 h-4" />
                                {t.reveal}
                            </button>
                            <button 
                                onClick={(e) => { e.stopPropagation(); handleAiCheck(); }}
                                disabled={!userAnswer.trim() || isChecking}
                                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
                            >
                                {isChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                {t.checkAI}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="animate-grow">
                        {/* AI Feedback Display */}
                        {isReviewMode && aiFeedback && (
                            <div className={`mb-4 p-4 rounded-xl border ${aiFeedback.isCorrect ? 'bg-green-500/10 border-green-500/30' : 'bg-orange-500/10 border-orange-500/30'}`}>
                                <div className="flex items-center gap-2 mb-1">
                                    <Sparkles className={`w-4 h-4 ${aiFeedback.isCorrect ? 'text-green-400' : 'text-orange-400'}`} />
                                    <span className={`text-xs font-bold uppercase ${aiFeedback.isCorrect ? 'text-green-400' : 'text-orange-400'}`}>{t.aiFeedback}</span>
                                </div>
                                <p className="text-sm text-gray-200">{aiFeedback.feedback}</p>
                            </div>
                        )}

                        {/* One Liner */}
                        <div className="relative pl-4 border-l-2 border-growth-primary/30 py-1 my-3">
                            <p className={`font-medium leading-relaxed ${isActive || isReviewMode ? 'text-lg text-white' : 'text-gray-300'}`}>
                                {axiom.oneLiner}
                            </p>
                        </div>

                        {/* Deep Dive, Principles, Industrial */}
                        <div className="space-y-4 mt-6">
                            
                            {/* First Principles (New) */}
                            {axiom.firstPrinciples && (
                                <div className="bg-blue-900/10 p-3 rounded-lg border border-blue-500/20">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Atom className="w-4 h-4 text-blue-400" />
                                        <h4 className="text-xs text-blue-400 font-bold uppercase tracking-wider">{t.firstPrinciples}</h4>
                                    </div>
                                    <p className="text-gray-300 text-sm">{axiom.firstPrinciples}</p>
                                </div>
                            )}

                             {/* Deep Dive */}
                            <div className="bg-black/30 p-5 rounded-xl border border-white/5 backdrop-blur-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-3 opacity-10">
                                    <BrainCircuit className="w-16 h-16 text-white" />
                                </div>
                                <h4 className="text-xs text-growth-primary font-bold mb-2 uppercase tracking-wider flex items-center gap-2">
                                    {t.deepDive}
                                </h4>
                                <p className="text-gray-300 text-base leading-relaxed relative z-10">
                                    {axiom.deepDive}
                                </p>
                            </div>

                             {/* Industrial Application (New) */}
                             {axiom.industrialApplication && (
                                <div className="bg-amber-900/10 p-3 rounded-lg border border-amber-500/20">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Factory className="w-4 h-4 text-amber-400" />
                                        <h4 className="text-xs text-amber-400 font-bold uppercase tracking-wider">{t.industrialApp}</h4>
                                    </div>
                                    <p className="text-gray-300 text-sm">{axiom.industrialApplication}</p>
                                </div>
                            )}
                            
                            {/* Analogy */}
                            <div className="bg-indigo-900/10 p-5 rounded-xl border border-indigo-500/20 relative">
                                <div className="flex items-center gap-2 mb-2">
                                    <Sparkles className="w-4 h-4 text-indigo-400" />
                                    <h4 className="text-xs text-indigo-400 font-bold uppercase tracking-wider">{t.analogyTitle}</h4>
                                </div>
                                <p className="text-gray-300 text-sm italic border-l-2 border-indigo-500/30 pl-3">
                                    "{axiom.analogy}"
                                </p>
                            </div>
                            
                            {/* Action Button - Normal Mode */}
                            {isActive && !isCompleted && !isReviewMode && (
                                <button 
                                    onClick={(e) => { e.stopPropagation(); onComplete(axiom.id); }}
                                    className="w-full mt-6 py-4 bg-growth-primary hover:bg-emerald-400 hover:shadow-lg hover:shadow-emerald-500/20 text-axiom-dark font-bold text-lg rounded-xl transition-all transform active:scale-95 flex items-center justify-center gap-2"
                                >
                                    <CheckCircle2 className="w-6 h-6" />
                                    {t.iUnderstand}
                                </button>
                            )}

                            {/* Action Buttons - Review Mode */}
                            {isReviewMode && isRevealed && onReviewAction && (
                                <div className="flex gap-3 mt-6">
                                    <button 
                                        onClick={() => onReviewAction(false)}
                                        className="flex-1 py-3 bg-gray-800 border border-gray-600 hover:bg-gray-700 text-gray-300 font-bold rounded-xl transition-all"
                                    >
                                        {t.goodTry}
                                    </button>
                                    <button 
                                        onClick={() => onReviewAction(true)}
                                        className="flex-1 py-3 bg-growth-primary hover:bg-emerald-400 text-axiom-dark font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                                    >
                                        <CheckCircle2 className="w-4 h-4" />
                                        {t.mastered}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
      </div>
      
      {!showContent && (
           <div className="bg-gray-800/30 h-1 w-full mx-auto" />
      )}
    </div>
  );
};

export default AxiomCard;
