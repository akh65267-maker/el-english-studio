"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  Settings,
  Sparkles,
  Upload,
  Volume2,
} from "lucide-react";
import { testGeminiConnection } from "@/lib/ai";
import { getEnglishVoices, speakText } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { CEFRLevel } from "@/types";

export default function SettingsPage() {
  const { data, updateSettings, exportJSON, importJSON, resetAllData } =
    useStore();

  const [apiKeyInput, setApiKeyInput] = useState(data.settings.geminiApiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importStatus, setImportStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setApiKeyInput(data.settings.geminiApiKey);
  }, [data.settings.geminiApiKey]);

  useEffect(() => {
    const loadVoices = () => setVoices(getEnglishVoices());
    loadVoices();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const handleSaveKey = () => {
    updateSettings({ geminiApiKey: apiKeyInput.trim() });
    setTestResult({
      ok: true,
      message: apiKeyInput.trim()
        ? "Gemini API key saved locally in your browser."
        : "API key cleared — switched to Smart Offline / Demo Mode.",
    });
  };

  const handleTestKey = async () => {
    setTesting(true);
    setTestResult(null);
    updateSettings({ geminiApiKey: apiKeyInput.trim() });
    const res = await testGeminiConnection(
      apiKeyInput.trim(),
      data.settings.geminiModel
    );
    setTestResult(res);
    setTesting(false);
  };

  const rawJson = exportJSON();
  const jsonKb = (new Blob([rawJson]).size / 1024).toFixed(1);

  const handleDownloadJson = () => {
    const blob = new Blob([rawJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `el-studio-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(rawJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importJSON(String(reader.result ?? ""), importMode);
      setImportStatus(res);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-indigo-600" />
          Settings &amp; Local JSON Data
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure optional live Google Gemini AI, customize English voice
          playback, and export/import your JSON data.
        </p>
      </div>

      {/* Gemini AI Configuration */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5 shadow-2xs">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">
                Google Gemini AI (Optional)
              </h2>
              <p className="text-xs text-slate-500">
                Direct client-side calls — no backend needed. Leave blank to use
                Smart Offline / Demo Mode.
              </p>
            </div>
          </div>

          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              data.settings.geminiApiKey.trim()
                ? "bg-emerald-50 text-emerald-700"
                : "bg-indigo-50 text-indigo-700"
            }`}
          >
            {data.settings.geminiApiKey.trim()
              ? "Live Gemini Active"
              : "Smart Demo Mode"}
          </span>
        </div>

        <div className="grid sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-8 space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              Gemini API Key (stored only in your browser&apos;s localStorage)
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-3.5 pr-10 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              Gemini Model
            </label>
            <select
              value={data.settings.geminiModel}
              onChange={(e) => updateSettings({ geminiModel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash (Fastest)</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro (Deepest)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveKey}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
          >
            Save Key
          </button>
          <button
            type="button"
            disabled={testing || !apiKeyInput.trim()}
            onClick={handleTestKey}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            {testing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Test Connection
          </button>
        </div>

        {testResult && (
          <div
            className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl border ${
              testResult.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {testResult.message}
          </div>
        )}
      </section>

      {/* Voice & Target Level */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5 shadow-2xs">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-indigo-600" />
          Voice &amp; Learning Preferences
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              Target English Level (CEFR)
            </label>
            <select
              value={data.settings.targetLevel}
              onChange={(e) =>
                updateSettings({ targetLevel: e.target.value as CEFRLevel })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white"
            >
              <option value="A2">A2 — Elementary</option>
              <option value="B1">B1 — Intermediate</option>
              <option value="B2">B2 — Upper Intermediate</option>
              <option value="C1">C1 — Advanced</option>
              <option value="C2">C2 — Mastery</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              English Voice ({voices.length} available)
            </label>
            <div className="flex gap-2">
              <select
                value={data.settings.preferredVoice}
                onChange={(e) =>
                  updateSettings({ preferredVoice: e.target.value })
                }
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white min-w-0"
              >
                <option value="">Default English Voice</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    "Hello! I am your AI English speaking coach. Let's practice together.",
                    {
                      rate: data.settings.speechRate,
                      voiceName: data.settings.preferredVoice,
                    }
                  )
                }
                className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 shrink-0 cursor-pointer"
              >
                Test
              </button>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 items-center pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Speech Speed</span>
              <span className="font-bold text-indigo-600">
                {data.settings.speechRate.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.15}
              step={0.05}
              value={data.settings.speechRate}
              onChange={(e) =>
                updateSettings({ speechRate: parseFloat(e.target.value) })
              }
              className="w-full accent-indigo-600"
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">
              Auto-speak AI Coach replies aloud
            </span>
            <input
              type="checkbox"
              checked={data.settings.autoSpeakAI}
              onChange={(e) =>
                updateSettings({ autoSpeakAI: e.target.checked })
              }
              className="w-4 h-4 accent-indigo-600"
            />
          </label>
        </div>
      </section>

      {/* JSON Data Backup & Inspector */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Code2 className="w-5 h-5 text-indigo-600" />
              JSON Data Storage &amp; Backup
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {data.words.length} words • {data.speakingSessions.length} speaking
              sessions • {data.quizHistory.length} quizzes • {jsonKb} KB JSON
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download JSON Backup
          </button>

          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy JSON
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowJsonPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            {showJsonPreview ? "Hide JSON Preview" : "Inspect Raw JSON"}
          </button>
        </div>

        {/* Import Controls */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
          <select
            value={importMode}
            onChange={(e) =>
              setImportMode(e.target.value as "merge" | "replace")
            }
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold bg-white"
          >
            <option value="merge">Import Mode: Merge with existing words</option>
            <option value="replace">Import Mode: Replace all local data</option>
          </select>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer w-fit"
          >
            <Upload className="w-4 h-4" />
            Import .json File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "Reset your words, speaking sessions, and quiz history back to the starter JSON deck? (Your Gemini API key will be kept.)"
                )
              ) {
                resetAllData();
                setImportStatus({
                  ok: true,
                  message: "Reset to starter JSON deck successfully.",
                });
              }
            }}
            className="sm:ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer w-fit"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Starter Data
          </button>
        </div>

        {importStatus && (
          <div
            className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl border ${
              importStatus.ok
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {importStatus.message}
          </div>
        )}

        {showJsonPreview && (
          <pre className="rounded-2xl bg-slate-900 text-slate-100 p-4 text-xs font-mono overflow-x-auto max-h-80">
            {rawJson}
          </pre>
        )}
      </section>
    </div>
  );
}
