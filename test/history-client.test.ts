import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CheckHistory } from "../src/check-history.ts";
import { historyDecision, reconsiderHistory, shareDecision } from "../src/history-peer.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { queryArchive } from "../scripts/finding-trial.ts";
import { findingDeadlineMs } from "../scripts/finding-metrics.ts";
import { historyAdapter } from "../src/local-adapter.ts";
import { historyClientTrial } from "../scripts/history-client-trial.ts";
import { clientResults, type ClientRow } from "../scripts/history-client-metrics.ts";

const target = { snapshot: "109", operation: "Captions", revision: "Quartz 2", target: "Italian" };
const result = { ...target, source: "run-109", status: "failed" as const };
const temporary = { ...target, source: "draft", status: "passed" as const };

function setup(read = () => ({ ...result, note: "private" })) {
  const grants = new Map(["Mira", "Ren"].map(name => [name, {
    version: name + "-private", mayInspect: true, mayCite: (): boolean => true, mayWithdraw: true,
  }]));
  const history = new CheckHistory(target, name => grants.get(name));
  const member = history.bind("Mira"), peer = history.bind("Ren");
  const key = generateKeyPairSync("ed25519");
  let launches = 0;
  const adapter = historyAdapter(member, key.publicKey, result.source, () => {
    launches++;
    return read();
  });
  function connect(ticket: string) {
    const proof = (purpose: string, pair = key) =>
      sign(null, Buffer.from("Egen Swarm local " + purpose + " v1/" + ticket), pair.privateKey).toString("hex");
    assert.ok(!adapter.connect(ticket, proof("inspection")));
    assert.ok(!adapter.connect(ticket, proof("history", generateKeyPairSync("ed25519"))));
    const session = adapter.connect(ticket, proof("history"));
    assert.ok(session);
    assert.ok(!adapter.connect(ticket, proof("history")));
    return session;
  }
  const session = connect(adapter.ticket);
  const request = session.request({ type: "head" });
  assert.equal(request.type, "request");
  const head = request.request;
  const inspect = historyDecision(head, true, true);
  const share = shareDecision(head, result, true);
  return { head, member, peer, grants, session, connect, inspect, share, launches: () => launches };
}

test("ES-04, ES-14, ES-19: an authenticated read is private until its author chooses to share", () => {
  const { head, session, inspect, share, peer, launches } = setup();
  const send = session.request;
  assert.deepEqual(historyDecision(head, false, true), { type: "wait" });
  assert.deepEqual(shareDecision(head, result, false), { type: "wait" });
  for (const invalid of [share, { ...inspect, member: "Ren" }, { ...inspect, sequence: "0" },
    { ...inspect, history: "other" }, { ...inspect, always: true }, { type: "head", grant: "new" }]) {
    assert.equal(send(invalid).type, "refused");
  }
  assert.equal(launches(), 0);
  const response = send(inspect);
  assert.equal(response.type, "private");
  assert.deepEqual({ ...response.result }, result);
  Object.assign(response.result, { status: "passed" });
  assert.equal(peer.read()?.events.length, 0);
  assert.equal(send(inspect).type, "refused");
  assert.equal(send({ ...share, result: temporary }).type, "refused");
  assert.equal(send(share).type, "posted");
  assert.equal(send(share).type, "refused");
  assert.deepEqual(peer.read()?.events, [{ kind: "report", author: "Mira", result }]);
  assert.equal(launches(), 1);
});

test("ES-07, ES-09: edit, grant changes and reconnect cannot resurrect a private result", () => {
  for (const change of ["edit", "revoked", "denied", "reconnect", "during"]) {
    const { head, peer, grants, session, inspect, share, connect, launches } = setup();
    const edit = () => assert.ok(peer.report(temporary) && peer.withdraw(temporary.source));
    assert.equal(session.request(inspect).type, "private");
    if (change === "edit") edit();
    if (change === "revoked") grants.get("Mira")!.version = "changed";
    if (change === "denied") grants.get("Mira")!.mayCite = () => false;
    if (change === "during") grants.get("Mira")!.mayCite = () => { edit(); return true; };
    if (change === "reconnect") {
      const fresh = connect(session.ticket);
      assert.equal(fresh.request(inspect).type, "refused");
      assert.equal(fresh.request(share).type, "refused");
    }
    assert.equal(session.request(share).type, "refused");
    assert.equal(session.request(inspect).type, "refused");
    assert.equal(launches(), 1);
    assert.equal(peer.evidence(result.source)?.records.length, 0);
    assert.equal(reconsiderHistory(head, peer.head()!), change === "edit" || change === "during");
  }
});

