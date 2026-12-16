// Parsing helpers for Hinglish, Marathi and English replies.
import type { Lang } from "../types";

const DEV_DIGITS = "०१२३४५६७८९";

export function normaliseDigits(s: string) {
  return s.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d)));
}

const NUMBER_WORDS: Record<string, number> = {
  // Hindi / Hinglish
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chah: 6, saat: 7, aath: 8, nau: 9, das: 10,
  gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, bees: 20, pachees: 25, tees: 30, chalis: 40, chaalis: 40,
  pachas: 50, pachaas: 50, sattar: 70, assi: 80, nabbe: 90, sau: 100,
  // Marathi (romanised)
  don: 2, paach: 5, saha: 6, daha: 10, chaudaa: 14, vees: 20, chalees: 40, pannas: 50, shambhar: 100,
  // English
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  fourteen: 14, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
  // Devanagari
  एक: 1, दो: 2, दोन: 2, तीन: 3, चार: 4, पांच: 5, पाच: 5, छह: 6, सहा: 6, दस: 10, दहा: 10, चौदह: 14, चौदा: 14, बीस: 20, वीस: 20,
  तीस: 30, चालीस: 40, पचास: 50, पन्नास: 50, सौ: 100, शंभर: 100,
};

/** All numbers in a message, in order, including number words. */
export function extractNumbers(raw: string): number[] {
  const s = normaliseDigits(raw).replace(/(\d),(\d{3})/g, "$1$2");
  const out: { i: number; v: number }[] = [];
  for (const m of s.matchAll(/\d+(\.\d+)?/g)) out.push({ i: m.index ?? 0, v: parseFloat(m[0]) });
  const tokens = s.toLowerCase().split(/[^a-zऀ-ॿ]+/);
  let pos = 0;
  const lower = s.toLowerCase();
  for (const t of tokens) {
    if (!t) continue;
    const idx = lower.indexOf(t, pos);
    pos = idx + t.length;
    if (t in NUMBER_WORDS) out.push({ i: idx, v: NUMBER_WORDS[t] });
  }
  return out.sort((a, b) => a.i - b.i).map((x) => x.v);
}

export function firstNumber(raw: string) {
  return extractNumbers(raw)[0];
}

const HINGLISH_MARKERS =
  /\b(hai|hain|hoon|hu|nahi|nahin|mein|main|kya|aur|ka|ki|ke|se|toh|bhi|haan|ji|kitna|kaise|bechti|banati|saal|pata|chahiye|mujhe|kuch|achaar|achar|yeh|woh|abhi|accha|acha|theek|bilkul|tum|ho|aap|mera|meri|karo|batao|bataiye|kaun|kitne|sakti|bechna|aam|tel|namak|dukaan|dukan|mirchi|haldi|saamaan|kharcha)\b/i;
const MARATHI_TOKENS = new Set(
  "आहे आहेत मी आम्ही करते करतो नाही काय आणि माझे माझा माझी माझं मला तुम्ही लोणचे लोणचं वर्षे विकते बनवते हो पण कसे कसं किती होय दुकानं बरण्या बरणी साधारण माहित नंतर आंबा आंब्याचं लिंबाचं विकायचं आहोत".split(" "),
);
const HINDI_TOKENS = new Set(
  "है हैं हूँ हूं नहीं क्या और मैं मुझे का की के से भी में बनाती बेचती साल अचार आम नींबू कितना कैसे हम".split(" "),
);
const MARATHI_ROMAN = /\b(aahe|ahe|mi|mala|karte|nahi aahe|kay|ani|aani|majha|maza|mazi|tumhi|lonche|varsha|vikte|banavte|hoy|kiti|kasa|kase)\b/i;

