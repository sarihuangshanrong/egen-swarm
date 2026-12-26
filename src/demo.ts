import { MagpieError } from "./magpie.ts";
import { scenarios, simulate } from "./simulation.ts";

const args = process.argv.slice(2);
const requested = args.find(arg => !arg.startsWith("-")) ?? "single";
const scenario = scenarios.find(name => name === requested);
if (!scenario || args.filter(arg => !arg.startsWith("-")).length > 1
  || (args.includes("--rules") && args.includes("--magpie"))
  || args.some(arg => ![requested, "--json", "--rules", "--magpie", "--reverse"].includes(arg))) {
  console.error(`Usage: npm run demo -- [${scenarios.join("|")}] [--rules|--magpie] [--reverse] [--json]`);
  process.exit(1);
}

const report = await simulate({
  scenario, mode: args.includes("--rules") ? "rules" : args.includes("--magpie") ? "magpie" : "pi",
  order: args.includes("--reverse") ? ["Sol", "Ren", "Jules", "Mira", "Kai"] : undefined,
}).catch(error => {
  if (!(error instanceof MagpieError)) throw error;
  console.error(error.message);
  process.exit(1);
});
if (args.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const labels = { pi: "Pi with offline model", rules: "rules only", magpie: "Pi via Magpie · glm-5.3-flash" };
  console.log(`Egen Swarm / ${scenario} / ${labels[report.mode]}\n`);
  for (const event of report.events) {
    const who = event.actor + (event.automatic ? " (automatic)" : "");
    console.log(`${event.id.padEnd(4)} ${who.padEnd(18)} ${event.message}`);
  }
  console.log(`\n${report.status} · ${report.executions} completed runs · ${report.piCalls} Pi calls`);
}
if (report.mode === "magpie" && report.status !== "accepted") {
  console.error("No verified draft. Check Magpie availability and whether the members chose to intervene.");
  process.exitCode = 1;
}
