import { scenarios, simulate } from "./simulation.ts";

const args = process.argv.slice(2);
const requested = args.find(arg => !arg.startsWith("-")) ?? "single";
const scenario = scenarios.find(name => name === requested);
if (!scenario || args.some(arg => ![requested, "--json", "--rules", "--reverse"].includes(arg))) {
  console.error(`Usage: npm run demo -- [${scenarios.join("|")}] [--rules] [--reverse] [--json]`);
  process.exit(1);
}

const report = await simulate({
  scenario, mode: args.includes("--rules") ? "rules" : "pi",
  order: args.includes("--reverse") ? ["Sol", "Ren", "Jules", "Mira", "Kai"] : undefined,
});
if (args.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Egen Swarm / ${scenario} / ${report.mode === "pi" ? "Pi with offline model" : "rules only"}\n`);
  for (const event of report.events) {
    const who = event.actor + (event.automatic ? " (automatic)" : "");
    console.log(`${event.id.padEnd(4)} ${who.padEnd(18)} ${event.message}`);
  }
  console.log(`\n${report.status} · ${report.executions} completed runs · ${report.piCalls} Pi calls`);
}
