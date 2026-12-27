import type { CheckPacket, CheckResult } from "../../src/check-evidence.ts";
import { InspectionJournal } from "../../src/inspection-journal.ts";

// Synthetic host control channel. Only the parent test driver may issue commands.
export type Command =
  | { op: "offer" | "withdraw" | "view"; index: number }
  | { op: "ask"; index: number; revision: number }
  | { op: "start"; index: number; id: string }
  | { op: "settle"; id: string; result: CheckResult }
  | { op: "reserved" };

const members = ["Mira", "Ren"];
const accounts = ["Ada", "Bo"];
const active = new Set(members);
const packet: CheckPacket = JSON.parse(process.argv[3]!);
const journal = new InspectionJournal(process.argv[2]!, "archive", packet, name =>
  active.has(name) ? { payer: accounts[members.indexOf(name)]!, version: "v1", ask: true } : undefined);
const clients = members.map(name => journal.bind(name));
function handle(cmd: Command) {
  switch (cmd.op) {
    case "view": return clients[cmd.index]!.read();
    case "ask": return clients[cmd.index]!.ask(cmd.revision);
    case "offer": return clients[cmd.index]!.volunteer(5000);
    case "start": return clients[cmd.index]!.start(cmd.id);
    case "withdraw": return active.delete(members[cmd.index]!);
    case "reserved": return accounts.map(p => journal.reserved(p));
    case "settle": return journal.settle(cmd.id, cmd.result);
  }
}
process.on("message", (cmd: Command) => process.send!(handle(cmd) ?? null));
process.on("disconnect", () => journal.close());
