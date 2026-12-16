import type { BusinessProfile, SaathiStatus, SaathiTask, Workspace } from "../types";
import { nowISO, uid } from "../utils";
import { primaryProduct } from "./profile";

export const SAATHI_FLOW: SaathiStatus[] = ["available", "accepted", "in_progress", "completed"];

export const SAATHI_STATUS_LABEL: Record<SaathiStatus, string> = {
  available: "Available",
  accepted: "Accepted",
  in_progress: "In progress",
  completed: "Completed",
};

export const DEMO_SAATHI = { name: "Rohan P.", college: "KTHM College, Nashik (illustrative)" };

export const TASK_TEMPLATES: Record<SaathiTask["type"], { label: string; payment: number }> = {
  photography: { label: "Product photography", payment: 150 },
  kirana_visit: { label: "Kirana store visits", payment: 250 },
  listing_upload: { label: "Marketplace listing upload", payment: 200 },
  packaging: { label: "Packaging support", payment: 180 },
};

export function createSaathiTask(
  p: BusinessProfile,
  input: { type: SaathiTask["type"]; title?: string; detail?: string; payment?: number },
): SaathiTask {
  const prod = primaryProduct(p)?.name ?? "products";
  const who = p.makerName ? `${p.makerName}'s` : "the maker's";
  const loc = p.location ?? "Nearby";
  const defaults: Record<SaathiTask["type"], { title: string; detail: string }> = {
    photography: {
      title: `Photograph ${who} ${prod}`,
      detail: "Six clear photos on a plain background, plus two lifestyle shots. Phone camera is fine.",
    },
    kirana_visit: {
      title: "Visit three nearby kirana stores",
      detail: `Carry sample jars and the approved price list. Note each shopkeeper's response.`,
    },
    listing_upload: {
      title: "Help upload a marketplace listing",
      detail: "Sit with the maker and enter her approved listing into the seller portal. She submits it herself.",
    },
    packaging: {
      title: "Packaging support for courier orders",
      detail: "Help test leak-proof wrapping for jars going by courier.",
    },
  };
  const now = nowISO();
  return {
    id: uid("task"),
    type: input.type,
    title: input.title?.trim() || defaults[input.type].title,
    detail: input.detail?.trim() || defaults[input.type].detail,
    location: loc,
    payment: input.payment ?? TASK_TEMPLATES[input.type].payment,
    status: "available",
    createdAt: now,
    updatedAt: now,
  };
}

export function seedSaathiTasks(p: BusinessProfile): SaathiTask[] {
  const tasks = [
    createSaathiTask(p, { type: "photography" }),
    createSaathiTask(p, { type: "kirana_visit" }),
    createSaathiTask(p, { type: "listing_upload" }),
  ];
  tasks[2].location = p.location ?? "Remote";
  return tasks;
}

export function updateTaskStatus(ws: Workspace, taskId: string, status: SaathiStatus, saathiName?: string): Workspace {
  return {
    ...ws,
    saathiTasks: ws.saathiTasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            status,
            saathiName: status === "available" ? undefined : saathiName ?? t.saathiName,
            updatedAt: nowISO(),
          }
        : t,
    ),
  };
}

export function nextSaathiStatus(s: SaathiStatus): SaathiStatus | undefined {
  const i = SAATHI_FLOW.indexOf(s);
  return SAATHI_FLOW[i + 1];
}
