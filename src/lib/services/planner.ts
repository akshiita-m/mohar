// THINK layer — next-action planner. Derives what the maker should do
// next purely from workspace state, so the dashboard and chat agree.

import type { Workspace } from "../types";
import { approvedCount, DELIVERABLE_ORDER } from "./deliverables";
import { missingProfileFields } from "./profile";

export interface NextStep {
  id: string;
  title: string;
  detail: string;
  href: string;
  cta: string;
  autoDone: boolean;
}

export function computeNextSteps(ws: Workspace): NextStep[] {
  const p = ws.profile;
  const path = ws.growth.selectedPathId;
  const missing = missingProfileFields(p).filter((m) => m !== "FSSAI registration number");
  const allApproved = approvedCount(ws.deliverables) === 4;
  const anyGenerated = DELIVERABLE_ORDER.some((k) => ws.deliverables[k].data);
  const photoTask = ws.saathiTasks.find((t) => t.type === "photography");
  const kiranaTask = ws.saathiTasks.find((t) => t.type === "kirana_visit");

  const steps: NextStep[] = [];
  if (!ws.chat.onboardingComplete) {
    steps.push({
      id: "onboard",
      title: "Finish telling Mohar about your business",
      detail: "A few more answers and Mohar can plan your growth paths.",
      href: "/chat",
      cta: "Continue chat",
      autoDone: false,
    });
  }
  steps.push({
    id: "path",
    title: "Choose a growth path",
    detail: "Compare five ways to sell beyond your town and pick where to start.",
    href: "/growth",
    cta: "See growth plan",
    autoDone: !!path,
  });
  steps.push({
    id: "docs",
    title: "Review and approve your documents",
    detail: anyGenerated
      ? `${approvedCount(ws.deliverables)} of 4 approved. Nothing goes out without your approval.`
      : "Mohar drafts your listing, label, price sheet and FSSAI form once you pick a path.",
    href: "/documents",
    cta: "Open documents",
    autoDone: allApproved,
  });
  steps.push({
    id: "details",
    title: "Complete missing business details",
    detail: missing.length ? `Still missing: ${missing.join(", ")}.` : "All key details are filled in.",
    href: "/business#profile",
    cta: "Edit details",
    autoDone: missing.length === 0,
  });
  steps.push({
    id: "fssai",
    title: "Verify registration requirements",
    detail: "Check your FSSAI Basic Registration draft against the official portal (foscos.fssai.gov.in) and apply yourself.",
    href: "/documents?doc=fssai",
    cta: "Open FSSAI draft",
    autoDone: !!p.fssaiNumber,
  });
  steps.push({
    id: "photos",
    title: "Get product photographs",
    detail: "A Mohar Saathi from your town can take clear photos for your listing.",
    href: "/saathi",
    cta: "Find a Saathi",
    autoDone: photoTask?.status === "completed",
  });
  if (path === "kirana" || (p.kiranaContacts ?? 0) > 0) {
    steps.push({
      id: "kirana",
      title: "Contact nearby kirana stores",
      detail: `Start with the ${p.kiranaContacts ?? "few"} shopkeepers you know. Carry sample jars and your approved price list.`,
      href: "/saathi",
      cta: "Book a shop visit",
      autoDone: kiranaTask?.status === "completed",
    });
  }
  steps.push({
    id: "marketplace",
    title: "Prepare marketplace onboarding",
    detail: "Keep your approved listing, photos, FSSAI number and bank details ready. You submit on the platform yourself.",
    href: "/documents?doc=listing",
    cta: "Open listing",
    autoDone: false,
  });
  return steps;
}

export type JourneyStage = { key: string; label: string; done: boolean };

export function journeyStages(ws: Workspace): JourneyStage[] {
  const approved = approvedCount(ws.deliverables);
  const prepared = DELIVERABLE_ORDER.every((k) => ws.deliverables[k].data);
  return [
    { key: "discovered", label: "Business discovered", done: ws.chat.onboardingComplete },
    { key: "path", label: "Growth path selected", done: !!ws.growth.selectedPathId },
    { key: "prepared", label: "Documents prepared", done: prepared },
    { key: "approved", label: "Documents approved", done: approved === 4 },
    {
      key: "ready",
      label: "Ready for marketplace onboarding",
      done: approved === 4 && missingProfileFields(ws.profile).filter((m) => m !== "FSSAI registration number").length === 0,
    },
  ];
}
