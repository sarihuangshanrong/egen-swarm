#!/usr/bin/env node
// A local CLI substitute. Numbering follows the simulated sends in measurement-provider.ts.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

assert.deepEqual(process.argv.slice(2), ["usage", "--csv", "--provider", "zcode", "--last", "30m"]);
assert.equal(process.env.JEV_API_KEY, undefined);
const read = existsSync("reads") ? Number(readFileSync("reads", "utf8")) + 1 : 1;
writeFileSync("reads", String(read));
const timing = readFileSync("timing", "utf8");
const requests: string[] = JSON.parse(readFileSync("sent.json", "utf8"));
console.log("response_id,requested_model,provider,served_model,swapped,status,cost_usd");
const rows = requests.flatMap((backend, i) => backend === "pi"
  ? ["sensitive-id-" + (i + 1) + ",zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.002"] : []);
if (timing === "missing" || (timing !== "immediate" && read === 1)) rows.pop();
if (timing === "duplicate" && read === 1) rows.push(rows[0]!);
if (timing === "changed" && read > 1) rows[0] = rows[0]!.replace("0.002", "0.003");
for (const row of rows) console.log(row);
