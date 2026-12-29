import { zcodeCompletion, zcodeModel } from "../src/magpie.ts";
import { canExport } from "../src/security.ts";
import { clientsAvailable, localChoice, nativeAvailable } from "./desk-mlx.ts";
import { nativeTurn, volunteerPrompt, type Invitation } from "./local-runtime.ts";
import { deskUsage } from "./desk-usage.ts";
import type { NativeOptions } from "./native-listener.ts";

// Record only the last observed boundary. The local HTTP bridge may
// suppress an upstream exception or surface an unrelated CLI error.
export class DecisionFailure extends Error {
  readonly stage: "setup" | "exchange" | "choice";
  constructor(stage: DecisionFailure["stage"]) {
    super("No usable decision");
    if (stage !== "setup" && stage !== "exchange" && stage !== "choice") throw new Error("Unknown decision stage");
    this.stage = stage;
  }
}

// The CLI must submit the exact local turn first. Rebuild the outbound
// question exclusively from the public scope and generation. Never forward
// CLI messages, local turn IDs, private prompts or the provider key.
const magpieChoice = (usage: ReturnType<typeof deskUsage>, draft: Invitation): NativeOptions["choose"] => async (runtime, question, signal, count) => {
  let stage: DecisionFailure["stage"] = "setup";
  try {
    return await nativeTurn(runtime, question, async (_messages, active) => {
      const prompt = volunteerPrompt(question, false, draft);
      if (!canExport(prompt)) throw new Error("Blocked public question");
      const answer = await zcodeCompletion(prompt, active, undefined, undefined, { begin() {
        stage = "exchange";
        return usage.begin(question.scope);
      } });
      stage = "choice";
      return answer;
    }, signal, count, "GLM-5.3-Flash", draft);
  } catch {
    signal.throwIfAborted();
    throw new DecisionFailure(stage);
  }
};

export function zcodeEngine(draft: Invitation, usage = deskUsage()) {
  return { remoteModel: zcodeModel, choose: magpieChoice(usage, draft), usage,
    ...(draft === "specific" && { invitation: "specific" as const }) } as const;
}

export function deskEngine(model?: string): NativeOptions | undefined {
  if (!model || model === "Qwen3-0.6B") return nativeAvailable() ? { choose: localChoice } : undefined;
  if (model.toLowerCase() !== zcodeModel.toLowerCase()) throw new Error("Unsupported EGEN_DESK_MODEL");
  if (!clientsAvailable()) return;
  return zcodeEngine("verified");
}
