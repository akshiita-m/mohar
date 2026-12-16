import { NextResponse } from "next/server";
import { complete } from "@/lib/ai/provider";

export const dynamic = "force-dynamic";

const LANG_NAME = { hi: "Hinglish (Hindi in Roman script)", en: "simple English", mr: "Marathi in Devanagari script" } as const;

interface Body {
  lang: keyof typeof LANG_NAME;
  question: string;
  profile: Record<string, unknown>;
  history: { role: "user" | "mohar"; text: string }[];
}

/**
 * Answers a free-form question the deterministic engine could not.
 * The engine stays in charge of onboarding state; this only produces a reply.
 */
export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body?.question || typeof body.question !== "string" || body.question.length > 1000) {
    return NextResponse.json({ error: "A question of up to 1000 characters is required" }, { status: 400 });
  }
  const lang = LANG_NAME[body.lang] ? body.lang : "hi";
  const system = [
    "You are Mohar, an AI growth coach for home-based food makers in India (achaar, papad, masala, millets, snacks).",
    "You are an AI, never claim to be human.",
    `Reply in ${LANG_NAME[lang]}. Use 1–3 short, warm sentences. No jargon. At most one question.`,
    "Never invent FSSAI numbers, shelf life, legal approvals or platform approvals. Say what needs verifying.",
    "Do not claim to have submitted anything; the maker approves and submits everything herself.",
    "Business memory (JSON): " + JSON.stringify(body.profile).slice(0, 3000),
  ].join("\n");
  const history = (body.history ?? []).slice(-8).map((m) => ({
    role: m.role === "user" ? ("user" as const) : ("assistant" as const),
    content: String(m.text).slice(0, 600),
  }));
  const reply = await complete(system, [...history, { role: "user", content: body.question }]);
  if (!reply) return NextResponse.json({ reply: null, source: "engine" });
  return NextResponse.json({ reply: reply.trim(), source: "llm" });
}
