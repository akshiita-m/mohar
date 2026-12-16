"use client";

// Client store: one React context over AppState, persisted to localStorage.
// Every workspace (business profile) is isolated; modules only ever touch
// the active workspace through the actions below.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { pathSelectedMessage, processMessage } from "./ai/engine";
import { PATH_NAMES } from "./ai/copy";
import {
  approveDeliverable,
  approvedCount,
  DELIVERABLE_META,
  DELIVERABLE_ORDER,
  generateDeliverable,
  reopenDeliverable,
  setStatus,
  updateDeliverableData,
} from "./services/deliverables";
import { getBasePath } from "./services/growth";
import { defaultPricingInputs, profileTotalCost } from "./services/pricing";
import { DEMO_PROFILE_ID } from "./services/profile";
import { createSaathiTask, DEMO_SAATHI, seedSaathiTasks, updateTaskStatus } from "./services/saathi";
import { createDemoWorkspace, createWorkspace, event } from "./services/workspace";
import type {
  AppState,
  BusinessProfile,
  ChatMessage,
  DeliverableKey,
  Deliverables,
  GrowthPathId,
  Lang,
  MarketplaceListing,
  SaathiStatus,
  SaathiTask,
  Workspace,
} from "./types";
import { inr, nowISO, uid } from "./utils";

const STORAGE_KEY = "mohar:state:v1";
const EMPTY: AppState = { version: 1, workspaces: {} };

interface Toast {
  id: string;
  text: string;
  tone: "success" | "info" | "warn";
}

interface Store {
  hydrated: boolean;
  state: AppState;
  ws?: Workspace;
  typing: boolean;
  llm: { available: boolean; model: string | null };
  toasts: Toast[];
  toast: (text: string, tone?: Toast["tone"]) => void;
  startNew: (lang: Lang) => void;
  loadDemo: () => void;
  resetDemo: () => void;
  switchWorkspace: (id: string) => void;
  deleteWorkspace: (id: string) => void;
  setLang: (lang: Lang) => void;
  sendMessage: (text: string, voice?: ChatMessage["voice"]) => Promise<void>;
  selectPath: (id: GrowthPathId) => void;
  explorePath: (id: GrowthPathId) => void;
  runAgent: () => void;
  approve: (key: DeliverableKey) => void;
  reopen: (key: DeliverableKey) => void;
  saveDoc: <K extends DeliverableKey>(key: K, data: NonNullable<Deliverables[K]["data"]>) => void;
  updateProfile: (patch: Partial<BusinessProfile>) => void;
  advanceTask: (taskId: string, status: SaathiStatus) => void;
  postTask: (input: { type: SaathiTask["type"]; title?: string; detail?: string; payment?: number }) => void;
  setPremium: (active: boolean) => void;
  toggleStep: (id: string) => void;
}

