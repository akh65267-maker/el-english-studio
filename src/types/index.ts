export type CEFRLevel = "A2" | "B1" | "B2" | "C1" | "C2";

export type MasteryStatus = "new" | "learning" | "mastered";

export interface WordEntry {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  synonyms: string[];
  topic: string;
  level: CEFRLevel;
  mastery: MasteryStatus;
  correctCount: number;
  wrongCount: number;
  addedAt: string;
  pronunciationTip?: string;
}

export interface PronunciationWordNote {
  word: string;
  ipa: string;
  tip: string;
  status: "good" | "watch" | "improve";
}

export interface GrammarCorrection {
  original: string;
  corrected: string;
  reason: string;
}

export interface SpeakingFeedback {
  overallScore: number; // 0-100
  pronunciationScore: number; // 0-100
  grammarScore: number; // 0-100
  fluencyScore: number; // 0-100
  vocabularyScore: number; // 0-100
  correctedText: string;
  naturalAlternative: string;
  encouragement: string;
  corrections: GrammarCorrection[];
  pronunciationNotes: PronunciationWordNote[];
  suggestedWords: Array<{
    word: string;
    phonetic: string;
    partOfSpeech: string;
    meaning: string;
    example: string;
    level: CEFRLevel;
  }>;
}

export interface SpeakingMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  speechConfidence?: number; // 0-1 from Web Speech API
  feedback?: SpeakingFeedback;
}

export interface SpeakingSession {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  startedAt: string;
  updatedAt: string;
  averageScore: number;
  messages: SpeakingMessage[];
}

export type QuizMode = "meaning-to-word" | "word-to-meaning" | "mixed";
export type QuizAnswerStyle = "multiple-choice" | "typing";

export interface QuizResult {
  id: string;
  mode: QuizMode;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  bestStreak: number;
  completedAt: string;
}

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  autoSpeakAI: boolean;
  speechRate: number; // 0.75 - 1.15
  preferredVoice: string;
  targetLevel: CEFRLevel;
}

export interface AppData {
  version: number;
  words: WordEntry[];
  speakingSessions: SpeakingSession[];
  quizHistory: QuizResult[];
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  settings: AppSettings;
}

export interface SpeakingScenario {
  id: string;
  title: string;
  subtitle: string;
  level: CEFRLevel;
  badge: string;
  opener: string;
  systemGoal: string;
  samplePrompts: string[];
}
