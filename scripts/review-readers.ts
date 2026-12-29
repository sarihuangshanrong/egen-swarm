import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { summarizeReaders } from "./reader-observations.ts";

// Accept only a dedicated directory of observer downloads. Never echo
// its name, file contents or anonymous identifiers in a report or error.
try {
  const [dir, ...extra] = process.argv.slice(2);
  if (!dir || extra.length || !lstatSync(dir).isDirectory()) throw new Error();
  const names = readdirSync(dir).filter(name => name !== ".DS_Store");
  if (names.length > 500) throw new Error();
  const inputs = names.map(name => {
    const path = join(dir, name);
    const file = lstatSync(path);
    if (!file.isFile() || !name.endsWith(".json") || file.size > 16384) throw new Error();
    return JSON.parse(readFileSync(path, "utf8"));
  });
  const report = summarizeReaders(inputs);
  console.log(JSON.stringify(report, null, 2));
  console.error("Anonymous sessions only. Check independence and prior exposure separately.");
} catch {
  console.error("Use npm run review:readers -- <folder> with only consistent, cumulative observer JSON files.");
  process.exitCode = 1;
}
