"use client";

import { Plus, Trash2, TriangleAlert, Wand2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { calculatePricing, PRICING_ASSUMPTIONS } from "@/lib/services/pricing";
import { useMohar } from "@/lib/store";
import type { PricingInputs, Workspace } from "@/lib/types";
import { cn, downloadText, inr, slug, uid } from "@/lib/utils";
import { Disclaimer } from "../ui";
import { DocFrame } from "./DocFrame";

function Money({ label, value, onChange, max, disabled, onRemove, hint }: { label: React.ReactNode; value: number; onChange: (v: number) => void; max: number; disabled?: boolean; onRemove?: () => void; hint?: string }) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1 text-[15px] font-semibold">{label}</div>
        <div className="flex items-center gap-1">
          <span className="text-brown-soft">₹</span>
          <input
            type="number"
            min={0}
            step={1}
            disabled={disabled}
            value={Number.isFinite(value) ? value : 0}
            onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
            className="w-20 rounded-lg border border-sand bg-white px-2 py-1 text-right font-bold outline-none focus:border-red/60 disabled:bg-cream"
            aria-label={typeof label === "string" ? label : "amount"}
          />
          {onRemove && !disabled && (
            <button onClick={onRemove} aria-label="Remove line" className="p-1 text-brown-soft hover:text-red"><Trash2 size={15} /></button>
          )}
        </div>
      </div>
      <input type="range" min={0} max={max} step={1} value={Math.min(value, max)} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full" />
      {hint && <div className="text-xs text-brown-soft">{hint}</div>}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "green" | "red" | "plain" }) {
  return (
    <div className={cn("rounded-2xl p-3.5", tone === "green" ? "bg-green-soft" : tone === "red" ? "bg-red-soft" : "bg-cream")}>
      <div className="text-xs font-bold text-brown-soft">{label}</div>
      <div className={cn("font-display text-2xl font-semibold", tone === "green" && "text-green", tone === "red" && "text-red-deep")}>{value}</div>
      {sub && <div className="text-xs text-brown-soft">{sub}</div>}
    </div>
  );
}

export function pricingToCSV(i: PricingInputs) {
  const r = calculatePricing(i);
  const rows: [string, string | number][] = [
    ...i.ingredients.map((x) => [`Ingredient: ${x.label}`, x.amount] as [string, number]),
    ["Packaging (jar, lid, label)", i.packaging],
    ["Labour & overhead (gas, electricity, time)", i.labourOverhead],
    ["TOTAL COST PER PACK", r.totalCost],
    ["Current local selling price", i.localPrice],
    ["Local profit per pack", r.localProfit],
    ["Local margin %", r.localMargin],
    ["Online price (MRP)", i.onlinePrice],
    [`Marketplace commission % (illustrative)`, i.commissionPct],
    ["Shipping & fulfilment per pack (illustrative)", i.fulfilmentFee],
    ["Estimated marketplace fees per pack", r.marketplaceFees],
    ["Estimated online profit per pack", r.onlineProfit],
    ["Online margin %", r.onlineMargin],
    ["Online break-even price", r.breakEvenOnline],
    ["Packs per month (estimate)", r.monthlyUnits],
  ];
  return "Item,Amount (INR)\n" + rows.map(([a, b]) => `"${a.replace(/"/g, '""')}",${b}`).join("\n") + "\n\nFees are illustrative estimates; check each platform's current rate card.";
}

