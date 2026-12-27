import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { InspectionView } from "../src/inspection-journal.ts";
import { exitReference } from "../src/review-exit.ts";
import { exitRow, type ExitPlan } from "./exit-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

type Response = { type: string; id?: string; reference?: string };
type State = { view: InspectionView; reserved: boolean[] };

export async function exitTrial(plan: ExitPlan) {
  const { snapshot, scenario, route, reverse } = plan;
  const start = performance.now(), deadline = Date.now() + findingDeadlineMs;
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const row = exitRow(plan);
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-exit-")));
  const file = join(root, "host.db");
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const target = snapshot === "109" ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
  const pipes = new Set<ReturnType<typeof privatePipe>>();
  const track = (child: ReturnType<typeof fork>) => {
    const pipe = privatePipe(child, signal);
    pipes.add(pipe);
    return pipe;
  };
  const receiver = track(fork(join(import.meta.dirname, "fixtures/exit-receiver.ts"), [],
    { env: {}, execArgv: [], stdio: ["ignore", "ignore", "inherit", "ipc"] }));
  const members = join(root, "members");
  const payer = (member: string) => "account-" + member;
  async function admit(index: number) {
    const member = names[index]!, own = join(members, member), peer = join(members, names[1 - index]!);
    const policy = index === 1 && ["decline", "withhold"].includes(scenario) ? scenario : "public";
    const client = track(restrictedClient(own, peer, [member, payer(member), join(own, "own.db"),
      join(peer, "own.db"), policy, "answered"], "inspection"));
    const dir = join(root, "signer-" + index);
    mkdirSync(dir);
    const scope = { space: "archive", required: target, member, payer: payer(member), version: "1",
      ask: false, answerScope: false, review: "share" };
    const signer = track(restrictedClient(dir, members, [JSON.stringify(scope), "review",
      String(findingDeadlineMs), String(deadline)], "inspection-owner"));
    const ready = await client.ready as { pin: string; denied: number };
    assert.deepEqual(ready, { pin: ready.pin, denied: 2 });
    row.denied += ready.denied;
    const ownerPin = (await signer.ready as { pin: string }).pin;
    assert.deepEqual(await signer.ask({ type: "setup", pin: ready.pin }), { type: "configured" });
    const host = track(fork(join(import.meta.dirname, "fixtures/exit-host.ts"),
      [file, JSON.stringify({ names, index, target, deadline, memberPin: ready.pin, ownerPin,
        receiverPin: (await receiver.ready as { pin: string }).pin })],
      { env: {}, execArgv: [], stdio: ["ignore", "ignore", "inherit", "ipc"] }));
    const { statement } = await host.ready as { statement: string };
    const authorization = await signer.ask({ type: "admit", statement });
    const ticket = await host.ask({ type: "approve", authorization });
    const proof = await client.ask({ type: "review-connect", ticket });
    assert.equal(await host.ask({ type: "connect", proof }), true);
    row.admissions++;
    const command = async (payload: unknown) => await host.ask({ type: "command", payload }) as Response;
    const state = async () => await host.ask({ type: "state" }) as State;
    return { host, client, command, state, member, index };
  }
  async function attempt(reader: Awaited<ReturnType<typeof admit>>) {
    const { host, client, command, member, index } = reader;
    const brief = await command({ type: "brief" });
    assert.equal(brief.type, "brief");
    assert.doesNotMatch(JSON.stringify(brief), /account-|receiver|token|reference|run-|signature/);
    const choice = await client.ask(brief) as Response;
    if (choice.type === "wait") {
      row.declined = true;
      return;
    }
    const held = await command(choice);
    assert.ok(held.type === "offered" && held.id);
    const action = await client.ask(held);
    const launch = await command(action);
    assert.equal(launch.type, "launched");
    const binding = { id: held.id, member, payer: payer(member), version: "1" };
    assert.equal(launch.reference, exitReference("archive", target, index + 1, binding));
    assert.equal((await command(action)).type, "refused");
    row.retriesBlocked++;
    const lose = !index && scenario !== "normal";
    const recorded = lose && scenario === "snapshot" ? { ...target, snapshot: "other" } : target;
    if (lose && scenario === "payer") binding.payer = payer(names[1]!);
    if (lose && scenario === "operation") binding.id = randomUUID();
    const request = { type: "launch", target, reference: launch.reference, deadline, lose,
      recorded: lose && scenario === "unknown" ? null : exitReference("archive", recorded, index + 1, binding) };
    row.launched[index] = row.launched[index]! + 1;
    const exit = await receiver.ask(request) as { type: string; result?: unknown };
    assert.deepEqual(await receiver.ask(request), { type: "duplicate" });
    row.duplicatesBlocked++;
    if (lose) {
      assert.deepEqual(exit, { type: "lost" });
      return { id: held.id, reference: launch.reference };
    }
    assert.equal(exit.type, "receipt");
    const result = exit.result;
    const review = await host.ask({ type: "receipt", result }) as Response;
    assert.equal(review.type, "review");
    const decision = await client.ask(review);
    const outcome = await command(decision);
    assert.ok(outcome.type === "posted" || outcome.type === "withheld");
    if (outcome.type === "posted") row.postUs = Math.ceil((performance.now() - start) * 1000);
    else row.withheld = true;
    assert.equal((await command(decision)).type, "refused");
    row.retriesBlocked++;
  }
  try {
    mkdirSync(members);
    for (const name of names) {
      mkdirSync(join(members, name));
      writeFileSync(join(members, name, "own.db"), "", { flag: "wx" });
    }
    let current = await admit(0);
    const lost = await attempt(current);
    if (lost) {
      assert.deepEqual(await current.host.stop(), [null, "SIGKILL"]);
      pipes.delete(current.host);
      row.killed = true;
      current = await admit(1);
      const { host, state, command } = current;
      const before = await state();
      assert.deepEqual(before.reserved, [true, false]);
      assert.equal(before.view.commitment?.state, "pending");
      assert.deepEqual(before.view.records, []);
      const reference = await host.ask({ type: "probe", id: lost.id });
      assert.equal(reference, lost.reference);
      assert.deepEqual(await state(), before);
      row.probes++;
      if (route === "lookup") {
        row.lookups++;
        const reply = await receiver.ask({ type: "lookup", reference }) as { proof: string | null };
        assert.deepEqual(Object.keys(reply), ["proof"]);
        row.accepted = await host.ask({ type: "acknowledge", proof: reply.proof }) as boolean;
      }
      assert.equal((await command({ type: "offer", generation: 0 })).type, "refused");
      row.retriesBlocked++;
      if (row.accepted) {
        const open = await state();
        assert.deepEqual(open.reserved, [true, false]);
        assert.deepEqual(open.view.records, []);
        assert.equal(open.view.commitment, null);
        await attempt(current);
      } else assert.deepEqual(await state(), before);
    }
    const { view, reserved } = await current.state();
    assert.ok(view.records.length <= 1 && view.commitment?.state !== "offered");
    row.reserved = reserved;
    row.pending = view.commitment?.state === "pending";
    row.authorIndex = view.author ? names.indexOf(view.author) : -1;
    row.result = view.records[0] ?? null;
    assert.deepEqual(await receiver.ask({ type: "counts" }), {
      launches: row.launched[0]! + row.launched[1]!, queries: row.lookups,
    });
    await Promise.all([...pipes].map(p => p.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted exit trial", plan, error instanceof Error
      ? error.stack?.split("\n").filter(l => l.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled([...pipes].map(p => p.stop()));
  } finally {
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
