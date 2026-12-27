import { setTimeout } from "node:timers/promises";
import { once } from "node:events";
import { readFileSync } from "node:fs";

// Each synthetic snapshot is independent. Read just one exact result from the fixed fixture.
const [snapshot, job, build, device] = process.argv.slice(2);
if (process.argv[6] === "--slow") await setTimeout(800);
if (process.argv[6] === "--wait") {
  // Test barrier. Report a live archive process before the parent allows the read.
  process.stdout.write("ready\n");
  const [input] = await once(process.stdin, "data");
  if (input.toString() !== "read") process.exit(3);
}

const rows = readFileSync(new URL("check-archive.tsv", import.meta.url), "utf8").trimEnd()
  .split(/\r?\n/).map(line => line.split("\t"));
const hits = rows.filter(([id, operation, revision, target]) =>
  id === snapshot && operation === job && revision === build && target === device);
if (hits.length !== 1 || hits[0]!.length !== 6) process.exit(2);
const [, operation, revision, target, status, source] = hits[0]!;
process.stdout.write(JSON.stringify({ snapshot, operation, revision, target, status, source }));
