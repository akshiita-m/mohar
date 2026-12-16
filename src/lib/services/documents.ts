// DO layer — document generators. Each takes the stored business memory
// and returns structured JSON. An LLM may polish the free-text fields
// (see /api/generate), but these deterministic versions always work.

import { knowledgeFor } from "../knowledge";
import type {
  BusinessProfile,
  FSSAIDraft,
  GrowthPathId,
  MarketplaceListing,
  PricingInputs,
  ProductLabel,
} from "../types";
import { packSizeLabel, primaryProduct } from "./profile";

const TARGET_MARKETPLACES: Record<GrowthPathId, string[]> = {
  kirana: ["Local kirana stores (printed price list)", "Amazon Saheli (next step)"],
  amazon: ["Amazon (Saheli programme)", "Flipkart", "ONDC seller apps"],
  quick: ["Blinkit (via distributor)", "Zepto", "Swiggy Instamart"],
  ondc: ["ONDC seller app", "Paytm / Magicpin buyer apps via ONDC"],
  festive: ["WhatsApp catalogue", "Corporate gifting buyers", "Amazon festive store"],
};

function ingredientsFor(p: BusinessProfile) {
  const prod = primaryProduct(p);
  if (prod?.ingredients?.length) return prod.ingredients;
  return knowledgeFor(prod?.name)?.suggestedIngredients ?? [];
}

export function generateMarketplaceListing(
  p: BusinessProfile,
  pricing: PricingInputs | undefined,
  pathId: GrowthPathId = "amazon",
): MarketplaceListing {
  const prod = primaryProduct(p);
  const kb = knowledgeFor(prod?.name);
  const brand = p.businessName || `${p.makerName ?? "Ghar"}'s Kitchen`;
  const productName = kb?.hindi ?? prod?.name ?? "Homemade product";
  const size = packSizeLabel(p);
  const place = p.location ?? "India";
  const descriptor = kb?.descriptor ?? "carefully selected ingredients";
  const english = kb?.english ?? prod?.name ?? "Homemade food";
  const years = p.yearsExperience;

  const description =
    `Traditional homemade ${english.toLowerCase()} prepared in small batches using ${descriptor}. ` +
    `A taste of authentic homemade ${/pickle/i.test(english) ? "achaar" : english.toLowerCase()} from ${place}.` +
    (years ? ` Made by ${p.makerName ? p.makerName + ", " : ""}a home cook with ${years} years of experience.` : "");

  const bullets = [
    `Small-batch, home-style recipe from ${place}`,
    years ? `${years} years of making this recipe for local families` : "Made the traditional way",
    `Net weight ${size}`,
    "Hand-packed; no claims made beyond the listed ingredients",
  ];

  const keywords = Array.from(
    new Set([...(kb?.keywords ?? []), `${place.toLowerCase()} ${english.toLowerCase()}`, "homemade", "small batch", brand.toLowerCase()]),
  ).slice(0, 10);

  return {
    title: `${brand} ${productName} | Homemade ${english} | ${size}`,
    brand,
    productName,
    description,
    bullets,
    ingredients: ingredientsFor(p),
    packSize: size,
    price: pricing?.onlinePrice ?? p.sellingPrice ?? 0,
    category: kb?.category ?? "Grocery › Gourmet foods",
    sellerLocation: [p.location, p.state].filter(Boolean).join(", ") || "—",
    keywords,
    targetMarketplaces: TARGET_MARKETPLACES[pathId],
  };
}

export function batchNumber(p: BusinessProfile, date = new Date()) {
  const initials = (p.businessName ?? "MK")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 2)
    .toUpperCase();
  const prod = (primaryProduct(p)?.name ?? "PR").replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();
  const d = `${date.getFullYear().toString().slice(2)}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  return `${initials || "MK"}-${prod}-${d}-01`;
}

export const BEST_BEFORE_PLACEHOLDER = "To be determined through appropriate shelf-life testing.";

export function generateProductLabel(p: BusinessProfile, pricing: PricingInputs | undefined): ProductLabel {
  const prod = primaryProduct(p);
  const kb = knowledgeFor(prod?.name);
  const today = new Date();
  return {
    brandName: p.businessName || `${p.makerName ?? "Ghar"}'s Kitchen`,
    productName: kb?.hindi ?? prod?.name ?? "Homemade product",
    tagline: `Homemade in ${p.location ?? "India"}`,
    ingredients: ingredientsFor(p).join(", "),
    netWeight: packSizeLabel(p),
    mrp: pricing?.onlinePrice ?? p.sellingPrice ?? 0,
    batchNumber: batchNumber(p, today),
    mfgDate: today.toISOString().slice(0, 10),
    bestBefore: BEST_BEFORE_PLACEHOLDER,
    manufacturer: p.businessName || p.makerName || "",
    address: [p.makerName ? `${p.makerName}, Home kitchen` : "Home kitchen", p.location, p.state].filter(Boolean).join(", "),
    fssai: p.fssaiNumber ?? "",
    customerCare: p.phone ?? "",
    isVeg: true,
    storage: kb?.storage ?? "Store in a cool, dry place.",
  };
}

export function generateFSSAIForm(p: BusinessProfile): FSSAIDraft {
  const prod = primaryProduct(p);
  const kb = knowledgeFor(prod?.name);
  const daily = p.dailyProduction;
  const kgPerDay = daily && p.packSizeGrams ? (daily * p.packSizeGrams) / 1000 : undefined;
  return {
    businessName: p.businessName ?? "",
    applicantName: p.makerName ? `${p.makerName} (pending verification)` : "Pending verification",
    businessType: "Manufacturer",
    foodCategory: kb?.fssaiCategory ?? "To be selected",
    products: p.products.map((x) => x.name).join(", "),
    premises: `Home kitchen${p.location ? ", " + p.location : ""}`,
    address: "Full address — to be entered by the applicant",
    district: p.location ?? "",
    state: p.state ?? "",
    annualTurnover: "Under ₹1.5 crore (illustrative; must be verified)",
    dailyCapacity: kgPerDay ? `About ${kgPerDay} kg per day in season (${daily} × ${packSizeLabel(p)})` : "To be entered",
    waterSource: "Municipal tap water (to be confirmed)",
    contactPhone: p.phone ?? "",
    identityDocuments: "Not uploaded",
    photoUploaded: "Not uploaded",
    declaration: "Not signed — the applicant must read and sign the declaration personally.",
  };
}

export const FSSAI_FIELD_LABELS: Record<keyof FSSAIDraft, string> = {
  businessName: "Business name",
  applicantName: "Applicant name",
  businessType: "Kind of business",
  foodCategory: "Food category",
  products: "Products",
  premises: "Premises",
  address: "Premises address",
  district: "District",
  state: "State",
  annualTurnover: "Annual turnover",
  dailyCapacity: "Production capacity",
  waterSource: "Water source",
  contactPhone: "Contact phone",
  identityDocuments: "Identity documents",
  photoUploaded: "Applicant photo",
  declaration: "Declaration",
};
