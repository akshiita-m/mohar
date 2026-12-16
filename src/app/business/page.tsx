"use client";

import { motion } from "framer-motion";
import { Activity, ArrowRight, Check, Factory, IndianRupee, MapPin, Package, Pencil, Plus, Sprout, Star, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { NeedsWorkspace } from "@/components/AppShell";
import { Badge, Button, Card, Field, inputCls, LinkButton, Modal, PageHeader, ProgressRing, StatusPill } from "@/components/ui";
import { approvedCount, DELIVERABLE_META, DELIVERABLE_ORDER, STATUS_LABEL } from "@/lib/services/deliverables";
import { getBasePath } from "@/lib/services/growth";
import { computeNextSteps, journeyStages } from "@/lib/services/planner";
import { calculatePricing, defaultPricingInputs } from "@/lib/services/pricing";
import { packSizeLabel, primaryProduct } from "@/lib/services/profile";
import { useMohar } from "@/lib/store";
import type { BusinessProfile, Workspace } from "@/lib/types";
import { cn, inr, timeLabel, uid } from "@/lib/utils";

export default function BusinessPage() {
  return (
    <NeedsWorkspace>
      <Dashboard />
    </NeedsWorkspace>
  );
}

function Dashboard() {
  const { ws, toggleStep, updateProfile } = useMohar();
  const w = ws as Workspace;
  const p = w.profile;
  const pricingInputs = w.deliverables.pricing.data ?? (p.costs ? defaultPricingInputs(p) : undefined);
  const pr = pricingInputs ? calculatePricing(pricingInputs) : undefined;
  const stages = journeyStages(w);
  const steps = computeNextSteps(w);
  const approved = approvedCount(w.deliverables);
  const docsDone = DELIVERABLE_ORDER.filter((k) => w.deliverables[k].data && w.deliverables[k].status !== "in_progress").length;
  const [editOpen, setEditOpen] = useState(false);
  useEffect(() => {
    if (window.location.hash === "#profile") setEditOpen(true);
  }, []);
  const stageIdx = stages.filter((s) => s.done).length;

  const metrics = [
    { icon: Package, l: "Products", v: String(p.products.length || "—") },
    { icon: Factory, l: "Production capacity", v: p.dailyProduction ? `${p.dailyProduction}/day` : "—" },
    { icon: IndianRupee, l: "Current selling price", v: inr(p.sellingPrice) },
    { icon: Star, l: "Est. profit per pack", v: pr ? inr(pr.localProfit) : "—", sub: pr ? `online ≈ ${inr(pr.onlineProfit)}` : undefined },
    { icon: Sprout, l: "Growth paths explored", v: `${w.growth.explored.length}/5` },
    { icon: Check, l: "Documents completed", v: `${docsDone}/4`, sub: `${approved} approved` },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={p.isDemo ? "My business · illustrative demo" : "My business"}
        title={p.businessName || (p.makerName ? `${p.makerName}'s business` : "Your business")}
        sub={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {p.location && <span className="flex items-center gap-1"><MapPin size={15} /> {p.location}{p.state ? `, ${p.state}` : ""}</span>}
            {primaryProduct(p) && <span>Primary product: <b className="text-brown">{primaryProduct(p)!.name}</b></span>}
            {p.yearsExperience !== undefined && <span>{p.yearsExperience} years of experience</span>}
          </span>
        }
        right={<Button variant="secondary" onClick={() => setEditOpen(true)}><Pencil size={16} /> Edit details</Button>}
      />

      {/* journey */}
      <Card className="mb-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Your growth journey</h2>
          <span className="text-sm font-semibold text-brown-soft">Stage {stageIdx} of {stages.length}</span>
        </div>
        <ol className="grid gap-3 md:grid-cols-5">
          {stages.map((s, i) => (
            <li key={s.key} className="relative flex items-center gap-3 md:flex-col md:items-start">
              {i < stages.length - 1 && <span className={cn("absolute top-5 left-10 hidden h-0.5 w-[calc(100%-2.5rem)] md:block", s.done ? "bg-green" : "bg-beige")} />}
              <motion.span
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.08 }}
                className={cn("relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 font-bold", s.done ? "border-green bg-green text-white" : i === stageIdx ? "border-red bg-white text-red" : "border-beige bg-white text-brown-soft")}
              >
                {s.done ? <Check size={18} /> : i + 1}
              </motion.span>
              <span className={cn("text-sm font-semibold", !s.done && "text-brown-soft")}>{s.label}</span>
            </li>
          ))}
        </ol>
      </Card>

      {/* metrics */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {metrics.map((m) => (
          <div key={m.l} className="rounded-3xl border border-beige bg-white p-4 shadow-[var(--shadow-soft)]">
            <m.icon size={18} className="text-red" />
            <div className="mt-2 font-display text-2xl font-semibold">{m.v}</div>
            <div className="text-xs font-semibold text-brown-soft">{m.l}</div>
            {m.sub && <div className="text-xs text-brown-soft">{m.sub}</div>}
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          {/* next steps */}
          <Card>
            <h2 className="font-display text-xl font-semibold">Your next steps with Mohar</h2>
            <p className="mb-3 text-sm text-brown-soft">Planned from your business memory. Tick a step when you&apos;ve done it.</p>
            <ul className="divide-y divide-beige">
              {steps.map((s) => {
                const done = s.autoDone || w.nextStepsDone.includes(s.id);
                return (
                  <li key={s.id} className="flex items-start gap-3 py-3">
                    <button
                      onClick={() => !s.autoDone && toggleStep(s.id)}
                      aria-label={done ? "Mark as not done" : "Mark as done"}
                      title={s.autoDone ? "Completed automatically" : undefined}
                      className={cn("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition", done ? "border-green bg-green text-white" : "border-sand hover:border-green")}
                    >
                      {done && <Check size={14} />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className={cn("font-semibold", done && "text-brown-soft line-through")}>{s.title}</div>
                      <div className="text-sm text-brown-soft">{s.detail}</div>
                    </div>
                    {!done && s.href.startsWith("/business#") && (
                      <button onClick={() => setEditOpen(true)} className="shrink-0 rounded-full px-2.5 py-1 text-sm font-semibold text-red hover:bg-red-soft/50">
                        {s.cta} <ArrowRight size={14} className="inline" />
                      </button>
                    )}
                    {!done && !s.href.startsWith("/business#") && (
                      <Link href={s.href} className="shrink-0 rounded-full px-2.5 py-1 text-sm font-semibold text-red hover:bg-red-soft/50">
                        {s.cta} <ArrowRight size={14} className="inline" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* documents */}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Generated documents</h2>
              <LinkButton href="/documents" size="sm" variant="ghost">Open <ArrowRight size={15} /></LinkButton>
            </div>
            <div className="flex items-center gap-5">
              <ProgressRing value={approved / 4} label={<>{approved}/4<div className="text-[10px] font-semibold text-brown-soft">approved</div></>} size={84} />
              <ul className="flex-1 space-y-2">
                {DELIVERABLE_ORDER.map((k) => (
                  <li key={k} className="flex items-center justify-between gap-2 text-[15px]">
                    <Link href={`/documents?doc=${k}`} className="font-semibold hover:text-red">{DELIVERABLE_META[k].title}</Link>
                    <StatusPill status={w.deliverables[k].status} label={k === "fssai" && w.deliverables[k].status === "approved" ? "Reviewed" : STATUS_LABEL[w.deliverables[k].status]} />
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <ProductsCard p={p} onSave={(products, primaryProductId) => updateProfile({ products, primaryProductId })} />
        </div>

        <div className="space-y-5">
          {/* strategy */}
          <Card>
            <h2 className="font-display text-xl font-semibold">Growth strategy</h2>
            {w.growth.selectedPathId ? (
              <div className="mt-3 rounded-2xl bg-cream p-4">
                <Badge tone="green">Chosen path</Badge>
                <div className="mt-1.5 text-lg font-semibold">{getBasePath(w.growth.selectedPathId).name}</div>
                <p className="text-sm text-brown-soft">{getBasePath(w.growth.selectedPathId).nextStep}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-brown-soft">No path chosen yet.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <LinkButton href="/growth" size="sm" variant="outline">{w.growth.selectedPathId ? "Change path" : "Choose a path"}</LinkButton>
            </div>
          </Card>

          {/* pricing */}
          <Card>
            <h2 className="font-display text-xl font-semibold">Pricing &amp; profitability</h2>
            {pr && pricingInputs ? (
              <div className="mt-3 space-y-3">
                <Bar label="True cost" value={pr.totalCost} max={pricingInputs.onlinePrice} color="bg-brown-soft" />
                <Bar label="Local price" value={pricingInputs.localPrice} max={pricingInputs.onlinePrice} color="bg-turmeric" note={`profit ${inr(pr.localProfit)}`} />
                <Bar label="Online price" value={pricingInputs.onlinePrice} max={pricingInputs.onlinePrice} color="bg-red" note={`profit ≈ ${inr(pr.onlineProfit)} after fees`} />
                <p className="text-xs text-brown-soft">Online fees are illustrative estimates. {w.deliverables.pricing.status === "approved" ? "Price sheet approved." : "Price sheet not yet approved."}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-brown-soft">Tell Mohar your costs to see your real profit.</p>
            )}
          </Card>

          {/* overview */}
          <Card>
            <h2 className="mb-3 font-display text-xl font-semibold">Business overview</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Info l="Maker" v={p.makerName} />
              <Info l="Location" v={[p.location, p.state].filter(Boolean).join(", ")} />
              <Info l="Pack size" v={packSizeLabel(p)} />
              <Info l="Sales channels" v={p.salesChannels.join(", ") + (p.whatsappGroups ? ` (${p.whatsappGroups} groups)` : "")} />
              <Info l="Ships outside town" v={p.canShipOutside === undefined ? undefined : p.canShipOutside ? "Yes" : "Not yet"} />
              <Info l="Kirana contacts" v={p.kiranaContacts !== undefined ? String(p.kiranaContacts) : undefined} />
              <Info l="Goal" v={p.growthGoal} />
              <Info l="FSSAI number" v={p.fssaiNumber || "Pending registration"} />
              <Info l="Customer-care phone" v={p.phone} />
              <Info l="Premium" v={w.premium.active ? "Active (demo)" : "Free plan"} />
            </dl>
          </Card>

          {/* activity */}
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold"><Activity size={18} className="text-red" /> Recent activity</h2>
            <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {w.activity.slice(0, 14).map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="w-16 shrink-0 text-xs text-brown-soft">{timeLabel(a.at)}</span>
                  <span>{a.text}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="flex items-center gap-4 bg-cream">
            <Users className="shrink-0 text-red" />
            <div className="flex-1 text-sm">Need photos or shop visits? Mohar Saathis are students in {p.location ?? "your town"}.</div>
            <LinkButton href="/saathi" size="sm" variant="outline">Saathi</LinkButton>
          </Card>
        </div>
      </div>

      <EditProfile open={editOpen} onClose={() => setEditOpen(false)} p={p} onSave={(patch) => { updateProfile(patch); setEditOpen(false); }} />
    </div>
  );
}

function Info({ l, v }: { l: string; v?: string }) {
  return (
    <div>
      <dt className="text-xs font-bold text-brown-soft">{l}</dt>
      <dd className={cn("font-semibold", !v && "text-red")}>{v || "Missing"}</dd>
    </div>
  );
}

function Bar({ label, value, max, color, note }: { label: string; value: number; max: number; color: string; note?: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span><b>{inr(value)}</b>{note && <span className="text-brown-soft"> · {note}</span>}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-beige">
        <motion.div className={cn("h-full rounded-full", color)} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (value / (max || 1)) * 100)}%` }} transition={{ duration: 0.7 }} />
      </div>
    </div>
  );
}

function ProductsCard({ p, onSave }: { p: BusinessProfile; onSave: (products: BusinessProfile["products"], primary?: string) => void }) {
  const [name, setName] = useState("");
  const primary = primaryProduct(p);
  return (
    <Card>
      <h2 className="mb-3 font-display text-xl font-semibold">Products</h2>
      <ul className="space-y-2">
        {p.products.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-2 rounded-2xl bg-cream px-3.5 py-2.5">
            <span className="font-semibold">{x.name}</span>
            {primary?.id === x.id ? (
              <Badge tone="red">Primary</Badge>
            ) : (
              <button onClick={() => onSave(p.products, x.id)} className="text-sm font-semibold text-brown-soft hover:text-red">Make primary</button>
            )}
          </li>
        ))}
        {!p.products.length && <li className="text-sm text-brown-soft">No products yet.</li>}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n || p.products.some((x) => x.name.toLowerCase() === n.toLowerCase())) return;
          const prod = { id: uid("p"), name: n };
          onSave([...p.products, prod], p.primaryProductId ?? prod.id);
          setName("");
        }}
      >
        <input className={inputCls} placeholder="Add a product, e.g. Gajar Achaar" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
        <Button type="submit" variant="secondary" aria-label="Add product"><Plus size={18} /></Button>
      </form>
      <p className="mt-2 text-xs text-brown-soft">Documents are drafted for the primary product. Changing it doesn&apos;t rewrite approved documents.</p>
    </Card>
  );
}

function EditProfile({ open, onClose, p, onSave }: { open: boolean; onClose: () => void; p: BusinessProfile; onSave: (patch: Partial<BusinessProfile>) => void }) {
  const init = useMemo(
    () => ({
      makerName: p.makerName ?? "",
      businessName: p.businessName ?? "",
      location: p.location ?? "",
      state: p.state ?? "",
      phone: p.phone ?? "",
      fssaiNumber: p.fssaiNumber ?? "",
      sellingPrice: p.sellingPrice ?? 0,
      dailyProduction: p.dailyProduction ?? 0,
      packSizeGrams: p.packSizeGrams ?? 0,
      kiranaContacts: p.kiranaContacts ?? 0,
      growthGoal: p.growthGoal ?? "",
    }),
    [p],
  );
  const [f, setF] = useState(init);
  const [err, setErr] = useState<string | null>(null);
  const reset = () => { setF(init); setErr(null); };
  useEffect(() => {
    if (open) { setF(init); setErr(null); }
  }, [open, init]);
  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Business details" wide>
      <div id="profile" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Your name"><input className={inputCls} value={f.makerName} onChange={(e) => setF({ ...f, makerName: e.target.value })} /></Field>
        <Field label="Business name"><input className={inputCls} value={f.businessName} onChange={(e) => setF({ ...f, businessName: e.target.value })} /></Field>
        <Field label="Town / city"><input className={inputCls} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
        <Field label="State"><input className={inputCls} value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })} /></Field>
        <Field label="Customer-care phone" hint="10-digit mobile number"><input inputMode="tel" className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/[^\d+ ]/g, "").slice(0, 15) })} /></Field>
        <Field label="FSSAI registration number" hint="Only after FSSAI issues it. 14 digits."><input inputMode="numeric" className={inputCls} value={f.fssaiNumber} onChange={(e) => setF({ ...f, fssaiNumber: e.target.value.replace(/\D/g, "").slice(0, 14) })} /></Field>
        <Field label="Local selling price (₹)"><input type="number" min={0} className={inputCls} value={f.sellingPrice} onChange={(e) => setF({ ...f, sellingPrice: Number(e.target.value) })} /></Field>
        <Field label="Packs per day (season)"><input type="number" min={0} className={inputCls} value={f.dailyProduction} onChange={(e) => setF({ ...f, dailyProduction: Number(e.target.value) })} /></Field>
        <Field label="Pack size (grams)"><input type="number" min={0} className={inputCls} value={f.packSizeGrams} onChange={(e) => setF({ ...f, packSizeGrams: Number(e.target.value) })} /></Field>
        <Field label="Kirana shopkeepers you know"><input type="number" min={0} className={inputCls} value={f.kiranaContacts} onChange={(e) => setF({ ...f, kiranaContacts: Number(e.target.value) })} /></Field>
        <Field label="Growth goal" className="sm:col-span-2"><input className={inputCls} value={f.growthGoal} onChange={(e) => setF({ ...f, growthGoal: e.target.value })} /></Field>
      </div>
      {err && <p className="mt-3 text-sm font-semibold text-red">{err}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => { reset(); onClose(); }}>Cancel</Button>
        <Button
          onClick={() => {
            if (f.fssaiNumber && f.fssaiNumber.length !== 14) return setErr("FSSAI numbers have 14 digits. Leave it blank until you have one.");
            const digits = f.phone.replace(/\D/g, "");
            if (f.phone && (digits.length < 10 || digits.length > 12)) return setErr("Please enter a valid phone number.");
            if ([f.sellingPrice, f.dailyProduction, f.packSizeGrams, f.kiranaContacts].some((n) => n < 0 || !Number.isFinite(n))) return setErr("Numbers can't be negative.");
            setErr(null);
            onSave({
              makerName: f.makerName.trim() || undefined,
              businessName: f.businessName.trim() || undefined,
              location: f.location.trim() || undefined,
              state: f.state.trim() || undefined,
              phone: f.phone.trim() || undefined,
              fssaiNumber: f.fssaiNumber || undefined,
              sellingPrice: f.sellingPrice || undefined,
              dailyProduction: f.dailyProduction || undefined,
              packSizeGrams: f.packSizeGrams || undefined,
              kiranaContacts: f.kiranaContacts,
              growthGoal: f.growthGoal.trim() || undefined,
            });
          }}
        >
          Save details
        </Button>
      </div>
    </Modal>
  );
}
