"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  BookMarked,
  Download,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { autofillWordWithAI } from "@/lib/ai";
import { speakText } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { CEFRLevel, MasteryStatus } from "@/types";

const MASTERY_STYLES: Record<MasteryStatus, string> = {
  new: "bg-slate-100 text-slate-700 border-slate-200",
  learning: "bg-amber-50 text-amber-800 border-amber-200",
  mastered: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

const NEXT_MASTERY: Record<MasteryStatus, MasteryStatus> = {
  new: "learning",
  learning: "mastered",
  mastered: "new",
};

export default function WordsCollectionPage() {
  const {
    data,
    addWord,
    updateWord,
    deleteWord,
    exportJSON,
    importJSON,
  } = useStore();

  const [search, setSearch] = useState("");
  const [masteryFilter, setMasteryFilter] = useState<MasteryStatus | "all">(
    "all"
  );
  const [levelFilter, setLevelFilter] = useState<CEFRLevel | "all">("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Add Word Form State
  const [wordInput, setWordInput] = useState("");
  const [phoneticInput, setPhoneticInput] = useState("");
  const [posInput, setPosInput] = useState("noun");
  const [levelInput, setLevelInput] = useState<CEFRLevel>("B2");
  const [topicInput, setTopicInput] = useState("Daily Conversation");
  const [meaningInput, setMeaningInput] = useState("");
  const [exampleInput, setExampleInput] = useState("");
  const [tipInput, setTipInput] = useState("");
  const [autofilling, setAutofilling] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.words.filter((w) => {
      if (masteryFilter !== "all" && w.mastery !== masteryFilter) return false;
      if (levelFilter !== "all" && w.level !== levelFilter) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.topic.toLowerCase().includes(q) ||
        w.synonyms.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [data.words, search, masteryFilter, levelFilter]);

  const handleAutofill = async () => {
    if (!wordInput.trim()) return;
    setAutofilling(true);
    try {
      const filled = await autofillWordWithAI(wordInput, data.settings);
      if (filled) {
        if (filled.phonetic) setPhoneticInput(filled.phonetic);
        if (filled.partOfSpeech) setPosInput(filled.partOfSpeech);
        if (filled.level) setLevelInput(filled.level);
        if (filled.topic) setTopicInput(filled.topic);
        if (filled.meaning) setMeaningInput(filled.meaning);
        if (filled.example) setExampleInput(filled.example);
        if (filled.pronunciationTip) setTipInput(filled.pronunciationTip);
      }
    } finally {
      setAutofilling(false);
    }
  };

  const handleSaveNewWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wordInput.trim() || !meaningInput.trim()) return;
    addWord({
      word: wordInput.trim(),
      phonetic: phoneticInput.trim() || `/${wordInput.trim().toLowerCase()}/`,
      partOfSpeech: posInput,
      level: levelInput,
      topic: topicInput.trim() || "Personal",
      meaning: meaningInput.trim(),
      example:
        exampleInput.trim() ||
        `I used "${wordInput.trim()}" in a sentence today.`,
      synonyms: [],
      pronunciationTip: tipInput.trim() || undefined,
    });
    setWordInput("");
    setPhoneticInput("");
    setMeaningInput("");
    setExampleInput("");
    setTipInput("");
    setShowAddForm(false);
    setStatusBanner({
      type: "ok",
      text: `Added "${wordInput.trim()}" to your JSON collection!`,
    });
  };

  const handleExport = () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `el-english-collection-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner({
      type: "ok",
      text: "Exported your full words collection & progress as JSON.",
    });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importJSON(String(reader.result ?? ""), "merge");
      setStatusBanner({
        type: result.ok ? "ok" : "err",
        text: result.message,
      });
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <BookMarked className="w-7 h-7 text-indigo-600" />
            My Words Collection
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {data.words.length} words saved locally in JSON. Click any mastery
            badge to cycle status, or export/import anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Word
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {statusBanner && (
        <div
          className={`flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-semibold border ${
            statusBanner.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span>{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="p-1 hover:opacity-70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Add Custom Word Panel */}
      {showAddForm && (
        <form
          onSubmit={handleSaveNewWord}
          className="bg-white rounded-3xl border border-indigo-200 p-5 sm:p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base">
              Add a Word to Your Collection
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5 space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Word or Phrase *
              </label>
              <input
                required
                type="text"
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value)}
                placeholder="e.g. eloquent, figure out..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="button"
                disabled={!wordInput.trim() || autofilling}
                onClick={handleAutofill}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 text-xs font-bold hover:bg-violet-100 disabled:opacity-40 cursor-pointer"
              >
                {autofilling ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                AI Auto-Fill
              </button>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Part of Speech
              </label>
              <select
                value={posInput}
                onChange={(e) => setPosInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="noun">noun</option>
                <option value="verb">verb</option>
                <option value="adjective">adjective</option>
                <option value="adverb">adverb</option>
                <option value="idiom">idiom</option>
                <option value="phrasal verb">phrasal verb</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Level
              </label>
              <select
                value={levelInput}
                onChange={(e) => setLevelInput(e.target.value as CEFRLevel)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="A2">A2</option>
                <option value="B1">B1</option>
                <option value="B2">B2</option>
                <option value="C1">C1</option>
                <option value="C2">C2</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Meaning / Definition *
              </label>
              <textarea
                required
                rows={2}
                value={meaningInput}
                onChange={(e) => setMeaningInput(e.target.value)}
                placeholder="Clear definition in English..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Example Sentence
              </label>
              <textarea
                rows={2}
                value={exampleInput}
                onChange={(e) => setExampleInput(e.target.value)}
                placeholder="A natural sentence using this word..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                IPA Phonetic (Optional)
              </label>
              <input
                type="text"
                value={phoneticInput}
                onChange={(e) => setPhoneticInput(e.target.value)}
                placeholder="/ˈel.ə.kwənt/"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Pronunciation Tip (Optional)
              </label>
              <input
                type="text"
                value={tipInput}
                onChange={(e) => setTipInput(e.target.value)}
                placeholder="Stress the first syllable..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              Save to Collection
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search words, meanings, topics, or synonyms..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "new", "learning", "mastered"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setMasteryFilter(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                masteryFilter === status
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {status}
            </button>
          ))}

          <select
            value={levelFilter}
            onChange={(e) =>
              setLevelFilter(e.target.value as CEFRLevel | "all")
            }
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white"
          >
            <option value="all">All Levels</option>
            <option value="A2">A2</option>
            <option value="B1">B1</option>
            <option value="B2">B2</option>
            <option value="C1">C1</option>
            <option value="C2">C2</option>
          </select>
        </div>
      </div>

      {/* Words Grid */}
      {filteredWords.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-2">
          <p className="font-bold text-slate-900">No matching words found</p>
          <p className="text-sm text-slate-500">
            Try clearing your filters, adding a custom word, or discovering new
            words with AI.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredWords.map((w) => (
            <div
              key={w.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-3.5 hover:border-indigo-200 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {w.word}
                      </h3>
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        {w.level}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {w.partOfSpeech}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-500 mt-0.5">
                      {w.phonetic}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        speakText(w.word, {
                          rate: data.settings.speechRate,
                          voiceName: data.settings.preferredVoice,
                        })
                      }
                      className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-100 hover:text-indigo-700 cursor-pointer"
                      title="Hear pronunciation"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteWord(w.id)}
                      className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="Remove word"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed">
                  {w.meaning}
                </p>

                <p className="text-xs text-slate-600 italic bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                  &ldquo;{w.example}&rdquo;
                </p>

                {w.pronunciationTip && (
                  <p className="text-xs text-indigo-700">
                    <span className="font-semibold">Tip:</span>{" "}
                    {w.pronunciationTip}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() =>
                    updateWord(w.id, { mastery: NEXT_MASTERY[w.mastery] })
                  }
                  className={`px-2.5 py-1 rounded-full font-bold capitalize border transition-colors cursor-pointer ${
                    MASTERY_STYLES[w.mastery]
                  }`}
                  title="Click to change mastery status"
                >
                  {w.mastery}
                </button>

                <div className="text-slate-400 font-medium">
                  Quiz: {w.correctCount}✓ / {w.wrongCount}✗ • {w.topic}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
