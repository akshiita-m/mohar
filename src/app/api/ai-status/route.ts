import { NextResponse } from "next/server";
import { getLLMConfig } from "@/lib/ai/provider";

export const dynamic = "force-dynamic";

/** Tells the client whether an LLM is configured. Never returns the key. */
export async function GET() {
  const cfg = getLLMConfig();
  return NextResponse.json({ llm: !!cfg, provider: cfg?.provider ?? "none", model: cfg?.model ?? null });
}
