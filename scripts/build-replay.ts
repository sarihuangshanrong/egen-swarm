import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { scenarios, simulate } from "../src/simulation.ts";
import type { PublicEvent } from "../src/space.ts";

const root = resolve(import.meta.dirname, "..");
const source = (path: string) => readFileSync(resolve(root, path), "utf8");

// Only these room fields are part of the replay. No private metadata or owner handles.
function project({ id, actor, message, type, sources, scope, automatic }: PublicEvent) {
  return { id, actor, message, type, sources, scope, automatic };
}

const traces: Record<string, ReturnType<typeof project>[]> = {};
for (const scenario of scenarios) {
  for (const reverse of [false, true]) {
    const order = reverse ? ["Sol", "Ren", "Jules", "Mira", "Kai"] : undefined;
    const report = await simulate({ scenario, order });
    traces[scenario + (reverse ? "-reverse" : "")] = report.events.map(project);
  }
}

const client = ts.transpileModule(source("web/replay.ts"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const logo = readFileSync(resolve(root, "docs/assets/egen-swarm.png")).toString("base64");
const html = source("web/replay.html")
  .replace("{{css}}", () => source("web/replay.css"))
  .replace("{{logo}}", () => "data:image/png;base64," + logo)
  .replace("{{data}}", () => JSON.stringify(traces).replaceAll("<", "\\u003c"))
  .replace("{{script}}", () => client);
const target = resolve(root, ".local/replay.html");
mkdirSync(resolve(root, ".local"), { recursive: true });
writeFileSync(target, html);
console.log(`Built ${Object.keys(traces).length} public timelines. Open ${pathToFileURL(target).href}`);
