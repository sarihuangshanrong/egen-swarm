import { writeSync } from "node:fs";
import { startDispute } from "../dispute.ts";
import { limitMs } from "../two-owners.ts";

const [, , root, reverse] = process.argv;
if (!root || !["true", "false"].includes(reverse ?? "")) throw new Error("Missing dispute fixture");
const { writer } = await startDispute(root, reverse === "true", AbortSignal.timeout(limitMs));
await writer.stop();
writeSync(1, "disputed");
process.kill(process.pid, "SIGKILL");
