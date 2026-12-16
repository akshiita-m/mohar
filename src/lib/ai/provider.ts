// Server-only LLM provider. Configured entirely through env vars so the
// model can be swapped for Sarvam AI, Bhashini-backed models, OpenAI,
// Anthropic or a local Ollama server without touching UI code.
import "server-only";

export type ProviderName = "openai-compatible" | "anthropic" | "none";

export interface LLMConfig {
  provider: ProviderName;
  model: string;
  baseUrl: string;
  apiKey: string;
}

export function getLLMConfig(): LLMConfig | null {
  const provider = (process.env.AI_PROVIDER || "none").toLowerCase() as ProviderName;
  const apiKey = process.env.AI_API_KEY || "";
  if (provider === "none" || !apiKey) return null;
  if (provider === "anthropic") {
    return { provider, apiKey, model: process.env.AI_MODEL || "claude-haiku-4-5", baseUrl: process.env.AI_BASE_URL || "https://api.anthropic.com" };
  }
  return {
    provider: "openai-compatible",
    apiKey,
    model: process.env.AI_MODEL || "gpt-4o-mini",
    baseUrl: (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
  };
}

export interface LLMMessage {
  role: "user" | "assistant";
  content: string;
}

/** One completion. Returns null on any failure so callers fall back to the engine. */
export async function complete(system: string, messages: LLMMessage[], opts: { json?: boolean; maxTokens?: number } = {}): Promise<string | null> {
  const cfg = getLLMConfig();
  if (!cfg) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    if (cfg.provider === "anthropic") {
      const res = await fetch(`${cfg.baseUrl}/v1/messages`, {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json", "x-api-key": cfg.apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: cfg.model, max_tokens: opts.maxTokens ?? 400, system, messages }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.content?.[0]?.text ?? null;
    }
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: opts.maxTokens ?? 400,
        temperature: 0.4,
        messages: [{ role: "system", content: system }, ...messages],
        ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function extractJSON<T>(text: string | null): T | null {
  if (!text) return null;
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]) as T;
  } catch {
    return null;
  }
}
