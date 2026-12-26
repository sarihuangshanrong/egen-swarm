import { normalizeContext, type Model } from "@earendil-works/pi-ai";
import { streamSimple } from "@earendil-works/pi-ai/api/openai-completions";
import type { PiEngine } from "./inner-world.ts";

const routes = ["zhipu/glm-5.3-flash", "glm-5.3-flash"];
const completionLimit = 128;

export class MagpieError extends Error {}

function endpoint(value: string) {
  const url = URL.parse(value);
  if (!url || url.protocol !== "http:" || !["127.0.0.1", "[::1]", "localhost"].includes(url.hostname)
    || url.username || url.password || !/^\/v1\/?$/.test(url.pathname) || url.search || url.hash) {
    throw new MagpieError("MAGPIE_BASE_URL must be an HTTP loopback endpoint ending in /v1.");
  }
  return url.origin + "/v1";
}

export async function magpieEngine(
  base = process.env.MAGPIE_BASE_URL ?? "http://127.0.0.1:3425/v1",
  key = process.env.MAGPIE_API_KEY,
): Promise<PiEngine> {
  const baseUrl = endpoint(base);
  let ids: string[];
  try {
    const response = await fetch(baseUrl + "/models", {
      headers: key ? { Authorization: "Bearer " + key } : {},
      signal: AbortSignal.timeout(5000), redirect: "error",
    });
    if (!response.ok) throw new Error();
    const list = await response.json() as { data: { id: string }[] };
    ids = list.data.map(item => item.id);
  } catch {
    throw new MagpieError("Cannot read Magpie /v1/models. Check the local gateway and its access settings.");
  }
  const id = routes.find(route => ids.includes(route));
  if (!id) throw new MagpieError("Enable glm-5.3-flash in Magpie's Zhipu models. No other model was requested.");

  const model: Model<"openai-completions"> = {
    id, provider: "magpie", name: "GLM-5.3-Flash", api: "openai-completions", baseUrl,
    reasoning: true, input: ["text"],
    // Conservative fixture limits. Pricing is unknown to the adapter.
    contextWindow: 8192, maxTokens: completionLimit,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    compat: {
      supportsStore: false, supportsDeveloperRole: false, maxTokensField: "max_tokens",
      thinkingFormat: "zai", supportsUsageInStreaming: false,
    },
  };

  return {
    // A local gateway can forward to a provider. Never attach a private snapshot.
    location: "remote", model, completionLimit,
    streamFn: (_, context, options) => streamSimple(model, normalizeContext(context), {
      signal: options?.signal, maxRetries: 0, maxTokens: options?.maxTokens, temperature: 0,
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
