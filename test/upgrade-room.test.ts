import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, test, type TestContext } from "node:test";
import { pathToFileURL } from "node:url";
import { DurableRoom } from "../src/durable-room.ts";
import { qualified } from "../src/space.ts";
import { upgradeRoom } from "../scripts/upgrade-room.ts";

const prior = process.env.EGEN_TEST_PRIOR_ROOM === "1";
const revision = "1c5dad725769a3f0e8815d17fcf44d33b1b6d53f";
const identity = { space: "release", thread: "first", requester: "Editor" };
const purpose = "Explain what works offline.";
const grant = { actions: ["claim", "dispatch", "draft", "share"], runs: 1, modelCalls: 0,
  backends: [], execution: "allow" } as const;
const clean = { type: "dispatch", scope: "clean", generation: 1 } as const;
const temp = () => mkdtempSync(join(tmpdir(), "egen-upgrade-"));

async function oldReader(): Promise<typeof DurableRoom> {
  if (!prior) return DurableRoom;
  // Read only the pinned, dependency-free runtime subset. No checkout,
  // external tools, stored keys or installed old dependencies are needed.
  const dir = temp();
  after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of ["durable-room", "database", "shared-account", "gathering", "sandbox", "security", "space"]) {
    writeFileSync(join(dir, name + ".ts"), execFileSync("git", ["show", revision + ":src/" + name + ".ts"]));
  }
  return (await import(pathToFileURL(join(dir, "durable-room.ts")).href)).DurableRoom;
}
const Old = await oldReader();

function setup(t: TestContext, reverse: boolean) {
  const root = temp();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "old.sqlite");
  const [payer, peer] = reverse ? ["Jules", "Mira"] as const : ["Mira", "Jules"] as const;
  const ownerKeys = new Map(["A", "B"].map(n => [n, generateKeyPairSync("ed25519").publicKey]));
  const old = new Old(source, { ...identity, ownerKeys, purpose });
  old.join(payer, "A", grant);
  old.join(peer, "B", grant);
  const member = old.member(payer);
  member.share("first", { kind: "practice", thread: "first", source: "e1", text: "Test first use." });
  member.send("check", { type: "claim", scope: "clean", generation: 0 });
  member.send("launch", clean);
  old.resolve("c1", "completed");
  const pending = old.view();
  old.close();
  const next = new Old(source, { ...identity, thread: "next", ownerKeys, purpose });
  next.join(peer, "B", grant);
  next.close();
  for (const thread of ["legacy", "signed"]) {
    const room = new Old(source, { ...identity, thread, ownerKeys: thread === "signed" ? ownerKeys : undefined });
    room.close();
  }
  if (!prior) {
    // A source archive without Git history can still exercise the migration
    // against a synthetic version 3 layout. Only the opt-in run uses old code.
    const db = new DatabaseSync(source);
    db.exec(`UPDATE rooms SET checkpoint=json_set(checkpoint,'$.format',3) WHERE json_extract(checkpoint,'$.format')=4;
      UPDATE organizations SET roster=substr(roster,4);
      DROP TABLE practice_reviews;`);
    db.close();
  }
  function finish(file: string, Reader: typeof DurableRoom) {
    const room = new Reader(file, identity);
    try {
      assert.deepEqual(room.view(), pending);
      assert.equal(room.view().work.clean.operation, "c1");
      assert.equal(room.executions, 1);
      assert.deepEqual(room.owner(payer, "A").usage(), { reserved: 1, spent: 0, calls: 0 });
      assert.equal(room.member(payer).send("launch", clean).id, "e3");
      assert.equal(room.executions, 1);
      room.reconcile("c1");
      room.reconcile("c1");
      const volunteer = room.member(peer);
      volunteer.send("work", { type: "claim", scope: "workaround", generation: 0 });
      volunteer.send("start", { type: "dispatch", scope: "workaround", generation: 1 });
      room.resolve("w1", "completed");
      room.reconcile("w1");
      volunteer.send("write", { type: "claim", scope: "draft", generation: 0 });
      volunteer.send("answer", { type: "draft", text: qualified, sources: ["run/42", "run/43"] });
      room.accept("Editor", 1);
      assert.equal(room.executions, 2);
      for (const owner of [room.owner(payer, "A"), room.owner(peer, "B")]) {
        assert.deepEqual(owner.usage(), { reserved: 0, spent: 1, calls: 0 });
      }
      const final = room.view();
      assert.equal(final.accepted, 1);
      assert.deepEqual(final.events.at(-1)!.sources, ["run/42", "run/43"]);
      assert.equal(final.events.filter(e => e.type === "sandbox.dispatched").length, 2);
      assert.equal(volunteer.account().history.length, 1);
      return final;
    } finally { room.close(); }
  }
  return { root, source, finish, peer, ownerKeys };
}