test("ES-09: a new version can contain a retired source, a conflicting result or a new target", () => {
  const { head, peer, session, launches } = setup();
  assert.ok(peer.report(result) && peer.withdraw(result.source));
  const latest = { ...peer.head()!, source: result.source };
  assert.equal(reconsiderHistory(head, latest), true);
  assert.equal(reconsiderHistory(head, { ...latest, history: "other" }), false);
  assert.equal(reconsiderHistory(head, { ...latest, required: { ...target, snapshot: "112" } }), false);
  const response = session.request({ type: "evidence" });
  assert.equal(response.type, "facts");
  assert.equal(historyDecision(latest, true, true, response.view).type, "wait");
  assert.equal(session.request({ type: "inspect", history: head.history, sequence: latest.sequence }).type, "refused");
  assert.equal(launches(), 0);
  assert.ok(peer.report(temporary) && peer.report({ ...result, source: "other" }));
  const active = peer.evidence(result.source)!;
  assert.equal(historyDecision({ ...peer.head()!, source: result.source }, true, true, active).type, "wait");
});

test("ES-04, ES-09: count recoverable misses, discarded reads, refreshes and all refusals", () => {
  const rows: ClientRow[] = JSON.parse(readFileSync("docs/evidence/2026-12-27-history-clients.json", "utf8")).trials;
  const { complete, summary } = clientResults(rows);
  assert.ok(complete);
  assert.deepEqual(Object.values(summary).map(s => [s.verified, s.missed, s.queries, s.launches, s.messages]),
    [[12, 12, 56, 12, 328], [12, 12, 24, 12, 264], [20, 4, 40, 20, 368]]);
  assert.equal(clientResults(rows.slice(0, -1)).complete, false);
  assert.throws(() => clientResults(rows.slice(1)));
  for (const edit of [{ result: temporary }, { launches: 1 }, { refreshes: 0 }, { messages: 0 },
    { denied: 3 }, { replays: 0 }, { shares: 1 }, { wallUs: 5000001 }, { refused: 0 }]) {
    const copy = structuredClone(rows);
    Object.assign(copy.find(row => row.policy === "refresh" && row.scenario === "after")!, edit);
    assert.equal(clientResults(copy).complete, false);
  }
});

test("ES-06, ES-09: one public citation can hide a second private read before sharing", t => {
  for (const reverse of [false, true]) for (const exclusive of [reverse, !reverse]) {
    const start = performance.now();
    const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
    const grants = (name: string) => ({ version: "1", payer: "account-" + name });
    const journal = new InspectionJournal(":memory:", "checks", { required: target, records: [] }, grants);
    const history = new CheckHistory(target, name => ({
      ...grants(name), mayCite: () => true, mayInspect: true, mayWithdraw: true,
    }));
    let launches = 0, posts = 0;
    try {
      const clients = names.map(name => {
        const { publicKey, privateKey } = generateKeyPairSync("ed25519");
        const adapter = historyAdapter(history.bind(name), publicKey, result.source, scope => {
          const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
          assert.ok(remaining > 0);
          launches++;
          return queryArchive(scope, remaining);
        });
        const proof = sign(null, Buffer.from("Egen Swarm local history v1/" + adapter.ticket), privateKey);
        const session = adapter.connect(adapter.ticket, proof.toString("hex"))!;
        const request = session.request({ type: "head" });
        assert.equal(request.type, "request");
        return { name, port: journal.bind(name), session, head: request.request };
      });
      const pending = [];
      for (const { name, port, session, head } of clients) {
        const id = exclusive ? port.volunteer(findingDeadlineMs) : undefined;
        if (exclusive && !id) {
          assert.equal(port.read()?.commitment?.state, "pending");
          continue;
        }
        if (id) assert.deepEqual(port.start(id), head.required);
        const response = session.request(historyDecision(head, true, true));
        assert.equal(response.type, "private");
        pending.push({ name, id, session, head, receipt: response.result });
      }
      for (const { port, name } of clients) {
        assert.deepEqual(port.read()?.records, []);
        assert.deepEqual(history.bind(name).read()?.events, []);
      }
      for (const { name, id, session, head, receipt } of pending) {
        const response = session.request(shareDecision(head, receipt, true));
        if (response.type === "posted") posts++;
        if (id) assert.ok(journal.settle(id, response.type === "posted" ? receipt : undefined));
        if (response.type === "posted") assert.deepEqual(history.bind(name).read()?.events,
          [{ kind: "report", author: name, result }]);
      }
      assert.equal(posts, 1);
      assert.equal(launches, exclusive ? 1 : 2);
      if (exclusive) for (const { port } of clients) assert.deepEqual(port.read()?.records, [result]);
    } finally { journal.close(); }
    const elapsed = performance.now() - start;
    assert.ok(elapsed <= findingDeadlineMs);
    t.diagnostic(JSON.stringify({ reverse, exclusive, launches, posts, elapsedMs: Math.ceil(elapsed) }));
  }
});

