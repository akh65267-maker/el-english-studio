"use client";

import React from "react";
import Link from "next/link";
import {
  BookMarked,
  BrainCircuit,
  Compass,
  Download,
  HelpCircle,
  KeyRound,
  Mic,
  Smartphone,
  Sparkles,
} from "lucide-react";

export default function HelpPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <HelpCircle className="w-7 h-7 text-indigo-600" />
          Help &amp; User Guide
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Everything you need to get the most out of EL Studio — speaking
          practice, vocabulary quizzes, JSON backups, and installing on Android.
        </p>
      </div>

      {/* Feature Guides */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <Mic className="w-5 h-5 text-indigo-600" />
            AI Speaking &amp; Pronunciation
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
            <li>
              Pick a scenario (Daily Chat, Job Interview, Pronunciation Drill,
              etc.) and click the <strong>microphone</strong> button to speak
              aloud, or type your response.
            </li>
            <li>
              Use <strong>Chrome or Edge</strong> for the best Web Speech API
              microphone accuracy.
            </li>
            <li>
              Click any of your sent messages to review its{" "}
              <strong>0–100 Scorecard</strong>, grammar fixes, and word-level
              IPA pronunciation tips.
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <Compass className="w-5 h-5 text-violet-600" />
            AI Word Discovery
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
            <li>
              Choose a topic, CEFR level (A2–C2), or type any custom focus (like
              &ldquo;system design interviews&rdquo;).
            </li>
            <li>
              Click the speaker icon for normal speed or <strong>0.7x</strong>{" "}
              for slow pronunciation.
            </li>
            <li>
              Click <strong>Collect Word</strong> to save it straight to your
              local JSON collection.
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <BookMarked className="w-5 h-5 text-emerald-600" />
            Word Collection &amp; JSON Storage
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
            <li>
              All words and progress are stored locally in your browser as JSON
              — no account or backend required.
            </li>
            <li>
              Use <strong>Add Word → AI Auto-Fill</strong> to add any custom
              word with automatic phonetics, meaning, and example.
            </li>
            <li>
              Use <strong>Export JSON</strong> regularly to back up or move your
              collection to another device.
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5">
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <BrainCircuit className="w-5 h-5 text-amber-600" />
            Meaning ↔ Word Quizzes
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
            <li>
              Challenge yourself in <strong>Meaning → Word</strong> (Multiple
              Choice or Typing), <strong>Word → Meaning</strong>, or{" "}
              <strong>Mixed</strong> mode.
            </li>
            <li>
              Answering a word correctly <strong>3 times</strong> automatically
              promotes it to <strong>Mastered</strong>.
            </li>
          </ul>
        </div>
      </div>

      {/* Gemini AI Setup */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-3">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-indigo-600" />
          Smart Demo Mode vs. Live Google Gemini AI
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Out of the box, EL Studio runs in <strong>Smart Demo Mode</strong> so
          every feature works immediately with zero setup. To unlock unlimited
          AI conversations, deep pronunciation &amp; grammar coaching, and
          custom word discovery:
        </p>
        <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-5 leading-relaxed">
          <li>
            Get a free API key from{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-indigo-600 font-semibold hover:underline"
            >
              Google AI Studio
            </a>
            .
          </li>
          <li>
            Open{" "}
            <Link
              href="/settings"
              className="text-indigo-600 font-semibold hover:underline"
            >
              Settings &amp; JSON
            </Link>
            , paste your key, and click <strong>Test Connection</strong>.
          </li>
          <li>
            Your key stays strictly in your browser&apos;s{" "}
            <code>localStorage</code> and is never exported in JSON backups.
          </li>
        </ol>
      </section>

      {/* Install on Android (PWA) */}
      <section className="bg-gradient-to-br from-indigo-50 to-violet-50 rounded-3xl border border-indigo-200/70 p-6 space-y-3">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-indigo-600" />
          Install on Android (PWA)
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          EL Studio is configured as a{" "}
          <strong>Progressive Web App (PWA)</strong>. Once deployed (e.g. on
          Vercel or Netlify over HTTPS), you can install it directly on Android
          like a native app:
        </p>
        <ol className="text-xs text-slate-700 space-y-1.5 list-decimal pl-5 leading-relaxed">
          <li>Open your deployed EL Studio URL in Chrome on Android.</li>
          <li>
            Tap the <strong>⋮ menu</strong> in the top-right corner and choose{" "}
            <strong>Add to Home screen / Install app</strong>.
          </li>
          <li>
            Launch it from your Android home screen in full-screen standalone
            mode with microphone &amp; voice support!
          </li>
        </ol>
        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href="/speaking"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Start Practicing
          </Link>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50"
          >
            <Download className="w-3.5 h-3.5" />
            Manage JSON Backup
          </Link>
        </div>
      </section>
    </div>
  );
}
