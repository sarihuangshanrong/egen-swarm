import { Sandbox } from "./sandbox.ts";
import { SecurityError } from "./security.ts";
import { Space } from "./space.ts";

// Synthetic owner input for one fixed, offline experiment. No live approvals or shell access.
const option = process.argv[2] ?? "--deny";
if (process.argv.length > 3 || !["--allow-once", "--deny", "--expire"].includes(option)) {
  console.error("Usage: npm run demo:security -- [--allow-once|--deny|--expire]");
  process.exit(1);
}
const bench = new Sandbox();
const space = new Space("Ada", bench);
const { member, owner } = space.join("Mira", {
  actions: ["claim", "dispatch"], runs: 1, modelCalls: 0, backends: [],
});
member.send({ type: "claim", scope: "clean", generation: 0 });
const submit = member.prepare({ type: "dispatch", scope: "clean", generation: 1 });
try {
  submit();
} catch (error) {
  if (!(error instanceof SecurityError) || error.reason !== "approval_required") throw error;
}
const request = owner.pending()[0]!;
console.log("Owner view / offline simulation");
console.log(`Mira requests ${request.check} generation ${request.generation}. Expires at minute ${request.expiresAt}.`);
if (option === "--expire") space.review(request.expiresAt);
else owner.decide(request.id, option === "--allow-once" ? "allow-once" : "deny");

try {
  submit();
  bench.resolve("c1", "completed");
  space.reconcile("c1");
} catch (error) {
  if (!(error instanceof SecurityError)) throw error;
}
console.log("Audit", owner.audit().map(entry => entry.reason).join(" -> "));
console.log("Completed runs", bench.executions);
console.log("\nShared thread");
for (const event of space.view().events) console.log(event.id, event.actor, event.message);