export function PricingDoc({ w }: { w: Workspace }) {
  const { saveDoc, approve, reopen } = useMohar();
  const d = w.deliverables.pricing;
  const [inputs, setInputs] = useState<PricingInputs | null>(d.data ?? null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) setInputs(d.data ?? null);
  }, [d.data, dirty]);
  const r = useMemo(() => (inputs ? calculatePricing(inputs) : null), [inputs]);
  if (!d.data || !inputs || !r) return null;
  const locked = d.status === "approved";
  const set = (patch: Partial<PricingInputs>) => {
    setInputs((x) => (x ? { ...x, ...patch } : x));
    setDirty(true);
  };
  const setLine = (id: string, amount: number) => set({ ingredients: inputs.ingredients.map((x) => (x.id === id ? { ...x, amount } : x)) });
  const valid = inputs.localPrice > 0 && inputs.onlinePrice > 0 && inputs.commissionPct >= 0 && inputs.commissionPct < 80;

  // composition bar for one online sale
  const parts = [
    { l: "Ingredients", v: r.ingredientTotal, c: "bg-turmeric" },
    { l: "Packaging", v: inputs.packaging, c: "bg-[#c98a5a]" },
    { l: "Labour & overhead", v: inputs.labourOverhead, c: "bg-brown-soft" },
    { l: "Marketplace fees", v: r.marketplaceFees, c: "bg-red" },
    { l: "Your profit", v: Math.max(0, r.onlineProfit), c: "bg-green" },
  ];
  const total = Math.max(inputs.onlinePrice, parts.reduce((s, p) => s + p.v, 0)) || 1;

  return (
    <DocFrame
      docKey="pricing"
      d={d}
      editing={dirty}
      onEdit={() => document.getElementById("pricing-first")?.focus()}
      onCancel={() => { setInputs(d.data!); setDirty(false); }}
      onSave={() => { if (!valid) return; saveDoc("pricing", inputs); setDirty(false); }}
      onApprove={() => approve("pricing")}
      onReopen={() => reopen("pricing")}
      onDownload={() => downloadText(`${slug(w.profile.businessName ?? "mohar")}-price-sheet.csv`, pricingToCSV(inputs), "text/csv")}
      downloadLabel="Download CSV"
      approveLabel="Approve pricing"
    >
      {locked && <Disclaimer tone="green" className="mb-5">Approved. Reopen to change any number.</Disclaimer>}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
        {/* inputs */}
        <div>
          <h3 className="mb-1 font-bold">Cost of one pack ({w.profile.packSizeGrams ? `${w.profile.packSizeGrams} g` : "per pack"})</h3>
          <div className="divide-y divide-beige rounded-2xl border border-beige bg-white px-4">
            {inputs.ingredients.map((x, i) => (
              <Money
                key={x.id}
                label={
                  <input
                    id={i === 0 ? "pricing-first" : undefined}
                    disabled={locked}
                    value={x.label}
                    onChange={(e) => set({ ingredients: inputs.ingredients.map((y) => (y.id === x.id ? { ...y, label: e.target.value } : y)) })}
                    className="w-full bg-transparent outline-none disabled:text-brown"
                    aria-label="Ingredient name"
                  />
                }
                value={x.amount}
                max={200}
                disabled={locked}
                onChange={(v) => setLine(x.id, v)}
                onRemove={inputs.ingredients.length > 1 ? () => set({ ingredients: inputs.ingredients.filter((y) => y.id !== x.id) }) : undefined}
              />
            ))}
            {!locked && (
              <button onClick={() => set({ ingredients: [...inputs.ingredients, { id: uid("c"), label: "New ingredient", amount: 0 }] })} className="flex items-center gap-1.5 py-2.5 text-sm font-semibold text-red">
                <Plus size={15} /> Add ingredient line
              </button>
            )}
            <Money label="Packaging (jar, lid, label)" value={inputs.packaging} max={120} disabled={locked} onChange={(v) => set({ packaging: v })} />
            <Money label="Labour & overhead (gas, electricity, time)" value={inputs.labourOverhead} max={150} disabled={locked} onChange={(v) => set({ labourOverhead: v })} />
          </div>
          {inputs.ingredients.length === 0 || r.ingredientTotal === 0 ? (
            <Disclaimer tone="red" className="mt-3"><TriangleAlert size={14} className="mr-1 inline" />Add your ingredient costs to see a real profit.</Disclaimer>
          ) : null}

          <h3 className="mt-6 mb-1 font-bold">Selling prices</h3>
          <div className="divide-y divide-beige rounded-2xl border border-beige bg-white px-4">
            <Money label="Current local price" value={inputs.localPrice} max={800} disabled={locked} onChange={(v) => set({ localPrice: v })} />
            <Money
              label="Online price (MRP)"
              value={inputs.onlinePrice}
              max={900}
              disabled={locked}
              onChange={(v) => set({ onlinePrice: v })}
              hint={`Suggested: ${inr(r.suggestedOnlinePrice)} — the lowest “…9” price that keeps about ${PRICING_ASSUMPTIONS.targetOnlineMarginPct}% profit after fees.`}
            />
            {!locked && inputs.onlinePrice !== r.suggestedOnlinePrice && (
              <button onClick={() => set({ onlinePrice: r.suggestedOnlinePrice })} className="flex items-center gap-1.5 py-2.5 text-sm font-semibold text-red">
                <Wand2 size={15} /> Use suggested {inr(r.suggestedOnlinePrice)}
              </button>
            )}
          </div>

          <h3 className="mt-6 mb-1 font-bold">Marketplace assumptions <span className="text-sm font-normal text-brown-soft">(illustrative)</span></h3>
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-beige bg-white p-4 text-sm">
            <label>
              <span className="font-semibold">Commission %</span>
              <input type="number" min={0} max={79} disabled={locked} value={inputs.commissionPct} onChange={(e) => set({ commissionPct: Math.max(0, Number(e.target.value)) })} className="mt-1 w-full rounded-lg border border-sand px-2 py-1.5 font-bold disabled:bg-cream" />
            </label>
            <label>
              <span className="font-semibold">Shipping &amp; fulfilment ₹</span>
              <input type="number" min={0} disabled={locked} value={inputs.fulfilmentFee} onChange={(e) => set({ fulfilmentFee: Math.max(0, Number(e.target.value)) })} className="mt-1 w-full rounded-lg border border-sand px-2 py-1.5 font-bold disabled:bg-cream" />
            </label>
            <label>
              <span className="font-semibold">Packs per day</span>
              <input type="number" min={0} disabled={locked} value={inputs.dailyProduction} onChange={(e) => set({ dailyProduction: Math.max(0, Number(e.target.value)) })} className="mt-1 w-full rounded-lg border border-sand px-2 py-1.5 font-bold disabled:bg-cream" />
            </label>
            <label>
              <span className="font-semibold">Working days / month</span>
              <input type="number" min={0} max={31} disabled={locked} value={inputs.workingDays} onChange={(e) => set({ workingDays: Math.min(31, Math.max(0, Number(e.target.value))) })} className="mt-1 w-full rounded-lg border border-sand px-2 py-1.5 font-bold disabled:bg-cream" />
            </label>
          </div>
          {!valid && <Disclaimer tone="red" className="mt-3">Prices must be above ₹0 and commission below 80%.</Disclaimer>}
        </div>

        {/* results */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="True cost per pack" value={inr(r.totalCost)} sub={`Ingredients ${inr(r.ingredientTotal)} + packing ${inr(inputs.packaging)} + labour ${inr(inputs.labourOverhead)}`} />
            <Stat label="Current price" value={inr(inputs.localPrice)} sub="What you charge locally" />
            <Stat label="Local profit per pack" value={inr(r.localProfit)} sub={`${r.localMargin}% margin`} tone={r.localProfit < 0 ? "red" : "plain"} />
            <Stat label="Suggested online price" value={inr(r.suggestedOnlinePrice)} sub={`You set ${inr(inputs.onlinePrice)}`} />
            <Stat label="Est. marketplace fees" value={inr(r.marketplaceFees)} sub={`${inputs.commissionPct}% + ${inr(inputs.fulfilmentFee)} shipping`} tone="red" />
            <Stat label="Est. online profit per pack" value={inr(r.onlineProfit)} sub={`${r.onlineMargin}% margin`} tone={r.onlineProfit < 0 ? "red" : "green"} />
          </div>

          {r.belowCost && (
            <Disclaimer tone="red"><b>You are selling below cost.</b> Each pack loses {inr(Math.abs(r.localProfit))} at today&apos;s local price.</Disclaimer>
          )}

          <div className="rounded-2xl border border-beige bg-white p-4">
            <div className="mb-2 text-sm font-bold">Where {inr(inputs.onlinePrice)} goes on one online sale</div>
            <div className="flex h-7 overflow-hidden rounded-full">
              {parts.map((p) => (
                <div key={p.l} className={cn(p.c, "transition-all duration-500")} style={{ width: `${(p.v / total) * 100}%` }} title={`${p.l}: ${inr(p.v)}`} />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              {parts.map((p) => (
                <div key={p.l} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded-full", p.c)} />{p.l}</span>
                  <b>{inr(p.v)}</b>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Stat label="Profit per month, local" value={inr(r.monthlyLocalProfit)} sub={`${r.monthlyUnits} packs (${inputs.dailyProduction}/day × ${inputs.workingDays} days)`} />
            <Stat label="If all sold online" value={inr(r.monthlyOnlineProfit)} sub={`Break-even online price ${inr(r.breakEvenOnline)}`} tone="green" />
          </div>

          <Disclaimer>
            <b>Assumptions.</b> Marketplace commission ({inputs.commissionPct}%, rounded to the rupee) and shipping/fulfilment ({inr(inputs.fulfilmentFee)}) are illustrative. Real fees vary by platform, category, weight slab and GST. Monthly figures assume every pack is sold. Check each platform&apos;s current rate card.
          </Disclaimer>
        </div>
      </div>
    </DocFrame>
  );
}
