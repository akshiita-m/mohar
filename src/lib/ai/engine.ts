// ─────────────────────────────────────────────────────────────
// THINK layer — Mohar's deterministic conversation engine.
//
// A slot-filling state machine with contextual replies:
//  • every message is scanned for ANY missing fact, not just the one asked
//  • a slot that is already known is never asked again
//  • optional questions can be skipped; "I don't know" is handled
//  • the reply language follows the maker (Hinglish / English / Marathi)
//  • side questions (FSSAI? are you human? can I sell X?) are answered,
//    then the pending question is re-asked
// When an LLM is configured, unknown free-form questions are routed to it
// (see /api/chat). Without one, this engine runs the whole conversation.
// ─────────────────────────────────────────────────────────────

import { knowledgeFor, PRODUCT_KB, tidyProductName } from "../knowledge";
import { calculatePricing, defaultPricingInputs } from "../services/pricing";
import { primaryProduct } from "../services/profile";
import { recommendationSummary, recommendGrowthPaths } from "../services/growth";
import type { BusinessProfile, ChatAttachment, ChatState, GrowthPathId, Lang, PricingInputs, Product, SlotKey } from "../types";
import { inr, uid } from "../utils";
import { COPY, Ctx } from "./copy";
import {
  capitalise,
  cleanFreeText,
  detectLang,
  extractNumbers,
  findCity,
  NO,
  SKIP,
  UNKNOWN,
  YES,
} from "./lexicon";

export const SLOT_ORDER: SlotKey[] = [
  "makerName",
  "products",
  "yearsExperience",
  "dailyProduction",
  "salesChannels",
  "canShipOutside",
  "businessName",
  "location",
  "packSizeGrams",
  "sellingPrice",
  "ingredients",
  "ingredientCost",
  "packagingCost",
  "labourCost",
  "kiranaContacts",
  "growthGoal",
];

export const OPTIONAL_SLOTS: SlotKey[] = [
  "yearsExperience",
  "canShipOutside",
  "businessName",
  "ingredients",
  "labourCost",
  "kiranaContacts",
  "growthGoal",
];

export interface EngineReply {
  text: string;
  attachment?: ChatAttachment;
}

export interface EngineInput {
  profile: BusinessProfile;
  chat: ChatState;
  text: string;
  selectedPath?: GrowthPathId;
  approvedCount?: number;
  pricing?: PricingInputs;
}

export interface EngineOutput {
  profile: BusinessProfile;
  chat: Omit<ChatState, "messages">;
  replies: EngineReply[];
  /** True when the engine had no confident answer — an LLM may answer instead. */
  needsLLM: boolean;
  events: string[];
}

// ── helpers ──────────────────────────────────────────────────

const isFilled = (slot: SlotKey, p: BusinessProfile): boolean => {
  switch (slot) {
    case "makerName": return !!p.makerName;
    case "products": return p.products.length > 0;
    case "yearsExperience": return p.yearsExperience !== undefined;
    case "dailyProduction": return p.dailyProduction !== undefined;
    case "salesChannels": return p.salesChannels.length > 0;
    case "canShipOutside": return p.canShipOutside !== undefined;
    case "businessName": return !!p.businessName;
    case "location": return !!p.location;
    case "packSizeGrams": return p.packSizeGrams !== undefined;
    case "sellingPrice": return p.sellingPrice !== undefined;
    case "ingredients": return !!primaryProduct(p)?.ingredients?.length;
    case "ingredientCost": return !!p.costs && p.costs.ingredients.length > 0;
    case "packagingCost": return !!p.costs && p.costs.packaging > 0;
    case "labourCost": return !!p.costs && p.costs.labourOverhead > 0;
    case "kiranaContacts": return p.kiranaContacts !== undefined;
    case "growthGoal": return !!p.growthGoal;
  }
};

export function nextSlot(p: BusinessProfile, skipped: SlotKey[]): SlotKey | undefined {
  return SLOT_ORDER.find((s) => !isFilled(s, p) && !skipped.includes(s));
}

function ctxFor(p: BusinessProfile, lang: Lang): Ctx {
  const join = lang === "en" ? " and " : lang === "mr" ? " आणि " : " aur ";
  return {
    n: p.makerName ? `${p.makerName} ji` : "",
    product: primaryProduct(p)?.name ?? (lang === "en" ? "your product" : lang === "mr" ? "तुमचं उत्पादन" : "aapka product"),
    products: p.products.map((x) => x.name).join(join),
    city: p.location ?? "",
    ...unitFor(p, lang),
  };
}

