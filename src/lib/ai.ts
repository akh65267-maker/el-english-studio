import discoveryCatalog from "@/data/discoveryCatalog.json";
import {
  AppSettings,
  CEFRLevel,
  GrammarCorrection,
  PronunciationWordNote,
  SpeakingFeedback,
  SpeakingMessage,
  SpeakingScenario,
} from "@/types";

export interface DiscoveredWord {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  synonyms: string[];
  topic: string;
  level: CEFRLevel;
  pronunciationTip: string;
}

export interface SpeakingTurnResult {
  reply: string;
  feedback: SpeakingFeedback;
  provider: "gemini" | "demo";
}

// ============================================================================
// GOOGLE GEMINI REST API HELPER (Client-side direct, zero backend)
// ============================================================================
async function callGeminiJSON<T>(
  apiKey: string,
  model: string,
  prompt: string
): Promise<T> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model || "gemini-2.5-flash"
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.65,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned) as T;
}

export async function testGeminiConnection(
  apiKey: string,
  model: string
): Promise<{ ok: boolean; message: string }> {
  if (!apiKey.trim()) {
    return { ok: false, message: "Please enter a Gemini API key first." };
  }
  try {
    const result = await callGeminiJSON<{ status: string }>(
      apiKey,
      model,
      'Return JSON: {"status": "ok"}'
    );
    if (result.status) {
      return { ok: true, message: `Connected to ${model} successfully!` };
    }
    return { ok: true, message: "Connected to Gemini API!" };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to connect to Gemini API.",
    };
  }
}

// ============================================================================
// SPEAKING ANALYSIS & CONVERSATION
// ============================================================================
export async function analyzeAndReplySpeaking(params: {
  userText: string;
  speechConfidence?: number;
  scenario: SpeakingScenario;
  history: SpeakingMessage[];
  settings: AppSettings;
}): Promise<SpeakingTurnResult> {
  const { userText, speechConfidence, scenario, history, settings } = params;

  if (settings.geminiApiKey.trim()) {
    try {
      const recentHistory = history
        .slice(-6)
        .map((m) => `${m.role === "user" ? "Learner" : "Coach"}: ${m.text}`)
        .join("\n");

      const prompt = `You are an expert, encouraging English Speaking & Pronunciation Coach.
Scenario: ${scenario.title} (Target CEFR: ${settings.targetLevel})
Coach Role Goal: ${scenario.systemGoal}

Recent conversation:
${recentHistory}

Learner just said: "${userText}"
${
  typeof speechConfidence === "number"
    ? `Speech recognition confidence score from browser microphone: ${Math.round(
        speechConfidence * 100
      )}%. (Factor this gently into pronunciationScore.)`
    : "Input was typed or microphone confidence unavailable."
}

Analyze the learner's English and return STRICT JSON matching this exact schema:
{
  "reply": "Natural, warm conversational reply (2-3 sentences max) that continues the scenario and asks one engaging follow-up question.",
  "feedback": {
    "overallScore": 0-100 integer,
    "pronunciationScore": 0-100 integer,
    "grammarScore": 0-100 integer,
    "fluencyScore": 0-100 integer,
    "vocabularyScore": 0-100 integer,
    "correctedText": "Grammatically correct version of what the learner said (if already perfect, return the same sentence with clean punctuation).",
    "naturalAlternative": "How a fluent native speaker would express the same idea naturally.",
    "encouragement": "One short, specific sentence praising what they did well.",
    "corrections": [
      { "original": "mistake phrase", "corrected": "fixed phrase", "reason": "clear 1-line explanation" }
    ],
    "pronunciationNotes": [
      { "word": "tricky word from their sentence", "ipa": "/.../", "tip": "practical stress or sound tip", "status": "good" | "watch" | "improve" }
    ],
    "suggestedWords": [
      {
        "word": "useful word or phrase related to this turn",
        "phonetic": "/.../",
        "partOfSpeech": "verb | noun | adjective | idiom",
        "meaning": "clear concise definition",
        "example": "natural example sentence",
        "level": "B1" | "B2" | "C1"
      }
    ]
  }
}
Provide 2-4 pronunciationNotes for the most notable/tricky words in their utterance, and 2 suggestedWords.`;

      const result = await callGeminiJSON<{
        reply: string;
        feedback: SpeakingFeedback;
      }>(settings.geminiApiKey, settings.geminiModel, prompt);

      return {
        reply: result.reply,
        feedback: result.feedback,
        provider: "gemini",
      };
    } catch (err) {
      console.warn("Gemini speaking call failed, falling back to Smart Demo Mode:", err);
    }
  }

  // Fallback: Built-in Smart Offline / Demo Coach
  return runSmartDemoSpeaking(userText, speechConfidence, scenario, history.length);
}

