"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, CheckCheck, FileText, IndianRupee, Mic, Send, Sparkles, Sprout } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { NeedsWorkspace } from "@/components/AppShell";
import { Seal } from "@/components/ui";
import { VoiceSheet } from "@/components/VoiceSheet";
import { ASK_ABOUT_PATH, LANG_NAMES, PATH_NAMES } from "@/lib/ai/copy";
import { quickReplies, SLOT_ORDER } from "@/lib/ai/engine";
import { getBasePath } from "@/lib/services/growth";
import { calculatePricing, defaultPricingInputs } from "@/lib/services/pricing";
import { useMohar } from "@/lib/store";
import type { ChatMessage, GrowthPathId, Lang, Workspace } from "@/lib/types";
import { cn, inr, timeLabel } from "@/lib/utils";

export default function ChatPage() {
  return (
    <NeedsWorkspace>
      <Chat />
    </NeedsWorkspace>
  );
}

function Chat() {
  const { ws, typing, sendMessage, setLang, llm } = useMohar();
  const [text, setText] = useState("");
  const [voice, setVoice] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  const w = ws as Workspace;
  const lang = w.chat.lang;

  // "Ask Mohar" from the Growth Plan arrives as ?ask=<pathId>
  useEffect(() => {
    if (asked.current) return;
    const ask = new URLSearchParams(window.location.search).get("ask") as GrowthPathId | null;
    if (ask && PATH_NAMES.en[ask]) {
      asked.current = true;
      window.history.replaceState(null, "", "/chat");
      sendMessage(ASK_ABOUT_PATH[lang](PATH_NAMES[lang][ask]));
    }
  }, [sendMessage, lang]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [w.chat.messages.length, typing]);

  const quick = useMemo(() => (typing ? [] : quickReplies(w.chat)), [w.chat, typing]);
  const filled = SLOT_ORDER.length - (w.chat.onboardingComplete ? 0 : SLOT_ORDER.length - SLOT_ORDER.indexOf(w.chat.pendingSlot ?? SLOT_ORDER[0]));
  const progress = w.chat.onboardingComplete ? 1 : filled / SLOT_ORDER.length;

  const submit = (t: string) => {
    if (!t.trim() || typing) return;
    sendMessage(t);
    setText("");
  };

  return (
    <div className="flex h-dvh flex-col lg:h-[calc(100dvh-53px)]">
      {/* WhatsApp-style header */}
      <div className="flex items-center gap-3 bg-green px-3 py-2.5 text-white shadow-md sm:px-5">
        <Link href="/" className="rounded-full p-1 hover:bg-white/10 lg:hidden" aria-label="Back to home">
          <ArrowLeft size={22} />
        </Link>
        <div className="relative">
          <Seal size={40} className="rounded-full bg-white p-0.5" />
          <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-green bg-[#7fe0a8]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 font-semibold leading-tight">
            Mohar <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wide">AI</span>
          </div>
          <div className="truncate text-xs opacity-90">{typing ? "typing…" : "online · AI assistant, not a person"}</div>
        </div>
        <label className="sr-only" htmlFor="lang">Language</label>
        <select
          id="lang"
          value={lang}
          onChange={(e) => setLang(e.target.value as Lang)}
          className="rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold outline-none [&>option]:text-brown"
        >
          {(Object.keys(LANG_NAMES) as Lang[]).map((l) => (
            <option key={l} value={l}>{LANG_NAMES[l]}</option>
          ))}
        </select>
      </div>
      {!w.chat.onboardingComplete && (
        <div className="h-1 bg-green/20">
          <motion.div className="h-full bg-turmeric" animate={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
      )}

      {/* messages */}
      <div ref={scroller} className="chat-wall flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-1.5">
          <div className="mx-auto mb-3 max-w-md rounded-xl bg-turmeric-soft px-3 py-2 text-center text-xs text-[#6e4a10] shadow-sm">
            🔒 You are chatting with Mohar, an AI assistant. It remembers your business details in this browser. Nothing is sent to any marketplace or government site.
            {llm.available && <span className="mt-1 block font-semibold">Free-form answers powered by {llm.model}.</span>}
          </div>
          <AnimatePresence initial={false}>
            {w.chat.messages.map((m, i) => (
              <Message key={m.id} m={m} prev={w.chat.messages[i - 1]} ws={w} />
            ))}
          </AnimatePresence>
          {typing && (
            <div className="flex">
              <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-white px-4 py-3 shadow-sm">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="typing-dot h-2 w-2 rounded-full bg-brown-soft" style={{ animationDelay: `${i * 0.18}s` }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* quick replies + composer */}
      <div className="border-t border-beige bg-cream/95 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="mx-auto max-w-3xl">
          {quick.length > 0 && (
            <div className="no-scrollbar -mx-1 mb-2 flex gap-2 overflow-x-auto px-1 pb-1">
              {quick.map((q) => (
                <button
                  key={q}
                  onClick={() => submit(q)}
                  className="shrink-0 rounded-full border border-green/40 bg-white px-3.5 py-1.5 text-sm font-semibold text-green transition hover:bg-green hover:text-white"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit(text);
            }}
          >
            <div className="flex min-h-12 flex-1 items-center rounded-3xl bg-white px-4 shadow-sm">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={1000}
                placeholder={lang === "mr" ? "संदेश लिहा…" : lang === "en" ? "Type a message…" : "Message likhiye…"}
                className="w-full bg-transparent py-3 text-[16px] outline-none placeholder:text-brown-soft/60"
                aria-label="Message"
              />
            </div>
            {text.trim() ? (
              <button type="submit" disabled={typing} aria-label="Send" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green text-white shadow-md disabled:opacity-60">
                <Send size={20} />
              </button>
            ) : (
              <button type="button" onClick={() => setVoice(true)} aria-label="Record voice note" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green text-white shadow-md">
                <Mic size={22} />
              </button>
            )}
          </form>
        </div>
      </div>

      <VoiceSheet open={voice} onClose={() => setVoice(false)} lang={lang} onSend={(t, seconds, simulated) => sendMessage(t, { seconds, simulated })} />
    </div>
  );
}

function Message({ m, prev, ws }: { m: ChatMessage; prev?: ChatMessage; ws: Workspace }) {
  const mine = m.role === "user";
  const grouped = prev?.role === m.role;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn("flex", mine ? "justify-end" : "justify-start", !grouped && "mt-2")}
    >
      <div
        className={cn(
          "relative max-w-[86%] px-3 pt-2 pb-1.5 text-[15.5px] leading-snug shadow-sm sm:max-w-[72%]",
          mine ? "bg-[#d9f2dd]" : "bg-white",
          mine ? (grouped ? "rounded-2xl" : "rounded-2xl rounded-tr-md") : grouped ? "rounded-2xl" : "rounded-2xl rounded-tl-md",
        )}
      >
        {m.voice && (
          <div className="mb-1.5 flex items-center gap-2 text-green">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-green text-white">
              <Mic size={14} />
            </span>
            <div className="flex h-5 items-center gap-[2px]">
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={i} className="w-[2.5px] rounded bg-green/60" style={{ height: 4 + ((i * 5) % 16) }} />
              ))}
            </div>
            <span className="text-xs text-brown-soft">0:{String(m.voice.seconds).padStart(2, "0")}</span>
            {m.voice.simulated && <span className="rounded bg-turmeric-soft px-1 text-[10px] font-bold text-[#8a5a0b]">SIMULATED</span>}
          </div>
        )}
        {m.voice && <div className="mb-0.5 text-[11px] font-semibold text-brown-soft">Transcript</div>}
        <div className="whitespace-pre-wrap">{m.text}</div>
        {m.attachment && <Attachment a={m.attachment} ws={ws} />}
        <div className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-brown-soft">
          {m.source === "llm" && <Sparkles size={11} className="text-turmeric" />}
          {timeLabel(m.at)}
          {mine && (m.voice ? <Check size={14} className="text-[#34b7f1]" /> : <CheckCheck size={14} className="text-[#34b7f1]" />)}
        </div>
      </div>
    </motion.div>
  );
}

function Attachment({ a, ws }: { a: NonNullable<ChatMessage["attachment"]>; ws: Workspace }) {
  const router = useRouter();
  if (a.kind === "growth-ready") {
    return (
      <div className="mt-2 overflow-hidden rounded-xl border border-beige bg-cream">
        <div className="flex items-center gap-2 px-3 py-2.5">
          <Sprout size={18} className="text-red" />
          <div className="text-sm font-semibold">5 growth paths are ready for you</div>
        </div>
        <button onClick={() => router.push("/growth")} className="w-full border-t border-beige py-2.5 text-sm font-bold text-green hover:bg-white">
          See my growth plan →
        </button>
      </div>
    );
  }
  if (a.kind === "path-selected") {
    return (
      <div className="mt-2 overflow-hidden rounded-xl border border-beige bg-cream">
        <div className="px-3 py-2.5 text-sm">
          <div className="font-semibold">Path chosen: {getBasePath(a.pathId).name}</div>
          <div className="text-brown-soft">Listing · Label · Price sheet · FSSAI draft</div>
        </div>
        <button onClick={() => router.push("/documents")} className="w-full border-t border-beige py-2.5 text-sm font-bold text-green hover:bg-white">
          Watch Mohar prepare them →
        </button>
      </div>
    );
  }
  if (a.kind === "price-summary") {
    const inputs = ws.deliverables.pricing.data ?? defaultPricingInputs(ws.profile);
    const r = calculatePricing(inputs);
    return (
      <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-cream p-2 text-center">
        {[
          { l: "True cost", v: inr(r.totalCost) },
          { l: "Local profit", v: inr(r.localProfit) },
          { l: "Online profit*", v: inr(r.onlineProfit) },
        ].map((x) => (
          <div key={x.l} className="rounded-lg bg-white px-1 py-1.5">
            <div className="text-[11px] text-brown-soft">{x.l}</div>
            <div className="font-bold">{x.v}</div>
          </div>
        ))}
        <button onClick={() => router.push("/documents?doc=pricing")} className="col-span-3 flex items-center justify-center gap-1 pt-1 text-xs font-bold text-green">
          <IndianRupee size={12} /> Open price calculator
        </button>
      </div>
    );
  }
  return (
    <button onClick={() => router.push("/documents")} className="mt-2 flex w-full items-center gap-2 rounded-xl bg-cream px-3 py-2.5 text-sm font-bold text-green">
      <FileText size={16} /> Open My Documents →
    </button>
  );
}
