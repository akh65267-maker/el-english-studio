# EL Studio — AI English Speaking & Vocabulary Coach

A **100% frontend-only** Next.js English learning studio designed for speaking fluency, pronunciation coaching, AI vocabulary discovery, and interactive recall quizzes — with **zero backend, zero database, and zero authentication**. All words, speaking sessions, quiz scores, and preferences are stored locally in JSON (`localStorage`) with one-click `.json` export and import.

## Features

- **AI Speaking & Pronunciation Studio (`/speaking`)**
  - Practice real-world English scenarios (Daily Conversation, Tech Job Interview, Pronunciation Drill, Travel & Dining, Open Topic).
  - Live voice input via the browser **Web Speech API** (`SpeechRecognition`) plus text fallback, and natural AI voice playback (`SpeechSynthesis`) at normal or slow (`0.75x`) speed.
  - Real-time scorecard evaluating **Overall**, **Pronunciation**, **Grammar**, **Fluency**, and **Vocabulary** (0–100), with corrected sentences, natural native phrasing, word-by-word IPA pronunciation tips, and 1-click saving of suggested words.
- **AI Word Discovery (`/discover`)**
  - Curated & AI-generated vocabulary by topic and CEFR level (`A2`–`C2`), with IPA phonetics, definitions, example sentences, synonyms, pronunciation tips, audio playback, and 1-click collection.
- **Personal Words Collection (`/words`)**
  - Searchable, filterable vocabulary library with manual word entry, **AI Auto-Fill**, mastery tracking (`New` → `Learning` → `Mastered`), and JSON export/import.
- **Vocabulary Quiz Challenge (`/quiz`)**
  - **Meaning → Word** (Multiple Choice or Type-in Spelling Challenge), **Word → Meaning**, and **Mixed** modes powered directly by your collected words, with streak tracking and automatic mastery promotion.
- **Dual AI Architecture (Works Out-of-the-Box)**
  - **Smart Offline / Demo Mode**: Runs immediately with zero API key setup — ideal for portfolio & resume demos.
  - **Live Google Gemini AI**: Paste a Gemini API key in **Settings (`/settings`)** for direct client-side Gemini AI conversations, deep pronunciation/grammar scoring, and unlimited word discovery.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Speech:** Browser Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)
- **AI:** Direct client-side Google Gemini REST API + Smart Offline Linguistic Engine
- **Storage:** Local JSON persistence (`localStorage`) + `.json` file Export / Import

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome or Edge (recommended for full Web Speech API microphone support).