// ============================================================================
// AI WORD DISCOVERY
// ============================================================================
export async function discoverWordsWithAI(params: {
  topic: string;
  level: CEFRLevel;
  customFocus?: string;
  excludeWords: string[];
  settings: AppSettings;
}): Promise<{ words: DiscoveredWord[]; provider: "gemini" | "demo" }> {
  const { topic, level, customFocus, excludeWords, settings } = params;

  if (settings.geminiApiKey.trim()) {
    try {
      const prompt = `Generate 6 high-value, practical English vocabulary words or idioms for a learner at CEFR level ${level}.
Topic: ${topic}
${customFocus?.trim() ? `Specific focus requested by learner: ${customFocus.trim()}` : ""}
Do NOT include any of these already-collected words: ${excludeWords.slice(0, 40).join(", ")}.

Return STRICT JSON array of 6 objects with this exact schema:
[
  {
    "word": "string",
    "phonetic": "/IPA/",
    "partOfSpeech": "noun | verb | adjective | adverb | idiom | phrasal verb",
    "meaning": "Clear, learner-friendly definition",
    "example": "Natural, realistic example sentence",
    "synonyms": ["syn1", "syn2", "syn3"],
    "topic": "${topic}",
    "level": "${level}",
    "pronunciationTip": "Short practical pronunciation & syllable stress tip"
  }
]`;

      const words = await callGeminiJSON<DiscoveredWord[]>(
        settings.geminiApiKey,
        settings.geminiModel,
        prompt
      );

      if (Array.isArray(words) && words.length > 0) {
        return { words, provider: "gemini" };
      }
    } catch (err) {
      console.warn("Gemini word discovery failed, using curated demo catalog:", err);
    }
  }

  // Smart Demo Mode: filter & rank from curated catalog
  const excludeSet = new Set(excludeWords.map((w) => w.toLowerCase()));
  const catalog = discoveryCatalog as DiscoveredWord[];

  let pool = catalog.filter(
    (item) =>
      !excludeSet.has(item.word.toLowerCase()) &&
      (topic === "All Topics" || item.topic === topic)
  );

  if (customFocus?.trim()) {
    const q = customFocus.trim().toLowerCase();
    const matched = catalog.filter(
      (item) =>
        !excludeSet.has(item.word.toLowerCase()) &&
        (item.word.toLowerCase().includes(q) ||
          item.meaning.toLowerCase().includes(q) ||
          item.topic.toLowerCase().includes(q) ||
          item.example.toLowerCase().includes(q))
    );
    if (matched.length > 0) pool = matched;
  }

  if (pool.length < 4) {
    pool = catalog.filter((item) => !excludeSet.has(item.word.toLowerCase()));
  }
  if (pool.length === 0) {
    pool = [...catalog];
  }

  // Prioritize matching CEFR level while adding light variety
  const sorted = [...pool].sort((a, b) => {
    const aMatch = a.level === level ? 1 : 0;
    const bMatch = b.level === level ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    return Math.random() - 0.5;
  });

  return { words: sorted.slice(0, 6), provider: "demo" };
}

