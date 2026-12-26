import type { CleanObservation } from "../../src/observer.ts";

// Structural subset of the CLI hook. This fixture has no runtime SDK dependency.
interface Api {
  registerCli(register: (context: {
    program: { command(name: string): { action(run: () => Promise<void>): void } };
  }) => void, options: { commands: string[] }): void;
}

export function assess(input: CleanObservation) {
  if (!input || input.type !== "egen.clean.v1" || typeof input.turn !== "string"
    || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.turn) || typeof input.cachedLaunch !== "boolean"
    || !["open", "held", "in-flight", "unknown", "verified"].includes(input.phase)
    || Object.keys(input).length !== 4) throw new Error("Invalid clean-check observation");
  const attention = input.phase === "unknown" || !input.cachedLaunch ? "uncertain"
    : input.phase === "open" ? "wake" : "wait";
  return { turn: input.turn, attention };
}

export default function register(api: Api) {
  api.registerCli(({ program }) => {
    program.command("egen-observe").action(async () => {
      let input = "";
      for await (const chunk of process.stdin) {
        if (input.length + chunk.length > 512) throw new Error("Observation too large");
        input += chunk.toString("utf8");
      }
      let answer;
      try { answer = assess(JSON.parse(input)); }
      catch { throw new Error("Invalid observation"); }
      console.log("EGEN_RESULT " + JSON.stringify(answer));
    });
  }, { commands: ["egen-observe"] });
}