test("ES-09: either author's prior withdrawal prevents the proposed private lookup", () => {
  for (const own of [false, true]) {
    const { member, peer, session, launches } = setup();
    const author = own ? member : peer;
    assert.ok(author.report(result) && author.withdraw(result.source));
    const fresh = session.request({ type: "head" });
    assert.equal(fresh.type, "request");
    const response = session.request(historyDecision(fresh.request, true, true,
      { ...member.evidence(result.source)!, retired: false }));
    assert.deepEqual(response, { type: "refused" });
    assert.equal(launches(), 0);
    assert.deepEqual(member.read(), peer.read());
    assert.equal(member.evidence(result.source)!.retired, true);
  }
});

for (const action of ["replace", "close", "throw"]) {
  test("ES-07, ES-19: a disconnected private lookup cannot leave a share for its successor / " + action, () => {
    let during = () => {};
    const { session, connect, inspect, share, peer, launches } = setup(() => {
      during();
      return { ...result, note: "private" };
    });
    let current = session;
    during = () => {
      if (action === "throw") throw new Error("private-canary");
      if (action === "replace") current = connect(session.ticket);
      if (action === "close") session.close();
    };
    const response = session.request(inspect);
    if (action !== "replace") current = connect(session.ticket);
    const next = current.request(share);
    assert.deepEqual([response.type, next.type, current.request(inspect).type, launches(), peer.read()?.events.length],
      ["refused", "refused", "refused", 1, 0], action);
  });
}

test("ES-09, ES-21: isolated history clients can recover after one private lookup fails",
  { skip: process.platform !== "darwin" }, async t => {
    for (const reverse of [false, true]) for (const fault of ["source", "error", "both", "retired"]) {
      const plan = { snapshot: "109", scenario: fault === "retired" ? "retired" : "empty", policy: "header", reverse } as const;
      let calls = 0;
      const row = await historyClientTrial(plan, (scope, remaining) => {
        calls++;
        if (fault === "both" || (calls === 1 && fault === "error")) throw new Error("private-canary");
        if (calls === 1) return { ...result, source: "private-canary" };
        return queryArchive(scope, remaining);
      });
      const recovered = fault === "source" || fault === "error";
      t.diagnostic(JSON.stringify({ reverse, fault, launches: row.launches, messages: row.messages,
        posted: row.posted, interrupted: row.interrupted, wallUs: row.wallUs }));
      assert.ok(!row.interrupted && row.wallUs <= findingDeadlineMs * 1000);
      assert.deepEqual([row.proofs, row.denied, row.launches, calls], [2, 4, fault === "retired" ? 0 : 2, row.launches]);
      assert.equal(row.shares, Number(recovered));
      assert.equal(row.posted, Number(recovered));
      assert.equal(row.messages, recovered ? 10 : 8);
      assert.equal(row.events, fault === "retired" ? 2 : Number(recovered));
      assert.equal(row.refused, row.launches - row.posted);
      assert.deepEqual(row.result, recovered ? result : null);
      assert.doesNotMatch(JSON.stringify(row), /private-canary/);
    }
  });