function unitFor(p: BusinessProfile, lang: Lang) {
  const name = primaryProduct(p)?.name ?? "";
  const isJar = !name || /achaar|achar|pickle|chutney|अचार|लोणचे/i.test(name);
  if (lang === "mr") return isJar ? { u: "बरणी", us: "बरण्या" } : { u: "पाकीट", us: "पाकिटं" };
  if (lang === "en") return isJar ? { u: "jar", us: "jars" } : { u: "pack", us: "packs" };
  return isJar ? { u: "jar", us: "jar" } : { u: "packet", us: "packet" };
}

/** Pick the meaningful number: ignore a stray "ek/one" when other numbers exist. */
function pickNumber(text: string): number | undefined {
  const nums = extractNumbers(text);
  if (!nums.length) return undefined;
  const meaningful = nums.filter((n) => n !== 1);
  return meaningful.length ? Math.max(...meaningful) : nums[0];
}

function productsFrom(text: string): Product[] {
  const found: Product[] = [];
  for (const kb of PRODUCT_KB) {
    if (kb.match.test(text)) {
      const isPickle = /achaar|achar|pickle|अचार|लोणच|lonch/i.test(text) || /Pickle/.test(kb.english);
      const name = isPickle && /Pickle/.test(kb.english) ? tidyProductName(kb.hindi + " achaar") : kb.hindi;
      const idx = text.search(kb.match);
      if (!found.some((f) => f.name === name)) found.push({ id: uid("p"), name, idx } as Product & { idx: number });
    }
  }
  return (found as (Product & { idx: number })[]).sort((a, b) => a.idx - b.idx).map(({ idx: _i, ...rest }) => rest);
}

const CHANNELS: [RegExp, string][] = [
  [/whats\s?app|व्हॉट्सअ?ॅप|व्हाट्सएप/i, "WhatsApp groups"],
  [/padosi|neighbou?r|aas[- ]?paas|local|mohalla|शेजारी|पड़ोस|आसपास|जवळ/i, "Local customers"],
  [/mela|fair|exhibition|jatra|जत्रा|मेला|प्रदर्शन/i, "Fairs and exhibitions"],
  [/dukaan|dukan|shop|store|kirana|दुकान|किराणा/i, "Local shops"],
  [/instagram|facebook|insta/i, "Social media"],
  [/online|amazon|flipkart|meesho/i, "Online marketplace"],
];

function channelsFrom(text: string): string[] {
  return CHANNELS.filter(([re]) => re.test(text)).map(([, label]) => label);
}

function costLinesFrom(text: string, p: BusinessProfile): { id: string; label: string; amount: number }[] {
  const kb = knowledgeFor(primaryProduct(p)?.name);
  const main = kb?.suggestedIngredients[0] ?? "Main ingredient";
  const oil = kb?.suggestedIngredients.find((x) => /oil/i.test(x)) ?? "Oil";
  const map: [RegExp, string][] = [
    [/aam|mango|kairi|keri|आंबा|आम|कैरी|nimbu|lemon|lime|limbu|लिंबू|नींबू|mirchi|chilli|मिरची|मिर्च|dal|daal|flour|atta|आटा|पीठ/i, main],
    [/tel|oil|तेल/i, oil],
    [/masala|spice|namak|salt|मसाला|मीठ|नमक|मसाले/i, "Spices and salt"],
    [/sugar|cheeni|gud|jaggery|साखर|गूळ|चीनी/i, "Sugar / jaggery"],
  ];
  const segments = text.split(/,|;|\n|\baur\b|\band\b|\bani\b|\baani\b|आणि|और|\+/i).map((s) => s.trim()).filter(Boolean);
  const lines: { id: string; label: string; amount: number }[] = [];
  for (const seg of segments) {
    const nums = extractNumbers(seg);
    if (!nums.length) continue;
    const amount = nums[nums.length - 1];
    const hit = map.find(([re]) => re.test(seg));
    let label = hit?.[1];
    if (!label) {
      const t = seg.replace(/₹|rs\.?|rupaye|rupees|रुपये|\d+(\.\d+)?/gi, "").trim();
      label = t ? capitalise(t) : "Ingredients";
    }
    const existing = lines.find((l) => l.label === label);
    if (existing) existing.amount += amount;
    else lines.push({ id: uid("c"), label, amount });
  }
  if (!lines.length) {
    const n = pickNumber(text);
    if (n !== undefined) lines.push({ id: uid("c"), label: "Ingredients", amount: n });
  }
  return lines;
}

