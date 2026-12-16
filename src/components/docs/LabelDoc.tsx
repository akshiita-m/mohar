"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { useMohar } from "@/lib/store";
import type { ProductLabel, Workspace } from "@/lib/types";
import { inr } from "@/lib/utils";
import { Disclaimer, Field, inputCls } from "../ui";
import { DocFrame } from "./DocFrame";

const FSSAI_RE = /^\d{14}$/;

export function LabelPreview({ l }: { l: ProductLabel }) {
  const fssaiValid = FSSAI_RE.test(l.fssai);
  return (
    <div className="print-area mx-auto w-full max-w-[520px]">
      <div className="relative overflow-hidden rounded-[22px] border-[3px] border-red bg-[#fffaf1] text-brown shadow-[var(--shadow-lift)]">
        {/* header band */}
        <div className="relative bg-red px-5 pt-4 pb-5 text-center text-[#fff6ea]">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "12px 12px" }} />
          <div className="relative">
            <div className="text-[11px] font-bold tracking-[0.3em] uppercase opacity-90">{l.tagline}</div>
            <div className="font-display text-[30px] leading-tight font-semibold">{l.brandName || "Brand name"}</div>
          </div>
        </div>
        <div className="-mt-3 flex justify-center">
          <div className="rounded-full border-2 border-red bg-[#fffaf1] px-5 py-1 font-display text-2xl font-semibold text-red">{l.productName || "Product name"}</div>
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-4 px-5 pt-4 pb-3">
          <div className="text-[12.5px] leading-relaxed">
            <div className="font-bold tracking-wide uppercase">Ingredients</div>
            <p>{l.ingredients || "—"}</p>
            <div className="mt-2 font-bold tracking-wide uppercase">Storage</div>
            <p>{l.storage}</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            {l.isVeg ? (
              <div className="grid h-9 w-9 place-items-center border-2 border-[#1d8a3a]" title="Vegetarian symbol">
                <div className="h-4 w-4 rounded-full bg-[#1d8a3a]" />
              </div>
            ) : (
              <div className="grid h-9 w-9 place-items-center border-2 border-[#7a3b12]" title="Non-vegetarian symbol">
                <div className="h-0 w-0 border-x-[8px] border-b-[14px] border-x-transparent border-b-[#7a3b12]" />
              </div>
            )}
            <div className="rounded-lg border-2 border-brown px-2.5 py-1 text-center">
              <div className="text-[10px] font-bold uppercase">Net wt.</div>
              <div className="text-lg leading-none font-bold">{l.netWeight}</div>
            </div>
          </div>
        </div>

        <div className="mx-5 grid grid-cols-2 gap-x-4 gap-y-1.5 border-y border-dashed border-brown/30 py-3 text-[12.5px]">
          <div><b>MRP:</b> {inr(l.mrp)} <span className="text-[10.5px]">(incl. of all taxes)</span></div>
          <div><b>Batch No.:</b> {l.batchNumber}</div>
          <div><b>Mfg. Date:</b> {l.mfgDate ? new Date(l.mfgDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</div>
          <div className="col-span-2"><b>Best before:</b> {l.bestBefore}</div>
        </div>

        <div className="px-5 py-3 text-[12px] leading-relaxed">
          <div><b>Mfd. by:</b> {l.manufacturer || "—"}, {l.address || "—"}</div>
          <div><b>Customer care:</b> {l.customerCare || <span className="font-semibold text-red">To be added</span>}</div>
        </div>

        <div className="flex items-center justify-between gap-3 bg-beige/70 px-5 py-2.5">
          <div className="flex items-center gap-2">
            <div className="rounded bg-white px-1.5 py-0.5 text-[11px] font-black tracking-wide text-[#0a5aa8]">fssai</div>
            <div className="text-[12.5px]">
              {fssaiValid ? (
                <span><b>Reg. No.</b> {l.fssai}</span>
              ) : (
                <span className="font-bold text-red">Pending registration</span>
              )}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/seal.png" alt="" className="h-9 w-9 opacity-90" />
        </div>
      </div>
    </div>
  );
}

