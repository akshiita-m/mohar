"use client";

import { CircleAlert, ExternalLink, Printer, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { FSSAI_FIELD_LABELS } from "@/lib/services/documents";
import { useMohar } from "@/lib/store";
import type { FSSAIDraft, Workspace } from "@/lib/types";
import { cn, downloadText, slug } from "@/lib/utils";
import { Button, Disclaimer, inputCls } from "../ui";
import { DocFrame } from "./DocFrame";

const SECTIONS: { title: string; keys: (keyof FSSAIDraft)[] }[] = [
  { title: "Business", keys: ["businessName", "businessType", "foodCategory", "products", "annualTurnover", "dailyCapacity"] },
  { title: "Premises", keys: ["premises", "address", "district", "state", "waterSource"] },
  { title: "Applicant", keys: ["applicantName", "contactPhone", "identityDocuments", "photoUploaded", "declaration"] },
];

const NEEDS_ATTENTION = /pending|not uploaded|not signed|to be|verify|verified|illustrative|confirm/i;

export function fssaiToText(f: FSSAIDraft) {
  return [
    "FSSAI BASIC REGISTRATION — AI-PREPARED DRAFT",
    "Verify all information before submission. This draft has NOT been submitted.",
    "Apply yourself on the official portal: https://foscos.fssai.gov.in",
    "",
    ...SECTIONS.flatMap((s) => [`— ${s.title} —`, ...s.keys.map((k) => `${FSSAI_FIELD_LABELS[k]}: ${f[k] || "—"}`), ""]),
    "Food safety certification and shelf-life verification remain with FSSAI and accredited laboratories.",
  ].join("\n");
}

export function FSSAIDoc({ w }: { w: Workspace }) {
  const { saveDoc, approve, reopen, toast } = useMohar();
  const d = w.deliverables.fssai;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<FSSAIDraft | null>(null);
  if (!d.data) return null;
  const f = editing && draft ? draft : d.data;
  const pendingCount = (Object.keys(FSSAI_FIELD_LABELS) as (keyof FSSAIDraft)[]).filter((k) => !f[k] || NEEDS_ATTENTION.test(f[k])).length;

  return (
    <DocFrame
      docKey="fssai"
      d={d}
      editing={editing}
      onEdit={() => { setDraft(structuredClone(d.data!)); setEditing(true); }}
      onCancel={() => setEditing(false)}
      onSave={() => {
        if (!draft || !draft.businessName.trim()) return;
        saveDoc("fssai", draft);
        setEditing(false);
      }}
      onApprove={() => approve("fssai")}
      onReopen={() => reopen("fssai")}
      onDownload={() => downloadText(`${slug(f.businessName || "mohar")}-fssai-draft.txt`, fssaiToText(f))}
      downloadLabel="Download draft"
      approveLabel="Mark as reviewed"
      extraActions={
        <Button size="sm" variant="secondary" onClick={() => { toast("Opening print — choose “Save as PDF”", "info"); setTimeout(() => window.print(), 300); }}>
          <Printer size={16} /> Print
        </Button>
      }
    >
      <Disclaimer tone="red" className="mb-5 flex items-start gap-2.5">
        <ShieldAlert size={20} className="mt-0.5 shrink-0" />
        <span>
          <b>AI-prepared draft. Verify all information before submission.</b> Mohar has not submitted anything to FSSAI. This is not a registration, licence or food-safety certificate.
        </span>
      </Disclaimer>

      <div className="print-area rounded-3xl border border-beige bg-[#fffdf8] p-5 sm:p-7">
        <div className="mb-5 flex flex-col gap-2 border-b-2 border-brown pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-xs font-bold tracking-[0.18em] text-brown-soft uppercase">Draft · Form A equivalent</div>
            <div className="font-display text-2xl font-semibold">FSSAI Basic Registration</div>
            <div className="text-sm text-brown-soft">For petty food business operators (turnover up to ₹1.5 crore, as per FSSAI order of March 2026)</div>
          </div>
          <div className={cn("rounded-full px-3 py-1 text-sm font-bold", pendingCount ? "bg-turmeric-soft text-[#8a5a0b]" : "bg-green-soft text-green")}>
            {pendingCount ? `${pendingCount} fields need your attention` : "All fields filled"}
          </div>
        </div>

        <div className="space-y-6">
          {SECTIONS.map((s) => (
            <section key={s.title}>
              <h3 className="mb-2 text-sm font-bold tracking-wider text-red uppercase">{s.title}</h3>
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {s.keys.map((k) => {
                  const flag = !f[k] || NEEDS_ATTENTION.test(f[k]);
                  return (
                    <div key={k} className={k === "declaration" ? "sm:col-span-2" : ""}>
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-brown-soft">
                        {FSSAI_FIELD_LABELS[k]}
                        {flag && <CircleAlert size={13} className="text-turmeric" aria-label="needs attention" />}
                      </div>
                      {editing && draft ? (
                        <input className={inputCls} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
                      ) : (
                        <div className={cn("rounded-xl border px-3 py-2 text-[15px]", flag ? "border-turmeric/40 bg-turmeric-soft/40" : "border-beige bg-white")}>
                          {f[k] || <span className="text-brown-soft">—</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <Disclaimer>
          Food safety certification and shelf-life verification remain with FSSAI and accredited laboratories. Mohar only helps you fill in the form.
        </Disclaimer>
        <Disclaimer tone="green">
          When ready, apply yourself on the official FoSCoS portal with your ID proof and photo.{" "}
          <a href="https://foscos.fssai.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold underline">
            foscos.fssai.gov.in <ExternalLink size={13} />
          </a>
        </Disclaimer>
      </div>
    </DocFrame>
  );
}
