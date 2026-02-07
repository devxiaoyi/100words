
export enum Mode {
  KNOWLEDGE = 'KNOWLEDGE',
  SKILL = 'SKILL',
  PROFILE = 'PROFILE',
  CONSTELLATION = 'CONSTELLATION' // New visual mode
}

export type Language = 'en' | 'zh';

export interface Axiom {
  id: number;
  title: string;
  enTitle: string;
  oneLiner: string;
  deepDive: string;
  analogy: string;
  // New Fields
  firstPrinciples: string;
  industrialApplication: string;
  reviewCount: number; // For "Review x1, x2"
}

export interface SkillSession {
  date: string;
  minutes: number;
}

export interface Topic {
  id: string;
  name: string;
  axioms: Axiom[];
  totalUnlocked: number;
  themeColor?: string; 
}

export interface Skill {
  id: string;
  name: string;
  totalMinutes: number;
  sessions: SkillSession[];
  goalMinutes: number; 
}

export interface DailyStats {
  date: string;
  count: number;
}

export interface HistoryEntry {
  date: string;
  wordsLearned: number;
  minutesPracticed: number;
}

export interface EvaluationResult {
    isCorrect: boolean;
    feedback: string;
}
