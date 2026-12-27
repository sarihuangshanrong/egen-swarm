import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { CheckHistory } from "../../src/check-history.ts";
import type { CheckTarget } from "../../src/check-evidence.ts";
import { InspectionJournal } from "../../src/inspection-journal.ts";
import { historyAdapter, reviewAdapter } from "../../src/local-adapter.ts";
import { findingDeadlineMs } from "../finding-metrics.ts";
import { queryArchive } from "../finding-trial.ts";

// Synthetic test controller only. The parent relays two separate private
// client pipes. Neither client can choose an index or issue control commands.
const [file, encoded] = process.argv.slice(2);
const { names, pins, route, target, deadline } = JSON.parse(encoded!) as {
  names: string[]; pins: string[]; route: "independent" | "split" | "atomic" | "resume"; target: CheckTarget; deadline: number;
};
const atomic = route === "atomic" || route === "resume";
const active = new Set([...names, "Requester"]);
const log = new CheckHistory(target, name => active.has(name)
  ? { version: "1", mayCite: () => true, mayWithdraw: true, mayInspect: true } : undefined);
const journal = new InspectionJournal(file!, "archive", { required: target, records: [] }, name =>
  active.has(name) ? { payer: "account-" + name, version: "1", review: atomic ? "share" : undefined } : undefined);
const launched = [0, 0];
let finish: (() => boolean) | undefined;
const adapters = names.map((name, index) => {
  const key = createPublicKey({ key: Buffer.from(pins[index]!, "base64"), type: "spki", format: "der" });
  const inspect = (scope: CheckTarget) => {
    const remaining = deadline - Date.now();
    assert.ok(remaining > 0 && !launched[index]);
    launched[index] = 1;
    return queryArchive(scope, remaining);
  };
  const port = journal.bind(name), history = log.bind(name);
  if (route === "independent") return historyAdapter(history, key, "run-" + target.snapshot, inspect);
  if (atomic) return reviewAdapter(port, key, findingDeadlineMs, inspect);

  // Negative control from the two-store probe. A report becomes visible
  // before the second write. The parent can interrupt this exact gap.
  return reviewAdapter({
    ...port,
    reviewOffer: (ms, generation) => port.volunteer(ms, undefined, generation),
    inspectPrivately(id, reader) {
      const head = history.head();
      if (!head) return;
      const scope = port.start(id);
      if (!scope) return;
      const result = reader(scope);
      assert.ok(result);
      return { result: { ...result }, decide(choice) {
        if (choice === "share" && history.report(result, undefined, head)) {
          finish = () => journal.settle(id, result);
          return true;
        }
        return journal.settle(id);
      } };
    },
  }, key, findingDeadlineMs, inspect);
});
const sessions: NonNullable<ReturnType<typeof adapters[number]["connect"]>>[] = [];
process.send!(adapters.map(a => a.ticket));
process.on("message", ({ op, index, payload }) => {
  const adapter = adapters[index];
  switch (op) {
    case "connect": {
      const client = adapter!.connect(adapter!.ticket, payload);
      assert.ok(client && !adapter!.connect(adapter!.ticket, payload));
      sessions[index] = client;
      process.send!(true);
      break;
    }
    case "command": process.send!(sessions[index]!.request(payload)); break;
    case "revoke": process.send!(active.delete(names[index]!)); break;
    case "finish":
      assert.ok(finish?.());
      finish = undefined;
      process.send!(true);
      break;
    case "state": {
      const view = journal.bind("Requester").read()!;
      const events = log.bind("Requester").read()!.events;
      const event = events[0];
      assert.ok(events.length <= 1);
      const records = atomic ? view.records : event?.kind === "report" ? [event.result] : [];
      const author = atomic ? view.author : event?.author;
      if (route === "split" && !finish) assert.deepEqual(records, view.records);
      process.send!({ launched, records, author: author ?? null, commitment: view.commitment,
        reserved: names.map(name => journal.reserved("account-" + name)) });
      break;
    }
    default:
      for (const session of sessions) session.close();
      journal.close();
      process.disconnect();
  }
});
