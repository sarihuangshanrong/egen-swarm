import type { ReviewObservation } from "../../src/review-observer.ts";
import type { CleanObservation } from "../../src/observer.ts";

// Structural subset of the CLI hook. This fixture has no runtime SDK dependency.
interface Api {
  registerCli(register: (context: {
    program: { command(name: string): { action(run: () => Promise<void>): void } };
  }) => void, options: { commands: string[] }): void;
}

export function assess(input: CleanObservation | ReviewObservation) {
  if (input?.type === "egen.review.v1") {
    if (Object.getPrototypeOf(input) !== Object.prototype || Object.keys(input).length !== 3
      || typeof input.turn !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.turn)
      || !["open", "held", "pending", "closed"].includes(input.phase)) throw new Error("Invalid review observation");
    return { turn: input.turn, attention: input.phase === "open" ? "wake" : "wait" };
  }
  if (!input || input.type !== "egen.clean.v1" || typeof input.turn !== "string"
    || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.turn) || typeof input.cachedLaunch !== "boolean"
    || !["open", "held", "in-flight", "unknown", "verified"].includes(input.phase)
    || Object.keys(input).length !== 4) throw new Error("Invalid clean-check observation");
  const attention = input.phase === "unknown" || !input.cachedLaunch ? "uncertain"
    : input.phase === "open" ? "wake" : "wait";
  return { turn: input.turn, attention };
}

// Frame each observation independently. Preserve one-shot callers that finish with EOF.
export async function observeLines(source: AsyncIterable<Buffer>, emit: (line: string) => void) {
  let pending = "";
  function reply() {
    let answer;
    try { answer = assess(JSON.parse(pending)); }
    catch { throw new Error("Invalid observation"); }
    pending = "";
    emit("EGEN_RESULT " + JSON.stringify(answer));
  }
  for await (const chunk of source) {
    for (const byte of chunk) {
      if (byte === 10) reply();
      else {
        if (byte > 127 || pending.length >= 512) throw new Error("Invalid observation frame");
        pending += String.fromCharCode(byte);
      }
    }
  }
  if (pending) reply();
}

export default function register(api: Api) {
  api.registerCli(({ program }) => {
    program.command("egen-observe").action(() => observeLines(process.stdin, line => console.log(line)));
  }, { commands: ["egen-observe"] });
}
