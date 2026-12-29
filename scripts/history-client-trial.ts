import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finding } from "../src/check-evidence.ts";
import { CheckHistory, currentEvidence } from "../src/check-history.ts";
import { historyAdapter } from "../src/local-adapter.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive } from "./finding-trial.ts";
import { blankClientRow, type ClientPlan } from "./history-client-metrics.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

export async function historyClientTrial(plan: ClientPlan, query = queryArchive) {
  const start = performance.now();
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const row = blankClientRow(plan);
  const { scenario, policy, snapshot, reverse } = plan;
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const versions = new Map([...names, "Author", "Reviewer"].map(n => [n, "account-" + n]));
  const required = snapshot === "109" ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
  const source = "run-" + snapshot;
  const result = { ...required, source, status: snapshot === "109" ? "failed" as const : "passed" as const };
  const temporary = { ...required, source: "draft", status: snapshot === "109" ? "passed" as const : "failed" as const };
  const log = new CheckHistory(required, name => versions.has(name) ? {
    version: versions.get(name)!, mayInspect: true, mayWithdraw: true, mayCite: () => true,
  } : undefined);
  const author = log.bind("Author"), reviewer = log.bind("Reviewer");
  const edit = () => assert.ok(author.report(temporary) && author.withdraw(temporary.source));
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "egen-history-")));
  const pipes: ReturnType<typeof privatePipe>[] = [];
  try {
    if (["current", "dispute", "retired"].includes(scenario)) assert.ok(author.report(result));
    if (scenario === "dispute") assert.ok(reviewer.report(temporary));
    if (scenario === "retired") assert.ok(author.withdraw(source));
    for (const name of names) {
      mkdirSync(join(folder, name));
      writeFileSync(join(folder, name, "own.db"), "", { flag: "wx" });
    }
    for (const [i, name] of names.entries()) {
      const own = join(folder, name), other = join(folder, names[1 - i]!);
      const child = restrictedClient(own, other, [name, versions.get(name)!, join(own, "own.db"), join(other, "own.db"),
        scenario === "silent" ? "decline" : policy, i ? "answered" : "unanswered"], "inspection");
      pipes.push(privatePipe(child, signal));
    }
    const clients = await Promise.all(pipes.map(async (pipe, i) => {
      const name = names[i]!;
      const ready = await pipe.ready as { denied: number; pin: string };
      assert.deepEqual(ready, { pin: ready.pin, denied: 2 });
      row.denied += ready.denied;
      const key = createPublicKey({ key: Buffer.from(ready.pin, "base64"), type: "spki", format: "der" });
      let spent = false;
      const port = log.bind(name);
      const adapter = historyAdapter(port, key, source, target => {
        const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
        assert.ok(!spent && remaining > 0);
        spent = true;
        row.launches++;
        return query(target, remaining);
      });
      const signature = await pipe.ask({ type: "history-connect", ticket: adapter.ticket });
      const session = adapter.connect(adapter.ticket, signature);
      assert.ok(session);
      void pipe.exited.then(session.close, session.close);
      row.proofs++;
      assert.ok(!adapter.connect(adapter.ticket, signature));
      row.replays++;
      async function send(message: object) {
        const count = (value: unknown) => {
          const json = JSON.stringify(value);
          assert.doesNotMatch(json, /account-|unanswered|answered|ticket|proof|notebook|grant|private-canary/);
          row.messages++;
          row.bytes += Buffer.byteLength(json);
        };
        count(message);
        const command = await pipe.ask(message) as { type: string };
        count(command);
        return command;
      }
      return { session, port, send, name };
    }));
    type Client = typeof clients[number];
    async function observe(client: Client, command: object) {
      const head = client.session.request(command);
      if (head.type === "refused") {
        assert.deepEqual(await client.send(head), { type: "done" });
        return { type: "wait" };
      }
      assert.equal(head.type, "request");
      assert.deepEqual(head.request, { ...reviewer.head(), source });
      let action = await client.send(head);
      if (action.type === "evidence") {
        const facts = client.session.request(action);
        assert.equal(facts.type, "facts");
        assert.deepEqual(facts.view, reviewer.evidence(source));
        row.queries++;
        action = await client.send(facts);
      }
      return action;
    }
    async function act(client: Client, action: { type: string }, refreshed = false): Promise<void> {
      const { session, send, name } = client;
      if (action.type === "wait" || action.type === "covered") {
        assert.deepEqual(action, { type: action.type });
        if (action.type === "covered") row.covered++;
        return;
      }
      assert.equal(action.type, "inspect");
      row.requests++;
      let response = session.request(action);
      assert.equal(session.request(action).type, "refused");
      row.replays++;
      if (response.type === "private") {
        assert.deepEqual(response.result, result);
        const command = await send(response);
        assert.equal(command.type, "share");
        row.shares++;
        if (scenario === "after" && !refreshed) edit();
        response = session.request(command);
        assert.equal(session.request(command).type, "refused");
        row.replays++;
      }
      if (response.type === "posted") {
        assert.equal(reviewer.read()?.events.at(-1)?.author, name);
        row.posted++;
      } else {
        assert.equal(response.type, "refused");
        row.refused++;
      }
      const reply = await send(response);
      if (reply.type === "head") {
        assert.ok(!refreshed);
        row.refreshes++;
        await act(client, await observe(client, reply), true);
      } else assert.deepEqual(reply, { type: "done" });
    }
    const choices = await Promise.all(clients.map(client => observe(client, { type: "head" })));
    if (scenario === "grant") versions.set(names[0]!, "replacement");
    if (scenario === "before") edit();
    for (const [i, client] of clients.entries()) await act(client, choices[i]!);
    const view = reviewer.read()!;
    for (const { port, session, name } of clients) {
      if (scenario === "grant" && name === names[0]) {
        assert.equal(session.request({ type: "head" }).type, "refused");
        assert.equal(port.read(), undefined);
      } else assert.deepEqual(port.read(), view);
    }
    const active = currentEvidence(view);
    row.active = active.records.length;
    row.events = view.events.length;
    row.retired = active.retired.has(source);
    row.result = finding(required, active.records) ?? null;
    await Promise.all(pipes.map(p => p.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted client trial", plan, error instanceof Error ? error.name : "unknown");
    await Promise.allSettled(pipes.map(p => p.stop()));
  } finally {
    rmSync(folder, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