// ============================================================================
// AUTO-FILL CUSTOM WORD WITH AI
// ============================================================================
export async function autofillWordWithAI(
  word: string,
  settings: AppSettings
): Promise<Partial<DiscoveredWord> | null> {
  const clean = word.trim();
  if (!clean) return null;

  if (settings.geminiApiKey.trim()) {
    try {
      const prompt = `Provide dictionary & learning details for the English word or phrase "${clean}".
Return STRICT JSON:
{
  "word": "${clean}",
  "phonetic": "/IPA/",
  "partOfSpeech": "noun | verb | adjective | adverb | idiom | phrasal verb",
  "meaning": "Clear concise English meaning",
  "example": "Natural example sentence using the word",
  "synonyms": ["syn1", "syn2", "syn3"],
  "topic": "Daily Conversation",
  "level": "B1" | "B2" | "C1",
  "pronunciationTip": "Short practical pronunciation tip"
}`;
      return await callGeminiJSON<Partial<DiscoveredWord>>(
        settings.geminiApiKey,
        settings.geminiModel,
        prompt
      );
    } catch {
      // Fallback below
    }
  }

  const fromCatalog = (discoveryCatalog as DiscoveredWord[]).find(
    (w) => w.word.toLowerCase() === clean.toLowerCase()
  );
  if (fromCatalog) return fromCatalog;

  return {
    word: clean,
    phonetic: `/${clean.toLowerCase()}/`,
    partOfSpeech: "noun",
    meaning: `A useful English expression ("${clean}"). Add a Gemini API key in Settings for instant AI definitions.`,
    example: `I'm practicing how to use "${clean}" naturally in everyday conversation.`,
    synonyms: [],
    topic: "Daily Conversation",
    level: settings.targetLevel,
    pronunciationTip: "Click the speaker icon to hear standard pronunciation and repeat slowly.",
  };
}

// ============================================================================
// SMART OFFLINE / DEMO SPEAKING COACH ENGINE
// ============================================================================
const TRICKY_PRONUNCIATION_MAP: Record<string, { ipa: string; tip: string }> = {
  pronunciation: {
    ipa: "/prəˌnʌn.siˈeɪ.ʃən/",
    tip: "Say 'pruh-NUN-see-ay-shuhn' (not 'pro-noun-ciation').",
  },
  comfortable: {
    ipa: "/ˈkʌmf.tər.bəl/",
    tip: "Usually 3 syllables in natural speech: KUMF-ter-buhl.",
  },
  wednesday: {
    ipa: "/ˈwenz.deɪ/",
    tip: "The first 'd' is silent: WENZ-day.",
  },
  schedule: {
    ipa: "/ˈskedʒ.uːl/",
    tip: "US: SKEJ-ool; UK: SHED-yool. Stress the first syllable.",
  },
  colleagues: {
    ipa: "/ˈkɒl.iːɡz/",
    tip: "Two syllables: KOL-eegz (ends with a 'z' sound).",
  },
  architecture: {
    ipa: "/ˈɑːr.kɪ.tek.tʃər/",
    tip: "'ch' sounds like 'k': AR-kih-tek-cher.",
  },
  definitely: {
    ipa: "/ˈdef.ɪ.nət.li/",
    tip: "Stress the first syllable: DEF-ih-nuht-lee.",
  },
  usually: {
    ipa: "/ˈjuː.ʒu.ə.li/",
    tip: "Soft 'zh' sound (like 'measure'): YOO-zhoo-uh-lee.",
  },
  actually: {
    ipa: "/ˈæk.tʃu.ə.li/",
    tip: "Stress the first syllable: AK-choo-uh-lee.",
  },
  through: {
    ipa: "/θruː/",
    tip: "Soft 'th' (tongue between teeth) + long 'oo': THROO.",
  },
  thought: {
    ipa: "/θɔːt/",
    tip: "Soft 'th' + 'aw' + crisp 't': THAWT.",
  },
  thorough: {
    ipa: "/ˈθɜːr.əʊ/",
    tip: "Two syllables: THUR-oh (different from 'through').",
  },
  particularly: {
    ipa: "/pərˈtɪk.jə.lər.li/",
    tip: "Stress 'TIK': per-TIK-yuh-ler-lee.",
  },
  articulate: {
    ipa: "/ɑːrˈtɪk.jə.lət/",
    tip: "Stress the second syllable: ar-TIK-yuh-luht.",
  },
  project: {
    ipa: "/ˈprɒdʒ.ekt/",
    tip: "As a noun, stress the first syllable: PROJ-ekt.",
  },
  focus: {
    ipa: "/ˈfəʊ.kəs/",
    tip: "Long 'o' in the first syllable: FOH-kuhs.",
  },
  develop: {
    ipa: "/dɪˈvel.əp/",
    tip: "Stress the middle syllable: dih-VEL-uhp.",
  },
  experience: {
    ipa: "/ɪkˈspɪə.ri.əns/",
    tip: "Four syllables: ik-SPEER-ee-uhns.",
  },
  spontaneous: {
    ipa: "/spɒnˈteɪ.ni.əs/",
    tip: "Stress 'TAY': spon-TAY-nee-uhs.",
  },
  picturesque: {
    ipa: "/ˌpɪk.tʃəˈresk/",
    tip: "Ends with '-esk': pik-chuh-RESK.",
  },
  itinerary: {
    ipa: "/aɪˈtɪn.ə.rer.i/",
    tip: "Starts with 'eye': eye-TIN-uh-rer-ee.",
  },
  pragmatic: {
    ipa: "/præɡˈmæt.ɪk/",
    tip: "Stress 'MAT': prag-MAT-ik.",
  },
  interview: {
    ipa: "/ˈɪn.tər.vjuː/",
    tip: "Stress the first syllable: IN-ter-vyoo.",
  },
  environment: {
    ipa: "/ɪnˈvaɪ.rən.mənt/",
    tip: "Don't skip the middle 'r' sound: in-VY-ruhn-muhnt.",
  },
  learning: {
    ipa: "/ˈlɜːr.nɪŋ/",
    tip: "Smooth 'er' vowel: LUR-ning.",
  },
  english: {
    ipa: "/ˈɪŋ.ɡlɪʃ/",
    tip: "Starts with short 'ih' + 'ng': ING-glish.",
  },
};

