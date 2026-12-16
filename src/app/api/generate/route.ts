import { NextResponse } from "next/server";
import { complete, extractJSON } from "@/lib/ai/provider";

export const dynamic = "force-dynamic";

/**
 * Optional LLM polish for the marketplace listing's free-text fields.
 * Input is the deterministic draft; output is the same structure (JSON).
 * Facts (price, weight, ingredients) are never changed by the model.
 */
export async function POST(req: Request) {
  let draft: { title?: string; description?: string; bullets?: string[]; keywords?: string[] } & Record<string, unknown>;
  try {
    draft = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!draft || typeof draft.description !== "string") {
    return NextResponse.json({ error: "Listing draft required" }, { status: 400 });
  }
  const system =
    "You improve Indian marketplace food listings. Return ONLY JSON with keys title, description, bullets (array of 4), keywords (array of up to 10). " +
    "Keep every fact from the draft; do not add health claims, awards, shelf life or certifications. Description under 60 words, warm and specific.";
  const out = await complete(system, [{ role: "user", content: JSON.stringify(draft) }], { json: true, maxTokens: 600 });
  const parsed = extractJSON<{ title: string; description: string; bullets: string[]; keywords: string[] }>(out);
  if (!parsed?.description || !Array.isArray(parsed.bullets)) return NextResponse.json({ listing: null, source: "engine" });
  return NextResponse.json({
    listing: {
      title: String(parsed.title || draft.title).slice(0, 200),
      description: String(parsed.description).slice(0, 800),
      bullets: parsed.bullets.slice(0, 5).map((b) => String(b).slice(0, 160)),
      keywords: (parsed.keywords ?? draft.keywords ?? []).slice(0, 10).map((k) => String(k).slice(0, 40)),
    },
    source: "llm",
  });
}
