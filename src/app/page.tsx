"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookMarked,
  BrainCircuit,
  Compass,
  Flame,
  Mic,
  Sparkles,
  TrendingUp,
  Volume2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { speakText } from "@/lib/speech";

export default function DashboardPage() {
  const { data } = useStore();

  const totalWords = data.words.length;
  const masteredCount = data.words.filter((w) => w.mastery === "mastered").length;
  const learningCount = data.words.filter((w) => w.mastery === "learning").length;
  const newCount = data.words.filter((w) => w.mastery === "new").length;

  const avgSpeakingScore =
    data.speakingSessions.length > 0
      ? Math.round(
          data.speakingSessions.reduce((acc, s) => acc + s.averageScore, 0) /
            data.speakingSessions.length
        )
      : null;

  const avgQuizScore =
    data.quizHistory.length > 0
      ? Math.round(
          data.quizHistory.reduce((acc, q) => acc + q.scorePercent, 0) /
            data.quizHistory.length
        )
      : null;

  const masteryPct = totalWords > 0 ? Math.round((masteredCount / totalWords) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-6 sm:p-8 text-white shadow-lg shadow-indigo-600/15">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>100% Local JSON Storage • Zero Backend</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to sharpen your English today?
            </h1>
            <p className="text-indigo-100 text-sm sm:text-base leading-relaxed">
              Practice live speaking with instant pronunciation &amp; grammar scoring,
              discover fresh vocabulary with AI, and challenge yourself with
              Meaning ↔ Word quizzes.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/speaking"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-indigo-700 font-semibold text-sm shadow-sm hover:bg-indigo-50 transition-colors"
            >
              <Mic className="w-4 h-4" />
              Start Speaking
            </Link>
            <Link
              href="/quiz"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500/40 border border-white/25 text-white font-semibold text-sm hover:bg-indigo-500/60 transition-colors"
            >
              <BrainCircuit className="w-4 h-4" />
              Take a Quiz
            </Link>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -left-12 -bottom-20 w-56 h-56 rounded-full bg-violet-400/20 blur-2xl" />
      </section>

      {/* Key Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Words Collected</span>
            <BookMarked className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {totalWords}
            </span>
            <span className="text-xs font-medium text-emerald-600">
              {masteredCount} mastered
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Speaking Score</span>
            <Mic className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {avgSpeakingScore !== null ? `${avgSpeakingScore}` : "—"}
            </span>
            <span className="text-xs text-slate-500">
              {data.speakingSessions.length}{" "}
              {data.speakingSessions.length === 1 ? "session" : "sessions"}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Quiz Accuracy</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {avgQuizScore !== null ? `${avgQuizScore}%` : "—"}
            </span>
            <span className="text-xs text-slate-500">
              {data.quizHistory.length}{" "}
              {data.quizHistory.length === 1 ? "quiz" : "quizzes"}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
            <span>Study Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {data.streakDays}
            </span>
            <span className="text-xs text-slate-500">
              {data.streakDays === 1 ? "day active" : "days active"}
            </span>
          </div>
        </div>
      </section>

      {/* Feature Quick Launch Grid */}
      <section className="grid sm:grid-cols-2 gap-4">
        <Link
          href="/speaking"
          className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Mic className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-lg">
                AI Speaking &amp; Pronunciation Coach
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Speak aloud or type in real-world scenarios. Get scored on pronunciation,
                grammar, fluency, and word-by-word IPA tips.
              </p>
            </div>
          </div>
          <div className="flex items-center text-sm font-semibold text-indigo-600 group-hover:gap-2 transition-all">
            <span>Open Speaking Studio</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </div>
        </Link>

        <Link
          href="/discover"
          className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-violet-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0 group-hover:bg-violet-600 group-hover:text-white transition-colors">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-lg">
                AI Word Discovery
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Let AI curate practical vocabulary &amp; idioms for your topic and CEFR
                level, then save favorites in one click.
              </p>
            </div>
          </div>
          <div className="flex items-center text-sm font-semibold text-violet-600 group-hover:gap-2 transition-all">
            <span>Discover New Words</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </div>
        </Link>

        <Link
          href="/words"
          className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <BookMarked className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-lg">
                My Words Collection (JSON)
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Manage your personal dictionary, listen to pronunciation, track
                mastery, and export or import your JSON anytime.
              </p>
            </div>
          </div>
          <div className="flex items-center text-sm font-semibold text-emerald-600 group-hover:gap-2 transition-all">
            <span>Browse {totalWords} Words</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </div>
        </Link>

        <Link
          href="/quiz"
          className="group bg-white rounded-2xl border border-slate-200/80 p-6 hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-lg">
                Meaning ↔ Word Quiz Challenge
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Test yourself with Meaning-to-Word, Word-to-Meaning, or Typing
                challenges powered directly by your collection.
              </p>
            </div>
          </div>
          <div className="flex items-center text-sm font-semibold text-amber-600 group-hover:gap-2 transition-all">
            <span>Start Quiz Challenge</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </div>
        </Link>
      </section>

      {/* Bottom Row: Mastery Breakdown + Recent Words */}
      <section className="grid lg:grid-cols-3 gap-6">
        {/* Mastery Overview */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-indigo-600" />
              Vocabulary Mastery
            </h3>
            <span className="text-sm font-bold text-indigo-600">
              {masteryPct}%
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
            {totalWords > 0 && (
              <>
                <div
                  className="bg-emerald-500 transition-all"
                  style={{ width: `${(masteredCount / totalWords) * 100}%` }}
                />
                <div
                  className="bg-amber-400 transition-all"
                  style={{ width: `${(learningCount / totalWords) * 100}%` }}
                />
                <div
                  className="bg-slate-300 transition-all"
                  style={{ width: `${(newCount / totalWords) * 100}%` }}
                />
              </>
            )}
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Mastered
              </span>
              <span className="font-bold text-slate-900">{masteredCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                Learning
              </span>
              <span className="font-bold text-slate-900">{learningCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                New
              </span>
              <span className="font-bold text-slate-900">{newCount}</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Tip: Answer a word correctly 3 times in quizzes to automatically promote it to{" "}
            <span className="font-semibold text-emerald-700">Mastered</span>.
          </p>
        </div>

        {/* Recently Collected Words */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Recent Words in Your Collection</h3>
            <Link
              href="/words"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {data.words.slice(0, 4).map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-slate-200/80 p-4 hover:border-indigo-200 transition-colors bg-slate-50/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{w.word}</span>
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        {w.level}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {w.phonetic} • {w.partOfSpeech}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(w.word, {
                        rate: data.settings.speechRate,
                        voiceName: data.settings.preferredVoice,
                      })
                    }
                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                    title="Listen to pronunciation"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                  {w.meaning}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
