// ─────────────────────────────────────────────────────────────
// Core domain types for Mohar.
// Every module (chat, growth, documents, dashboard, saathi,
// premium) reads and writes the same Workspace, keyed by profile.
// ─────────────────────────────────────────────────────────────

export type Lang = "hi" | "en" | "mr";

export interface Product {
  id: string;
  name: string; // e.g. "Aam Achaar"
  ingredients?: string[];
}

export interface CostBreakdown {
  /** Ingredient lines, per pack. Free-form labels so any product works. */
  ingredients: { id: string; label: string; amount: number }[];
  packaging: number; // jar + label + lid, per pack
  labourOverhead: number; // gas, electricity, labour, per pack
}

export interface BusinessProfile {
  id: string;
  isDemo: boolean;
  makerName?: string;
  businessName?: string;
  location?: string; // town / city
  state?: string;
  yearsExperience?: number;
  products: Product[];
  primaryProductId?: string;
  packSizeGrams?: number;
  dailyProduction?: number; // packs per day (season)
  sellingPrice?: number; // current local price per pack
  costs?: CostBreakdown;
  salesChannels: string[];
  whatsappGroups?: number;
  canShipOutside?: boolean;
  kiranaContacts?: number; // nearby shopkeepers she already knows
  growthGoal?: string;
  fssaiNumber?: string; // never fabricated — only if the maker provides it
  phone?: string;
  createdAt: string;
}

// ── Chat ─────────────────────────────────────────────────────

export type ChatRole = "mohar" | "user" | "system";

export type ChatAttachment =
  | { kind: "growth-ready" }
  | { kind: "path-selected"; pathId: GrowthPathId }
  | { kind: "price-summary" }
  | { kind: "docs-ready" };

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  at: string; // ISO
  voice?: { seconds: number; simulated: boolean };
  attachment?: ChatAttachment;
  source?: "engine" | "llm";
}

export type SlotKey =
  | "makerName"
  | "products"
  | "yearsExperience"
  | "dailyProduction"
  | "salesChannels"
  | "canShipOutside"
  | "businessName"
  | "location"
  | "packSizeGrams"
  | "sellingPrice"
  | "ingredients"
  | "ingredientCost"
  | "packagingCost"
  | "labourCost"
  | "kiranaContacts"
  | "growthGoal";

export interface ChatState {
  messages: ChatMessage[];
  lang: Lang;
  pendingSlot?: SlotKey;
  skipped: SlotKey[];
  onboardingComplete: boolean;
}

// ── Growth ───────────────────────────────────────────────────

export type GrowthPathId = "kirana" | "amazon" | "quick" | "ondc" | "festive";

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface GrowthPath {
  id: GrowthPathId;
  name: string;
  short: string;
  explanation: string;
  advantages: string[];
  disadvantages: string[];
  requirements: string[];
  difficulty: Difficulty;
  timeToStart: string;
  nextStep: string;
  fitScore: number; // 0-100, computed from the profile
  fitReasons: string[];
  recommended?: boolean;
}

// ── Deliverables ─────────────────────────────────────────────

export type DeliverableStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "needs_approval"
  | "approved";

export type DeliverableKey = "listing" | "label" | "pricing" | "fssai";

export interface MarketplaceListing {
  title: string;
  brand: string;
  productName: string;
  description: string;
  bullets: string[];
  ingredients: string[];
  packSize: string;
  price: number;
  category: string;
  sellerLocation: string;
  keywords: string[];
  targetMarketplaces: string[];
}

export interface ProductLabel {
  brandName: string;
  productName: string;
  tagline: string;
  ingredients: string;
  netWeight: string;
  mrp: number;
  batchNumber: string;
  mfgDate: string;
  bestBefore: string;
  manufacturer: string;
  address: string;
  fssai: string; // "" means pending registration
  customerCare: string;
  isVeg: boolean;
  storage: string;
}

export interface PricingInputs {
  ingredients: { id: string; label: string; amount: number }[];
  packaging: number;
  labourOverhead: number;
  localPrice: number;
  onlinePrice: number;
  commissionPct: number; // marketplace commission (illustrative)
  fulfilmentFee: number; // shipping + fulfilment per unit (illustrative)
  dailyProduction: number;
  workingDays: number;
}

export interface PricingResult {
  ingredientTotal: number;
  totalCost: number;
  localProfit: number;
  localMargin: number; // %
  marketplaceFees: number;
  onlineProfit: number;
  onlineMargin: number; // %
  suggestedOnlinePrice: number;
  breakEvenOnline: number;
  monthlyUnits: number;
  monthlyLocalProfit: number;
  monthlyOnlineProfit: number;
  belowCost: boolean;
}

export interface FSSAIDraft {
  businessName: string;
  applicantName: string;
  businessType: string;
  foodCategory: string;
  products: string;
  premises: string;
  address: string;
  district: string;
  state: string;
  annualTurnover: string;
  dailyCapacity: string;
  waterSource: string;
  contactPhone: string;
  identityDocuments: string;
  photoUploaded: string;
  declaration: string;
}

export interface Deliverable<T> {
  key: DeliverableKey;
  status: DeliverableStatus;
  data?: T;
  generatedBy?: "engine" | "llm";
  updatedAt?: string;
  approvedAt?: string;
  version: number;
}

export interface Deliverables {
  listing: Deliverable<MarketplaceListing>;
  label: Deliverable<ProductLabel>;
  pricing: Deliverable<PricingInputs>;
  fssai: Deliverable<FSSAIDraft>;
}

// ── Saathi ───────────────────────────────────────────────────

export type SaathiStatus = "available" | "accepted" | "in_progress" | "completed";

export interface SaathiTask {
  id: string;
  title: string;
  detail: string;
  type: "photography" | "kirana_visit" | "listing_upload" | "packaging";
  location: string;
  payment: number;
  status: SaathiStatus;
  saathiName?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Workspace (one per business profile) ─────────────────────

export interface ActivityEvent {
  id: string;
  at: string;
  text: string;
  kind: "chat" | "growth" | "doc" | "approve" | "saathi" | "premium" | "system";
}

export interface Workspace {
  profile: BusinessProfile;
  chat: ChatState;
  growth: { selectedPathId?: GrowthPathId; explored: GrowthPathId[]; selectedAt?: string };
  deliverables: Deliverables;
  agentRunStartedAt?: string;
  agentLog: { id: string; at: string; text: string; layer: "think" | "do" | "wait" }[];
  saathiTasks: SaathiTask[];
  premium: { active: boolean; since?: string; nextCallAt?: string };
  nextStepsDone: string[];
  activity: ActivityEvent[];
}

export interface AppState {
  version: number;
  activeProfileId?: string;
  workspaces: Record<string, Workspace>;
}
