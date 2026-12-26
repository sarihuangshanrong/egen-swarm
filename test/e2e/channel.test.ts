import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import test from "node:test";
import { DurableRoom } from "../../src/durable-room.ts";
import { memberChannel } from "../../src/member-channel.ts";

for (const reverse of [false, true]) {
  const names = reverse ? ["Jules", "Mira"] : ["Mira", "Jules"];
  const owners = reverse ? ["Ada", "Bo"] : ["Bo", "Ada"];
  test(`Separate member channels, disputed claim and revocation / ${names[0]} arrives first`,
  { timeout: 10_000 }, async t => {
    const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
    t.after(() => room.close());
    const clients = names.map((name, index) => {
      room.join(name, owners[index]!, { actions: ["claim"], runs: 1, modelCalls: 0, backends: [] });
      const channel = memberChannel(room.member(name));
      const child = fork(resolve(import.meta.dirname, "fixtures/member.ts"), [names[1 - index]!], {
        execArgv: [], env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT },
      });
      const done = once(child, "exit");
      t.after(() => { if (child.exitCode === null) child.kill(); });
      return { channel, child, done, next: once(child, "message") };
    });
    async function round(last = false) {
      const requests = await Promise.all(clients.map(async client => (await client.next)[0]));
      return clients.map((client, index) => {
        const reply = client.channel(requests[index]);
        if (!last) client.next = once(client.child, "message");
        client.child.send(reply);
        return reply;
      });
    }
    const before = room.view();
    const facts = await round();
    assert.deepEqual(facts, names.map(() => ({ type: "view", view: before })));
    const refused = [{ type: "refused" }, { type: "refused" }];
    for (let i = 0; i < 3; i++) {
      assert.deepEqual(await round(), refused);
      assert.deepEqual(room.view(), before);
    }
    const offers = await round();
    assert.deepEqual(offers.map(r => r.type), ["recorded", "refused"]);
    assert.equal(room.view().work.clean.holder, names[0]);
    assert.equal(room.view().events.at(-1)?.actor, names[0]);
    room.owner(names[0]!, owners[0]!).revoke();
    const retry = await round();
    assert.deepEqual(retry[0], { type: "refused" });
    assert.equal(retry[1]?.type, "refused"); // The successor must use the newer generation.
    const final = await round(true);
    assert.deepEqual(final, [{ type: "refused" }, { type: "view", view: room.view() }]);
    assert.equal(room.view().work.clean.phase, "open");
    for (const client of clients) assert.deepEqual(await client.done, [0, null]);
  });
}
