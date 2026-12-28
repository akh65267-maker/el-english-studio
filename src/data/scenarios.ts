import { SpeakingScenario } from "@/types";

export const SPEAKING_SCENARIOS: SpeakingScenario[] = [
  {
    id: "daily-chat",
    title: "Daily Conversation",
    subtitle: "Casual, natural everyday English about your routine, hobbies, and ideas.",
    level: "B1",
    badge: "Everyday",
    opener:
      "Hey! Great to see you today. What's something interesting you worked on or enjoyed recently?",
    systemGoal:
      "Have a warm, natural daily conversation in English, keeping responses concise (2-3 sentences) and ending with an engaging follow-up question.",
    samplePrompts: [
      "I am working on a new web app for learning English and I want to practice speaking more.",
      "Yesterday I went to a quiet coffee shop and read a book for two hours.",
      "I usually unwind in the evening by going for a walk and listening to podcasts.",
    ],
  },
  {
    id: "job-interview",
    title: "Tech Job Interview",
    subtitle: "Practice explaining your projects, architecture choices, and strengths clearly.",
    level: "B2",
    badge: "Career",
    opener:
      "Thanks for joining today! To kick things off, could you walk me through a recent project you're proud of and the key decisions you made?",
    systemGoal:
      "Act as a friendly senior engineering interviewer. Ask realistic follow-up questions about projects, trade-offs, teamwork, and problem-solving.",
    samplePrompts: [
      "I built an English learning app with Next.js without any backend, storing everything in local JSON files.",
      "The biggest challenge was designing a clean pronunciation feedback UI that feels instant and motivating.",
      "I chose a pragmatic architecture so users can export their data and try every feature immediately.",
    ],
  },
  {
    id: "pronunciation-drill",
    title: "Pronunciation & Clarity Drill",
    subtitle: "Focus on tricky English sounds, word stress, linking, and smooth rhythm.",
    level: "B2",
    badge: "Pronunciation",
    opener:
      "Welcome to Pronunciation Lab! Try saying this sentence aloud: 'I'm definitely comfortable discussing the architecture schedule with my colleagues on Wednesday.' Or say any sentence you find tricky!",
    systemGoal:
      "Act as an encouraging English pronunciation coach. Give specific IPA and syllable stress guidance, then offer a fresh tongue-twister or realistic practice sentence.",
    samplePrompts: [
      "I'm definitely comfortable discussing the architecture schedule with my colleagues on Wednesday.",
      "Through thorough thought, she developed a particularly articulate presentation.",
      "Usually I try to focus on pronunciation and natural rhythm when speaking English.",
    ],
  },
  {
    id: "travel-dining",
    title: "Travel & Dining",
    subtitle: "Order food, ask for local recommendations, and handle travel situations smoothly.",
    level: "B1",
    badge: "Travel",
    opener:
      "Welcome in! Table for one today? We have a few local specials on the menu—are you in the mood for something light or something hearty?",
    systemGoal:
      "Roleplay a friendly local cafe host or travel guide. Keep exchanges realistic, lively, and helpful for practical travel English.",
    samplePrompts: [
      "Hi! Could you recommend your most popular local dish? I'd also love an iced coffee.",
      "Excuse me, what's the fastest way to get to the central museum from here?",
      "We're planning a spontaneous itinerary for the weekend and want to see picturesque spots.",
    ],
  },
  {
    id: "free-talk",
    title: "Open Topic & Debate",
    subtitle: "Express nuanced opinions on technology, learning, books, or any topic you pick.",
    level: "C1",
    badge: "Fluency",
    opener:
      "The floor is yours! What topic would you like to discuss today—AI in education, remote work, favorite movies, or something completely different?",
    systemGoal:
      "Engage in an intellectually stimulating, articulate conversation at an upper-intermediate/advanced level. Gently encourage richer vocabulary and nuanced phrasing.",
    samplePrompts: [
      "I think AI tools make language learning much more accessible, especially for speaking practice.",
      "In my opinion, consistency beats intensity when you're trying to master a new skill.",
      "Remote work has clear benefits, although building spontaneous team culture can be tricky.",
    ],
  },
];
