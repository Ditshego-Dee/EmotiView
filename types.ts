export enum Sentiment {
  Positive = 'Positive',
  Negative = 'Negative',
  Neutral = 'Neutral',
}

export interface AnalysisResult {
  id: string;
  text: string;
  sentiment: Sentiment;
  emotion: string; // Specific emotion (e.g., Joy, Anger)
  isSarcastic: boolean;
  confidence: number;
  keywords: string[];
  explanation: string;
  source: string; // 'Manual Input' or filename
}

export interface BatchStatistics {
  positive: number;
  negative: number;
  neutral: number;
  total: number;
  avgConfidence: number;
  sarcasmCount: number;
}

export type TabView = 'single' | 'batch';