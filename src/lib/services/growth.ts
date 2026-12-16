import type { BusinessProfile, GrowthPath, GrowthPathId, Lang } from "../types";
import { clamp } from "../utils";
import { profileTotalCost } from "./pricing";
import { primaryProduct } from "./profile";

type Base = Omit<GrowthPath, "fitScore" | "fitReasons" | "recommended">;

const BASE_PATHS: Record<GrowthPathId, Base> = {
  kirana: {
    id: "kirana",
    name: "Local kirana shelves",
    short: "Kirana",
    explanation:
      "Place your jars on the shelves of grocery shops in and around your town. Shopkeepers buy a few jars, sell them at MRP and re-order what moves.",
    advantages: [
      "Can begin quickly",
      "Builds on relationships you already have",
      "No complicated national marketplace onboarding",
    ],
    disadvantages: ["Growth is gradual", "Limited geographical reach", "Needs regular retailer visits and follow-up"],
    requirements: ["Printed label with MRP", "FSSAI registration (Basic, for small makers)", "A simple price list for shopkeepers"],
    difficulty: "Easy",
    timeToStart: "1–2 weeks",
    nextStep: "Approve your label and price sheet, then visit three nearby shops with sample jars.",
  },
  amazon: {
    id: "amazon",
    name: "Amazon Saheli / marketplace selling",
    short: "Marketplace",
    explanation:
      "List your products on an online marketplace so customers across India can order it. Programs like Amazon Saheli support women entrepreneurs who sell there.",
    advantages: [
      "Reach customers far beyond your town",
      "Orders from cities like Pune, Mumbai and Bengaluru",
      "Chance to build a brand people search for",
    ],
    disadvantages: ["Seller onboarding takes effort", "Shipping and packaging costs", "Documentation and platform rules"],
    requirements: [
      "FSSAI registration",
      "Product photos on a plain background",
      "Leak-proof packaging for courier",
      "Bank account and documents the platform asks for",
    ],
    difficulty: "Medium",
    timeToStart: "3–6 weeks",
    nextStep: "Approve your marketplace listing and get clear product photos taken.",
  },
  quick: {
    id: "quick",
    name: "Blinkit / Zepto / quick commerce",
    short: "Quick commerce",
    explanation:
      "Quick-commerce apps deliver groceries in minutes from city dark stores. Suppliers sell to the platform or its distributors in bulk.",
    advantages: ["Access to urban customers", "Potentially faster distribution", "Larger volume opportunities"],
    disadvantages: [
      "Supplier onboarding requirements",
      "Strong operational expectations: steady stock and timely supply",
      "FSSAI, packaging and barcode requirements may apply",
    ],
    requirements: ["FSSAI registration", "Barcode (GS1) on each pack", "Consistent bulk supply", "Shelf-life data"],
    difficulty: "Hard",
    timeToStart: "2–4 months",
    nextStep: "Build steady supply and a barcode first. Mohar will flag when you're ready to approach a distributor.",
  },
  ondc: {
    id: "ondc",
    name: "ONDC",
    short: "ONDC",
    explanation:
      "The Open Network for Digital Commerce lets one listing appear across many buyer apps (like Paytm or Magicpin), through a seller app that onboards you.",
    advantages: ["Open network, not one company's store", "Many buyer apps from one listing", "Potentially broader reach"],
    disadvantages: [
      "Requires onboarding through a seller application",
      "Discoverability and demand can take time to build",
    ],
    requirements: ["A seller-app account", "FSSAI registration", "Product photos and listing details"],
    difficulty: "Medium",
    timeToStart: "3–5 weeks",
    nextStep: "Approve your listing; it can be reused when you pick a seller app.",
  },
  festive: {
    id: "festive",
    name: "Festive gifting",
    short: "Gifting",
    explanation:
      "Sell gift hampers of your products for Diwali, weddings and corporate gifting, often in larger, pre-booked orders.",
    advantages: ["Larger bulk orders", "Premium hampers with better margins", "Strong seasonal demand"],
    disadvantages: ["Demand is seasonal", "Needs attractive packaging", "Bulk orders need fulfilment planning"],
    requirements: ["Gift-ready packaging", "Approved label", "A hamper price list", "Order booking 4–6 weeks before festivals"],
    difficulty: "Medium",
    timeToStart: "Ahead of the next festival season",
    nextStep: "Design a 3-jar hamper and share it with your WhatsApp groups before the festive season.",
  },
};

export function getBasePath(id: GrowthPathId) {
  return BASE_PATHS[id];
}

/**
 * Scores each path against what Mohar knows about this business.
 * Transparent, rule-based scoring so the reasons can be shown to the maker.
 */
