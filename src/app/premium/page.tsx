"use client";

import { Building2, CalendarClock, Check, Crown, PhoneCall, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { useState } from "react";
import { NeedsWorkspace } from "@/components/AppShell";
import { Badge, Button, Card, Disclaimer, Modal, PageHeader } from "@/components/ui";
import { computeNextSteps } from "@/lib/services/planner";
import { useMohar } from "@/lib/store";
import type { Workspace } from "@/lib/types";
import { cn } from "@/lib/utils";

const MENTORS = [
  { n: "Mentor A (illustrative)", r: "20 years in pickle & preserves trade, Pune", t: "Pricing for retail chains" },
  { n: "Mentor B (illustrative)", r: "Former category buyer, gourmet foods", t: "Getting onto marketplace shelves" },
  { n: "Mentor C (illustrative)", r: "Runs a women-led papad cooperative", t: "Scaling production with a team" },
];

export default function PremiumPage() {
  return (
    <NeedsWorkspace>
      <Premium />
    </NeedsWorkspace>
  );
}

function Premium() {
  const { ws, setPremium, toast } = useMohar();
  const w = ws as Workspace;
  const [checkout, setCheckout] = useState(false);
  const [callPreview, setCallPreview] = useState(false);
  const [requested, setRequested] = useState<string[]>([]);
  const active = w.premium.active;
  const agenda = computeNextSteps(w).filter((s) => !s.autoDone && !w.nextStepsDone.includes(s.id)).slice(0, 3);

  return (
    <div>
      <PageHeader eyebrow="Membership" title="Free to start. Paid as she grows." sub="Every maker gets Mohar free. Premium adds a coach who calls you, real mentors and booked help from Saathis." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Plan
          name="Free"
          price="₹0"
          per="for every maker"
          items={["Chat with Mohar", "Voice-note interaction", "Five growth paths", "Pricing support", "Paperwork assistance"]}
          cta={active ? <Button variant="secondary" className="w-full" onClick={() => setPremium(false)}>Switch to Free</Button> : <Button variant="secondary" className="w-full" disabled>Your current plan</Button>}
        />
        <Plan
          highlight
          name="Premium"
          price="₹199"
          per="a month"
          items={["Everything in Free", "Proactive follow-up calls (simulated)", "Human food-trade mentor connections", "Mohar Saathi task booking", "Additional business growth support"]}
          cta={active ? <Button variant="green" className="w-full" disabled><Check size={18} /> Active (demo)</Button> : <Button className="w-full" onClick={() => setCheckout(true)}><Crown size={18} /> Upgrade to Premium</Button>}
        />
        <Plan
          name="B2B"
          price="Buyers pay"
          per="not the maker"
          icon={<Building2 size={20} />}
          items={["Marketplaces and quick-commerce platforms", "Retail chains and D2C brands", "Listing-ready local supplier discovery", "A feed of verified makers with approved documents"]}
          cta={<Button variant="outline" className="w-full" onClick={() => toast("Thanks! B2B interest noted (demo — nothing was sent)", "info")}>Register buyer interest</Button>}
        />
      </div>

      {active && (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <Card>
            <div className="flex items-center gap-2"><PhoneCall className="text-red" size={20} /><h2 className="font-display text-xl font-semibold">Next follow-up call</h2><Badge tone="gold">Simulated</Badge></div>
            <div className="mt-3 flex items-center gap-2 text-lg font-semibold">
              <CalendarClock size={19} className="text-brown-soft" />
              {w.premium.nextCallAt ? new Date(w.premium.nextCallAt).toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Tomorrow, 11:00 am"}
            </div>
            <div className="mt-4 text-sm font-bold text-brown-soft">Mohar will talk about</div>
            <ul className="mt-1 space-y-1.5">
              {agenda.length ? agenda.map((a) => <li key={a.id} className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-green" />{a.title}</li>) : <li>Checking in on your first sales</li>}
            </ul>
            <Button variant="secondary" className="mt-4" onClick={() => setCallPreview(true)}>Preview the call</Button>
            <p className="mt-3 text-xs text-brown-soft">In production, calls go out through Exotel with speech in her language. No call is placed in this prototype.</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2"><UserRound className="text-red" size={20} /><h2 className="font-display text-xl font-semibold">Food-trade mentors</h2></div>
            <ul className="mt-3 space-y-3">
              {MENTORS.map((m) => (
                <li key={m.n} className="flex items-center justify-between gap-3 rounded-2xl bg-cream p-3">
                  <div>
                    <div className="font-semibold">{m.n}</div>
                    <div className="text-sm text-brown-soft">{m.r}</div>
                    <div className="text-xs text-brown-soft">Can help with: {m.t}</div>
                  </div>
                  <Button size="sm" variant={requested.includes(m.n) ? "green" : "outline"} disabled={requested.includes(m.n)} onClick={() => { setRequested([...requested, m.n]); toast("Introduction requested (demo)"); }}>
                    {requested.includes(m.n) ? "Requested" : "Request intro"}
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <Disclaimer className="mt-6">Demo mode: no real payment is taken and no subscription is created. Mentor names are placeholders.</Disclaimer>

      <Modal open={checkout} onClose={() => setCheckout(false)} title="Upgrade to Premium">
        <div className="rounded-2xl bg-white p-4">
          <div className="flex items-baseline justify-between"><span className="font-semibold">Mohar Premium</span><span className="font-display text-2xl font-semibold">₹199<span className="text-sm font-normal text-brown-soft">/month</span></span></div>
          <ul className="mt-3 space-y-1 text-sm">
            {["Proactive follow-up calls", "Mentor connections", "Saathi task booking"].map((x) => <li key={x} className="flex gap-2"><Check size={16} className="text-green" />{x}</li>)}
          </ul>
        </div>
        <Disclaimer className="mt-4"><ShieldCheck size={15} className="mr-1 inline" /> This is a simulated checkout. No payment details are collected and nothing is charged.</Disclaimer>
        <Button className="mt-4 w-full" onClick={() => { setPremium(true); setCheckout(false); }}><Sparkles size={18} /> Activate Premium (demo)</Button>
      </Modal>

      <Modal open={callPreview} onClose={() => setCallPreview(false)} title="Follow-up call preview">
        <Badge tone="gold">Simulated script</Badge>
        <div className="mt-3 space-y-2 text-[15px]">
          <p className="rounded-2xl bg-white p-3"><b>Mohar:</b> Namaste {w.profile.makerName ?? ""} ji, main Mohar bol rahi hoon — aapki AI assistant. Do minute baat kar sakti hain?</p>
          {agenda.slice(0, 2).map((a) => (
            <p key={a.id} className="rounded-2xl bg-white p-3"><b>Mohar:</b> {a.title}: {a.detail}</p>
          ))}
          <p className="rounded-2xl bg-white p-3"><b>Mohar:</b> Main yeh sab WhatsApp par bhi bhej deti hoon. Koi sawaal ho toh voice note bhejiye.</p>
        </div>
      </Modal>
    </div>
  );
}

function Plan({ name, price, per, items, cta, highlight, icon }: { name: string; price: string; per: string; items: string[]; cta: React.ReactNode; highlight?: boolean; icon?: React.ReactNode }) {
  return (
    <div className={cn("relative flex flex-col rounded-3xl border p-6", highlight ? "border-red bg-white shadow-[var(--shadow-lift)]" : "border-beige bg-white/80 shadow-[var(--shadow-soft)]")}>
      {highlight && <span className="absolute -top-3 left-6 rounded-full bg-red px-3 py-1 text-xs font-bold text-white">For growing makers</span>}
      <div className="flex items-center gap-2 text-sm font-bold tracking-wider text-red uppercase">{icon}{name}</div>
      <div className="mt-2 font-display text-4xl font-semibold">{price}</div>
      <div className="text-sm text-brown-soft">{per}</div>
      <ul className="mt-5 flex-1 space-y-2">
        {items.map((x) => <li key={x} className="flex gap-2 text-[15px]"><Check size={18} className="mt-0.5 shrink-0 text-green" />{x}</li>)}
      </ul>
      <div className="mt-6">{cta}</div>
    </div>
  );
}
