"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  CheckCircle2,
  Crown,
  FileText,
  Home,
  Info,
  MessageCircle,
  MoreHorizontal,
  RotateCcw,
  Sprout,
  TriangleAlert,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DEMO_PROFILE_ID } from "@/lib/services/profile";
import { approvedCount } from "@/lib/services/deliverables";
import { useMohar } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button, LinkButton, Modal, Seal } from "./ui";

export const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/chat", label: "Talk to Mohar", short: "Chat", icon: MessageCircle },
  { href: "/growth", label: "Growth Plan", short: "Growth", icon: Sprout },
  { href: "/documents", label: "My Documents", short: "Docs", icon: FileText },
  { href: "/business", label: "My Business", short: "Business", icon: Briefcase },
  { href: "/saathi", label: "Mohar Saathi", short: "Saathi", icon: Users },
  { href: "/premium", label: "Premium", short: "Premium", icon: Crown },
];

const MOBILE_MAIN = ["/chat", "/growth", "/documents", "/business"];

function Toaster() {
  const { toasts } = useMohar();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3 sm:top-auto sm:bottom-6 sm:right-6 sm:left-auto sm:items-end" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-brown px-4 py-3 text-[15px] text-cream shadow-[var(--shadow-lift)]"
          >
            {t.tone === "success" ? <CheckCircle2 size={18} className="text-[#7fd8b6]" /> : t.tone === "warn" ? <TriangleAlert size={18} className="text-turmeric" /> : <Info size={18} className="text-[#f3c7a0]" />}
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function WorkspaceChip() {
  const { ws, state, switchWorkspace, resetDemo } = useMohar();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  if (!ws) return null;
  const others = Object.values(state.workspaces).filter((w) => w.profile.id !== ws.profile.id);
  const name = ws.profile.businessName || (ws.profile.makerName ? `${ws.profile.makerName}'s business` : "New business");
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex min-w-0 items-center gap-2 rounded-full border border-sand bg-white py-1 pr-3 pl-1 text-left text-sm hover:border-red/40">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-red text-xs font-bold text-white">{(ws.profile.makerName ?? "M")[0]}</span>
        <span className="truncate font-semibold">{name}</span>
        {ws.profile.isDemo && <span className="rounded-full bg-turmeric-soft px-1.5 text-[11px] font-bold text-[#8a5a0b]">DEMO</span>}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Business profiles">
        <p className="mb-4 text-sm text-brown-soft">Each profile keeps its own chat, documents and tasks, stored only in this browser.</p>
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-2xl border-2 border-red/40 bg-white p-3">
            <div>
              <div className="font-semibold">{name}</div>
              <div className="text-xs text-brown-soft">Active · {approvedCount(ws.deliverables)}/4 documents approved</div>
            </div>
            {ws.profile.id === DEMO_PROFILE_ID && (
              <Button size="sm" variant="secondary" onClick={() => { resetDemo(); setOpen(false); router.push("/chat"); }}>
                <RotateCcw size={15} /> Reset demo
              </Button>
            )}
          </div>
          {others.map((w) => (
            <button
              key={w.profile.id}
              onClick={() => { switchWorkspace(w.profile.id); setOpen(false); }}
              className="flex w-full items-center justify-between rounded-2xl border border-sand bg-white p-3 text-left hover:border-red/40"
            >
              <div>
                <div className="font-semibold">{w.profile.businessName || w.profile.makerName || "New business"}</div>
                <div className="text-xs text-brown-soft">{w.profile.isDemo ? "Illustrative demo" : "Your business"}</div>
              </div>
              <span className="text-sm font-semibold text-red">Switch</span>
            </button>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <LinkButton href="/?start=1" variant="outline" size="sm">+ Start a new business</LinkButton>
        </div>
      </Modal>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ws, hydrated, resetDemo } = useMohar();
  const [more, setMore] = useState(false);
  const router = useRouter();
  const isHome = pathname === "/";
  const isChat = pathname.startsWith("/chat");

  if (isHome) {
    return (
      <>
        {children}
        <Toaster />
      </>
    );
  }

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-beige bg-white/70 px-4 py-5 backdrop-blur lg:flex">
        <Link href="/" className="mb-7 flex items-center gap-3 px-2">
          <Seal size={44} />
          <div>
            <div className="font-display text-xl leading-none font-semibold">Mohar</div>
            <div className="mt-1 text-xs text-brown-soft">Ghar ki rasoi se, har shelf tak</div>
          </div>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-semibold transition",
                active(n.href) ? "bg-red text-white shadow-[0_8px_18px_-10px_rgb(184_50_40/0.8)]" : "text-brown-soft hover:bg-beige/60 hover:text-brown",
              )}
            >
              <n.icon size={19} />
              {n.label}
            </Link>
          ))}
        </nav>
        {ws?.profile.isDemo && (
          <button onClick={() => { resetDemo(); router.push("/chat"); }} className="mb-3 flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold text-brown-soft hover:bg-beige/60">
            <RotateCcw size={16} /> Reset Sunita&apos;s demo
          </button>
        )}
        <div className="rounded-2xl bg-cream p-3 text-xs leading-relaxed text-brown-soft">
          Mohar is an AI assistant. It drafts and plans; nothing is submitted or published without your approval.
        </div>
      </aside>

      {/* top bar */}
      <header className={cn("sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-beige bg-cream/90 px-4 py-2.5 backdrop-blur sm:px-6", isChat && "max-lg:hidden")}>
        <Link href="/" className="flex items-center gap-2 lg:hidden">
          <Seal size={34} />
          <span className="font-display text-lg font-semibold">Mohar</span>
        </Link>
        <div className="hidden text-sm text-brown-soft lg:block">{NAV.find((n) => active(n.href))?.label}</div>
        <WorkspaceChip />
      </header>

      <main className={cn(isChat ? "" : "mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:pb-12")}>
        {!hydrated ? (
          <div className="grid min-h-[60vh] place-items-center"><Seal size={64} className="animate-pulse" /></div>
        ) : (
          <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            {children}
          </motion.div>
        )}
      </main>

      {/* mobile bottom nav */}
      <nav className={cn("fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-beige bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden", isChat && "hidden")}>
        {NAV.filter((n) => MOBILE_MAIN.includes(n.href)).map((n) => (
          <Link key={n.href} href={n.href} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", active(n.href) ? "text-red" : "text-brown-soft")}>
            <n.icon size={21} />
            {n.short}
          </Link>
        ))}
        <button onClick={() => setMore(true)} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", ["/saathi", "/premium"].some(active) ? "text-red" : "text-brown-soft")}>
          <MoreHorizontal size={21} />
          More
        </button>
      </nav>
      <Modal open={more} onClose={() => setMore(false)} title="More">
        <div className="grid gap-2">
          {NAV.filter((n) => !MOBILE_MAIN.includes(n.href)).map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMore(false)} className="flex items-center gap-3 rounded-2xl border border-sand bg-white p-3.5 font-semibold">
              <n.icon size={20} className="text-red" /> {n.label}
            </Link>
          ))}
          {ws?.profile.isDemo && (
            <button onClick={() => { resetDemo(); setMore(false); router.push("/chat"); }} className="flex items-center gap-3 rounded-2xl border border-sand bg-white p-3.5 text-left font-semibold">
              <RotateCcw size={20} className="text-red" /> Reset Sunita&apos;s demo
            </button>
          )}
        </div>
      </Modal>
      <Toaster />
    </div>
  );
}

/** Shown on inner pages when no business profile is active yet. */
export function NeedsWorkspace({ children }: { children: ReactNode }) {
  const { ws, loadDemo } = useMohar();
  const router = useRouter();
  if (ws) return <>{children}</>;
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <Seal size={88} className="mx-auto mb-5" />
      <h2 className="font-display text-2xl font-semibold">Let&apos;s meet your business first</h2>
      <p className="mt-2 text-brown-soft">Start a conversation with Mohar, or explore the illustrative demo of Sunita&apos;s Kitchen from Nashik.</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Button onClick={() => { loadDemo(); }}>Explore Sunita&apos;s Demo</Button>
        <Button variant="secondary" onClick={() => router.push("/?start=1")}>Start with my business</Button>
      </div>
    </div>
  );
}
