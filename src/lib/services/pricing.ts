import type { BusinessProfile, PricingInputs, PricingResult } from "../types";
import { round2 } from "../utils";

/** Illustrative marketplace assumptions. Real fees vary by platform, category and weight slab. */
export const PRICING_ASSUMPTIONS = {
  commissionPct: 10,
  fulfilmentFee: 25,
  targetOnlineMarginPct: 20,
  workingDays: 26,
};

/** Round a price up to the nearest value ending in 9 (₹298.6 → ₹299). */
export function roundToPricePoint(p: number) {
  if (p <= 0) return 0;
  const up = Math.ceil(p);
  const lastDigit = up % 10;
  return lastDigit === 9 ? up : up + ((9 - lastDigit + 10) % 10);
}

export function marketplaceFees(price: number, commissionPct: number, fulfilmentFee: number) {
  // Commission is rounded to the nearest rupee, as most seller fee statements do.
  return round2(Math.round((price * commissionPct) / 100) + fulfilmentFee);
}

/**
 * Suggested online MRP: the lowest "…9" price where profit after fees
 * is at least the target margin of the selling price.
 *   p − (c·p + F) − cost ≥ m·p   ⇒   p ≥ (cost + F) / (1 − c − m)
 */
export function suggestOnlinePrice(totalCost: number, commissionPct: number, fulfilmentFee: number, targetMarginPct = PRICING_ASSUMPTIONS.targetOnlineMarginPct) {
  const denom = 1 - commissionPct / 100 - targetMarginPct / 100;
  if (denom <= 0.05) return roundToPricePoint(totalCost * 3);
  return roundToPricePoint((totalCost + fulfilmentFee) / denom);
}

export function calculatePricing(i: PricingInputs): PricingResult {
  const ingredientTotal = round2(i.ingredients.reduce((s, x) => s + (Number(x.amount) || 0), 0));
  const totalCost = round2(ingredientTotal + (Number(i.packaging) || 0) + (Number(i.labourOverhead) || 0));
  const localProfit = round2(i.localPrice - totalCost);
  const localMargin = i.localPrice > 0 ? round2((localProfit / i.localPrice) * 100) : 0;
  const fees = marketplaceFees(i.onlinePrice, i.commissionPct, i.fulfilmentFee);
  const onlineProfit = round2(i.onlinePrice - fees - totalCost);
  const onlineMargin = i.onlinePrice > 0 ? round2((onlineProfit / i.onlinePrice) * 100) : 0;
  const denomBE = 1 - i.commissionPct / 100;
  const breakEvenOnline = denomBE > 0 ? round2((totalCost + i.fulfilmentFee) / denomBE) : 0;
  const monthlyUnits = Math.max(0, Math.round(i.dailyProduction * i.workingDays));
  return {
    ingredientTotal,
    totalCost,
    localProfit,
    localMargin,
    marketplaceFees: fees,
    onlineProfit,
    onlineMargin,
    suggestedOnlinePrice: suggestOnlinePrice(totalCost, i.commissionPct, i.fulfilmentFee),
    breakEvenOnline,
    monthlyUnits,
    monthlyLocalProfit: round2(localProfit * monthlyUnits),
    monthlyOnlineProfit: round2(onlineProfit * monthlyUnits),
    belowCost: localProfit < 0,
  };
}

export function defaultPricingInputs(profile: BusinessProfile): PricingInputs {
  const costs = profile.costs ?? { ingredients: [], packaging: 0, labourOverhead: 0 };
  const ingredientTotal = costs.ingredients.reduce((s, x) => s + x.amount, 0);
  const totalCost = ingredientTotal + costs.packaging + costs.labourOverhead;
  // Never suggest an online price below what she already charges locally.
  const onlinePrice = Math.max(
    suggestOnlinePrice(totalCost, PRICING_ASSUMPTIONS.commissionPct, PRICING_ASSUMPTIONS.fulfilmentFee),
    roundToPricePoint((profile.sellingPrice ?? 0) * 1.15),
  );
  return {
    ingredients: costs.ingredients.map((x) => ({ ...x })),
    packaging: costs.packaging,
    labourOverhead: costs.labourOverhead,
    localPrice: profile.sellingPrice ?? 0,
    onlinePrice,
    commissionPct: PRICING_ASSUMPTIONS.commissionPct,
    fulfilmentFee: PRICING_ASSUMPTIONS.fulfilmentFee,
    dailyProduction: profile.dailyProduction ?? 0,
    workingDays: PRICING_ASSUMPTIONS.workingDays,
  };
}

export function profileTotalCost(profile: BusinessProfile) {
  const c = profile.costs;
  if (!c) return undefined;
  return round2(c.ingredients.reduce((s, x) => s + x.amount, 0) + c.packaging + c.labourOverhead);
}
