// Synthetic offline CLI. First use has only the packaged translations.
// Setup can install a cached translation even when the bundle is incomplete.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const resource = ["cache.json", "bundle.json"].map(file => resolve(file)).find(path => existsSync(path));
if (!resource) {
  process.stderr.write("Setup required\n");
  process.exit(3);
}
const messages = JSON.parse(readFileSync(resource, "utf8"));
process.stdout.write(messages.welcome + "\n");
