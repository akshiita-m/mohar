"use client";

import { motion } from "framer-motion";
import { Check, ChevronDown, Clock, Lock, MessageCircle, Minus, Plus, Scale, Sparkles, Target } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { NeedsWorkspace } from "@/components/AppShell";
import { Badge, Button, Card, Disclaimer, LinkButton, Modal, PageHeader } from "@/components/ui";
import { recommendationSummary, recommendGrowthPaths } from "@/lib/services/growth";
import { useMohar } from "@/lib/store";
import type { GrowthPath, Workspace } from "@/lib/types";
import { cn } from "@/lib/utils";

const DIFF_TONE = { Easy: "green", Medium: "gold", Hard: "red" } as const;

export default function GrowthPage() {
  return (
    <NeedsWorkspace>
      <Growth />
    </NeedsWorkspace>
  );
}

function Growth() {
  const { ws } = useMohar();
  const w = ws as Workspace;
  const paths = useMemo(() => recommendGrowthPaths(w.profile), [w.profile]);
  const [compare, setCompare] = useState(false);

  if (!w.chat.onboardingComplete) {
    return (
      <div className="mx-auto max-w-lg py-14 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-beige text-brown-soft">
          <Lock size={28} />
        </div>
        <h1 className="font-display text-3xl font-semibold">Your growth plan is almost ready</h1>
        <p className="mt-2 text-brown-soft">Mohar needs a few more answers about your business before it can rank the five paths for you.</p>
        <LinkButton href="/chat" className="mt-6">Continue the conversation</LinkButton>
      </div>
    );
  }

  const selected = w.growth.selectedPathId;
  return (
    <div>
      <PageHeader
        eyebrow="Growth plan"
        title={<>Five ways to sell beyond {w.profile.location ?? "your town"}</>}
        sub="Ranked from what Mohar knows about your business. Each card shows the good, the hard and what you'll need. You decide."
        right={
          <Button variant="secondary" onClick={() => setCompare(true)}>
            <Scale size={18} /> Compare all paths
          </Button>
        }
      />

      <Card className="mb-6 flex items-start gap-4 border-red/20 bg-gradient-to-br from-white to-red-soft/40">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red text-white">
          <Sparkles size={22} />
        </div>
        <div>
          <div className="text-sm font-bold text-red">Mohar recommends</div>
          <p className="mt-0.5 text-lg leading-snug font-semibold">{recommendationSummary(w.profile, paths, "en")}</p>
          {selected && (
            <p className="mt-2 text-sm text-brown-soft">
              You chose <b className="text-brown">{paths.find((p) => p.id === selected)?.name}</b>. You can switch paths any time; approved documents stay approved.
            </p>
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {paths.map((p, i) => (
          <PathCard key={p.id} p={p} index={i} selected={selected === p.id} />
        ))}
        <Disclaimer className="self-start lg:col-span-1">
          Platform names are shown to explain options. Mohar is not affiliated with Amazon, Blinkit, Zepto or ONDC, and no platform has approved this business. Fit scores are rule-based estimates from your answers.
        </Disclaimer>
      </div>

      <Modal open={compare} onClose={() => setCompare(false)} title="Compare all paths" wide>
        <CompareTable paths={paths} />
      </Modal>
    </div>
  );
}

function PathCard({ p, index, selected }: { p: GrowthPath; index: number; selected: boolean }) {
  const { selectPath, explorePath } = useMohar();
  const router = useRouter();
  const [open, setOpen] = useState(index < 2);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Card className={cn("relative h-full transition", selected && "ring-2 ring-green", p.recommended && !selected && "ring-2 ring-red/50")}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-brown-soft">#{index + 1}</span>
              {p.recommended && <Badge tone="red">Recommended start</Badge>}
              {selected && <Badge tone="green"><Check size={12} /> Your choice</Badge>}
              <Badge tone={DIFF_TONE[p.difficulty]}>{p.difficulty}</Badge>
            </div>
            <h3 className="font-display text-xl font-semibold">{p.name}</h3>
          </div>
          <div className="text-right">
            <div className="font-display text-2xl font-semibold text-red">{p.fitScore}</div>
            <div className="text-[11px] font-semibold text-brown-soft">fit score</div>
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-beige">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-turmeric to-red" initial={{ width: 0 }} animate={{ width: `${p.fitScore}%` }} transition={{ duration: 0.8, delay: 0.2 + index * 0.05 }} />
        </div>
        <p className="mt-3 text-[15px] text-brown-soft">{p.explanation}</p>

        {p.fitReasons.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {p.fitReasons.map((r) => (
              <span key={r} className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold">{r}</span>
            ))}
          </div>
        )}

        <button
          onClick={() => { setOpen(!open); explorePath(p.id); }}
          className="mt-4 flex w-full items-center justify-between border-t border-beige pt-3 text-sm font-bold text-brown"
        >
          Advantages, challenges and requirements
          <ChevronDown size={18} className={cn("transition", open && "rotate-180")} />
        </button>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 grid gap-4 sm:grid-cols-2">
            <List title="Advantages" items={p.advantages} icon={<Plus size={14} />} tone="text-green bg-green-soft" />
            <List title="Challenges" items={p.disadvantages} icon={<Minus size={14} />} tone="text-red bg-red-soft" />
            <div className="sm:col-span-2">
              <List title="You'll need" items={p.requirements} icon={<Check size={14} />} tone="text-[#8a5a0b] bg-turmeric-soft" />
            </div>
            <div className="flex items-center gap-2 text-sm text-brown-soft sm:col-span-2">
              <Clock size={15} /> Time to start: <b className="text-brown">{p.timeToStart}</b>
            </div>
          </motion.div>
        )}

        <div className="mt-4 rounded-2xl bg-cream p-3 text-sm">
          <div className="flex items-center gap-1.5 font-bold"><Target size={15} className="text-red" /> Suggested next step</div>
          <p className="mt-0.5 text-brown-soft">{p.nextStep}</p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant={selected ? "green" : "primary"}
            onClick={() => {
              if (!selected) selectPath(p.id);
              router.push("/documents");
            }}
          >
            {selected ? <><Check size={18} /> Chosen — view documents</> : "Choose this path"}
          </Button>
          <Button variant="ghost" onClick={() => router.push(`/chat?ask=${p.id}`)}>
            <MessageCircle size={18} /> Ask Mohar
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}

