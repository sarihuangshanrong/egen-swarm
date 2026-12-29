import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ownerCosts, ownerField } from "./owner-field.ts";

// Only process a dedicated directory of redacted outcome downloads.
// No participant credentials, approval codes or manual attestations belong here.
try {
  const [dir, ...extra] = process.argv.slice(2);
  if (!dir || extra.length) throw new Error();
  const started = new Date().toISOString();
  const entries = readdirSync(dir, { withFileTypes: true }).filter(entry => entry.name !== ".DS_Store");
  const records = entries.map(entry => {
    if (!entry.isFile() || !entry.name.endsWith(".json")) throw new Error();
    const path = join(dir, entry.name);
    if (statSync(path).size > 8192) throw new Error();
    return JSON.parse(readFileSync(path, "utf8"));
  });
  const report = ownerField(records);
  const groups = ownerCosts(report);
  const path = ".local/owner-field-" + started.replaceAll(":", "-") + ".json";
  mkdirSync(".local", { recursive: true });
  writeFileSync(path, JSON.stringify({ started, ...report }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  console.log(path);
  console.log("All rooms combined", report.summary);
  if (groups.length > 1 || groups[0]?.hostedMember !== undefined || groups[0]?.unclassifiedAttempts) {
    console.log("Costs by configuration. Check missing and repeated cases before comparing.");
    for (const group of groups) console.log(JSON.stringify(group));
  }
  console.log("Independent operation unverified. Review the original observations separately.");
  if (!report.complete) process.exitCode = 1;
} catch {
  console.error("Use npm run review:owners -- <folder> with only current owner outcome JSON files.");
  process.exitCode = 1;
}