for (const reverse of [false, true]) {
  test("ES-07, ES-18, ES-20: stopped installation upgrade and rollback / " + (prior ? "prior" : "synthetic")
    + " / reverse " + reverse, { timeout: 10_000 }, async t => {
    const { source, root, finish, peer, ownerKeys } = setup(t, reverse);
    const before = readFileSync(source);
    const incomplete = join(root, "interrupted");
    const child = spawnSync(process.execPath, [resolve(import.meta.dirname, "fixtures/interrupt-upgrade.ts"), source, incomplete],
      { timeout: 5_000, encoding: "utf8", env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT } });
    assert.ifError(child.error);
    assert.equal(child.signal, "SIGKILL", child.stderr);
    assert.equal(child.stdout, "before-commit");
    assert.ok(!existsSync(join(incomplete, "room.sqlite")));
    assert.deepEqual(readFileSync(source), before);
    await assert.rejects(upgradeRoom(source, incomplete), /EEXIST/);
    assert.throws(() => new DurableRoom(source, identity), /offline upgrade/);
    const dir = join(root, "success");
    assert.deepEqual(await upgradeRoom(source, dir), { rooms: 4, changed: 2 });
    const ready = join(dir, "room.sqlite");
    await assert.rejects(upgradeRoom(source, dir), /EEXIST/);
    assert.deepEqual(readFileSync(source), before);
    if (prior) {
      assert.throws(() => new Old(ready, identity), /Incompatible/);
      assert.throws(() => new Old(ready, { ...identity, thread: "unexpected", purpose, ownerKeys }), /Different organization/);
    }
    const other = new DurableRoom(ready, { ...identity, thread: "next" });
    assert.equal(other.member(peer).account().history[0]!.thread, "first");
    other.close();
    for (const thread of ["legacy", "signed"]) new Old(ready, { ...identity, thread }).close();
    const expected = finish(ready, DurableRoom);
    assert.deepEqual(readFileSync(source), before);
    if (prior) assert.deepEqual(finish(source, Old), expected);
    else {
      // Exercise recovery of the untouched fixture through a second upgrade.
      const retry = join(root, "retry");
      await upgradeRoom(source, retry);
      assert.deepEqual(finish(join(retry, "room.sqlite"), DurableRoom), expected);
    }
  });
}

test("ES-18: refuse corrupt checkpoints and publish no partial copy", async t => {
  const { root, source } = setup(t, false);
  const db = new DatabaseSync(source);
  db.exec("DELETE FROM events WHERE seq=3");
  db.close();
  const before = readFileSync(source);
  const failed = join(root, "failed");
  await assert.rejects(upgradeRoom(source, failed), /Inconsistent event sequence/);
  assert.ok(!existsSync(failed));
  assert.deepEqual(readFileSync(source), before);
});

test("ES-11: a missing review table cannot silently reactivate a retired practice during an upgrade", async t => {
  const { root, source, peer } = setup(t, false);
  const first = join(root, "current");
  await upgradeRoom(source, first);
  const file = join(first, "room.sqlite");
  const room = new DurableRoom(file, identity);
  const reason = { practice: 1, basis: 1, previous: 0, text: "Installer changed." };
  room.member("Mira").consider({ ...reason, kind: "retire", id: "a" });
  assert.equal(room.member(peer).consider({ ...reason, kind: "agree", decision: "retire", review: 1 }).review.status, "agreed");
  room.close();
  const db = new DatabaseSync(file);
  db.exec("DROP TABLE practice_reviews");
  db.close();
  const dir = join(root, "damaged");
  await assert.rejects(upgradeRoom(file, dir), /Missing room data/);
  assert.ok(!existsSync(dir));
  assert.throws(() => new DurableRoom(file, identity), /Missing room data/);
});