/** Best-guess language of a message, or undefined if it is too short to tell. */
export function detectLang(text: string): Lang | undefined {
  const t = text.trim();
  if (!t || /^[\d\s₹.,/-]+$/.test(t)) return undefined;
  if (/[ऀ-ॿ]/.test(t)) {
    const tokens = t.split(/[\s,.!?।"'()]+/).filter(Boolean);
    const mr = tokens.filter((w) => MARATHI_TOKENS.has(w) || /(मध्ये|चं|ायचं)$/.test(w)).length;
    const hi = tokens.filter((w) => HINDI_TOKENS.has(w)).length;
    if (mr > hi) return "mr";
    if (hi > mr) return "hi";
    return undefined;
  }
  if (MARATHI_ROMAN.test(t) && !/\b(hai|hoon|mein)\b/i.test(t)) return "mr";
  const hinglishHits = (t.match(new RegExp(HINGLISH_MARKERS.source, "gi")) ?? []).length;
  const englishHits = (t.match(/\b(the|is|are|my|and|i|we|it|of|to|in|do|can|how|what|you|your|sell|make)\b/gi) ?? []).length;
  if (hinglishHits >= 1 && (englishHits === 0 || hinglishHits > englishHits)) return "hi";
  const words = t.split(/\s+/).length;
  if (words >= 3 && englishHits >= 1 && /^[\x00-\x7F₹]+$/.test(t)) return "en";
  return undefined;
}

export const YES = /\b(haan|han|ha|yes|yeah|yep|ji haan|bilkul|hoy|ho|sure|of course|zaroor|kar sakti|bhej sakti|bhejti)\b|हाँ|हां|होय|हो\b|बिल्कुल/i;
export const NO = /\b(nahi|nahin|no|nope|na|nai|nahi pata kaise|mahit nahi|naahi)\b|नहीं|नाही|ना\b/i;
export const SKIP = /\b(skip|chhodo|chhodiye|chodo|baad mein|later|next|aage|pass)\b|छोड़|नंतर|बाद में/i;
export const UNKNOWN = /\b(pata nahi|pata nahin|nahi pata|don'?t know|not sure|no idea|mahit nahi|maahit nahi|andaaz nahi)\b|पता नहीं|माहित नाही|नहीं पता/i;

export const CITIES: Record<string, string> = {
  nashik: "Maharashtra", pune: "Maharashtra", mumbai: "Maharashtra", nagpur: "Maharashtra", aurangabad: "Maharashtra",
  "chhatrapati sambhajinagar": "Maharashtra", kolhapur: "Maharashtra", satara: "Maharashtra", sangli: "Maharashtra",
  solapur: "Maharashtra", thane: "Maharashtra", jalgaon: "Maharashtra", ahmednagar: "Maharashtra", latur: "Maharashtra",
  indore: "Madhya Pradesh", bhopal: "Madhya Pradesh", jaipur: "Rajasthan", jodhpur: "Rajasthan", udaipur: "Rajasthan",
  lucknow: "Uttar Pradesh", kanpur: "Uttar Pradesh", varanasi: "Uttar Pradesh", agra: "Uttar Pradesh", delhi: "Delhi",
  patna: "Bihar", ranchi: "Jharkhand", ahmedabad: "Gujarat", surat: "Gujarat", vadodara: "Gujarat", rajkot: "Gujarat",
  bengaluru: "Karnataka", bangalore: "Karnataka", mysuru: "Karnataka", hyderabad: "Telangana", chennai: "Tamil Nadu",
  kolkata: "West Bengal", amritsar: "Punjab", ludhiana: "Punjab", mohali: "Punjab", chandigarh: "Chandigarh",
  dehradun: "Uttarakhand", raipur: "Chhattisgarh", bhubaneswar: "Odisha", guwahati: "Assam", kochi: "Kerala",
};
const DEV_CITIES: Record<string, string> = { नाशिक: "Nashik", पुणे: "Pune", मुंबई: "Mumbai", नागपूर: "Nagpur", नागपुर: "Nagpur", इंदौर: "Indore", जयपुर: "Jaipur", लखनऊ: "Lucknow", दिल्ली: "Delhi", कोल्हापूर: "Kolhapur" };

export function findCity(text: string): { city: string; state: string } | undefined {
  const t = text.toLowerCase();
  for (const [dev, en] of Object.entries(DEV_CITIES)) if (text.includes(dev)) return { city: en, state: CITIES[en.toLowerCase()] };
  for (const c of Object.keys(CITIES)) {
    if (new RegExp(`\\b${c}\\b`).test(t)) {
      const city = c.replace(/\b\w/g, (x) => x.toUpperCase());
      return { city: city === "Bangalore" ? "Bengaluru" : city, state: CITIES[c] };
    }
  }
  return undefined;
}

export function capitalise(s: string) {
  return s.replace(/(^|\s)([a-z])/g, (_, a, b) => a + b.toUpperCase());
}

/** Strip filler like "mera naam … hai", "my business is called …". */
export function cleanFreeText(s: string) {
  return s
    .replace(/^(mera|meri|my|maza|majha|maze|हमारा|मेरा|माझे|माझा)\s+/i, "")
    .replace(/^(naam|name|business ka naam|business name|business|brand)\s*(is|hai|hain|aahe|:)?\s*/i, "")
    .replace(/^(it'?s|it is|called|i am|i'm|main|mi|मी|मैं)\s+/i, "")
    .replace(/\s+(hai|hain|aahe|आहे|है|hoon|hu)\.?$/i, "")
    .replace(/[.!।]+$/, "")
    .trim();
}
