import type {
  Deliverable,
  DeliverableKey,
  Deliverables,
  DeliverableStatus,
  GrowthPathId,
  Workspace,
} from "../types";
import { nowISO } from "../utils";
import { generateFSSAIForm, generateMarketplaceListing, generateProductLabel } from "./documents";
import { defaultPricingInputs } from "./pricing";

export const DELIVERABLE_ORDER: DeliverableKey[] = ["listing", "label", "pricing", "fssai"];

export const DELIVERABLE_META: Record<DeliverableKey, { title: string; short: string; agentLine: string }> = {
  listing: { title: "Marketplace listing", short: "Listing", agentLine: "Writing the product title, description and search keywords" },
  label: { title: "Product label", short: "Label", agentLine: "Laying out a print-ready label with all mandatory fields" },
  pricing: { title: "Price & profit sheet", short: "Pricing", agentLine: "Adding up true cost per jar and testing online prices" },
  fssai: { title: "FSSAI Basic Registration draft", short: "FSSAI draft", agentLine: "Pre-filling the Basic Registration form from business memory" },
};

export const STATUS_LABEL: Record<DeliverableStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
  needs_approval: "Needs approval",
  approved: "Approved",
};

function empty<T>(key: DeliverableKey): Deliverable<T> {
  return { key, status: "pending", version: 0 };
}

export function emptyDeliverables(): Deliverables {
  return {
    listing: empty("listing"),
    label: empty("label"),
    pricing: empty("pricing"),
    fssai: empty("fssai"),
  };
}

/** Run one generator against the stored profile and return its structured output. */
export function generateDeliverable(ws: Workspace, key: DeliverableKey, pathId: GrowthPathId) {
  const pricing = ws.deliverables.pricing.data ?? defaultPricingInputs(ws.profile);
  switch (key) {
    case "pricing":
      return pricing;
    case "listing":
      return generateMarketplaceListing(ws.profile, pricing, pathId);
    case "label":
      return generateProductLabel(ws.profile, pricing);
    case "fssai":
      return generateFSSAIForm(ws.profile);
  }
}

export function setStatus(ws: Workspace, key: DeliverableKey, status: DeliverableStatus): Workspace {
  const d = ws.deliverables[key];
  return {
    ...ws,
    deliverables: {
      ...ws.deliverables,
      [key]: {
        ...d,
        status,
        updatedAt: nowISO(),
        approvedAt: status === "approved" ? nowISO() : status === "needs_approval" ? undefined : d.approvedAt,
      },
    },
  };
}

export function approveDeliverable(ws: Workspace, key: DeliverableKey): Workspace {
  return setStatus(ws, key, "approved");
}

export function reopenDeliverable(ws: Workspace, key: DeliverableKey): Workspace {
  return setStatus(ws, key, "needs_approval");
}

/**
 * Save edits to a deliverable. Editing an approved document re-opens it,
 * so nothing changed after approval can slip through unreviewed.
 * Price changes flow into the listing and label while those are unapproved.
 */
export function updateDeliverableData<K extends DeliverableKey>(
  ws: Workspace,
  key: K,
  data: NonNullable<Deliverables[K]["data"]>,
): Workspace {
  const d = ws.deliverables[key];
  const next: Workspace = {
    ...ws,
    deliverables: {
      ...ws.deliverables,
      [key]: {
        ...d,
        data,
        status: d.status === "approved" || d.status === "completed" ? "needs_approval" : d.status,
        approvedAt: undefined,
        updatedAt: nowISO(),
        version: d.version + 1,
      },
    },
  };
  if (key === "pricing") {
    const price = (data as Deliverables["pricing"]["data"])!.onlinePrice;
    const l = next.deliverables.listing;
    const lb = next.deliverables.label;
    if (l.data && l.status !== "approved" && l.data.price !== price) {
      next.deliverables.listing = { ...l, data: { ...l.data, price } };
    }
    if (lb.data && lb.status !== "approved" && lb.data.mrp !== price) {
      next.deliverables.label = { ...lb, data: { ...lb.data, mrp: price } };
    }
  }
  return next;
}

export function approvedCount(d: Deliverables) {
  return DELIVERABLE_ORDER.filter((k) => d[k].status === "approved").length;
}

export function generatedCount(d: Deliverables) {
  return DELIVERABLE_ORDER.filter((k) => d[k].data && d[k].status !== "in_progress" && d[k].status !== "pending").length;
}
