"use client";

import { motion } from "framer-motion";
import { Camera, Crown, GraduationCap, HandCoins, MapPin, PackageCheck, Plus, Store, Upload, Wallet } from "lucide-react";
import { useState } from "react";
import { NeedsWorkspace } from "@/components/AppShell";
import { Badge, Button, Card, Disclaimer, Field, inputCls, LinkButton, Modal, PageHeader } from "@/components/ui";
import { DEMO_SAATHI, nextSaathiStatus, SAATHI_FLOW, SAATHI_STATUS_LABEL, TASK_TEMPLATES } from "@/lib/services/saathi";
import { useMohar } from "@/lib/store";
import type { SaathiTask, Workspace } from "@/lib/types";
import { cn, inr, timeLabel } from "@/lib/utils";

const TYPE_ICON = { photography: Camera, kirana_visit: Store, listing_upload: Upload, packaging: PackageCheck };
const ACTION: Record<string, string> = { available: "Accept task", accepted: "Start work", in_progress: "Mark completed" };

export default function SaathiPage() {
  return (
    <NeedsWorkspace>
      <Saathi />
    </NeedsWorkspace>
  );
}

function Saathi() {
  const { ws, advanceTask } = useMohar();
  const w = ws as Workspace;
  const [view, setView] = useState<"saathi" | "maker">("saathi");
  const [post, setPost] = useState(false);
  const earned = w.saathiTasks.filter((t) => t.status === "completed").reduce((s, t) => s + t.payment, 0);
  const pipeline = w.saathiTasks.filter((t) => t.status !== "available" && t.status !== "completed").reduce((s, t) => s + t.payment, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Mohar Saathi"
        title="Local students, paid per task"
        sub={`Mohar Saathis are college students in ${w.profile.location ?? "the maker's town"} who help with product photos, listing uploads, shop visits and packaging. Every maker who grows creates gig work nearby.`}
      />

      <div className="mb-5 grid gap-3 md:grid-cols-4">
        {[
          { i: Camera, t: "Product photography", p: "₹150" },
          { i: Upload, t: "Listing uploads", p: "₹200" },
          { i: Store, t: "Retail shop visits", p: "₹250" },
          { i: PackageCheck, t: "Packaging support", p: "₹180" },
        ].map((x) => (
          <div key={x.t} className="flex items-center gap-3 rounded-3xl border border-beige bg-white p-4 shadow-[var(--shadow-soft)]">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-cream text-red"><x.i size={19} /></span>
            <div>
              <div className="text-sm font-semibold">{x.t}</div>
              <div className="text-xs text-brown-soft">from {x.p} a task</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-full bg-beige p-1" role="tablist">
          {(["saathi", "maker"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cn("rounded-full px-4 py-2 text-sm font-semibold transition", view === v ? "bg-white text-red shadow" : "text-brown-soft")}
            >
              {v === "saathi" ? `Saathi view (${DEMO_SAATHI.name})` : `Maker view (${w.profile.makerName ?? "you"})`}
            </button>
          ))}
        </div>
        {view === "maker" && (
          <Button onClick={() => setPost(true)}><Plus size={18} /> Post a task</Button>
        )}
      </div>

      {view === "saathi" && (
        <Card className="mb-5 flex flex-col gap-4 bg-gradient-to-br from-white to-green-soft/60 sm:flex-row sm:items-center">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-green text-xl font-bold text-white">R</span>
          <div className="flex-1">
            <div className="flex items-center gap-2 font-semibold">{DEMO_SAATHI.name} <Badge tone="green"><GraduationCap size={12} /> Demo Saathi</Badge></div>
            <div className="text-sm text-brown-soft">{DEMO_SAATHI.college}</div>
          </div>
          <div className="flex gap-6">
            <div><div className="flex items-center gap-1 text-xs font-bold text-brown-soft"><Wallet size={13} /> Earned</div><div className="font-display text-2xl font-semibold text-green">{inr(earned)}</div></div>
            <div><div className="flex items-center gap-1 text-xs font-bold text-brown-soft"><HandCoins size={13} /> In progress</div><div className="font-display text-2xl font-semibold">{inr(pipeline)}</div></div>
          </div>
        </Card>
      )}

      {w.saathiTasks.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-brown-soft">No tasks yet. Tasks appear once Mohar knows your business, or post one yourself.</p>
          <Button className="mt-4" onClick={() => { setView("maker"); setPost(true); }}><Plus size={18} /> Post a task</Button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {w.saathiTasks.map((t, i) => (
            <TaskCard key={t.id} t={t} i={i} view={view} onAdvance={(s) => advanceTask(t.id, s)} />
          ))}
        </div>
      )}

      <Disclaimer className="mt-6">Illustrative tasks and people for this prototype — not real job postings. Payments are not processed. In the real product, Saathis are verified and paid per task through Mohar.</Disclaimer>

      <PostTask open={post} onClose={() => setPost(false)} />
    </div>
  );
}

function TaskCard({ t, i, view, onAdvance }: { t: SaathiTask; i: number; view: "saathi" | "maker"; onAdvance: (s: SaathiTask["status"]) => void }) {
  const Icon = TYPE_ICON[t.type];
  const step = SAATHI_FLOW.indexOf(t.status);
  const next = nextSaathiStatus(t.status);
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
      <Card className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-cream text-red"><Icon size={20} /></span>
          <div className="text-right">
            <div className="font-display text-2xl font-semibold text-green">{inr(t.payment)}</div>
            <div className="text-[11px] font-semibold text-brown-soft">per task</div>
          </div>
        </div>
        <h3 className="mt-3 text-lg leading-snug font-semibold">{t.title}</h3>
        <p className="mt-1 flex-1 text-sm text-brown-soft">{t.detail}</p>
        <div className="mt-3 flex items-center gap-1.5 text-sm"><MapPin size={14} className="text-red" /> {t.location}</div>

        <ol className="mt-4 grid grid-cols-4 gap-1">
          {SAATHI_FLOW.map((s, k) => (
            <li key={s} className="text-center">
              <span className={cn("mx-auto mb-1 block h-1.5 rounded-full", k <= step ? (t.status === "completed" ? "bg-green" : "bg-red") : "bg-beige")} />
              <span className={cn("text-[10.5px] font-semibold", k === step ? "text-brown" : "text-brown-soft")}>{SAATHI_STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
        {t.saathiName && t.status !== "available" && <div className="mt-2 text-xs text-brown-soft">Saathi: <b>{t.saathiName}</b> · updated {timeLabel(t.updatedAt)}</div>}

        <div className="mt-4 flex gap-2">
          {view === "saathi" && next && (
            <Button size="sm" variant={next === "completed" ? "green" : "primary"} onClick={() => onAdvance(next)}>{ACTION[t.status]}</Button>
          )}
          {view === "saathi" && t.status === "accepted" && (
            <Button size="sm" variant="ghost" onClick={() => onAdvance("available")}>Release</Button>
          )}
          {t.status === "completed" && <Badge tone="green">Done — {inr(t.payment)} earned</Badge>}
          {view === "maker" && t.status !== "completed" && (
            <span className="text-sm text-brown-soft">{t.status === "available" ? "Waiting for a Saathi to accept" : `${t.saathiName} is on it`}</span>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

function PostTask({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ws, postTask } = useMohar();
  const [type, setType] = useState<SaathiTask["type"]>("photography");
  const [title, setTitle] = useState("");
  const [payment, setPayment] = useState<number>(TASK_TEMPLATES.photography.payment);
  if (!ws) return null;
  const premium = ws.premium.active;
  return (
    <Modal open={open} onClose={onClose} title="Book a Mohar Saathi">
      {!premium ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl bg-turmeric-soft p-4 text-[#6e4a10]">
            <Crown className="mt-0.5 shrink-0" />
            <p className="text-sm">Booking Saathi tasks is part of <b>Mohar Premium</b> (₹199/month). In demo mode you can upgrade for free — no payment is taken.</p>
          </div>
          <LinkButton href="/premium" className="w-full">See Premium</LinkButton>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (payment < 50 || payment > 5000) return;
            postTask({ type, title: title.trim() || undefined, payment });
            setTitle("");
            onClose();
          }}
        >
          <Field label="What do you need?">
            <select className={inputCls} value={type} onChange={(e) => { const t = e.target.value as SaathiTask["type"]; setType(t); setPayment(TASK_TEMPLATES[t].payment); }}>
              {(Object.keys(TASK_TEMPLATES) as SaathiTask["type"][]).map((k) => <option key={k} value={k}>{TASK_TEMPLATES[k].label}</option>)}
            </select>
          </Field>
          <Field label="Title (optional)" hint="Leave blank and Mohar writes it from your business details.">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
          </Field>
          <Field label="Payment (₹)" hint="Between ₹50 and ₹5,000">
            <input type="number" min={50} max={5000} className={inputCls} value={payment} onChange={(e) => setPayment(Number(e.target.value))} />
            {(payment < 50 || payment > 5000) && <span className="text-xs text-red">Enter an amount between ₹50 and ₹5,000</span>}
          </Field>
          <Button type="submit" className="w-full">Post task</Button>
        </form>
      )}
    </Modal>
  );
}
