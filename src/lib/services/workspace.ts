import type { ActivityEvent, ChatMessage, Lang, Workspace } from "../types";
import { nowISO, uid } from "../utils";
import { startConversation } from "../ai/engine";
import { recommendationSummary, recommendGrowthPaths } from "./growth";
import { emptyDeliverables } from "./deliverables";
import { createDemoProfile, createEmptyProfile } from "./profile";
import { seedSaathiTasks } from "./saathi";

export function event(text: string, kind: ActivityEvent["kind"]): ActivityEvent {
  return { id: uid("ev"), at: nowISO(), text, kind };
}

export function createWorkspace(lang: Lang): Workspace {
  const profile = createEmptyProfile();
  const start = startConversation(profile, lang);
  const t = Date.now();
  const messages: ChatMessage[] = start.replies.map((r, i) => ({
    id: uid("m"),
    role: "mohar",
    text: r.text,
    at: new Date(t + i * 1000).toISOString(),
    source: "engine",
  }));
  return {
    profile,
    chat: { messages, lang, pendingSlot: start.pendingSlot, skipped: [], onboardingComplete: false },
    growth: { explored: [] },
    deliverables: emptyDeliverables(),
    saathiTasks: [],
    premium: { active: false },
    nextStepsDone: [],
    agentLog: [],
    activity: [event("Started a conversation with Mohar", "chat")],
  };
}

/** Sunita's onboarding conversation, as in the pitch deck (illustrative). */
const DEMO_SCRIPT: [ChatMessage["role"], string, ChatMessage["voice"]?][] = [
  ["mohar", "Namaste Sunita ji! Main Mohar hoon, ek AI assistant. Insaan nahi hoon, par aapki bhasha mein aaram se baat karungi."],
  ["mohar", "Bataiye, aap kya banati hain?"],
  ["user", "Aam aur nimbu ka achaar. Mirchi ka bhi."],
  ["mohar", "Wah! Aam Achaar, Nimbu Achaar aur Mirchi Achaar — sunke hi munh mein paani aa gaya. Kitne saalon se bana rahi hain?"],
  ["user", "14 saal se."],
  ["mohar", "14 saal! Itna anubhav bahut keemti hai. Ek din mein lagbhag kitne jar bana leti hain?"],
  ["user", "30 ke aas paas, season mein.", { seconds: 4, simulated: true }],
  ["mohar", "Bahut badhiya! Abhi aap apna achaar kahan bechti hain?"],
  ["user", "WhatsApp groups aur aas-paas. 6 group hain."],
  ["mohar", "Agar Pune ya Mumbai se order aaye toh bhej paati hain?"],
  ["user", "Nahi, mujhe nahi pata kaise bhejna hai.", { seconds: 5, simulated: true }],
  ["mohar", "Koi baat nahi Sunita ji. Hum milkar karenge. Pehle aapke business ko samajhte hain. Aapke business ka koi naam hai?"],
  ["user", "Sunita's Kitchen. Nashik mein."],
  ["mohar", "\"Sunita's Kitchen\" — sundar naam hai! Aam Achaar ka ek jar kitne gram ka hota hai, aur kitne mein bechti hain?"],
  ["user", "500 gram, ₹220 mein."],
  ["mohar", "Ab kharcha samajhte hain. Ek jar Aam Achaar banane mein saamaan ka kitna kharcha aata hai?"],
  ["user", "Aam 62, tel 38, masala aur namak 21. Jar aur label 28. Gas aur mehnat 35 samjho."],
  ["mohar", "Toh ek jar ka asli kharcha ₹184 hai. Aap ₹220 mein bechti hain, yaani har jar par sirf ₹36 bachte hain."],
  ["mohar", "Aas-paas ki kitni kirana dukaan waalon ko aap jaanti hain?"],
  ["user", "3 dukaan waale jaante hain."],
  ["mohar", "Yeh toh bahut kaam ki baat hai! Aakhri sawaal: aap apna achaar kahan tak pahunchana chahti hain?"],
  ["user", "Pune aur Mumbai mein bechna hai."],
  ["mohar", "Shukriya Sunita ji! Ab mujhe aapka business achhe se samajh aa gaya."],
  ["mohar", "Maine aapke liye bechne ke 5 raaste taiyaar kiye hain. Har raaste ke fayde aur mushkilein saath mein hain. Aap chuniye, kahan se shuru karna hai."],
];

export function createDemoWorkspace(): Workspace {
  const profile = createDemoProfile();
  const base = Date.now() - 1000 * 60 * 18;
  const messages: ChatMessage[] = DEMO_SCRIPT.map(([role, text, voice], i) => ({
    id: uid("m"),
    role,
    text,
    voice,
    at: new Date(base + i * 40_000).toISOString(),
    source: "engine",
  }));
  messages.push({
    id: uid("m"),
    role: "mohar",
    text: recommendationSummary(profile, recommendGrowthPaths(profile), "hi"),
    at: new Date(base + DEMO_SCRIPT.length * 40_000).toISOString(),
    attachment: { kind: "growth-ready" },
    source: "engine",
  });
  return {
    profile,
    chat: { messages, lang: "hi", skipped: [], onboardingComplete: true },
    growth: { explored: [] },
    deliverables: emptyDeliverables(),
    saathiTasks: seedSaathiTasks(profile),
    premium: { active: false },
    nextStepsDone: [],
    agentLog: [],
    activity: [
      event("Loaded Sunita's illustrative demo profile", "system"),
      event("Onboarding conversation completed — 14 facts in business memory", "chat"),
      event("Ranked 5 growth paths for Sunita's Kitchen", "growth"),
    ],
  };
}