export function LabelDoc({ w }: { w: Workspace }) {
  const { saveDoc, approve, reopen, toast } = useMohar();
  const d = w.deliverables.label;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProductLabel | null>(null);
  if (!d.data) return null;
  const l = editing && draft ? draft : d.data;
  const set = <K extends keyof ProductLabel>(k: K, v: ProductLabel[K]) => setDraft((x) => (x ? { ...x, [k]: v } : x));
  const fssaiError = draft && draft.fssai && !FSSAI_RE.test(draft.fssai) ? "An FSSAI registration number has 14 digits. Leave blank until you have one." : null;
  const print = () => {
    toast("Opening print — choose “Save as PDF” to download", "info");
    setTimeout(() => window.print(), 300);
  };

  return (
    <DocFrame
      docKey="label"
      d={d}
      editing={editing}
      onEdit={() => { setDraft(structuredClone(d.data!)); setEditing(true); }}
      onCancel={() => setEditing(false)}
      onSave={() => {
        if (!draft || fssaiError || !draft.brandName.trim() || !(draft.mrp > 0)) return;
        saveDoc("label", { ...draft, mrp: Math.round(draft.mrp) });
        setEditing(false);
      }}
      onApprove={() => approve("label")}
      onReopen={() => reopen("label")}
      onDownload={print}
      downloadLabel="Download PDF / Print"
    >
      <div className={editing ? "grid gap-6 lg:grid-cols-[1fr_1fr]" : ""}>
        {editing && draft && (
          <div className="no-print grid gap-3 sm:grid-cols-2">
            <Field label="Brand name"><input className={inputCls} value={draft.brandName} onChange={(e) => set("brandName", e.target.value)} /></Field>
            <Field label="Product name"><input className={inputCls} value={draft.productName} onChange={(e) => set("productName", e.target.value)} /></Field>
            <Field label="Tagline"><input className={inputCls} value={draft.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
            <Field label="Net weight"><input className={inputCls} value={draft.netWeight} onChange={(e) => set("netWeight", e.target.value)} /></Field>
            <Field label="Ingredient list (descending order by weight)" className="sm:col-span-2">
              <textarea className={`${inputCls} min-h-20`} value={draft.ingredients} onChange={(e) => set("ingredients", e.target.value)} />
            </Field>
            <Field label="MRP incl. taxes (₹)">
              <input type="number" min={1} className={inputCls} value={draft.mrp} onChange={(e) => set("mrp", Number(e.target.value))} />
            </Field>
            <Field label="Batch number"><input className={inputCls} value={draft.batchNumber} onChange={(e) => set("batchNumber", e.target.value)} /></Field>
            <Field label="Manufacturing date"><input type="date" className={inputCls} value={draft.mfgDate} onChange={(e) => set("mfgDate", e.target.value)} /></Field>
            <Field label="Best before" hint="Only change this after a lab shelf-life test.">
              <input className={inputCls} value={draft.bestBefore} onChange={(e) => set("bestBefore", e.target.value)} />
            </Field>
            <Field label="Manufacturer name"><input className={inputCls} value={draft.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} /></Field>
            <Field label="Manufacturer address"><input className={inputCls} value={draft.address} onChange={(e) => set("address", e.target.value)} /></Field>
            <Field label="FSSAI registration number" hint="Leave blank until FSSAI issues your number.">
              <input inputMode="numeric" className={inputCls} value={draft.fssai} placeholder="14-digit number" onChange={(e) => set("fssai", e.target.value.replace(/\D/g, "").slice(0, 14))} />
              {fssaiError && <span className="text-xs text-red">{fssaiError}</span>}
            </Field>
            <Field label="Customer care (phone / email)"><input className={inputCls} value={draft.customerCare} onChange={(e) => set("customerCare", e.target.value)} /></Field>
            <Field label="Storage instructions" className="sm:col-span-2"><input className={inputCls} value={draft.storage} onChange={(e) => set("storage", e.target.value)} /></Field>
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
              <input type="checkbox" checked={draft.isVeg} onChange={(e) => set("isVeg", e.target.checked)} className="h-4 w-4 accent-[#1d8a3a]" />
              Vegetarian product (shows the green veg symbol)
            </label>
          </div>
        )}
        <div>
          <LabelPreview l={l} />
          <div className="no-print mx-auto mt-5 max-w-[520px] space-y-2">
            <Disclaimer>
              Mohar never invents an FSSAI number or shelf life. “Best before” must come from appropriate shelf-life testing at an accredited lab. Check the final label against FSSAI labelling rules before printing in bulk.
            </Disclaimer>
            {!editing && (
              <button onClick={print} className="flex w-full items-center justify-center gap-2 text-sm font-semibold text-red">
                <Printer size={16} /> Print a test label
              </button>
            )}
          </div>
        </div>
      </div>
    </DocFrame>
  );
}
