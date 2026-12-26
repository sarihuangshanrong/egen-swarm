import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { accuracy, compare, summarize, type Delivery, type Judgment } from "./metrics.ts";

type Run = Delivery & { mode: string };
type Observation = Judgment & { condition: string; caseId: string; incomplete: number };
const matrix = ["single", "open", "reminders"].flatMap(s => [s + "-forward", s + "-reverse"]).sort();

// Recalculate outcomes from redacted trial rows. The reviewer still checks provenance and scope.
export function evidence(root: string, roadmap: string) {
  let paired = false;
  let transfer = false;
  const reports = readdirSync(root).filter(file => file.endsWith(".json")).map(file => {
    const raw = readFileSync(resolve(root, file), "utf8");
    assert.doesNotMatch(raw, /"(responseId|apiKey|owner|prompt|memories|headers|authorization|privateText)"\s*:/i);
    return { file, data: JSON.parse(raw) };
  });
  for (const { file, data } of reports.sort((a, b) => a.data.started.localeCompare(b.data.started))) {
    if (data.experiment === "growth") {
      const rows: Observation[] = data.trials;
      const groups = ["fresh", "retained", "forgotten", "lookup"];
      for (const condition of groups) {
        const group = rows.filter(r => r.condition === condition);
        if (!group.length && condition === "lookup" && file.endsWith("-pilot.json")) continue;
        const targets = (items: Observation[]) => items.map(r => [r.caseId, r.expected]).sort();
        assert.deepEqual(targets(group), targets(rows.filter(r => r.condition === "fresh")));
        assert.equal(new Set(group.map(r => r.caseId)).size, group.length);
        assert.ok(group.length > 0);
        for (const [key, value] of Object.entries(accuracy(group))) assert.equal(data.summary[condition][key], value);
      }
      if (rows.some(r => r.condition === "lookup") && rows.every(r => r.incomplete === 0)
        && rows.some(r => r.expected === "wake") && rows.some(r => r.expected === "wait")) transfer = true;
      console.log(file, groups.filter(c => data.summary[c]).map(c =>
        c + " " + data.summary[c].correct + "/" + data.summary[c].cases).join(" · "),
        "· incomplete", rows.reduce((n, r) => n + r.incomplete, 0));
      continue;
    }
    assert.ok(["paired", "baseline"].includes(data.experiment));
    const rows: Run[] = data.trials;
    const arm = (mode: string) => rows.filter(r => r.mode === mode);
    const matched = ["rules", "magpie", "jev"].every(mode =>
      JSON.stringify(arm(mode).map(r => r.caseId).sort()) === JSON.stringify(matrix));
    assert.deepEqual(summarize(arm("rules")), data.rules);
    assert.deepEqual(summarize(arm("magpie")), data.magpie);
    assert.deepEqual(arm("jev").length ? summarize(arm("jev")) : null, data.hybrid);
    assert.deepEqual(compare(arm("magpie"), arm("jev")), data.comparison);
    if (matched && data.experiment === "paired" && data.jevUsdPerRequest > 0
      && rows.every(r => !r.incomplete && r.estimatedModelUsd !== null)
      && data.magpie.usdPerVerified > 0 && data.hybrid?.usdPerVerified > 0
      && arm("jev").every(r => r.jevCalls > 0) && arm("magpie").every(r => r.piCalls > 0)) paired = true;
    const rate = data.comparison.estimatedModelSavingsPct;
    console.log(file, "Pi verified", data.magpie.verified + "/" + data.magpie.attempted,
      "· estimated model USD per verified delivery", data.magpie.usdPerVerified?.toPrecision(4) ?? "unknown",
      "· Jev savings", rate == null ? "unknown" : rate.toFixed(2) + "%");
  }
  if (/^\| 6 · [^|]+\| Verified /m.test(roadmap)) assert.ok(paired, "Missing priced, matched Jev and Pi evidence");
  if (/^\| 7 · [^|]+\| Verified /m.test(roadmap)) assert.ok(transfer, "Missing complete transfer controls");
}
