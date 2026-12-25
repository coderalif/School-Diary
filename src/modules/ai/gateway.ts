/**
 * Server-only AI model gateway for EJP-14 bounded agents.
 * Allowlists fixed providers, enforces 8s timeout & 450 max_tokens,
 * and never retries 429/401/402 across providers.
 */
export type AiProvider = "openrouter" | "groq" | "nvidia" | "gemini" | "ollama";

interface ProviderConfig {
  provider: AiProvider;
  url: string;
  model: string;
  key?: string;
}

export interface ChatResult {
  text: string;
  provider: AiProvider;
  model: string;
}

const VALID_PROVIDERS = new Set<string>([
  "openrouter",
  "groq",
  "nvidia",
  "gemini",
  "ollama",
]);

export function resolveProviderConfig(
  name: string,
  env: Record<string, string | undefined> = process.env
): ProviderConfig | undefined {
  if (!VALID_PROVIDERS.has(name)) return undefined;
  const provider = name as AiProvider;

  const map: Record<AiProvider, Omit<ProviderConfig, "provider">> = {
    openrouter: {
      url: "https://openrouter.ai/api/v1/chat/completions",
      model: env.OPENROUTER_MODEL || "openrouter/free",
      key: env.OPENROUTER_API_KEY,
    },
    groq: {
      url: "https://api.groq.com/openai/v1/chat/completions",
      model: env.GROQ_MODEL || "",
      key: env.GROQ_API_KEY,
    },
    nvidia: {
      url: "https://integrate.api.nvidia.com/v1/chat/completions",
      model: env.NVIDIA_MODEL || "",
      key: env.NVIDIA_API_KEY,
    },
    gemini: {
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      model: env.GEMINI_MODEL || "",
      key: env.GEMINI_API_KEY,
    },
    ollama: {
      url: "http://127.0.0.1:11434/v1/chat/completions",
      model: env.OLLAMA_MODEL || "",
    },
  };

  const cfg = map[provider];
  if (!cfg.model || (!cfg.key && provider !== "ollama")) return undefined;
  if (provider === "ollama" && /cloud/i.test(cfg.model)) return undefined;

  return { provider, ...cfg };
}

export class ProviderError extends Error {
  public readonly retryable: boolean;

  constructor(message: string, retryable = false) {
    super(message);
    this.name = "ProviderError";
    this.retryable = retryable;
  }
}

async function callProvider(
  cfg: ProviderConfig,
  systemPrompt: string,
  userData: string,
  fetcher: typeof fetch = fetch
): Promise<ChatResult> {
  let response: Response;
  try {
    response = await fetcher(cfg.url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        ...(cfg.key ? { Authorization: `Bearer ${cfg.key}` } : {}),
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userData },
        ],
        max_tokens: 450,
        stream: false,
      }),
    });
  } catch {
    throw new ProviderError("Provider unavailable", true);
  }

  // Never retry 429/402/401 across providers to bypass rate limits or billing.
  if (!response.ok) {
    throw new ProviderError(
      `Provider request failed: ${response.status}`,
      response.status >= 500
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError("Invalid provider response");
  }

  const choices = (payload as { choices?: Array<{ message?: { content?: unknown } }> })
    ?.choices;
  const text = choices?.[0]?.message?.content;
  const modelName = (payload as { model?: unknown })?.model;

  if (typeof text !== "string" || !text.trim() || text.length > 10000) {
    throw new ProviderError("No usable output");
  }

  return {
    text,
    provider: cfg.provider,
    model: typeof modelName === "string" ? modelName : cfg.model,
  };
}

export async function completeWithGateway(
  systemPrompt: string,
  userData: string,
  env: Record<string, string | undefined> = process.env,
  fetcher: typeof fetch = fetch
): Promise<ChatResult> {
  if (env.AI_AGENTS_ENABLED !== "true" || userData.length > 12000) {
    throw new ProviderError("AI unavailable");
  }

  const primary = resolveProviderConfig(env.AI_PROVIDER || "openrouter", env);
  if (!primary) {
    throw new ProviderError("Provider not configured");
  }

  try {
    return await callProvider(primary, systemPrompt, userData, fetcher);
  } catch (error) {
    const backup = resolveProviderConfig(env.AI_FALLBACK_PROVIDER || "", env);
    if (
      !(error instanceof ProviderError) ||
      !error.retryable ||
      !backup ||
      backup.provider === primary.provider
    ) {
      throw error;
    }
    return callProvider(backup, systemPrompt, userData, fetcher);
  }
}
