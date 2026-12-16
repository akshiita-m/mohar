import type { BusinessProfile, Product, Workspace } from "../types";
import { nowISO, uid } from "../utils";

export function createEmptyProfile(): BusinessProfile {
  return {
    id: uid("biz"),
    isDemo: false,
    products: [],
    salesChannels: [],
    createdAt: nowISO(),
  };
}

export const DEMO_PROFILE_ID = "demo-sunita";

/** Sunita — the illustrative persona from the Mohar pitch deck. */
export function createDemoProfile(): BusinessProfile {
  const aam: Product = {
    id: "p_aam",
    name: "Aam Achaar",
    ingredients: [
      "Raw mango",
      "Mustard oil",
      "Salt",
      "Red chilli powder",
      "Turmeric",
      "Fenugreek seeds",
      "Fennel seeds",
      "Mustard seeds",
      "Asafoetida",
    ],
  };
  return {
    id: DEMO_PROFILE_ID,
    isDemo: true,
    makerName: "Sunita",
    businessName: "Sunita's Kitchen",
    location: "Nashik",
    state: "Maharashtra",
    yearsExperience: 14,
    products: [aam, { id: "p_nimbu", name: "Nimbu Achaar" }, { id: "p_mirchi", name: "Mirchi Achaar" }],
    primaryProductId: "p_aam",
    packSizeGrams: 500,
    dailyProduction: 30,
    sellingPrice: 220,
    costs: {
      ingredients: [
        { id: "c_mango", label: "Raw mango", amount: 62 },
        { id: "c_oil", label: "Mustard oil", amount: 38 },
        { id: "c_spice", label: "Spices and salt", amount: 21 },
      ],
      packaging: 28,
      labourOverhead: 35,
    },
    salesChannels: ["WhatsApp groups", "Local customers"],
    whatsappGroups: 6,
    canShipOutside: false,
    kiranaContacts: 3,
    growthGoal: "Sell in Pune and Mumbai",
    createdAt: nowISO(),
  };
}

export function getBusinessProfile(ws: Workspace): BusinessProfile {
  return ws.profile;
}

export function updateBusinessProfile(ws: Workspace, patch: Partial<BusinessProfile>): Workspace {
  return { ...ws, profile: { ...ws.profile, ...patch } };
}

export function primaryProduct(p: BusinessProfile): Product | undefined {
  return p.products.find((x) => x.id === p.primaryProductId) ?? p.products[0];
}

export function packSizeLabel(p: BusinessProfile) {
  const g = p.packSizeGrams;
  if (!g) return "—";
  return g >= 1000 ? `${g / 1000} kg` : `${g} g`;
}

/** Which profile facts are still missing — used by dashboard and planner. */
export function missingProfileFields(p: BusinessProfile): string[] {
  const m: string[] = [];
  if (!p.businessName) m.push("Business name");
  if (!p.location) m.push("Town / city");
  if (!p.products.length) m.push("Products");
  if (!p.packSizeGrams) m.push("Pack size");
  if (!p.sellingPrice) m.push("Selling price");
  if (!p.costs) m.push("Production costs");
  if (!p.phone) m.push("Customer-care phone");
  if (!p.fssaiNumber) m.push("FSSAI registration number");
  return m;
}
