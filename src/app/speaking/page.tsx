"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  Check,
  CheckCircle2,
  History,
  Loader2,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { SPEAKING_SCENARIOS } from "@/data/scenarios";
import { analyzeAndReplySpeaking } from "@/lib/ai";
import {
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
} from "@/lib/speech";
import { useStore } from "@/lib/store";
import {
  SpeakingFeedback,
  SpeakingMessage,
  SpeakingScenario,
  SpeakingSession,
} from "@/types";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function ScoreBar({
  label,
  score,
  colorClass,
}: {
  label: string;
  score: number;
  colorClass: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="text-slate-600">{label}</span>
        <span className="font-bold text-slate-900">{score}/100</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${Math.max(5, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  );
}

export default function SpeakingPage() {
  const { data, addWord, hasWord, upsertSpeakingSession, updateSettings } =
    useStore();

  const [scenario, setScenario] = useState<SpeakingScenario>(
    SPEAKING_SCENARIOS[0]
  );
  const [sessionId, setSessionId] = useState<string>(() => `sess-${Date.now()}`);
  const [messages, setMessages] = useState<SpeakingMessage[]>(() => [
    {
      id: "msg-opener",
      role: "assistant",
      text: SPEAKING_SCENARIOS[0].opener,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [activeFeedback, setActiveFeedback] = useState<SpeakingFeedback | null>(
    null
  );
  const [activeUserText, setActiveUserText] = useState<string>("");

  const [inputText, setInputText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [micSupported, setMicSupported] = useState(true);
  const [micError, setMicError] = useState<string | null>(null);
  const [speechConfidence, setSpeechConfidence] = useState<number | undefined>(
    undefined
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMicSupported(isSpeechRecognitionSupported());
    return () => {
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAnalyzing]);

  const startNewScenario = (nextScenario: SpeakingScenario) => {
    recognitionRef.current?.stop();
    setIsListening(false);
    stopSpeaking();
    setScenario(nextScenario);
    setSessionId(`sess-${Date.now()}`);
    const openerMsg: SpeakingMessage = {
      id: `msg-${Date.now()}`,
      role: "assistant",
      text: nextScenario.opener,
      timestamp: new Date().toISOString(),
    };
    setMessages([openerMsg]);
    setActiveFeedback(null);
    setActiveUserText("");
    setInputText("");
    setInterimText("");
    setSpeechConfidence(undefined);
    setMicError(null);
  };

  const loadSession = (sess: SpeakingSession) => {
    const found =
      SPEAKING_SCENARIOS.find((s) => s.id === sess.scenarioId) ??
      SPEAKING_SCENARIOS[0];
    setScenario(found);
    setSessionId(sess.id);
    setMessages(sess.messages);
    const lastUserWithFeedback = [...sess.messages]
      .reverse()
      .find((m) => m.role === "user" && m.feedback);
    setActiveFeedback(lastUserWithFeedback?.feedback ?? null);
    setActiveUserText(lastUserWithFeedback?.text ?? "");
    setShowHistory(false);
  };

  const toggleRecording = () => {
    setMicError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicSupported(false);
      setMicError(
        "Voice recognition is not supported in this browser. Try Chrome or Edge, or type below!"
      );
      return;
    }

    stopSpeaking();
    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = inputText ? inputText.trim() + " " : "";
    let confSum = 0;
    let confCount = 0;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalTranscript += transcript + " ";
          if (typeof res[0]?.confidence === "number" && res[0].confidence > 0) {
            confSum += res[0].confidence;
            confCount += 1;
          }
        } else {
          interim += transcript;
        }
      }
      setInputText(finalTranscript.trim());
      setInterimText(interim.trim());
      if (confCount > 0) {
        setSpeechConfidence(confSum / confCount);
      }
    };

    recognition.onerror = (event: { error: string }) => {
      if (event.error === "not-allowed") {
        setMicError(
          "Microphone permission was blocked. Allow mic access in your browser or type your response."
        );
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setMicError(`Microphone error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleSend = async (overrideText?: string) => {
    const textToSend = (overrideText ?? inputText).trim();
    if (!textToSend || isAnalyzing) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    setInputText("");
    setInterimText("");
    setIsAnalyzing(true);

    const pendingUserMsg: SpeakingMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date().toISOString(),
      speechConfidence,
    };

    const nextHistory = [...messages, pendingUserMsg];
    setMessages(nextHistory);

    try {
      const result = await analyzeAndReplySpeaking({
        userText: textToSend,
        speechConfidence,
        scenario,
        history: messages,
        settings: data.settings,
      });

      const scoredUserMsg: SpeakingMessage = {
        ...pendingUserMsg,
        feedback: result.feedback,
      };
      const aiMsg: SpeakingMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        text: result.reply,
        timestamp: new Date().toISOString(),
      };

      const updatedMessages = [...messages, scoredUserMsg, aiMsg];
      setMessages(updatedMessages);
      setActiveFeedback(result.feedback);
      setActiveUserText(textToSend);
      setSpeechConfidence(undefined);

      // Save session to local JSON store
      const scoredTurns = updatedMessages.filter(
        (m) => m.role === "user" && m.feedback
      );
      const avgScore =
        scoredTurns.length > 0
          ? Math.round(
              scoredTurns.reduce(
                (acc, m) => acc + (m.feedback?.overallScore ?? 0),
                0
              ) / scoredTurns.length
            )
          : result.feedback.overallScore;

      upsertSpeakingSession({
        id: sessionId,
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        startedAt: updatedMessages[0].timestamp,
        updatedAt: new Date().toISOString(),
        averageScore: avgScore,
        messages: updatedMessages,
      });

      if (data.settings.autoSpeakAI) {
        speakText(result.reply, {
          rate: data.settings.speechRate,
          voiceName: data.settings.preferredVoice,
        });
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            AI Speaking &amp; Pronunciation Studio
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Speak aloud with your microphone (or type) to get instant scores,
            grammar fixes, and word-level pronunciation tips.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              updateSettings({ autoSpeakAI: !data.settings.autoSpeakAI })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              data.settings.autoSpeakAI
                ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                : "bg-white border-slate-200 text-slate-600"
            }`}
          >
            {data.settings.autoSpeakAI ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            AI Voice {data.settings.autoSpeakAI ? "On" : "Off"}
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <History className="w-4 h-4" />
            History ({data.speakingSessions.length})
          </button>

          <button
            type="button"
            onClick={() => startNewScenario(scenario)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      {/* Scenario Selector Pills */}
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {SPEAKING_SCENARIOS.map((s) => {
          const selected = s.id === scenario.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => startNewScenario(s)}
              className={`shrink-0 text-left px-4 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                selected
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-600/20"
                  : "bg-white border-slate-200 text-slate-700 hover:border-indigo-300"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{s.title}</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    selected
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {s.level}
                </span>
              </div>
              <div
                className={`text-xs mt-0.5 ${
                  selected ? "text-indigo-100" : "text-slate-500"
                }`}
              >
                {s.badge}
              </div>
            </button>
          );
        })}
      </div>

      {/* Optional Past Sessions Drawer */}
      {showHistory && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">
              Saved Speaking Sessions (JSON)
            </h3>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Close
            </button>
          </div>
          {data.speakingSessions.length === 0 ? (
            <p className="text-xs text-slate-500">
              No saved speaking sessions yet. Send your first message below!
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {data.speakingSessions.slice(0, 6).map((sess) => (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => loadSession(sess)}
                  className="text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-slate-900">
                      {sess.scenarioTitle}
                    </span>
                    <span className="text-xs font-bold text-indigo-600">
                      {sess.averageScore}/100
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {sess.messages.length} turns •{" "}
                    {new Date(sess.updatedAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main 2-Column Studio */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Conversation Column */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-2xs flex flex-col h-[640px] overflow-hidden">
          {/* Scenario Banner */}
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-slate-900">
                {scenario.title}
              </div>
              <div className="text-xs text-slate-500">{scenario.subtitle}</div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    onClick={() => {
                      if (isUser && msg.feedback) {
                        setActiveFeedback(msg.feedback);
                        setActiveUserText(msg.text);
                      }
                    }}
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-indigo-600 text-white rounded-br-sm cursor-pointer hover:bg-indigo-700 transition-colors"
                        : "bg-slate-100 text-slate-800 rounded-bl-sm"
                    }`}
                  >
                    <p>{msg.text}</p>

                    <div
                      className={`mt-2 flex items-center gap-2 text-[11px] ${
                        isUser ? "text-indigo-200" : "text-slate-500"
                      }`}
                    >
                      {!isUser ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              speakText(msg.text, {
                                rate: data.settings.speechRate,
                                voiceName: data.settings.preferredVoice,
                              })
                            }
                            className="inline-flex items-center gap-1 hover:text-indigo-600 font-medium cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Listen
                          </button>
                          <span>•</span>
                          <button
                            type="button"
                            onClick={() =>
                              speakText(msg.text, {
                                rate: 0.75,
                                voiceName: data.settings.preferredVoice,
                              })
                            }
                            className="hover:text-indigo-600 font-medium cursor-pointer"
                          >
                            0.75x Slow
                          </button>
                        </>
                      ) : msg.feedback ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-white/95">
                          <Award className="w-3.5 h-3.5" />
                          Score: {msg.feedback.overallScore}/100 (click to view
                          feedback)
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}

            {isAnalyzing && (
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 bg-indigo-50 w-fit px-3.5 py-2 rounded-xl">
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing pronunciation, grammar &amp; fluency...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Sample Prompts */}
          <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-semibold text-slate-400 shrink-0">
              Try saying:
            </span>
            {scenario.samplePrompts.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setInputText(p)}
                className="shrink-0 text-xs px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer max-w-[240px] truncate"
                title={p}
              >
                &ldquo;{p}&rdquo;
              </button>
            ))}
          </div>

          {/* Input & Mic Composer */}
          <div className="p-4 border-t border-slate-200/80 bg-white space-y-2">
            {micError && (
              <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">
                {micError}
              </div>
            )}

            {isListening && (
              <div className="flex items-center justify-between text-xs text-rose-600 font-medium px-1">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  Listening... speak clearly in English
                </span>
                {interimText && (
                  <span className="text-slate-500 italic truncate max-w-[60%]">
                    {interimText}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-end gap-2.5">
              <button
                type="button"
                onClick={toggleRecording}
                disabled={!micSupported || isAnalyzing}
                title={
                  micSupported
                    ? isListening
                      ? "Stop recording"
                      : "Start speaking with microphone"
                    : "Speech recognition unavailable in this browser"
                }
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-40 ${
                  isListening
                    ? "bg-rose-500 text-white animate-mic-pulse"
                    : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>

              <textarea
                rows={2}
                value={
                  isListening && interimText
                    ? `${inputText} ${interimText}`.trim()
                    : inputText
                }
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Click the mic to speak aloud, or type your English response here..."
                className="flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 focus:bg-white"
              />

              <button
                type="button"
                onClick={() => handleSend()}
                disabled={!inputText.trim() || isAnalyzing}
                className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 hover:bg-indigo-700 disabled:opacity-40 transition-colors cursor-pointer shadow-sm"
                title="Send & analyze"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Feedback & Pronunciation Scorecard Column */}
        <div className="lg:col-span-5 space-y-4">
          {!activeFeedback ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="font-bold text-slate-900 text-lg">
                Your Speaking Scorecard
              </h2>
              <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
                Speak or send your first reply on the left. AI will score your{" "}
                <span className="font-semibold text-slate-700">
                  Pronunciation, Grammar, Fluency &amp; Vocabulary
                </span>{" "}
                and highlight ways to sound more natural.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-5 shadow-2xs">
              {/* Overall Score Header */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    AI Speaking Evaluation
                  </span>
                  <p className="text-sm text-slate-700 mt-1">
                    {activeFeedback.encouragement}
                  </p>
                </div>
                <div className="w-18 h-18 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex flex-col items-center justify-center shrink-0 shadow-md shadow-indigo-600/20">
                  <span className="text-2xl font-extrabold leading-none">
                    {activeFeedback.overallScore}
                  </span>
                  <span className="text-[10px] font-semibold opacity-80 mt-0.5">
                    / 100
                  </span>
                </div>
              </div>

              {/* Sub-scores */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <ScoreBar
                  label="Pronunciation"
                  score={activeFeedback.pronunciationScore}
                  colorClass="bg-indigo-600"
                />
                <ScoreBar
                  label="Grammar"
                  score={activeFeedback.grammarScore}
                  colorClass="bg-emerald-500"
                />
                <ScoreBar
                  label="Fluency"
                  score={activeFeedback.fluencyScore}
                  colorClass="bg-violet-500"
                />
                <ScoreBar
                  label="Vocabulary"
                  score={activeFeedback.vocabularyScore}
                  colorClass="bg-amber-500"
                />
              </div>

              {/* Corrected & Natural Phrasing */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                      Corrected Version
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(activeFeedback.correctedText, {
                          rate: 0.9,
                          voiceName: data.settings.preferredVoice,
                        })
                      }
                      className="text-emerald-700 hover:text-emerald-900 p-1 rounded cursor-pointer"
                      title="Hear corrected sentence"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-sm font-medium text-emerald-950 mt-1">
                    {activeFeedback.correctedText}
                  </p>
                </div>

                {activeFeedback.naturalAlternative &&
                  activeFeedback.naturalAlternative !==
                    activeFeedback.correctedText && (
                    <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/70 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-indigo-700">
                          More Natural / Native Phrasing
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            speakText(activeFeedback.naturalAlternative, {
                              rate: 0.92,
                              voiceName: data.settings.preferredVoice,
                            })
                          }
                          className="text-indigo-700 hover:text-indigo-900 p-1 rounded cursor-pointer"
                          title="Hear natural phrasing"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-sm font-medium text-indigo-950 mt-1">
                        {activeFeedback.naturalAlternative}
                      </p>
                    </div>
                  )}
              </div>

              {/* Grammar Corrections */}
              {activeFeedback.corrections.length > 0 ? (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Grammar &amp; Usage Fixes
                  </h3>
                  <div className="space-y-2">
                    {activeFeedback.corrections.map((c, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200/80 p-3 text-xs space-y-1 bg-slate-50/50"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                          <span className="line-through text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                            {c.original}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            {c.corrected}
                          </span>
                        </div>
                        <p className="text-slate-600">{c.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50/60 px-3 py-2 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    No grammar issues detected in &ldquo;
                    {activeUserText.slice(0, 48)}
                    {activeUserText.length > 48 ? "..." : ""}&rdquo;!
                  </span>
                </div>
              )}

              {/* Pronunciation Word Coach */}
              {activeFeedback.pronunciationNotes.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Pronunciation Coach
                  </h3>
                  <div className="space-y-2">
                    {activeFeedback.pronunciationNotes.map((note, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 p-3 bg-white"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">
                              {note.word}
                            </span>
                            <span className="text-xs text-slate-500 font-mono">
                              {note.ipa}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                note.status === "improve"
                                  ? "bg-rose-50 text-rose-700"
                                  : note.status === "watch"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {note.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">{note.tip}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            speakText(note.word, {
                              rate: 0.78,
                              voiceName: data.settings.preferredVoice,
                            })
                          }
                          className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-100 hover:text-indigo-700 shrink-0 cursor-pointer"
                          title="Hear slow pronunciation"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Words to Collect */}
              {activeFeedback.suggestedWords.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Useful Words to Collect
                  </h3>
                  <div className="space-y-2">
                    {activeFeedback.suggestedWords.map((sw, idx) => {
                      const alreadySaved = hasWord(sw.word);
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3 bg-slate-50/50"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-900">
                                {sw.word}
                              </span>
                              <span className="text-xs text-slate-500">
                                {sw.phonetic}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 truncate">
                              {sw.meaning}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={alreadySaved}
                            onClick={() =>
                              addWord({
                                word: sw.word,
                                phonetic: sw.phonetic,
                                partOfSpeech: sw.partOfSpeech,
                                meaning: sw.meaning,
                                example: sw.example,
                                synonyms: [],
                                topic: scenario.title,
                                level: sw.level,
                              })
                            }
                            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              alreadySaved
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-indigo-600 text-white hover:bg-indigo-700"
                            }`}
                          >
                            {alreadySaved ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Saved
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                Collect
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
