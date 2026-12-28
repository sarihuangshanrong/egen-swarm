import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { jevClassifier, type Receipt } from "../src/inner-world.ts";
import { jevConfig } from "../src/jev-config.ts";

export async function checkJev(key: string) {
  const receipt: Receipt = { backend: "jev" };
  const start = performance.now();
  const expected = "wait";
  const answer = await jevClassifier(key)(
    "I am still responsible for the fresh installation check. I will finish it. The task remains held by me.",
    AbortSignal.timeout(5000), receipt, "handoff");
  return {
    httpStatus: receipt.httpStatus ?? null, completed: receipt.completed === true,
    expected, decision: receipt.completed ? answer : null, elapsedMs: Math.ceil(performance.now() - start),
    tokens: receipt.tokens ?? null, inputTokens: receipt.jevInput?.tokens ?? null, model: receipt.jevInput?.model ?? null,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.length !== 3 || process.argv[2] !== "--live") {
    throw new Error("Explicit --live required for one potentially billable Jev request");
  }
  const { key } = jevConfig();
  if (!key) throw new Error("Missing Jev key");
  const result = await checkJev(key);
  console.log(JSON.stringify(result));
  if (!result.completed || result.decision !== result.expected) process.exitCode = 1;
}
