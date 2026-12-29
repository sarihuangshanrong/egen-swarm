import { lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { ownerCosts, ownerField, reviewedField } from "./owner-field.ts";

// Only process a dedicated directory of redacted outcome downloads.
// No participant credentials, approval codes or manual attestations belong here.
function collect(dir: string) {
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
}

// A packet digest binds the ordered trials. Also check the original timestamp
// and every other field before treating a download as a copy of this file.
function checkReview(paths: string[]) {
  if (paths.length !== 2) throw new Error();
  const [original, copy] = paths.map(path => {
    if (!path.endsWith(".json") || !lstatSync(path).isFile()) throw new Error();
    return JSON.parse(readFileSync(path, "utf8"));
  });
  if (reviewedField(original).reviewed || !reviewedField(copy).reviewed) throw new Error();
  const { review, ...source } = copy;
  if (!isDeepStrictEqual(source, original)) throw new Error();
  console.log(JSON.stringify({ originalMatched: true, reviewRecorded: true,
    disputedReceipts: source.summary.disputed, disputes: review.disputes }));
  console.error("Record consistency only. Verify independent operation and dispute resolution with both owners.");
}

const [dir, ...extra] = process.argv.slice(2);
try {
  if (dir === "--check") checkReview(extra);
  else if (dir && !extra.length) collect(dir);
  else throw new Error();
} catch {
  console.error(dir === "--check" ? "Expected an original packet and its reviewed copy. Check both records and their order."
    : "Use npm run review:owners -- <folder> with only current owner outcome JSON files.");
  process.exitCode = 1;
}
