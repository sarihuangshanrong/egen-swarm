import { normalizeContext, type Model } from "@earendil-works/pi-ai";
import { streamSimple } from "@earendil-works/pi-ai/api/openai-completions";
import type { PiEngine } from "./inner-world.ts";
import { routes, type MagpieProvider } from "./magpie-routes.ts";

export const defaultCompletionLimit = 128;

export class MagpieError extends Error {}

function endpoint(value: string) {
  const url = URL.parse(value);
  if (!url || url.protocol !== "http:" || !["127.0.0.1", "[::1]", "localhost"].includes(url.hostname)
    || url.username || url.password || !/^\/v1\/?$/.test(url.pathname) || url.search || url.hash) {
    throw new MagpieError("MAGPIE_BASE_URL must be an HTTP loopback endpoint ending in /v1.");
  }
  return url.origin + "/v1";
}

const defaultBase = "http://127.0.0.1:3425/v1";
export const zcodeModel = routes.zcode.model;

async function discover(base: string, key?: string, signal?: AbortSignal) {
  const baseUrl = endpoint(base);
  let ids: string[];
  try {
    const response = await fetch(baseUrl + "/models", {
      headers: key ? { Authorization: "Bearer " + key } : {},
      signal: AbortSignal.any([AbortSignal.timeout(5000), ...(signal ? [signal] : [])]), redirect: "error",
    });
    if (!response.ok) throw new Error();
    const list = await response.json() as { data: { id: string }[] };
    ids = list.data.map(item => item.id);
  } catch {
    throw new MagpieError("Cannot read Magpie /v1/models. Check the local gateway and its access settings.");
  }
  return { baseUrl, ids };
}

// The desk has its own explicit route. Historical Pi measurements retain
// their original provider and pricing rules.
export async function zcodeCompletion(prompt: string, signal: AbortSignal,
  base = process.env.MAGPIE_BASE_URL ?? defaultBase, key = process.env.MAGPIE_API_KEY,
  tracking?: { begin(): (id: string) => void } | ((id: string) => void),
  reasoning: "low" | "none" = "low") {
  const { baseUrl, ids } = await discover(base, key, signal);
  if (!ids.includes(zcodeModel)) throw new MagpieError("ZCode GLM-5.3-Flash is unavailable");
  // A catalog lookup consumes no inference. Count a submission even if
  // the gateway later rejects it or the caller never receives a reply.
  signal.throwIfAborted();
  const onResponse = typeof tracking === "function" ? tracking : tracking?.begin();
  const response = await fetch(baseUrl + "/chat/completions", {
    method: "POST", redirect: "error", signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
    headers: { "content-type": "application/json", ...(key ? { authorization: "Bearer " + key } : {}) },
    body: JSON.stringify({ model: zcodeModel, stream: false, max_tokens: 2048, temperature: 0,
      reasoning_effort: reasoning, messages: [{ role: "user", content: prompt }] }),
  });
  if (!response.ok) throw new MagpieError("Magpie rejected the decision request");
  const result = await response.json() as { id?: string; model?: string; choices?: {
    finish_reason: string; message?: { content?: string; tool_calls?: unknown[]; function_call?: unknown };
  }[] };
  if (typeof result.id === "string" && result.id.trim()) onResponse?.(result.id);
  const choice = result.choices?.[0];
  if (!result.model || !/^(?:zcode\/)?glm-5\.3-flash$/i.test(result.model)
    || result.choices?.length !== 1 || choice?.finish_reason !== "stop" || choice.message?.tool_calls?.length
    || choice.message?.function_call || typeof choice.message?.content !== "string") {
    throw new MagpieError("Incomplete or mismatched ZCode decision");
  }
  return choice.message.content.trim();
}

export async function inspectRoute(provider: MagpieProvider,
  base = process.env.MAGPIE_BASE_URL ?? defaultBase, key = process.env.MAGPIE_API_KEY) {
  const { baseUrl, ids } = await discover(base, key);
  const route = routes[provider];
  const candidates = provider === "zhipu" ? [route.model, route.served] : [route.model];
  return { baseUrl, id: candidates.find(id => ids.includes(id)) };
}

export async function magpieEngine(
  base = process.env.MAGPIE_BASE_URL ?? defaultBase,
  key = process.env.MAGPIE_API_KEY,
  provider: MagpieProvider = "zhipu",
  completionLimit: 128 | 1024 = defaultCompletionLimit,
  reasoning?: "low" | "none",
): Promise<PiEngine> {
  const { baseUrl, id } = await inspectRoute(provider, base, key);
  if (!id && provider === "zcode") throw new MagpieError("ZCode GLM-5.3-Flash is unavailable");
  if (!id) throw new MagpieError("Enable glm-5.3-flash in Magpie's Zhipu models. No other model was requested.");

  const model: Model<"openai-completions"> = {
    id, provider: "magpie", name: "GLM-5.3-Flash", api: "openai-completions", baseUrl,
    reasoning: true, input: ["text"],
    ...(reasoning === "none" && { thinkingLevelMap: { off: "none" } }),
    // Conservative fixture limits. Pricing is unknown to the adapter.
    contextWindow: 8192, maxTokens: completionLimit,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    compat: {
      supportsStore: false, supportsDeveloperRole: false, maxTokensField: "max_tokens",
      thinkingFormat: reasoning === "none" ? "openai" : "zai", supportsUsageInStreaming: false,
    },
  };

  return {
    // A local gateway can forward to a provider. Never attach a private snapshot.
    location: "remote", model, completionLimit,
    streamFn: (_, context, options) => streamSimple(model, normalizeContext(context), {
      signal: options?.signal, maxRetries: 0, maxTokens: options?.maxTokens, temperature: 0,
      reasoning: reasoning === "low" ? "low" : undefined,
      apiKey: key || "unused",
      fetch: (url, init) => {
        // Pi's OpenAI client requires a key even when the gateway accepts anonymous requests.
        const headers = new Headers(init?.headers);
        if (!key) headers.delete("authorization");
        return fetch(url, { ...init, headers, redirect: "error" });
      },
    }),
  };
}