const GRAMMAR_RULES: Array<{
  pattern: RegExp;
  replace: string;
  originalLabel: (match: string) => string;
  correctedLabel: string;
  reason: string;
}> = [
  {
    pattern: /\bi am agree\b/gi,
    replace: "I agree",
    originalLabel: (m) => m,
    correctedLabel: "I agree",
    reason: "'Agree' is already a verb, so you don't need 'am' before it.",
  },
  {
    pattern: /\bmore better\b/gi,
    replace: "much better",
    originalLabel: (m) => m,
    correctedLabel: "much better",
    reason: "'Better' is already comparative; use 'much better' instead of 'more better'.",
  },
  {
    pattern: /\bdiscuss about\b/gi,
    replace: "discuss",
    originalLabel: (m) => m,
    correctedLabel: "discuss",
    reason: "'Discuss' takes a direct object without 'about' (e.g., 'discuss the project').",
  },
  {
    pattern: /\binformations\b/gi,
    replace: "information",
    originalLabel: (m) => m,
    correctedLabel: "information",
    reason: "'Information' is uncountable in English and does not take a plural '-s'.",
  },
  {
    pattern: /\badvices\b/gi,
    replace: "advice",
    originalLabel: (m) => m,
    correctedLabel: "advice",
    reason: "'Advice' is uncountable; say 'some advice' or 'a piece of advice'.",
  },
  {
    pattern: /\bexplain me\b/gi,
    replace: "explain to me",
    originalLabel: (m) => m,
    correctedLabel: "explain to me",
    reason: "Use 'explain [something] to [someone]' rather than 'explain me'.",
  },
  {
    pattern: /\bsuggest me\b/gi,
    replace: "suggest to me",
    originalLabel: (m) => m,
    correctedLabel: "suggest to me",
    reason: "Say 'suggest something to me' or 'recommend something to me'.",
  },
  {
    pattern: /\bhe don't\b/gi,
    replace: "he doesn't",
    originalLabel: (m) => m,
    correctedLabel: "he doesn't",
    reason: "Third-person singular ('he/she/it') uses 'doesn't'.",
  },
  {
    pattern: /\bshe don't\b/gi,
    replace: "she doesn't",
    originalLabel: (m) => m,
    correctedLabel: "she doesn't",
    reason: "Third-person singular ('he/she/it') uses 'doesn't'.",
  },
  {
    pattern: /\bdont\b/gi,
    replace: "don't",
    originalLabel: (m) => m,
    correctedLabel: "don't",
    reason: "Contractions need an apostrophe: 'don't'.",
  },
  {
    pattern: /\bcant\b/gi,
    replace: "can't",
    originalLabel: (m) => m,
    correctedLabel: "can't",
    reason: "Contractions need an apostrophe: 'can't'.",
  },
  {
    pattern: /\bim\b/gi,
    replace: "I'm",
    originalLabel: (m) => m,
    correctedLabel: "I'm",
    reason: "Capitalize 'I' and add an apostrophe in 'I'm'.",
  },
  {
    pattern: /\bi\b/g,
    replace: "I",
    originalLabel: () => "i",
    correctedLabel: "I",
    reason: "The pronoun 'I' is always capitalized in English.",
  },
];

