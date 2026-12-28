"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BrainCircuit,
  CheckCircle2,
  Flame,
  Keyboard,
  ListChecks,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import { speakText } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { QuizAnswerStyle, QuizMode, WordEntry } from "@/types";

interface QuizQuestion {
  wordEntry: WordEntry;
  direction: "meaning-to-word" | "word-to-meaning";
  options: WordEntry[];
}

interface AnsweredRecord {
  question: QuizQuestion;
  isCorrect: boolean;
  userAnswer: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function QuizPage() {
  const { data, recordWordQuizOutcome, addQuizResult } = useStore();

  const [mode, setMode] = useState<QuizMode>("meaning-to-word");
  const [answerStyle, setAnswerStyle] =
    useState<QuizAnswerStyle>("multiple-choice");
  const [questionCount, setQuestionCount] = useState<number>(8);
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);

  const [phase, setPhase] = useState<"setup" | "active" | "summary">("setup");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [answered, setAnswered] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);

  const eligibleWords = useMemo(() => {
    const base = onlyUnmastered
      ? data.words.filter((w) => w.mastery !== "mastered")
      : data.words;
    return base.length >= 4 ? base : data.words;
  }, [data.words, onlyUnmastered]);

  const canStart = data.words.length >= 4;

  const startQuiz = (customWords?: WordEntry[]) => {
    const sourcePool =
      customWords && customWords.length > 0 ? customWords : eligibleWords;
    if (data.words.length < 4 || sourcePool.length === 0) return;

    const count = Math.min(questionCount, sourcePool.length);
    const picked = shuffle(sourcePool).slice(0, count);

    const built: QuizQuestion[] = picked.map((target, i) => {
      const distractors = shuffle(
        data.words.filter((w) => w.id !== target.id)
      ).slice(0, 3);
      const options = shuffle([target, ...distractors]);
      const direction: "meaning-to-word" | "word-to-meaning" =
        mode === "mixed"
          ? i % 2 === 0
            ? "meaning-to-word"
            : "word-to-meaning"
          : mode;
      return { wordEntry: target, direction, options };
    });

    setQuestions(built);
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setTypedAnswer("");
    setAnswered(false);
    setIsCurrentCorrect(false);
    setStreak(0);
    setBestStreak(0);
    setRecords([]);
    setPhase("active");
  };

  const currentQ = questions[currentIdx];

  const submitAnswer = (isCorrect: boolean, userAnswerLabel: string) => {
    if (answered || !currentQ) return;
    setAnswered(true);
    setIsCurrentCorrect(isCorrect);
    recordWordQuizOutcome(currentQ.wordEntry.id, isCorrect);

    const nextStreak = isCorrect ? streak + 1 : 0;
    setStreak(nextStreak);
    setBestStreak((prev) => Math.max(prev, nextStreak));

    setRecords((prev) => [
      ...prev,
      { question: currentQ, isCorrect, userAnswer: userAnswerLabel },
    ]);
  };

  const handleOptionPick = (option: WordEntry) => {
    if (answered || !currentQ) return;
    setSelectedOptionId(option.id);
    const ok = option.id === currentQ.wordEntry.id;
    submitAnswer(
      ok,
      currentQ.direction === "meaning-to-word" ? option.word : option.meaning
    );
  };

  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (answered || !currentQ || !typedAnswer.trim()) return;
    const ok =
      typedAnswer.trim().toLowerCase() ===
      currentQ.wordEntry.word.trim().toLowerCase();
    submitAnswer(ok, typedAnswer.trim());
  };

  const handleNext = () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedOptionId(null);
      setTypedAnswer("");
      setAnswered(false);
      setIsCurrentCorrect(false);
    } else {
      const correctCount = records.filter((r) => r.isCorrect).length;
      const pct =
        questions.length > 0
          ? Math.round((correctCount / questions.length) * 100)
          : 0;
      addQuizResult({
        mode,
        totalQuestions: questions.length,
        correctAnswers: correctCount,
        scorePercent: pct,
        bestStreak,
      });
      setPhase("summary");
    }
  };

  // ============================================================================
  // SETUP VIEW
  // ============================================================================
  if (phase === "setup") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <BrainCircuit className="w-7 h-7 text-indigo-600" />
            Vocabulary Quiz Challenge
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Challenge yourself with Meaning → Word or Word → Meaning quizzes
            built straight from your personal JSON collection.
          </p>
        </div>

        {!canStart ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Collect at least 4 words to start a quiz
            </h2>
            <p className="text-sm text-slate-500">
              You currently have {data.words.length} words in your collection.
            </p>
            <Link
              href="/discover"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
            >
              Discover Words
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Configuration Panel */}
            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 p-6 space-y-6 shadow-2xs">
              {/* Mode Selector */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Choose Quiz Direction
                </label>
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: "meaning-to-word" as QuizMode,
                      title: "Meaning → Word",
                      desc: "Read the definition, recall the matching English word.",
                    },
                    {
                      id: "word-to-meaning" as QuizMode,
                      title: "Word → Meaning",
                      desc: "See & hear the word, pick its exact definition.",
                    },
                    {
                      id: "mixed" as QuizMode,
                      title: "Mixed Challenge",
                      desc: "Alternates both directions for deeper memory.",
                    },
                  ].map((item) => {
                    const active = mode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setMode(item.id)}
                        className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          active
                            ? "border-indigo-600 bg-indigo-50/50"
                            : "border-slate-200 hover:border-indigo-200 bg-white"
                        }`}
                      >
                        <div className="font-bold text-sm text-slate-900">
                          {item.title}
                        </div>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Answer Style (applicable to Meaning -> Word) */}
              {mode === "meaning-to-word" && (
                <div className="space-y-2.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    2. Answer Style
                  </label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setAnswerStyle("multiple-choice")}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        answerStyle === "multiple-choice"
                          ? "border-indigo-600 bg-indigo-50/50"
                          : "border-slate-200 hover:border-indigo-200"
                      }`}
                    >
                      <ListChecks className="w-5 h-5 text-indigo-600 shrink-0" />
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          Multiple Choice
                        </div>
                        <div className="text-xs text-slate-500">
                          Pick from 4 words in your deck
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAnswerStyle("typing")}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        answerStyle === "typing"
                          ? "border-indigo-600 bg-indigo-50/50"
                          : "border-slate-200 hover:border-indigo-200"
                      }`}
                    >
                      <Keyboard className="w-5 h-5 text-indigo-600 shrink-0" />
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          Type the Word
                        </div>
                        <div className="text-xs text-slate-500">
                          Active recall + spelling challenge
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Question Count & Focus */}
              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Questions
                  </label>
                  <div className="flex gap-2">
                    {[5, 8, 12, data.words.length].map((n, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setQuestionCount(n)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          questionCount === n
                            ? "bg-indigo-600 border-indigo-600 text-white"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {idx === 3 ? `All (${n})` : n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Word Pool
                  </label>
                  <button
                    type="button"
                    onClick={() => setOnlyUnmastered((v) => !v)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer ${
                      onlyUnmastered
                        ? "bg-amber-50 border-amber-300 text-amber-800"
                        : "bg-white border-slate-200 text-slate-700"
                    }`}
                  >
                    {onlyUnmastered
                      ? "Focus: Unmastered words only ✓"
                      : `All collected words (${data.words.length})`}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => startQuiz()}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
              >
                Start Quiz Challenge
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Recent Quiz History */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                Recent Scores
              </h2>

              {data.quizHistory.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Complete your first quiz to track your accuracy, streaks, and
                  automatic word mastery progress!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.quizHistory.slice(0, 6).map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-800 capitalize">
                          {q.mode.replace(/-/g, " ")}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {q.correctAnswers}/{q.totalQuestions} correct • Best
                          streak {q.bestStreak}
                        </div>
                      </div>
                      <span
                        className={`text-sm font-extrabold ${
                          q.scorePercent >= 80
                            ? "text-emerald-600"
                            : q.scorePercent >= 60
                            ? "text-amber-600"
                            : "text-rose-600"
                        }`}
                      >
                        {q.scorePercent}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // SUMMARY VIEW
  // ============================================================================
  if (phase === "summary") {
    const correctCount = records.filter((r) => r.isCorrect).length;
    const pct =
      questions.length > 0
        ? Math.round((correctCount / questions.length) * 100)
        : 0;
    const missedWords = records
      .filter((r) => !r.isCorrect)
      .map((r) => r.question.wordEntry);

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-4 shadow-2xs">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Quiz Complete!
          </h1>
          <div className="flex items-center justify-center gap-6 py-2">
            <div>
              <div className="text-4xl font-extrabold text-indigo-600">
                {pct}%
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-1">
                {correctCount} of {questions.length} Correct
              </div>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div>
              <div className="text-4xl font-extrabold text-amber-500">
                {bestStreak}
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-1">
                Best Streak
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startQuiz()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            {missedWords.length > 0 && (
              <button
                type="button"
                onClick={() => startQuiz(missedWords)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-600 cursor-pointer"
              >
                Retry {missedWords.length} Missed Words
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase("setup")}
              className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold hover:bg-slate-200 cursor-pointer"
            >
              Change Mode
            </button>
          </div>
        </div>

        {/* Review List */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-3">
          <h2 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
            Answer Review
          </h2>
          {records.map((rec, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                rec.isCorrect
                  ? "bg-emerald-50/40 border-emerald-200/70"
                  : "bg-rose-50/40 border-rose-200/70"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {rec.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="font-bold text-slate-900">
                    {rec.question.wordEntry.word}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    {rec.question.wordEntry.phonetic}
                  </span>
                </div>
                <p className="text-xs text-slate-700">
                  {rec.question.wordEntry.meaning}
                </p>
                {!rec.isCorrect && (
                  <p className="text-xs text-rose-700 font-medium">
                    Your answer: {rec.userAnswer}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(rec.question.wordEntry.word, {
                    rate: data.settings.speechRate,
                    voiceName: data.settings.preferredVoice,
                  })
                }
                className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 cursor-pointer shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================================
  // ACTIVE QUESTION VIEW
  // ============================================================================
  const useTyping =
    currentQ.direction === "meaning-to-word" &&
    mode === "meaning-to-word" &&
    answerStyle === "typing";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Top Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-slate-500">
            Question {currentIdx + 1} of {questions.length} •{" "}
            {currentQ.direction === "meaning-to-word"
              ? "Meaning → Word"
              : "Word → Meaning"}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-600">
            <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
            Streak: {streak}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{
              width: `${((currentIdx + (answered ? 1 : 0)) / questions.length) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 space-y-6 shadow-2xs">
        {currentQ.direction === "meaning-to-word" ? (
          <div className="space-y-3">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
              Which word matches this meaning?
            </span>
            <p className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {currentQ.wordEntry.meaning}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">
                {currentQ.wordEntry.partOfSpeech}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">
                {currentQ.wordEntry.level}
              </span>
              {useTyping && (
                <span>
                  Hint: starts with &ldquo;
                  <strong>{currentQ.wordEntry.word[0]}</strong>&rdquo; (
                  {currentQ.wordEntry.word.length} letters)
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-center py-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-violet-50 text-violet-700">
              Choose the correct meaning
            </span>
            <div className="flex items-center justify-center gap-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                {currentQ.wordEntry.word}
              </h2>
              <button
                type="button"
                onClick={() =>
                  speakText(currentQ.wordEntry.word, {
                    rate: data.settings.speechRate,
                    voiceName: data.settings.preferredVoice,
                  })
                }
                className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 cursor-pointer"
                title="Listen"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm font-mono text-slate-500">
              {currentQ.wordEntry.phonetic} • {currentQ.wordEntry.partOfSpeech}
            </div>
          </div>
        )}

        {/* Answer Area */}
        {useTyping ? (
          <form onSubmit={handleTypingSubmit} className="space-y-3">
            <input
              type="text"
              autoFocus
              disabled={answered}
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder="Type the exact English word..."
              className="w-full rounded-2xl border-2 border-slate-200 px-4 py-3.5 text-base font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 disabled:bg-slate-50"
            />
            {!answered && (
              <button
                type="submit"
                disabled={!typedAnswer.trim()}
                className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
              >
                Check Answer
              </button>
            )}
          </form>
        ) : (
          <div className="grid gap-2.5">
            {currentQ.options.map((opt) => {
              const isCorrectOpt = opt.id === currentQ.wordEntry.id;
              const isPicked = opt.id === selectedOptionId;

              let style =
                "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-800";
              if (answered) {
                if (isCorrectOpt) {
                  style =
                    "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold";
                } else if (isPicked && !isCorrectOpt) {
                  style = "border-rose-400 bg-rose-50 text-rose-900";
                } else {
                  style = "border-slate-100 bg-slate-50/50 text-slate-400";
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answered}
                  onClick={() => handleOptionPick(opt)}
                  className={`w-full text-left px-4 py-3.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${style}`}
                >
                  <span className="text-sm sm:text-base">
                    {currentQ.direction === "meaning-to-word"
                      ? opt.word
                      : opt.meaning}
                  </span>
                  {answered && isCorrectOpt && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                  {answered && isPicked && !isCorrectOpt && (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Post-Answer Feedback & Next */}
        {answered && (
          <div
            className={`rounded-2xl p-4 border space-y-2 ${
              isCurrentCorrect
                ? "bg-emerald-50/70 border-emerald-200"
                : "bg-rose-50/70 border-rose-200"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                {isCurrentCorrect ? (
                  <span className="text-emerald-800">Correct! Great recall.</span>
                ) : (
                  <span className="text-rose-800">
                    Correct answer: {currentQ.wordEntry.word}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(currentQ.wordEntry.word, {
                    rate: data.settings.speechRate,
                    voiceName: data.settings.preferredVoice,
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Hear word
              </button>
            </div>
            <p className="text-xs text-slate-700 italic">
              &ldquo;{currentQ.wordEntry.example}&rdquo;
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleNext}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {currentIdx + 1 < questions.length
                  ? "Next Question"
                  : "See Quiz Results"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
