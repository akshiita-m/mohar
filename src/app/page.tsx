"use client";

import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Brain, FileCheck2, Languages, MessageCircle, Mic, PlayCircle, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Modal, Seal } from "@/components/ui";
import { useMohar } from "@/lib/store";
import type { Lang } from "@/lib/types";

const LANGS: { id: Lang; label: string; sub: string }[] = [
  { id: "hi", label: "हिंदी", sub: "Hinglish mein baat" },
  { id: "en", label: "English", sub: "Simple English" },
  { id: "mr", label: "मराठी", sub: "मराठीत बोलूया" },
];

const STATS = [
  { v: "~25 lakh", l: "informal food processing units in India", s: "MoFPI, PMFME (NSSO data)" },
  { v: "500M+", l: "Indians on WhatsApp", s: "Industry estimates" },
  { v: "$13–14B", l: "quick-commerce sales, FY26", s: "Redseer, 2026" },
  { v: "₹1.5 cr", l: "turnover now under FSSAI Basic Registration", s: "FSSAI order, Mar 2026" },
];

const JARS = ["aam", "nimbu", "mirchi"];

export default function Welcome() {
  const { startNew, loadDemo, ws, hydrated } = useMohar();
  const router = useRouter();
  const [pick, setPick] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("start")) setPick(true);
  }, []);

  const begin = (lang: Lang) => {
    startNew(lang);
    setPick(false);
    router.push("/chat");
  };
  const demo = () => {
    loadDemo();
    router.push("/chat");
  };

  return (
    <div className="min-h-dvh overflow-x-hidden">
      {/* top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2.5">
          <Seal size={42} />
          <span className="font-display text-xl font-semibold">Mohar</span>
          <span className="hidden text-lg text-brown-soft sm:inline">मोहर</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-sand bg-white px-3 py-1 text-xs font-bold tracking-wide text-brown-soft md:inline">TECH4BHARAT · 6.3 · AGENTIC AI</span>
          {hydrated && ws && (
            <Link href="/business" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-red shadow-[var(--shadow-soft)]">
              Continue{ws.profile.makerName ? ` as ${ws.profile.makerName}` : ""} →
            </Link>
          )}
        </div>
      </header>

      {/* hero */}
      <section className="relative">
        <div className="motif pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pt-6 pb-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-green shadow-[var(--shadow-soft)]">
              <MessageCircle size={16} /> An AI growth coach that lives on WhatsApp
            </div>
            <h1 className="font-display text-[42px] leading-[1.05] font-semibold text-brown sm:text-6xl">
              Ghar ki rasoi se, <span className="text-red">har shelf tak.</span>
            </h1>
            <p className="mt-2 text-lg text-brown-soft">From the home kitchen to every shelf in India.</p>
            <p className="mt-5 max-w-xl text-lg leading-relaxed">
              Your business deserves to grow beyond your neighbourhood. Meet Mohar, your AI business growth partner.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={() => setPick(true)}>
                Start growing with Mohar <ArrowRight size={20} />
              </Button>
              <Button size="lg" variant="secondary" onClick={demo}>
                <PlayCircle size={20} className="text-red" /> Explore Sunita&apos;s Demo
              </Button>
            </div>
            <p className="mt-5 flex items-start gap-2 text-sm text-brown-soft">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-green" />
              Mohar is an AI assistant, not a person. It drafts and plans; you approve everything before anything goes out.
            </p>
          </motion.div>

          {/* phone preview */}
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="relative mx-auto w-full max-w-[360px]">
            <motion.div
              className="absolute -top-8 -right-6 z-10 hidden sm:block"
              animate={{ rotate: [0, 6, 0] }}
              transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
            >
              <Seal size={110} className="drop-shadow-xl" />
            </motion.div>
            <div className="overflow-hidden rounded-[2.2rem] border-[7px] border-brown bg-chat shadow-[var(--shadow-lift)]">
              <div className="flex items-center gap-2.5 bg-green px-4 py-3 text-white">
                <Seal size={34} className="rounded-full bg-white" />
                <div>
                  <div className="font-semibold leading-tight">Mohar</div>
                  <div className="text-xs opacity-85">online · AI assistant</div>
                </div>
              </div>
              <div className="chat-wall space-y-2 px-3 py-4 text-[14px]">
                <Bubble who="m">Namaste! Main Mohar hoon, ek AI assistant. Main aapki business badhane mein madad karungi.</Bubble>
                <Bubble who="m">Bataiye, aap kya banati hain?</Bubble>
                <Bubble who="u">Aam aur nimbu ka achaar.</Bubble>
                <Bubble who="m">Wah! Ek din mein lagbhag kitne jar bana leti hain?</Bubble>
                <Bubble who="u" voice>30 ke aas paas</Bubble>
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <div className="mb-2 text-xs font-bold text-red">MOHAR IS PREPARING</div>
                  {["Marketplace listing", "Product label", "Price & profit sheet", "FSSAI draft"].map((t, i) => (
                    <div key={t} className="flex items-center justify-between py-0.5 text-[13px]">
                      <span>{t}</span>
                      <span className={i < 2 ? "font-bold text-green" : "text-brown-soft"}>{i < 2 ? "✓ ready" : "…"}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-center gap-3">
              {JARS.map((j, i) => (
                <motion.img
                  key={j}
                  src={`/img/jar-${j}.png`}
                  alt={`${j} achaar jar illustration`}
                  className="h-20 w-auto"
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 + i * 0.12 }}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* talk / think / do */}
      <section className="bg-white/60 py-14">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-display text-3xl font-semibold">An agent, not just a chatbot</h2>
          <p className="mt-2 max-w-2xl text-brown-soft">Mohar listens, plans the next step from what it remembers about your business, then does the paperwork with you.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { icon: Languages, t: "Talk", d: "Text and voice notes in Hindi, English or Marathi. One question at a time.", items: ["Chat", "Voice notes", "Language follows you"] },
              { icon: Brain, t: "Think", d: "Business memory of your products, costs and goals. Ranks five ways to grow.", items: ["Business memory", "Growth-path ranking", "Next-step planner"] },
              { icon: Wrench, t: "Do", d: "Drafts your listing, label, price sheet and FSSAI form. You approve each one.", items: ["Listing builder", "Label drafter", "Price calculator", "FSSAI pre-fill"] },
            ].map((c) => (
              <div key={c.t} className="rounded-3xl border border-beige bg-cream p-6">
                <div className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-red text-white">
                  <c.icon size={22} />
                </div>
                <div className="font-display text-2xl font-semibold">{c.t}</div>
                <p className="mt-1.5 text-brown-soft">{c.d}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {c.items.map((x) => (
                    <span key={x} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold">{x}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-green/30 bg-green-soft/60 p-4 text-[15px] text-[#0f5e47]">
            <FileCheck2 className="mt-0.5 shrink-0" size={20} />
            She approves every label, price and listing before anything goes out. Certifying food safety and shelf life stays with FSSAI and accredited labs.
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.v} className="rounded-3xl bg-white p-5 shadow-[var(--shadow-soft)]">
              <div className="font-display text-3xl font-semibold text-red">{s.v}</div>
              <div className="mt-1 font-semibold">{s.l}</div>
              <div className="mt-2 text-xs text-brown-soft">{s.s}</div>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <Seal size={72} />
          <p className="max-w-lg text-brown-soft">25 lakh home kitchens. Each one a WhatsApp message away from a shelf outside its town.</p>
          <Button size="lg" onClick={demo}>
            <PlayCircle size={20} /> Explore Sunita&apos;s Demo
          </Button>
          <p className="text-xs text-brown-soft">Sunita is an illustrative persona. All demo data is illustrative.</p>
        </div>
      </section>

      <Modal open={pick} onClose={() => setPick(false)} title="Choose your language">
        <p className="mb-4 text-brown-soft">Mohar will talk to you in this language. You can switch any time, even mid-conversation.</p>
        <div className="grid gap-3">
          {LANGS.map((l) => (
            <button
              key={l.id}
              onClick={() => begin(l.id)}
              className="group flex items-center justify-between rounded-2xl border-2 border-sand bg-white px-5 py-4 text-left transition hover:border-red"
            >
              <div>
                <div className="text-2xl font-bold">{l.label}</div>
                <div className="text-sm text-brown-soft">{l.sub}</div>
              </div>
              <ArrowRight className="text-brown-soft transition group-hover:translate-x-1 group-hover:text-red" />
            </button>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-2 rounded-2xl bg-white p-3 text-sm text-brown-soft">
          <BadgeCheck size={18} className="shrink-0 text-green" />
          “Namaste! Main Mohar hoon, ek AI assistant. Main aapki business badhane mein madad karungi.”
        </div>
        <button onClick={() => { setPick(false); demo(); }} className="mt-4 w-full text-center text-sm font-semibold text-red">
          Or explore Sunita&apos;s demo instead →
        </button>
      </Modal>
    </div>
  );
}

function Bubble({ who, children, voice }: { who: "m" | "u"; children: React.ReactNode; voice?: boolean }) {
  return (
    <div className={who === "m" ? "flex" : "flex justify-end"}>
      <div className={`max-w-[85%] rounded-2xl px-3 py-2 shadow-sm ${who === "m" ? "rounded-tl-md bg-white" : "rounded-tr-md bg-[#d9f2dd]"}`}>
        {voice && (
          <div className="mb-1 flex items-center gap-1.5 text-green">
            <Mic size={13} />
            <div className="flex h-4 items-center gap-[2px]">
              {[5, 9, 6, 12, 8, 4, 10, 7].map((h, i) => (
                <span key={i} className="w-[2px] rounded bg-green/70" style={{ height: h }} />
              ))}
            </div>
            <span className="text-[11px] text-brown-soft">0:04</span>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