export function recommendGrowthPaths(p: BusinessProfile): GrowthPath[] {
  const reasons: Record<GrowthPathId, string[]> = { kirana: [], amazon: [], quick: [], ondc: [], festive: [] };
  const score: Record<GrowthPathId, number> = { kirana: 60, amazon: 55, quick: 35, ondc: 45, festive: 50 };
  const kirana = p.kiranaContacts ?? 0;
  const daily = p.dailyProduction ?? 0;
  const products = p.products.length;
  const cost = profileTotalCost(p);
  const margin = cost && p.sellingPrice ? (p.sellingPrice - cost) / p.sellingPrice : undefined;
  const town = p.location ?? "your town";

  if (kirana > 0) {
    score.kirana += 15 + Math.min(kirana, 5) * 3;
    reasons.kirana.push(`You already know ${kirana} kirana shopkeeper${kirana > 1 ? "s" : ""} near ${town}`);
  } else {
    reasons.kirana.push("Shops near you are the fastest place to start");
  }
  if ((p.yearsExperience ?? 0) >= 5) {
    score.kirana += 5;
    score.festive += 5;
    reasons.kirana.push(`${p.yearsExperience} years of loyal local customers`);
  }

  if (p.canShipOutside === false) {
    score.amazon -= 5;
    score.ondc -= 5;
    reasons.amazon.push("You don't ship yet; Mohar will help with courier packing");
  } else if (p.canShipOutside) {
    score.amazon += 10;
    score.ondc += 8;
    reasons.amazon.push("You can already ship outside your town");
  }
  if (/pune|mumbai|bengaluru|bangalore|delhi|city|cities|shehar|outside|bahar|india|bharat|बाहर|पुणे|मुंबई|बाहेर|भारत|शहर/i.test(p.growthGoal ?? "")) {
    score.amazon += 25;
    score.ondc += 6;
    reasons.amazon.push(`Matches your goal: "${p.growthGoal}"`);
  }

  if (daily >= 50) {
    score.quick += 20;
    reasons.quick.push(`${daily} packs a day can support bulk supply`);
  } else if (daily > 0) {
    score.quick -= 10;
    reasons.quick.push(`${daily} packs a day is small for quick-commerce volumes today`);
  }
  if (!p.fssaiNumber) {
    score.quick -= 10;
    reasons.quick.push("Needs FSSAI registration and barcodes first");
  }

  if (products >= 3) {
    score.festive += 12;
    reasons.festive.push(`${products} products make a natural gift hamper`);
  }
  if ((p.whatsappGroups ?? 0) > 0) {
    score.festive += 6;
    reasons.festive.push(`Your ${p.whatsappGroups} WhatsApp groups can pre-book hampers`);
  }
  if (margin !== undefined && margin < 0.2) {
    score.festive += 4;
    reasons.festive.push("Premium hampers can lift your thin local margin");
  }

  reasons.ondc.push("One listing can reach several buyer apps");
  if (primaryProduct(p)) reasons.amazon.push(`${primaryProduct(p)!.name} is a popular category online`);

  const list: GrowthPath[] = (Object.keys(BASE_PATHS) as GrowthPathId[]).map((id) => ({
    ...BASE_PATHS[id],
    fitScore: clamp(Math.round(score[id]), 5, 98),
    fitReasons: reasons[id],
  }));
  list.sort((a, b) => b.fitScore - a.fitScore);
  list[0].recommended = true;
  return list;
}

const NUM_WORDS: Record<Lang, string[]> = {
  en: ["no", "one", "two", "three", "four", "five"],
  hi: ["koi", "ek", "do", "teen", "chaar", "paanch"],
  mr: ["एकही", "एक", "दोन", "तीन", "चार", "पाच"],
};

const PATH_SHORT: Record<Lang, Record<GrowthPathId, string>> = {
  en: { kirana: "local kirana shelves", amazon: "Amazon Saheli", quick: "quick commerce", ondc: "ONDC", festive: "festive gifting" },
  hi: { kirana: "local kirana shelves", amazon: "Amazon Saheli", quick: "quick commerce", ondc: "ONDC", festive: "festive gifting" },
  mr: { kirana: "जवळची किराणा दुकानं", amazon: "Amazon Saheli", quick: "क्विक कॉमर्स", ondc: "ONDC", festive: "सणासुदीचे गिफ्ट" },
};

export function recommendationSummary(p: BusinessProfile, paths: GrowthPath[], lang: Lang = "en") {
  const [first, second] = paths;
  const k = p.kiranaContacts ?? 0;
  const kw = NUM_WORDS[lang][k] ?? String(k);
  const a = PATH_SHORT[lang][first.id];
  const b = PATH_SHORT[lang][second.id];
  const viaKirana = first.id === "kirana" && k > 0;
  if (lang === "hi")
    return viaKirana
      ? `Aap pehle se ${kw} kirana dukaan waalon ko jaanti hain, isliye meri salah hai: shuruaat ${a} se kijiye, phir ${b} dekhiye.`
      : `Aapki baaton ke hisaab se meri salah hai: shuruaat ${a} se kijiye, phir ${b} dekhiye.`;
  if (lang === "mr")
    return viaKirana
      ? `तुम्ही आधीच ${kw} किराणा दुकानदारांना ओळखता, म्हणून माझा सल्ला: सुरुवात ${a} पासून करा, मग ${b} पाहा.`
      : `तुम्ही सांगितलेल्या माहितीवरून माझा सल्ला: सुरुवात ${a} पासून करा, मग ${b} पाहा.`;
  return viaKirana
    ? `Based on your existing relationships with ${kw} nearby kirana shopkeeper${k > 1 ? "s" : ""}, I recommend starting with ${a}, then exploring ${b}.`
    : `Based on what you told me, I recommend starting with ${a}, then exploring ${b}.`;
}
