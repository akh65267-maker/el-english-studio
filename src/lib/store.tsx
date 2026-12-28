"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import starterWordsJson from "@/data/starterWords.json";
import {
  AppData,
  AppSettings,
  MasteryStatus,
  QuizResult,
  SpeakingSession,
  WordEntry,
} from "@/types";

const STORAGE_KEY = "el_english_studio_data_v1";

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(dateA + "T00:00:00");
  const b = new Date(dateB + "T00:00:00");
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: "",
  geminiModel: "gemini-2.5-flash",
  autoSpeakAI: true,
  speechRate: 0.95,
  preferredVoice: "",
  targetLevel: "B2",
};

export function createDefaultAppData(): AppData {
  return {
    version: 1,
    words: starterWordsJson as WordEntry[],
    speakingSessions: [],
    quizHistory: [],
    streakDays: 1,
    lastActiveDate: getTodayISO(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

interface StoreContextValue {
  data: AppData;
  hydrated: boolean;
  addWord: (
    entry: Omit<WordEntry, "id" | "addedAt" | "correctCount" | "wrongCount" | "mastery"> & {
      mastery?: MasteryStatus;
    }
  ) => WordEntry;
  updateWord: (id: string, patch: Partial<WordEntry>) => void;
  deleteWord: (id: string) => void;
  hasWord: (word: string) => boolean;
  recordWordQuizOutcome: (wordId: string, isCorrect: boolean) => void;
  addQuizResult: (result: Omit<QuizResult, "id" | "completedAt">) => void;
  upsertSpeakingSession: (session: SpeakingSession) => void;
  deleteSpeakingSession: (id: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  exportJSON: () => string;
  importJSON: (raw: string, mode: "replace" | "merge") => { ok: boolean; message: string };
  resetAllData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => createDefaultAppData());
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppData>;
        const today = getTodayISO();
        let streakDays = parsed.streakDays ?? 1;
        const lastActive = parsed.lastActiveDate ?? today;
        const diff = daysBetween(lastActive, today);
        if (diff === 1) {
          streakDays += 1;
        } else if (diff > 1) {
          streakDays = 1;
        }
        setData({
          version: 1,
          words: Array.isArray(parsed.words)
            ? parsed.words
            : (starterWordsJson as WordEntry[]),
          speakingSessions: Array.isArray(parsed.speakingSessions)
            ? parsed.speakingSessions
            : [],
          quizHistory: Array.isArray(parsed.quizHistory)
            ? parsed.quizHistory
            : [],
          streakDays,
          lastActiveDate: today,
          settings: {
            ...DEFAULT_SETTINGS,
            ...(parsed.settings ?? {}),
          },
        });
      }
    } catch {
      // Fall back to starter data if localStorage is corrupted
      setData(createDefaultAppData());
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist to localStorage whenever data changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [data, hydrated]);

  const addWord = useCallback(
    (
      entry: Omit<WordEntry, "id" | "addedAt" | "correctCount" | "wrongCount" | "mastery"> & {
        mastery?: MasteryStatus;
      }
    ): WordEntry => {
      const newWord: WordEntry = {
        ...entry,
        id: `word-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mastery: entry.mastery ?? "new",
        correctCount: 0,
        wrongCount: 0,
        addedAt: new Date().toISOString(),
      };
      setData((prev) => {
        const exists = prev.words.some(
          (w) => w.word.toLowerCase() === newWord.word.trim().toLowerCase()
        );
        if (exists) return prev;
        return {
          ...prev,
          words: [newWord, ...prev.words],
          lastActiveDate: getTodayISO(),
        };
      });
      return newWord;
    },
    []
  );

  const updateWord = useCallback((id: string, patch: Partial<WordEntry>) => {
    setData((prev) => ({
      ...prev,
      words: prev.words.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  }, []);

  const deleteWord = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      words: prev.words.filter((w) => w.id !== id),
    }));
  }, []);

  const hasWord = useCallback(
    (word: string) =>
      data.words.some((w) => w.word.toLowerCase() === word.trim().toLowerCase()),
    [data.words]
  );

  const recordWordQuizOutcome = useCallback(
    (wordId: string, isCorrect: boolean) => {
      setData((prev) => ({
        ...prev,
        words: prev.words.map((w) => {
          if (w.id !== wordId) return w;
          const correctCount = w.correctCount + (isCorrect ? 1 : 0);
          const wrongCount = w.wrongCount + (isCorrect ? 0 : 1);
          let mastery: MasteryStatus = w.mastery;
          if (isCorrect) {
            if (correctCount >= 3) mastery = "mastered";
            else mastery = "learning";
          } else if (mastery === "mastered") {
            mastery = "learning";
          }
          return { ...w, correctCount, wrongCount, mastery };
        }),
      }));
    },
    []
  );

  const addQuizResult = useCallback(
    (result: Omit<QuizResult, "id" | "completedAt">) => {
      const full: QuizResult = {
        ...result,
        id: `quiz-${Date.now()}`,
        completedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        quizHistory: [full, ...prev.quizHistory].slice(0, 50),
        lastActiveDate: getTodayISO(),
      }));
    },
    []
  );

  const upsertSpeakingSession = useCallback((session: SpeakingSession) => {
    setData((prev) => {
      const idx = prev.speakingSessions.findIndex((s) => s.id === session.id);
      const next =
        idx >= 0
          ? prev.speakingSessions.map((s) => (s.id === session.id ? session : s))
          : [session, ...prev.speakingSessions];
      return {
        ...prev,
        speakingSessions: next.slice(0, 30),
        lastActiveDate: getTodayISO(),
      };
    });
  }, []);

  const deleteSpeakingSession = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      speakingSessions: prev.speakingSessions.filter((s) => s.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const exportJSON = useCallback(() => {
    // Export without exposing API key by default unless user explicitly copies settings
    const safeExport = {
      ...data,
      settings: {
        ...data.settings,
        geminiApiKey: "",
      },
    };
    return JSON.stringify(safeExport, null, 2);
  }, [data]);

  const importJSON = useCallback(
    (raw: string, mode: "replace" | "merge"): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(raw) as Partial<AppData>;
        if (!parsed || !Array.isArray(parsed.words)) {
          return {
            ok: false,
            message: "Invalid JSON format: expected an object with a 'words' array.",
          };
        }
        const validWords = parsed.words.filter(
          (w): w is WordEntry =>
            Boolean(w && typeof w.word === "string" && typeof w.meaning === "string")
        );

        setData((prev) => {
          if (mode === "replace") {
            return {
              version: 1,
              words: validWords,
              speakingSessions: Array.isArray(parsed.speakingSessions)
                ? parsed.speakingSessions
                : [],
              quizHistory: Array.isArray(parsed.quizHistory)
                ? parsed.quizHistory
                : [],
              streakDays: parsed.streakDays ?? prev.streakDays,
              lastActiveDate: getTodayISO(),
              settings: {
                ...prev.settings,
                ...(parsed.settings ?? {}),
                // Keep existing API key if imported file has empty key
                geminiApiKey:
                  parsed.settings?.geminiApiKey || prev.settings.geminiApiKey,
              },
            };
          } else {
            // Merge words without duplicates
            const existingSet = new Set(prev.words.map((w) => w.word.toLowerCase()));
            const mergedWords = [
              ...validWords.filter((w) => !existingSet.has(w.word.toLowerCase())),
              ...prev.words,
            ];
            return {
              ...prev,
              words: mergedWords,
              quizHistory: [
                ...(Array.isArray(parsed.quizHistory) ? parsed.quizHistory : []),
                ...prev.quizHistory,
              ].slice(0, 50),
            };
          }
        });

        return {
          ok: true,
          message: `Successfully ${
            mode === "replace" ? "restored" : "merged"
          } ${validWords.length} words from JSON.`,
        };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error ? `JSON parse error: ${err.message}` : "Failed to parse JSON.",
        };
      }
    },
    []
  );

  const resetAllData = useCallback(() => {
    setData((prev) => ({
      ...createDefaultAppData(),
      settings: {
        ...DEFAULT_SETTINGS,
        geminiApiKey: prev.settings.geminiApiKey,
      },
    }));
  }, []);

  return (
    <StoreContext.Provider
      value={{
        data,
        hydrated,
        addWord,
        updateWord,
        deleteWord,
        hasWord,
        recordWordQuizOutcome,
        addQuizResult,
        upsertSpeakingSession,
        deleteSpeakingSession,
        updateSettings,
        exportJSON,
        importJSON,
        resetAllData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
