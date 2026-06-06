export interface Correction {
  id: string;
  original: string;
  replacement: string;
  explanation: string;
  category: "grammar" | "spelling" | "punctuation" | "style" | "word-choice";
}

export interface MetricData {
  readabilityScore: string;
  tone: string;
  wordCount: number;
  characterCount: number;
}

export interface StyleSuggestion {
  tone: string;
  text: string;
}

export interface AnalysisResponse {
  isClean: boolean;
  correctedText: string;
  generalSummary: string;
  detailedThinking?: string;
  metrics: MetricData;
  corrections: Correction[];
  suggestions: StyleSuggestion[];
}

export interface SynonymItem {
  word: string;
  category: string;
  explanation: string;
  suitability: string;
}

export interface SynonymsResponse {
  word: string;
  detailedThinking?: string;
  synonyms: SynonymItem[];
}

export interface ToneProofResponse {
  is_correct: boolean;
  identified_issues: string | null;
  corrections: {
    professional: string;
    casual: string;
    concise: string;
    persuasive: string;
  };
}

export interface SentenceWriterResponse {
  writtenSentence: string;
  grammarNotes: string;
  toneApplied: string;
}