function runSmartDemoSpeaking(
  userText: string,
  speechConfidence: number | undefined,
  scenario: SpeakingScenario,
  turnCount: number
): SpeakingTurnResult {
  const trimmed = userText.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  let corrected = trimmed;
  const corrections: GrammarCorrection[] = [];

  for (const rule of GRAMMAR_RULES) {
    const match = corrected.match(rule.pattern);
    if (match) {
      corrections.push({
        original: rule.originalLabel(match[0]),
        corrected: rule.correctedLabel,
        reason: rule.reason,
      });
      corrected = corrected.replace(rule.pattern, rule.replace);
    }
  }

  // Capitalize first letter & ensure end punctuation
  if (corrected.length > 0 && /^[a-z]/.test(corrected)) {
    corrected = corrected[0].toUpperCase() + corrected.slice(1);
  }
  if (corrected.length > 0 && !/[.!?]$/.test(corrected)) {
    corrected += ".";
  }

  // Pronunciation notes from tricky words present in user's sentence
  const pronunciationNotes: PronunciationWordNote[] = [];
  const seenWords = new Set<string>();
  const cleanTokens = words.map((w) => w.replace(/[^a-zA-Z'-]/g, "").toLowerCase());

  for (const token of cleanTokens) {
    if (!token || seenWords.has(token)) continue;
    if (TRICKY_PRONUNCIATION_MAP[token]) {
      seenWords.add(token);
      pronunciationNotes.push({
        word: token,
        ipa: TRICKY_PRONUNCIATION_MAP[token].ipa,
        tip: TRICKY_PRONUNCIATION_MAP[token].tip,
        status:
          typeof speechConfidence === "number" && speechConfidence < 0.82
            ? "improve"
            : "watch",
      });
    }
  }

  // If fewer than 2 pronunciation notes, pick longest words for stress/clarity coaching
  if (pronunciationNotes.length < 2) {
    const longWords = cleanTokens
      .filter((t) => t.length >= 6 && !seenWords.has(t))
      .sort((a, b) => b.length - a.length);
    for (const lw of longWords.slice(0, 2 - pronunciationNotes.length)) {
      seenWords.add(lw);
      pronunciationNotes.push({
        word: lw,
        ipa: `/${lw}/`,
        tip: "Keep your vowel sounds crisp and pause slightly after multi-syllable words.",
        status: "good",
      });
    }
  }

  // Score calculation
  const uniqueRatio = wordCount > 0 ? new Set(cleanTokens).size / wordCount : 0.7;
  const grammarScore = Math.max(58, Math.min(98, 95 - corrections.length * 10));
  const fluencyScore = Math.max(
    62,
    Math.min(96, wordCount >= 12 ? 90 : wordCount >= 6 ? 84 : 74)
  );
  const vocabularyScore = Math.max(
    64,
    Math.min(
      96,
      Math.round(72 + uniqueRatio * 18 + (cleanTokens.some((w) => w.length >= 8) ? 6 : 0))
    )
  );
  const basePron =
    typeof speechConfidence === "number"
      ? Math.round(speechConfidence * 100)
      : 86;
  const pronunciationScore = Math.max(60, Math.min(98, basePron));
  const overallScore = Math.round(
    pronunciationScore * 0.3 +
      grammarScore * 0.25 +
      fluencyScore * 0.25 +
      vocabularyScore * 0.2
  );

  // Contextual conversational reply based on scenario
  const scenarioReplies: Record<string, string[]> = {
    "daily-chat": [
      "That sounds really engaging! How do you usually find time to stay consistent with it during a busy week?",
      "I love that perspective. What part of it has surprised you the most so far?",
      "That makes total sense! If you had a whole free weekend, how would you take that even further?",
    ],
    "job-interview": [
      "That's a strong architectural choice—I like how pragmatic it is. What trade-offs did you consider, and how would you scale it if needed?",
      "Clear explanation! Can you tell me about a tricky bug or UX challenge you ran into during that project and how you resolved it?",
      "Great answer. How do you usually gather feedback and iterate on your work once a feature ships?",
    ],
    "pronunciation-drill": [
      "Nice effort! Pay close attention to the highlighted word stress in the feedback panel. Ready for the next drill? Try: 'She was remarkably articulate and resilient during the spontaneous interview.'",
      "Good rhythm! Notice how linking words smoothly makes you sound much more natural. Try this one next: 'We streamlined our itinerary to visit three picturesque culinary markets.'",
      "You're getting much clearer! Let's practice 'th' and 'r' sounds: 'Through thorough practice, my pronunciation is becoming noticeably smoother.'",
    ],
    "travel-dining": [
      "Excellent choice! Our chef's special comes with fresh local herbs and roasted vegetables. Would you like anything to drink while we prepare that?",
      "Sure thing! Just head straight down this avenue for two blocks, turn left at the fountain, and you'll spot it right away. Are you exploring the neighborhood on foot today?",
      "That sounds like a wonderful plan! Don't miss the sunset viewpoint near the harbor—it's truly picturesque. How many days are you staying in town?",
    ],
    "free-talk": [
      "That's a compelling point. Do you think there are any downsides or unintended consequences people often overlook?",
      "Interesting! Can you elaborate with a real-life example that shaped your opinion on this?",
      "You expressed that very clearly. How do you see this evolving over the next five years?",
    ],
  };

  const replies = scenarioReplies[scenario.id] ?? scenarioReplies["daily-chat"];
  const reply = replies[Math.floor(turnCount / 2) % replies.length];

  // Pick 2 relevant suggested words from discovery catalog
  const catalog = discoveryCatalog as DiscoveredWord[];
  const suggested = catalog
    .slice((turnCount * 2) % (catalog.length - 2), ((turnCount * 2) % (catalog.length - 2)) + 2)
    .map((w) => ({
      word: w.word,
      phonetic: w.phonetic,
      partOfSpeech: w.partOfSpeech,
      meaning: w.meaning,
      example: w.example,
      level: w.level,
    }));

  const naturalAlternative =
    corrections.length > 0
      ? corrected
      : wordCount < 7
      ? `${corrected.replace(/\.$/, "")}, and I'd love to explore it a bit more.`
      : corrected;

  return {
    reply,
    provider: "demo",
    feedback: {
      overallScore,
      pronunciationScore,
      grammarScore,
      fluencyScore,
      vocabularyScore,
      correctedText: corrected,
      naturalAlternative,
      encouragement:
        overallScore >= 88
          ? "Clear, natural delivery—your sentence structure and flow are strong!"
          : "Great effort communicating your idea clearly! Check the quick tips below to level up even further.",
      corrections,
      pronunciationNotes: pronunciationNotes.slice(0, 4),
      suggestedWords: suggested,
    },
  };
}