function List({ title, items, icon, tone }: { title: string; items: string[]; icon: React.ReactNode; tone: string }) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-bold tracking-wider text-brown-soft uppercase">{title}</div>
      <ul className="space-y-1.5">
        {items.map((x) => (
          <li key={x} className="flex items-start gap-2 text-[15px]">
            <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full", tone)}>{icon}</span>
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CompareTable({ paths }: { paths: GrowthPath[] }) {
  const rows: { label: string; get: (p: GrowthPath) => React.ReactNode }[] = [
    { label: "Fit score", get: (p) => <b className="text-red">{p.fitScore}/100</b> },
    { label: "Difficulty", get: (p) => <Badge tone={DIFF_TONE[p.difficulty]}>{p.difficulty}</Badge> },
    { label: "Time to start", get: (p) => p.timeToStart },
    { label: "Best for", get: (p) => p.advantages[0] },
    { label: "Main challenge", get: (p) => p.disadvantages[0] },
    { label: "Needs", get: (p) => p.requirements.join(", ") },
    { label: "Next step", get: (p) => p.nextStep },
  ];
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 bg-cream p-2" />
            {paths.map((p) => (
              <th key={p.id} className="p-2 text-left align-bottom font-display text-base font-semibold">
                {p.recommended && <div className="mb-1"><Badge tone="red">Recommended</Badge></div>}
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td className="sticky left-0 border-t border-beige bg-cream p-2 font-bold text-brown-soft">{r.label}</td>
              {paths.map((p) => (
                <td key={p.id} className="border-t border-beige bg-white p-2 align-top">{r.get(p)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
