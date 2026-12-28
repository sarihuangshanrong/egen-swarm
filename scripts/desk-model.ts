import { zcodeCompletion, zcodeModel } from "../src/magpie.ts";
import { canExport } from "../src/security.ts";
import { clientsAvailable, localChoice, nativeAvailable } from "./desk-mlx.ts";
import { nativeTurn, volunteerPrompt } from "./local-runtime.ts";
import { deskUsage } from "./desk-usage.ts";
import type { NativeOptions } from "./native-listener.ts";

// The CLI must submit the exact local turn first. Rebuild the outbound
// question exclusively from the public scope and generation. Never forward
// CLI messages, local turn IDs, private prompts or the provider key.
const magpieChoice = (usage: ReturnType<typeof deskUsage>, draft: "opening" | "verified"): NativeOptions["choose"] => (runtime, question, signal, count) =>
  nativeTurn(runtime, question, async (_messages, active) => {
    const prompt = volunteerPrompt(question, false, draft);
    if (!canExport(prompt)) throw new Error("Blocked public question");
    return zcodeCompletion(prompt, active, undefined, undefined, usage.begin());
  }, signal, count, "GLM-5.3-Flash", draft);

export function zcodeEngine(draft: "opening" | "verified", usage = deskUsage()) {
  return { remoteModel: zcodeModel, choose: magpieChoice(usage, draft), usage } as const;
}

export function deskEngine(model?: string): NativeOptions | undefined {
  if (!model || model === "Qwen3-0.6B") return nativeAvailable() ? { choose: localChoice } : undefined;
  if (model.toLowerCase() !== zcodeModel.toLowerCase()) throw new Error("Unsupported EGEN_DESK_MODEL");
  if (!clientsAvailable()) return;
  return zcodeEngine("verified");
}
