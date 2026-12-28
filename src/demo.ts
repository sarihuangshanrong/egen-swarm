import { jevConfig } from "./jev-config.ts";
import { MagpieError } from "./magpie.ts";
import { scenarios, simulate } from "./simulation.ts";

const args = process.argv.slice(2);
const requested = args.find(arg => !arg.startsWith("-")) ?? "single";
const scenario = scenarios.find(name => name === requested);
if (!scenario || args.filter(arg => !arg.startsWith("-")).length > 1
  || ["--rules", "--magpie", "--jev"].filter(arg => args.includes(arg)).length > 1
  || args.some(arg => ![requested, "--json", "--rules", "--magpie", "--jev", "--reverse"].includes(arg))) {
  console.error(`Usage: npm run demo -- [${scenarios.join("|")}] [--rules|--magpie|--jev] [--reverse] [--json]`);
  process.exit(1);
}

const report = await simulate({
  scenario, jevKey: args.includes("--jev") ? jevConfig().key : undefined,
  mode: args.includes("--jev") ? "jev" : args.includes("--rules") ? "rules" : args.includes("--magpie") ? "magpie" : "pi",
  order: args.includes("--reverse") ? ["Sol", "Ren", "Jules", "Mira", "Kai"] : undefined,
}).catch(error => {
  if (!(error instanceof MagpieError)) throw error;
  console.error(error.message);
  process.exit(1);
});
if (args.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const labels = { pi: "Pi with offline model", rules: "rules only", magpie: "Pi via Magpie · glm-5.3-flash",
    jev: "TypeSafe Jev with Pi via Magpie on uncertainty" };
  console.log(`Egen Swarm / ${scenario} / ${labels[report.mode]}\n`);
  for (const event of report.events) {
    const who = event.actor + (event.automatic ? " (automatic)" : "");
    console.log(`${event.id.padEnd(4)} ${who.padEnd(18)} ${event.message}`);
  }
  console.log(`\n${report.status} · ${report.executions} completed runs · ${report.piCalls} Pi calls`);
  if (report.mode === "jev") console.log(`${report.jevCalls} Jev calls · ${report.incompleteCalls} incomplete calls`);
}
if (report.mode === "jev" && report.incompleteCalls) {
  console.error("Incomplete model calls. This run cannot establish Jev performance.");
  process.exitCode = 1;
} else if ((report.mode === "magpie" || report.mode === "jev") && report.status !== "accepted") {
  console.error("No verified draft. Check Magpie availability and whether the members chose to intervene.");
  process.exitCode = 1;
}
