
import React from 'react';
import { HistoryEntry, Language } from '../types';
import { TRANSLATIONS } from '../constants';

interface ActivityHeatmapProps {
  history: HistoryEntry[];
  lang: Language;
}

const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ history, lang }) => {
  const t = TRANSLATIONS[lang];
  
  // Generate last 60 days
  const days = [];
  const today = new Date();
  for (let i = 59; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      days.push(d.toDateString());
  }

  const getIntensity = (dateStr: string) => {
      const entry = history.find(h => h.date === dateStr);
      if (!entry) return 0;
      // Score: 1 word = 10 pts, 10 min = 10 pts.
      const score = (entry.wordsLearned * 10) + entry.minutesPracticed;
      if (score === 0) return 0;
      if (score < 20) return 1;
      if (score < 50) return 2;
      return 3;
  };

  const getTooltip = (dateStr: string) => {
      const entry = history.find(h => h.date === dateStr);
      if (!entry) return "No activity";
      return `${entry.wordsLearned} words, ${entry.minutesPracticed} mins`;
  };

  const getColor = (intensity: number) => {
      switch(intensity) {
          case 0: return 'bg-gray-800';
          case 1: return 'bg-growth-primary/30';
          case 2: return 'bg-growth-primary/60';
          case 3: return 'bg-growth-primary';
          default: return 'bg-gray-800';
      }
  };

  return (
    <div className="w-full bg-axiom-card/30 p-6 rounded-2xl border border-white/5">
        <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-widest flex items-center gap-2">
            {t.heatmapTitle}
        </h3>
        <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start">
            {days.map((dateStr, idx) => {
                const intensity = getIntensity(dateStr);
                return (
                    <div 
                        key={idx}
                        className={`w-3 h-3 rounded-sm ${getColor(intensity)} transition-all hover:scale-125 cursor-help`}
                        title={`${dateStr}: ${getTooltip(dateStr)}`}
                    ></div>
                );
            })}
        </div>
        <div className="flex items-center gap-2 mt-4 text-xs text-gray-500 justify-end">
            <span>Less</span>
            <div className="w-3 h-3 rounded-sm bg-gray-800"></div>
            <div className="w-3 h-3 rounded-sm bg-growth-primary/30"></div>
            <div className="w-3 h-3 rounded-sm bg-growth-primary/60"></div>
            <div className="w-3 h-3 rounded-sm bg-growth-primary"></div>
            <span>More</span>
        </div>
    </div>
  );
};

export default ActivityHeatmap;
