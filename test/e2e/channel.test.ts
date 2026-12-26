import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import test from "node:test";
import { DurableRoom } from "../../src/durable-room.ts";
import { memberChannel, type Reply } from "../../src/member-channel.ts";
import { localAdapter } from "../../src/local-adapter.ts";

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

for (const change of ["revise", "revoke"] as const) {
  test("Reconnect after a lost reply, then " + change + " the grant", { timeout: 10_000 }, async t => {
    const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
    t.after(() => room.close());
    const grant = { actions: ["claim"] as const, runs: 1, modelCalls: 0, backends: [] };
    room.join("Mira", "Bo", grant);
    room.join("Jules", "Ada", grant);
    const first = localAdapter(room.member("Mira"));
    const other = localAdapter(room.member("Jules"));
    const child = fork(resolve(import.meta.dirname, "fixtures/reconnect.ts"), [], {
      execArgv: [], env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT },
    });
    const done = once(child, "exit");
    t.after(() => { if (child.exitCode === null) child.kill(); });
    async function exchange(message: string | Reply) {
      const response = once(child, "message");
      child.send(message);
      return (await response)[0];
    }
    const handshake = await exchange(first.ticket);
    assert.equal(other.connect(handshake), undefined);
    const old = first.connect(handshake)!;
    const read = await exchange(old.ticket);
    const offer = await exchange(old.request(read));
    const recorded = old.request(offer);
    assert.equal(recorded.type, "recorded");
    const before = room.view();
    const reconnect = await exchange("disconnected");
    const current = first.connect(reconnect)!;
    assert.equal(first.connect(reconnect), undefined);
    assert.deepEqual(old.request(read), { type: "refused" });
    old.close();
    const retry = await exchange(current.ticket);
    const replay = current.request(retry);
    assert.deepEqual(replay, recorded);
    assert.deepEqual(room.view(), before);
    const owner = room.owner("Mira", "Bo");
    if (change === "revoke") owner.revoke();
    else owner.revise({ ...grant, actions: [] });
    const after = room.view();
    const refused = current.request(await exchange(replay));
    assert.deepEqual(refused, { type: "refused" });
    const unused = await exchange(refused);
    assert.ok(unused === current.ticket);
    assert.equal(first.connect(unused), undefined);
    child.send("refused");
    assert.deepEqual(await done, [0, null]);
    assert.deepEqual(room.view(), after);
    const peer = other.connect(other.ticket)!;
    assert.deepEqual(peer.request(read), { type: "view", view: after });
    if (change === "revoke") {
      const takeover = peer.request({ type: "send", id: "try-1", command: {
        type: "claim", scope: "clean", generation: after.work.clean.generation,
      } });
      assert.equal(takeover.type, "recorded");
      assert.equal(takeover.event.actor, "Jules");
    }
    const trace = JSON.stringify(room.view());
    for (const ticket of [handshake, reconnect, unused, other.ticket]) assert.ok(!trace.includes(ticket));
  });
}

for (const lostReply of [false, true]) {
  test("One charge for one clean check / " + (lostReply ? "lost dispatch reply" : "uninterrupted"),
  { timeout: 10_000 }, async t => {
    const room = new DurableRoom(":memory:", { space: "release", thread: "offline", requester: "Ada" });
    t.after(() => room.close());
    const grant = { actions: ["claim", "dispatch"], execution: "allow", runs: 1, modelCalls: 0, backends: [] } as const;
    room.join("Mira", "Bo", grant);
    room.join("Jules", "Ada", grant);
    const adapter = localAdapter(room.member("Mira"));
    const first = adapter.connect(adapter.ticket)!;
    const claim = { type: "send", id: "offer", command: { type: "claim", scope: "clean", generation: 0 } };
    assert.equal(first.request(claim).type, "recorded");
    first.close();

    async function dispatch(ticket: string, interrupt: boolean) {
      const child = fork(resolve(import.meta.dirname, "fixtures/dispatch.ts"), [], {
        execArgv: [], env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT },
      });
      const done = once(child, "exit");
      t.after(() => { if (child.exitCode === null && child.signalCode === null) child.kill(); });
      function receive() {
        return Promise.race([once(child, "message"), done.then(() => {
          throw new Error("Dispatch client exited before sending its message");
        })]);
      }
      const handshake = receive();
      child.send(ticket);
      const channel = adapter.connect((await handshake)[0])!;
      const message = receive();
      child.send("connected");
      const [command] = await message;
      const receipt = channel.request(command);
      assert.equal(receipt.type, "recorded");
      if (interrupt) {
        child.kill("SIGKILL");
        assert.deepEqual(await done, [null, "SIGKILL"]);
      } else {
        child.send(receipt);
        assert.deepEqual(await done, [0, null]);
      }
      channel.close();
      assert.equal(channel.request(command).type, "refused");
      return { receipt, ticket: channel.ticket };
    }

    const original = await dispatch(first.ticket, lostReply);
    if (lostReply) {
      const retry = await dispatch(original.ticket, false);
      assert.deepEqual(retry.receipt, original.receipt);
      assert.equal(adapter.connect(original.ticket), undefined);
    }
    const payer = room.owner("Mira", "Bo");
    assert.equal(payer.usage().reserved, 1);
    payer.revoke();
    const peer = localAdapter(room.member("Jules"));
    const channel = peer.connect(peer.ticket)!;
    assert.equal(channel.request({ ...claim, command: { ...claim.command, generation: 1 } }).type, "refused");
    room.resolve("c1", "completed");
    room.reconcile("c1");
    assert.equal(room.view().work.clean.phase, "verified");
    assert.equal(room.view().events.filter(e => e.type === "sandbox.dispatched").length, 1);
    assert.equal(room.executions, 1);
    assert.deepEqual(payer.usage(), { spent: 1, reserved: 0, calls: 0 });
    assert.deepEqual(room.owner("Jules", "Ada").usage(), { spent: 0, reserved: 0, calls: 0 });
  });
}
