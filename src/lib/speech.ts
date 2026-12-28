"use client";

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith("en"))
    .sort((a, b) => {
      // Prefer natural / Google / Microsoft US/UK voices first
      const score = (v: SpeechSynthesisVoice) => {
        let s = 0;
        if (v.name.includes("Natural") || v.name.includes("Google")) s += 3;
        if (v.lang === "en-US") s += 2;
        if (v.lang === "en-GB") s += 1;
        return s;
      };
      return score(b) - score(a);
    });
}

export function speakText(
  text: string,
  options?: { rate?: number; voiceName?: string; onEnd?: () => void }
): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = options?.rate ?? 0.96;
  utterance.pitch = 1;

  const voices = getEnglishVoices();
  if (options?.voiceName) {
    const match = voices.find((v) => v.name === options.voiceName);
    if (match) utterance.voice = match;
  } else if (voices.length > 0) {
    utterance.voice = voices[0];
  }

  if (options?.onEnd) {
    utterance.onend = options.onEnd;
    utterance.onerror = options.onEnd;
  }

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}