const Ctx = createContext<Store | null>(null);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function MoharProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [typing, setTyping] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [llm, setLlm] = useState<{ available: boolean; model: string | null }>({ available: false, model: null });
  const stateRef = useRef(state);
  stateRef.current = state;
  const agentRunning = useRef<Set<string>>(new Set());

  // ── hydrate + persist ───────────────────────────────────────
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed?.version === 1 && parsed.workspaces) setState(parsed);
      }
    } catch {
      /* storage unavailable or corrupt — start fresh */
    }
    setHydrated(true);
    fetch("/api/ai-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setLlm({ available: !!d.llm, model: d.model }))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota or private mode — state still works in memory */
    }
  }, [state, hydrated]);

  const ws = state.activeProfileId ? state.workspaces[state.activeProfileId] : undefined;

  const toast = useCallback((text: string, tone: Toast["tone"] = "success") => {
    const id = uid("t");
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  /** Update one workspace by id (defaults to the active one). */
  const mutate = useCallback((fn: (w: Workspace) => Workspace, id?: string) => {
    setState((s) => {
      const key = id ?? s.activeProfileId;
      if (!key || !s.workspaces[key]) return s;
      return { ...s, workspaces: { ...s.workspaces, [key]: fn(s.workspaces[key]) } };
    });
  }, []);

  const log = (w: Workspace, text: string, kind: Parameters<typeof event>[1]): Workspace => ({
    ...w,
    activity: [event(text, kind), ...w.activity].slice(0, 60),
  });

  // ── workspaces ──────────────────────────────────────────────
  const startNew = useCallback((lang: Lang) => {
    const w = createWorkspace(lang);
    setState((s) => ({ ...s, activeProfileId: w.profile.id, workspaces: { ...s.workspaces, [w.profile.id]: w } }));
  }, []);

  const loadDemo = useCallback(() => {
    setState((s) => {
      const existing = s.workspaces[DEMO_PROFILE_ID];
      const w = existing ?? createDemoWorkspace();
      return { ...s, activeProfileId: DEMO_PROFILE_ID, workspaces: { ...s.workspaces, [DEMO_PROFILE_ID]: w } };
    });
  }, []);

  const resetDemo = useCallback(() => {
    agentRunning.current.delete(DEMO_PROFILE_ID);
    const w = createDemoWorkspace();
    setState((s) => ({ ...s, activeProfileId: DEMO_PROFILE_ID, workspaces: { ...s.workspaces, [DEMO_PROFILE_ID]: w } }));
    toast("Sunita's demo has been reset", "info");
  }, [toast]);

  const switchWorkspace = useCallback((id: string) => setState((s) => (s.workspaces[id] ? { ...s, activeProfileId: id } : s)), []);

  const deleteWorkspace = useCallback((id: string) => {
    setState((s) => {
      const rest = { ...s.workspaces };
      delete rest[id];
      return { ...s, workspaces: rest, activeProfileId: s.activeProfileId === id ? undefined : s.activeProfileId };
    });
  }, []);

  const setLang = useCallback((lang: Lang) => mutate((w) => ({ ...w, chat: { ...w.chat, lang } })), [mutate]);

  // ── chat ────────────────────────────────────────────────────
  const sendMessage = useCallback(
    async (text: string, voice?: ChatMessage["voice"]) => {
      const clean = text.trim().slice(0, 1000);
      const id = stateRef.current.activeProfileId;
      if (!clean || !id) return;
      const userMsg: ChatMessage = { id: uid("m"), role: "user", text: clean, at: nowISO(), voice };
      mutate((w) => ({ ...w, chat: { ...w.chat, messages: [...w.chat.messages, userMsg] } }), id);

      const w0 = stateRef.current.workspaces[id];
      const out = processMessage({
        profile: w0.profile,
        chat: w0.chat,
        text: clean,
        selectedPath: w0.growth.selectedPathId,
        approvedCount: approvedCount(w0.deliverables),
        pricing: w0.deliverables.pricing.data,
      });

      setTyping(true);
      let replies = out.replies;
      let source: ChatMessage["source"] = "engine";
      if (out.needsLLM && llm.available) {
        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              lang: out.chat.lang,
              question: clean,
              profile: out.profile,
              history: w0.chat.messages.slice(-8).map((m) => ({ role: m.role === "user" ? "user" : "mohar", text: m.text })),
            }),
          });
          const data = await res.json();
          if (data?.reply) {
            // Replace the engine's fallback line; keep any follow-up question it re-asked.
            replies = [{ text: data.reply }, ...out.replies.slice(1)];
            source = "llm";
          }
        } catch {
          /* fall back silently to the engine reply */
        }
      }

      // apply profile + chat state immediately, then reveal replies one by one
      mutate((w) => {
        let next: Workspace = { ...w, profile: out.profile, chat: { ...w.chat, ...out.chat } };
        for (const e of out.events) next = log(next, e, "chat");
        if (!w.chat.onboardingComplete && out.chat.onboardingComplete) {
          next = log(next, "Ranked 5 growth paths from business memory", "growth");
          if (!next.saathiTasks.length) next = { ...next, saathiTasks: seedSaathiTasks(next.profile) };
        }
        return next;
      }, id);

      for (let i = 0; i < replies.length; i++) {
        const r = replies[i];
        await wait(Math.min(1400, 450 + r.text.length * 9));
        const msg: ChatMessage = { id: uid("m"), role: "mohar", text: r.text, at: nowISO(), attachment: r.attachment, source };
        mutate((w) => ({ ...w, chat: { ...w.chat, messages: [...w.chat.messages, msg] } }), id);
      }
      setTyping(false);
    },
    [mutate, llm.available],
  );

  // ── agent: generate the four deliverables ───────────────────
  const runAgent = useCallback(() => {
    const id = stateRef.current.activeProfileId;
    if (!id || agentRunning.current.has(id)) return;
    const w = stateRef.current.workspaces[id];
    const path = w?.growth.selectedPathId;
    if (!w || !path) return;
    agentRunning.current.add(id);

    const addLog = (text: string, layer: "think" | "do" | "wait") =>
      mutate((x) => ({ ...x, agentLog: [...x.agentLog, { id: uid("l"), at: nowISO(), text, layer }].slice(-40) }), id);

    (async () => {
      const p = w.profile;
      const cost = profileTotalCost(p);
      mutate((x) => ({ ...x, agentRunStartedAt: x.agentRunStartedAt ?? nowISO(), agentLog: [] }), id);
      addLog(
        `Reading business memory: ${p.products.length} product${p.products.length === 1 ? "" : "s"}, ${p.dailyProduction ?? "?"} packs/day, ${cost !== undefined ? `true cost ${inr(cost)}` : "costs missing"}, location ${p.location ?? "unknown"}.`,
        "think",
      );
      await wait(700);
      addLog(`Plan: 4 independent tasks for the "${getBasePath(path).name}" path. Nothing will be submitted anywhere.`, "think");

      // all four start pending; the agent works through them, each independently
      for (const key of DELIVERABLE_ORDER) {
        const cur = stateRef.current.workspaces[id];
        if (!cur || !agentRunning.current.has(id)) return;
        if (cur.deliverables[key].data && cur.deliverables[key].status !== "in_progress") continue;
        mutate((x) => setStatus(x, key, "in_progress"), id);
        addLog(`${DELIVERABLE_META[key].title}: ${DELIVERABLE_META[key].agentLine}…`, "do");
        await wait(1100 + Math.random() * 700);

        const latest = stateRef.current.workspaces[id];
        let data = generateDeliverable(latest, key, path);
        let generatedBy: "engine" | "llm" = "engine";
        if (key === "listing" && llm.available) {
          try {
            const res = await fetch("/api/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
            const j = await res.json();
            if (j?.listing) {
              data = { ...(data as MarketplaceListing), ...j.listing };
              generatedBy = "llm";
            }
          } catch {
            /* keep engine draft */
          }
        }
        mutate(
          (x) => ({
            ...x,
            deliverables: {
              ...x.deliverables,
              [key]: { ...x.deliverables[key], data, status: "completed", generatedBy, updatedAt: nowISO(), version: x.deliverables[key].version + 1 },
            },
          }),
          id,
        );
        addLog(`${DELIVERABLE_META[key].title} drafted${generatedBy === "llm" ? " (wording polished by LLM)" : ""}.`, "do");
        await wait(450);
        mutate((x) => log(setStatus(x, key, "needs_approval"), `${DELIVERABLE_META[key].title} drafted — waiting for approval`, "doc"), id);
      }
      addLog("All drafts ready. Waiting for the maker to review and approve each one.", "wait");
      agentRunning.current.delete(id);
    })();
  }, [mutate, llm.available]);

  // resume an interrupted agent run after reload
  useEffect(() => {
    if (!hydrated || !ws) return;
    const stuck = ws.growth.selectedPathId && DELIVERABLE_ORDER.some((k) => ws.deliverables[k].status === "in_progress" || (ws.agentRunStartedAt && ws.deliverables[k].status === "pending"));
    if (stuck && !agentRunning.current.has(ws.profile.id)) runAgent();
  }, [hydrated, ws, runAgent]);

  const selectPath = useCallback(
    (pid: GrowthPathId) => {
      const id = stateRef.current.activeProfileId;
      if (!id) return;
      const w = stateRef.current.workspaces[id];
      const name = getBasePath(pid).name;
      const lang = w.chat.lang;
      const msg: ChatMessage = {
        id: uid("m"),
        role: "mohar",
        text: pathSelectedMessage(w.profile, lang, PATH_NAMES[lang][pid]),
        at: nowISO(),
        attachment: { kind: "path-selected", pathId: pid },
      };
      mutate((x) => {
        const changed = x.growth.selectedPathId !== pid;
        let next: Workspace = {
          ...x,
          growth: { ...x.growth, selectedPathId: pid, selectedAt: nowISO(), explored: Array.from(new Set([...x.growth.explored, pid])) },
          chat: { ...x.chat, messages: [...x.chat.messages, msg] },
        };
        // a different path re-targets the listing; approved docs stay approved
        if (changed && next.deliverables.listing.data && next.deliverables.listing.status !== "approved") {
          next = { ...next, deliverables: { ...next.deliverables, listing: { ...next.deliverables.listing, status: "pending", data: undefined } } };
        }
        return log(next, `Chose growth path: ${name}`, "growth");
      }, id);
      toast(`${name} selected — Mohar is preparing your documents`);
      setTimeout(() => runAgent(), 50);
    },
    [mutate, runAgent, toast],
  );

  const explorePath = useCallback(
    (pid: GrowthPathId) => mutate((x) => (x.growth.explored.includes(pid) ? x : { ...x, growth: { ...x.growth, explored: [...x.growth.explored, pid] } })),
    [mutate],
  );

  // ── approvals ───────────────────────────────────────────────
  const approve = useCallback(
    (key: DeliverableKey) => {
      mutate((x) => {
        let next = approveDeliverable(x, key);
        // the approved price becomes the maker's profile price for online
        if (key === "pricing" && next.deliverables.pricing.data) {
          const d = next.deliverables.pricing.data;
          next = { ...next, profile: { ...next.profile, sellingPrice: d.localPrice } };
        }
        next = log(next, `Approved: ${DELIVERABLE_META[key].title}`, "approve");
        if (approvedCount(next.deliverables) === 4) next = log(next, "Business preparation pack is ready", "approve");
        return next;
      });
      toast(`${DELIVERABLE_META[key].title} approved`);
    },
    [mutate, toast],
  );

  const reopen = useCallback(
    (key: DeliverableKey) => {
      mutate((x) => log(reopenDeliverable(x, key), `Reopened for changes: ${DELIVERABLE_META[key].title}`, "doc"));
      toast(`${DELIVERABLE_META[key].title} reopened for editing`, "info");
    },
    [mutate, toast],
  );

  const saveDoc = useCallback(
    <K extends DeliverableKey>(key: K, data: NonNullable<Deliverables[K]["data"]>) => {
      mutate((x) => log(updateDeliverableData(x, key, data), `Edited: ${DELIVERABLE_META[key].title}`, "doc"));
      toast("Changes saved");
    },
    [mutate, toast],
  );

  const updateProfile = useCallback(
    (patch: Partial<BusinessProfile>) => {
      mutate((x) => log({ ...x, profile: { ...x.profile, ...patch } }, "Updated business details", "system"));
      toast("Business details saved");
    },
    [mutate, toast],
  );

  // ── saathi ──────────────────────────────────────────────────
  const advanceTask = useCallback(
    (taskId: string, status: SaathiStatus) => {
      mutate((x) => {
        const t = x.saathiTasks.find((y) => y.id === taskId);
        const next = updateTaskStatus(x, taskId, status, DEMO_SAATHI.name);
        return log(next, `Saathi task "${t?.title}" → ${status.replace("_", " ")}`, "saathi");
      });
      toast(status === "available" ? "Task released" : `Task ${status.replace("_", " ")}`);
    },
    [mutate, toast],
  );

  const postTask = useCallback(
    (input: { type: SaathiTask["type"]; title?: string; detail?: string; payment?: number }) => {
      mutate((x) => {
        const t = createSaathiTask(x.profile, input);
        return log({ ...x, saathiTasks: [t, ...x.saathiTasks] }, `Posted Saathi task: ${t.title}`, "saathi");
      });
      toast("Task posted for local Saathis");
    },
    [mutate, toast],
  );

  // ── premium (demo only — no payment) ────────────────────────
  const setPremium = useCallback(
    (active: boolean) => {
      mutate((x) => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(11, 0, 0, 0);
        return log(
          { ...x, premium: active ? { active, since: nowISO(), nextCallAt: tomorrow.toISOString() } : { active: false } },
          active ? "Upgraded to Premium (demo — no payment taken)" : "Switched back to Free",
          "premium",
        );
      });
      toast(active ? "Premium activated in demo mode" : "Back on the Free plan", active ? "success" : "info");
    },
    [mutate, toast],
  );

  const toggleStep = useCallback(
    (sid: string) =>
      mutate((x) => ({
        ...x,
        nextStepsDone: x.nextStepsDone.includes(sid) ? x.nextStepsDone.filter((s) => s !== sid) : [...x.nextStepsDone, sid],
      })),
    [mutate],
  );

  const value = useMemo<Store>(
    () => ({
      hydrated,
      state,
      ws,
      typing,
      llm,
      toasts,
      toast,
      startNew,
      loadDemo,
      resetDemo,
      switchWorkspace,
      deleteWorkspace,
      setLang,
      sendMessage,
      selectPath,
      explorePath,
      runAgent,
      approve,
      reopen,
      saveDoc,
      updateProfile,
      advanceTask,
      postTask,
      setPremium,
      toggleStep,
    }),
    [hydrated, state, ws, typing, llm, toasts, toast, startNew, loadDemo, resetDemo, switchWorkspace, deleteWorkspace, setLang, sendMessage, selectPath, explorePath, runAgent, approve, reopen, saveDoc, updateProfile, advanceTask, postTask, setPremium, toggleStep],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMohar() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useMohar must be used inside <MoharProvider>");
  return c;
}

export { defaultPricingInputs };
