import assert from "node:assert/strict";
import { writeSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { DurableRoom } from "../../../src/durable-room.ts";
import { observerSession } from "../../../src/observer.ts";
import { actions } from "../../../src/security.ts";
import { qualified } from "../../../src/space.ts";

const [, , file, point] = process.argv;
if (!file || !point) throw new Error("Missing fault injection parameters");
const room = new DurableRoom(file, { space: "release", thread: "offline", requester: "Ada" });
const grant = { actions, runs: 1, modelCalls: 0, backends: [] };
const claim = { type: "claim", scope: "clean", generation: 0 } as const;
const dispatch = { type: "dispatch", scope: "clean", generation: 1 } as const;
const owner = room.owner("Mira", "Bo");

function interrupt() {
  // Bypass graceful close, shutdown hooks and buffered stdout in this test process.
  process.kill(process.pid, "SIGKILL");
}

switch (point) {
  case "observing": {
    const observer = observerSession(room.member("Mira"), {
      async exchange() {
        writeSync(1, "sent");
        interrupt();
        throw new Error("Missed interruption");
      },
      close() {},
    });
    await observer.ask();
    throw new Error("Missed exchange");
  }
  case "pending": {
    room.join("Mira", "Bo", grant);
    room.join("Jules", "Ada", { ...grant, execution: "allow" });
    const member = room.member("Mira");
    member.send("claim", claim);
    assert.throws(() => member.send("start", dispatch), /approval_required/);
    writeSync(1, JSON.stringify(owner.pending()));
    break;
  }
  case "approved":
    owner.decide(owner.pending()[0]!.id, "allow-once");
    break;
  case "before-commit": {
    const member = room.member("Mira");
    const exec = DatabaseSync.prototype.exec;
    DatabaseSync.prototype.exec = function (sql) {
      if (sql === "COMMIT") interrupt();
      return exec.call(this, sql);
    };
    member.send("start", dispatch);
    throw new Error("Missed interruption");
  }
  case "dispatched":
    room.member("Mira").send("start", dispatch);
    break;
  case "completed":
    room.resolve("c1", "completed");
    break;
  case "settled":
    room.reconcile("c1");
    break;
  case "accepted": {
    const jules = room.member("Jules");
    jules.send("workaround", { ...claim, scope: "workaround" });
    jules.send("check", { ...dispatch, scope: "workaround" });
    room.resolve("w1", "completed");
    room.reconcile("w1");
    jules.send("write", { ...claim, scope: "draft" });
    jules.send("draft", { type: "draft", text: qualified, sources: ["run/42", "run/43"] });
    room.accept("Ada", 1);
    writeSync(1, JSON.stringify(room.view()));
    break;
  }
  default: throw new Error("Unknown interruption");
}
interrupt();