function packSizeFrom(text: string): number | undefined {
  const t = text.toLowerCase();
  if (/aadha kilo|adha kilo|half (a )?k(g|ilo)|अर्धा किलो|आधा किलो/.test(t)) return 500;
  if (/paav|pav kilo|quarter k|पाव किलो/.test(t)) return 250;
  const kg = t.match(/(\d+(\.\d+)?)\s*(kg|kilo|किलो)/);
  if (kg) return Math.round(parseFloat(kg[1]) * 1000);
  const g = t.match(/(\d+)\s*(g\b|gm|gms|gram|grams|ग्रॅम|ग्राम)/);
  if (g) return parseInt(g[1], 10);
  return undefined;
}

function ensureCosts(p: BusinessProfile) {
  return p.costs ?? { ingredients: [], packaging: 0, labourOverhead: 0 };
}

// ── slot fillers ─────────────────────────────────────────────

type Fill = { patch: Partial<BusinessProfile>; ack?: string } | null;

function fillPending(slot: SlotKey, text: string, p: BusinessProfile, lang: Lang): Fill {
  const C = COPY[lang];
  const num = pickNumber(text);
  switch (slot) {
    case "makerName": {
      if (RE.greeting.test(text) && text.trim().split(/\s+/).length <= 2) return null;
      const m = text.match(/(?:naam|name is|i am|i'm|main|मी|मेरा नाम|माझं नाव|माझे नाव)\s+([^\s,.!]+)/i);
      const raw = (m?.[1] ?? cleanFreeText(text).split(/\s+/)[0] ?? "").replace(/[^\p{L}\p{M}'-]/gu, "");
      if (!raw || raw.length > 30) return null;
      const makerName = capitalise(raw);
      return { patch: { makerName }, ack: C.ack.name({ ...ctxFor({ ...p, makerName }, lang) }) };
    }
    case "products": {
      let prods = productsFrom(text);
      if (!prods.length) {
        const name = cleanFreeText(text).replace(/\b(banati hoon|banati hu|banate hain|make|bana(ti)?|बनाती हूं|बनवते)\b/gi, "").trim();
        if (!name || name.length > 60) return null;
        prods = [{ id: uid("p"), name: capitalise(name) }];
      }
      const patch: Partial<BusinessProfile> = { products: prods, primaryProductId: prods[0].id };
      return { patch, ack: C.ack.products(ctxFor({ ...p, ...patch }, lang)) };
    }
    case "yearsExperience": {
      if (num === undefined) return null;
      return { patch: { yearsExperience: num }, ack: num >= 10 ? C.ack.yearsBig(num) : C.ack.years(num) };
    }
    case "dailyProduction": {
      if (num === undefined) return null;
      return { patch: { dailyProduction: num }, ack: C.ack.daily(num, ctxFor(p, lang)) };
    }
    case "salesChannels": {
      let ch = channelsFrom(text);
      if (!ch.length) ch = [capitalise(cleanFreeText(text)).slice(0, 40)];
      const groups = text.match(/(\d+)\s*(whats\s?app)?\s*(group|ग्रुप|ग्रूप)/i);
      return { patch: { salesChannels: ch, ...(groups ? { whatsappGroups: parseInt(groups[1], 10) } : {}) }, ack: C.ack.sales(ctxFor(p, lang)) };
    }
    case "canShipOutside": {
      if (NO.test(text)) return { patch: { canShipOutside: false }, ack: C.ack.shipNo(ctxFor(p, lang)) };
      if (YES.test(text)) return { patch: { canShipOutside: true }, ack: C.ack.shipYes(ctxFor(p, lang)) };
      return null;
    }
    case "businessName": {
      if (/koi naam nahi|no name|naam nahi|अजून नाव नाही|नाम नहीं|not yet/i.test(text)) {
        const businessName = `${p.makerName ?? "Ghar"}'s Kitchen`;
        return { patch: { businessName }, ack: C.ack.business(businessName) };
      }
      const businessName = capitalise(cleanFreeText(text)).slice(0, 50);
      if (!businessName) return null;
      return { patch: { businessName }, ack: C.ack.business(businessName) };
    }
    case "location": {
      const c = findCity(text);
      if (c) return { patch: { location: c.city, state: c.state }, ack: C.ack.city(c.city) };
      const location = capitalise(cleanFreeText(text).replace(/\b(se hoon|se hu|from|mein rehti hoon)\b/gi, "").trim()).slice(0, 40);
      if (!location) return null;
      return { patch: { location }, ack: C.ack.city(location) };
    }
    case "packSizeGrams": {
      const g = packSizeFrom(text) ?? (num && num >= 50 ? num : num && num <= 5 ? num * 1000 : undefined);
      if (!g) return null;
      const label = g >= 1000 ? `${g / 1000} kg` : `${g} g`;
      return { patch: { packSizeGrams: g }, ack: C.ack.pack(label) };
    }
    case "sellingPrice": {
      if (num === undefined) return null;
      return { patch: { sellingPrice: num }, ack: C.ack.price(inr(num)) };
    }
    case "ingredients": {
      const list = text
        .split(/,|\baur\b|\band\b|आणि|और|\n/i)
        .map((s) => capitalise(s.trim().replace(/[.।]$/, "")))
        .filter((s) => s && s.length < 40);
      if (!list.length) return null;
      const prod = primaryProduct(p);
      if (!prod) return null;
      const products = p.products.map((x) => (x.id === prod.id ? { ...x, ingredients: list } : x));
      return { patch: { products }, ack: C.ack.ingredients(ctxFor(p, lang)) };
    }
    case "ingredientCost": {
      const lines = costLinesFrom(text, p);
      if (!lines.length) return null;
      const total = lines.reduce((s, l) => s + l.amount, 0);
      return { patch: { costs: { ...ensureCosts(p), ingredients: lines } }, ack: C.ack.costs(inr(total)) };
    }
    case "packagingCost": {
      if (num === undefined) return null;
      return { patch: { costs: { ...ensureCosts(p), packaging: num } }, ack: C.ack.packaging(ctxFor(p, lang)) };
    }
    case "labourCost": {
      if (num === undefined) return null;
      return { patch: { costs: { ...ensureCosts(p), labourOverhead: num } } };
    }
    case "kiranaContacts": {
      if (/koi nahi|none|ek bhi nahi|एकही नाही|कोई नहीं|zero/i.test(text)) return { patch: { kiranaContacts: 0 }, ack: C.ack.kirana(0) };
      if (num === undefined) return null;
      return { patch: { kiranaContacts: num }, ack: C.ack.kirana(num) };
    }
    case "growthGoal": {
      const goal = cleanFreeText(text).slice(0, 80);
      if (!goal) return null;
      return { patch: { growthGoal: goal.charAt(0).toUpperCase() + goal.slice(1) }, ack: C.ack.goal(ctxFor(p, lang)) };
    }
  }
}

/** Facts the maker volunteered for slots we haven't asked yet. Only unambiguous patterns. */
function opportunistic(text: string, p: BusinessProfile, except?: SlotKey): Partial<BusinessProfile> {
  const patch: Partial<BusinessProfile> = {};
  const t = text.toLowerCase();
  if (except !== "products" && !p.products.length) {
    const prods = productsFrom(text);
    if (prods.length) Object.assign(patch, { products: prods, primaryProductId: prods[0].id });
  }
  if (except !== "yearsExperience" && p.yearsExperience === undefined) {
    const m = t.match(/(\d+)\s*(saal|sal|years?|yrs|varsh|वर्षे|वर्ष|साल)/);
    if (m) patch.yearsExperience = parseInt(m[1], 10);
  }
  if (except !== "dailyProduction" && p.dailyProduction === undefined) {
    const m = t.match(/(\d+)\s*(jar|jars|bottle|barni|बरण्या|बरणी|जार)[^.]*?(din|day|roz|daily|दिवस|दिन|रोज)/);
    if (m) patch.dailyProduction = parseInt(m[1], 10);
  }
  if (except !== "packSizeGrams" && p.packSizeGrams === undefined) {
    const g = packSizeFrom(text);
    if (g) patch.packSizeGrams = g;
  }
  if (except !== "location" && !p.location && /(se hoon|se hu|from|rehti|रहती|राहते|मध्ये आहे|में रहती)/i.test(text)) {
    const c = findCity(text);
    if (c) Object.assign(patch, { location: c.city, state: c.state });
  }
  if (except !== "salesChannels" && !p.salesChannels.length && /(bechti|sell|विकते|बेचती)/i.test(text)) {
    const ch = channelsFrom(text);
    if (ch.length) patch.salesChannels = ch;
  }
  if (except !== "kiranaContacts" && p.kiranaContacts === undefined) {
    const m = t.match(/(\d+)\s*(kirana|dukaan|dukan|shop|दुकान|किराणा)/);
    if (m) patch.kiranaContacts = parseInt(m[1], 10);
  }
  const groups = t.match(/(\d+)\s*(whats\s?app)?\s*(group|ग्रुप)/);
  if (groups && p.whatsappGroups === undefined) patch.whatsappGroups = parseInt(groups[1], 10);
  return patch;
}

// ── intents ──────────────────────────────────────────────────

const RE = {
  question: /\?|\b(kya|kaise|kyun|kyon|kab|kitna|how|what|why|when|can i|should i|sakti hoon\?|kaun|kahan)\b|काय|कसे|कसं|क्या|कैसे|किती|कौन/i,
  ai: /(insaan|insan|human|robot|are you (a )?(real|person|human|bot)|ai ho|tum kaun|who are you|माणूस|इंसान|कौन हो|कोण आहेस)/i,
  sellQ: /(bech|sell|विक|बेच)/i,
  price: /(munafa|munaafa|profit|fayda|faayda|bachta|bachat|margin|nafa|naffa|नफा|मुनाफा|फायदा|kitna kama)/i,
  priceUpdate: /(price|daam|keemat|kimat|किंमत|कीमत|bechti hoon|sell (it )?(at|for))/i,
  fssai: /(fssai|registration|licen[cs]e|लायसन्स|नोंदणी|रजिस्ट्रेशन)/i,
  label: /(label|लेबल)/i,
  docs: /(document|kaagaz|kagaz|paperwork|status|कागद|दस्तावेज|kahan tak|कुठपर्यंत)/i,
  recommend: /(kahan se shuru|where (should i )?start|kaunsa raasta|kaun sa raasta|which path|which channel|recommend|suggest|कुठून|कौन सा रास्ता)/i,
  saathi: /(saathi|sathi|student|photo|फोटो|साथी)/i,
  premium: /(premium|₹?199|follow[- ]?up call|mentor)/i,
  thanks: /(thank|thanks|shukriya|dhanyavaad|dhanyawad|धन्यवाद|शुक्रिया|abhar|आभार)/i,
  greeting: /^(hi|hello|hey|namaste|namaskar|नमस्ते|नमस्कार|हॅलो)\b/i,
};

const PATH_RE: [RegExp, GrowthPathId][] = [
  [/(kirana|किराणा|किराना|shelf|shelves|dukaan)/i, "kirana"],
  [/(amazon|saheli|flipkart|marketplace|ऑनलाइन|online)/i, "amazon"],
  [/(blinkit|zepto|instamart|quick)/i, "quick"],
  [/(ondc)/i, "ondc"],
  [/(festive|festival|gift|hamper|diwali|दिवाळी|दिवाली|सण|tyohar)/i, "festive"],
];

function pathMentioned(text: string): GrowthPathId | undefined {
  return PATH_RE.find(([re]) => re.test(text))?.[1];
}

const KNOWN_PRODUCT: Record<Lang, (p: string) => string> = {
  hi: (p) => `Haan, bilkul! ${p} aapki list mein pehle se hai. Ek baar pehla product online chal pade, toh ${p} jodna bahut aasaan hoga — wahi label aur listing format kaam aayega.`,
  en: (p) => `Yes, absolutely! ${p} is already on your list. Once your first product is selling, adding ${p} is easy — the same label and listing format works.`,
  mr: (p) => `हो, नक्कीच! ${p} तुमच्या यादीत आधीच आहे. पहिलं उत्पादन विकायला लागलं की ${p} जोडणं सोपं आहे — तेच लेबल आणि लिस्टिंग चालेल.`,
};

function pricingSummary(p: BusinessProfile, lang: Lang, inputs?: PricingInputs): string | undefined {
  if (!p.costs || !p.sellingPrice) return undefined;
  const r = calculatePricing(inputs ?? defaultPricingInputs(p));
  const i = inputs ?? defaultPricingInputs(p);
  return COPY[lang].priceSummary(inr(r.totalCost), inr(i.localPrice), inr(r.localProfit), inr(i.onlinePrice), inr(r.onlineProfit));
}

/** Answers to side questions that work during and after onboarding. */
function sideAnswer(text: string, p: BusinessProfile, lang: Lang, input: EngineInput): { reply: string; patch?: Partial<BusinessProfile>; attachment?: ChatAttachment } | undefined {
  const C = COPY[lang];
  if (RE.ai.test(text)) return { reply: C.isAi };
  const mentioned = productsFrom(text);
  if (mentioned.length && RE.sellQ.test(text) && p.products.length) {
    const novel = mentioned.filter((m) => !p.products.some((x) => x.name === m.name));
    if (novel.length) return { reply: C.extraProduct(novel[0].name, ctxFor(p, lang)), patch: { products: [...p.products, ...novel] } };
    return { reply: KNOWN_PRODUCT[lang](mentioned[0].name) };
  }
  if (RE.fssai.test(text)) return { reply: C.fssaiExplain };
  if (RE.label.test(text) && RE.question.test(text)) return { reply: C.labelExplain };
  if (RE.price.test(text)) {
    const s = pricingSummary(p, lang, input.pricing);
    return { reply: s ?? C.noCostsYet, attachment: s ? { kind: "price-summary" } : undefined };
  }
  return undefined;
}

// ── public API ───────────────────────────────────────────────

/** Opening messages for a new conversation (AI disclosure first, always). */
export function startConversation(p: BusinessProfile, lang: Lang): { replies: EngineReply[]; pendingSlot?: SlotKey } {
  const C = COPY[lang];
  const intro = C.intro(!!p.makerName).filter(Boolean);
  const slot = nextSlot(p, []);
  const replies: EngineReply[] = intro.map((text) => ({ text }));
  if (p.makerName && slot) replies.push({ text: C.questions[slot](ctxFor(p, lang)) });
  return { replies, pendingSlot: slot };
}

export function processMessage(input: EngineInput): EngineOutput {
  const raw = input.text.trim();
  let p: BusinessProfile = { ...input.profile };
  let lang = input.chat.lang;
  const skipped = [...input.chat.skipped];
  const replies: string[] = [];
  const attachments: EngineReply[] = [];
  const events: string[] = [];
  let needsLLM = false;

  // 1 · language follows the maker
  const detected = detectLang(raw);
  if (detected && detected !== lang) {
    lang = detected;
    replies.push(COPY[lang].switchedLang);
    events.push(`Switched conversation language to ${lang === "hi" ? "Hindi" : lang === "mr" ? "Marathi" : "English"}`);
  }
  const C = COPY[lang];
  let pending = input.chat.onboardingComplete ? undefined : input.chat.pendingSlot ?? nextSlot(p, skipped);
  let filledPending = false;

  // 2 · onboarding: try the pending question first
  if (pending) {
    if (SKIP.test(raw)) {
      skipped.push(pending);
      replies.push(C.ack.skipped(ctxFor(p, lang)));
      filledPending = true;
    } else if (UNKNOWN.test(raw) && !RE.sellQ.test(raw)) {
      if (pending === "labourCost") {
        const est = Math.max(10, Math.round((p.sellingPrice ?? 150) * 0.15));
        p = { ...p, costs: { ...ensureCosts(p), labourOverhead: est } };
        replies.push(C.ack.labourEstimated(inr(est)));
        events.push(`Estimated labour & overhead at ${inr(est)} per pack (15% of price)`);
      } else if (pending === "canShipOutside") {
        p = { ...p, canShipOutside: false };
        replies.push(C.ack.shipNo(ctxFor(p, lang)));
      } else {
        skipped.push(pending);
        replies.push(C.ack.unknown(ctxFor(p, lang)));
      }
      filledPending = true;
    } else {
      // side question? answer it — but still try to read an answer from the same message
      const side = sideAnswer(raw, p, lang, input);
      const fill = side && RE.question.test(raw) ? null : fillPending(pending, raw, p, lang);
      if (fill) {
        p = { ...p, ...fill.patch };
        if (fill.ack) replies.push(fill.ack);
        filledPending = true;
        events.push(`Learned: ${pending}`);
      }
      if (side) {
        if (side.patch) p = { ...p, ...side.patch };
        replies.push(side.reply);
        if (side.attachment) attachments.push({ text: "", attachment: side.attachment });
      } else if (!fill) {
        if (RE.question.test(raw)) {
          needsLLM = true;
          replies.push(C.fallback(ctxFor(p, lang)));
        } else if (RE.greeting.test(raw)) {
          replies.push(C.greeting(ctxFor(p, lang)).split("!")[0] + "!");
        } else {
          replies.push(C.ack.didntCatch(ctxFor(p, lang)));
        }
      }
    }

    // volunteered facts for other slots
    const extra = opportunistic(raw, p, pending);
    if (Object.keys(extra).length) {
      p = { ...p, ...extra };
      events.push(`Also picked up: ${Object.keys(extra).join(", ")}`);
    }

    // true-cost moment once costs and price are known
    const justFinishedCosts =
      filledPending && (pending === "labourCost" || (pending === "packagingCost" && skipped.includes("labourCost")));
    if (justFinishedCosts && p.costs && p.sellingPrice) {
      const r = calculatePricing(defaultPricingInputs(p));
      replies.push(C.ack.trueCost(inr(r.totalCost), inr(p.sellingPrice), inr(Math.abs(r.localProfit)), r.localProfit < 0));
      events.push(`Calculated true cost ${inr(r.totalCost)} per pack`);
    }

    pending = nextSlot(p, skipped);
    if (pending) {
      replies.push(C.questions[pending](ctxFor(p, lang)));
    } else {
      // onboarding complete → plan growth paths
      const paths = recommendGrowthPaths(p);
      replies.push(...C.done(ctxFor(p, lang)));
      attachments.push({ text: recommendationSummary(p, paths, lang), attachment: { kind: "growth-ready" } });
      events.push("Onboarding complete — 5 growth paths ranked");
      return finish(true);
    }
    return finish(false);
  }

  // 3 · after onboarding: an assistant that knows the business
  const side = sideAnswer(raw, p, lang, input);
  const path = pathMentioned(raw);
  const priceNum = pickNumber(raw);
  if (side) {
    if (side.patch) p = { ...p, ...side.patch };
    replies.push(side.reply);
    if (side.attachment) attachments.push({ text: "", attachment: side.attachment });
  } else if (RE.priceUpdate.test(raw) && priceNum && /₹|rs|rupaye|रुपये|rupees/i.test(raw) && !RE.question.test(raw)) {
    p = { ...p, sellingPrice: priceNum };
    replies.push(C.ack.price(inr(priceNum)));
    const s = pricingSummary(p, lang);
    if (s) replies.push(s);
    events.push(`Updated local selling price to ${inr(priceNum)}`);
  } else if (RE.recommend.test(raw)) {
    replies.push(recommendationSummary(p, recommendGrowthPaths(p), lang));
    attachments.push({ text: "", attachment: { kind: "growth-ready" } });
  } else if (path) {
    replies.push(C.pathAnswer[path]);
  } else if (RE.docs.test(raw)) {
    replies.push(C.docsStatus(input.approvedCount ?? 0));
    attachments.push({ text: "", attachment: { kind: "docs-ready" } });
  } else if (RE.saathi.test(raw)) {
    replies.push(C.saathi);
  } else if (RE.premium.test(raw)) {
    replies.push(C.premium);
  } else if (RE.thanks.test(raw)) {
    replies.push(C.thanks);
  } else if (RE.greeting.test(raw)) {
    replies.push(C.greeting(ctxFor(p, lang)));
  } else {
    needsLLM = true;
    replies.push(C.fallback(ctxFor(p, lang)));
  }
  return finish(true);

  function finish(complete: boolean): EngineOutput {
    const out: EngineReply[] = replies.filter(Boolean).map((text) => ({ text }));
    for (const a of attachments) {
      if (a.text) out.push(a);
      else if (out.length) out[out.length - 1] = { ...out[out.length - 1], attachment: a.attachment };
    }
    return {
      profile: p,
      chat: { lang, pendingSlot: complete ? undefined : pending, skipped, onboardingComplete: complete },
      replies: out,
      needsLLM,
      events,
    };
  }
}

export function quickReplies(chat: ChatState): string[] {
  const C = COPY[chat.lang];
  if (chat.onboardingComplete) return C.postOnboardQuick;
  const slot = chat.pendingSlot;
  if (!slot) return [];
  const q = [...(C.quick[slot] ?? [])];
  if (OPTIONAL_SLOTS.includes(slot)) q.push(C.skipLabel);
  return q;
}

/** Messages Mohar posts in chat when the maker picks a path in the Growth Plan. */
export function pathSelectedMessage(p: BusinessProfile, lang: Lang, pathName: string): string {
  return COPY[lang].pathPicked(pathName, ctxFor(p, lang));
}
