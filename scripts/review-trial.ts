import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CheckResult } from "../src/check-evidence.ts";
import { InspectionJournal, type InspectionView } from "../src/inspection-journal.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";
import { blankReview, type ReviewPlan } from "./review-metrics.ts";

type State = {
  launched: number[];
  reserved: boolean[];
  commitment: InspectionView["commitment"];
  records: CheckResult[];
  author: string | null;
};
type Response = { type: string; view?: InspectionView };

export async function reviewTrial(plan: ReviewPlan) {
  const { route, scenario, snapshot, reverse } = plan;
  const independent = route === "independent";
  const start = performance.now(), deadline = Date.now() + findingDeadlineMs;
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const row = blankReview(plan);
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-review-")));
  const file = join(root, "host.db");
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const target = snapshot === "109" ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
  const pipes: ReturnType<typeof privatePipe>[] = [];
  try {
    for (const name of names) {
      mkdirSync(join(root, name));
      writeFileSync(join(root, name, "own.db"), "", { flag: "wx" });
    }
    for (const [i, name] of names.entries()) {
      const own = join(root, name), peer = join(root, names[1 - i]!);
      const policy = scenario === "silent" || (!i && scenario === "withhold") ? "withhold" : "share";
      const child = restrictedClient(own, peer, [name, "account-" + name, join(own, "own.db"), join(peer, "own.db"),
        policy, i ? "answered" : "unanswered"], "inspection");
      pipes.push(privatePipe(child, signal));
    }
    const pins = await Promise.all(pipes.map(async pipe => {
      const ready = await pipe.ready as { pin: string; denied: number };
      assert.deepEqual(ready, { pin: ready.pin, denied: 2 });
      row.denied += ready.denied;
      return ready.pin;
    }));
    const openHost = () => privatePipe(fork(join(import.meta.dirname, "fixtures/review-host.ts"),
      [file, JSON.stringify({ names, pins, route, target, deadline })],
      { env: {}, execArgv: [], stdio: ["ignore", "ignore", "inherit", "ipc"] }), signal);
    let host = openHost();
    // Only the supervisor can address a pipe. The member cannot supply an index.
    const command = async (index: number, payload: object) =>
      await host.ask({ op: "command", index, payload }) as Response;
    const state = async () => await host.ask({ op: "state" }) as State;
    const ask = async (index: number, message: object) => await pipes[index]!.ask(message) as Response;
    async function enroll() {
      pipes.push(host);
      const tickets = await host.ready as string[];
      for (const [index, ticket] of tickets.entries()) {
        const payload = await ask(index, { type: independent ? "history-connect" : "review-connect", ticket });
        assert.equal(await host.ask({ op: "connect", index, payload }), true);
        row.proofs++;
      }
    }
    await enroll();
    async function propose(index: number) {
      const publicView = await command(index, { type: independent ? "head" : "read" });
      assert.equal(publicView.type, independent ? "request" : "view");
      assert.doesNotMatch(JSON.stringify(publicView), /account-|answered|token|ticket|private/);
      const proposal = await ask(index, publicView);
      assert.equal(proposal.type, independent ? "inspect" : "offer");
      return proposal;
    }
    async function begin(index: number, proposal: Response) {
      let launch = proposal;
      if (!independent) {
        row.offers++;
        const offer = await command(index, proposal);
        if (offer.type === "refused") return;
        assert.equal(offer.type, "offered");
        const open = await command(index, { type: "read" });
        assert.equal(open.view?.commitment?.holder, names[index]);
        assert.equal(open.view?.commitment?.state, "offered");
        launch = await ask(index, offer);
        assert.equal(launch.type, "start");
      }
      const receipt = await command(index, launch);
      assert.equal(receipt.type, independent ? "private" : "review");
      row.launched[index] = row.launched[index]! + 1;
      assert.equal((await command(index, launch)).type, "refused");
      row.retriesBlocked++;
      return receipt;
    }
    const first = await propose(0), second = await propose(1);
    const a = await begin(0, first);
    assert.ok(a);
    let b = await begin(1, second);
    assert.equal(!!b, independent);
    const waiting = await state();
    assert.deepEqual(waiting.records, []);
    if (!independent) {
      const visible = await command(1, { type: "read" });
      assert.deepEqual(visible.view?.commitment, waiting.commitment);
      assert.equal(waiting.commitment?.state, "pending");
      assert.deepEqual(visible.view?.records, []);
      assert.doesNotMatch(JSON.stringify(visible), /account-|token|run-|status|answered|private/);
    }
    async function decide(index: number, receipt: Response) {
      const decision = await ask(index, receipt);
      row.choices++;
      if (decision.type === "wait" || decision.type === "withhold") row.withheld++;
      if (decision.type === "wait") {
        assert.ok(independent);
        return;
      }
      if (scenario === "revoke" && index === 0) assert.equal(await host.ask({ op: "revoke", index }), true);
      const response = await command(index, decision);
      if (response.type === "posted") {
        assert.equal(row.reported, false);
        row.reported = true;
        if (scenario === "after") return;
        if (route === "split") assert.equal(await host.ask({ op: "finish" }), true);
      } else assert.equal(response.type, decision.type === "withhold" ? "withheld" : "refused");
      assert.equal((await command(index, decision)).type, "refused");
      row.retriesBlocked++;
    }
    if (scenario !== "before") {
      await decide(0, a);
      if (scenario !== "after") {
        if (!row.reported && !b) b = await begin(1, await propose(1));
        if (b) await decide(1, b);
      }
    }
    let final = await state();
    assert.deepEqual(final.launched, row.launched);
    assert.equal(final.records.length, Number(row.reported));
    if (scenario === "after" || scenario === "before") {
      // The evaluator observes the barrier. No receipt or acknowledgment
      // is forwarded to the other member or used as recovery input.
      assert.deepEqual(await host.stop(), [null, "SIGKILL"]);
      row.killed = true;
      const journal = new InspectionJournal(file, "archive", { required: target, records: [] },
        name => ({ payer: "account-" + name, version: "1", review: "share" }));
      try {
        const reader = journal.bind("Requester");
        const view = reader.read()!;
        if (!independent) {
          assert.equal(reader.reviewOffer(findingDeadlineMs, view.generation), undefined);
          assert.deepEqual(journal.bind(names[1]!).read(), view);
        }
        if (route === "resume" && scenario === "before") {
          assert.equal(view.commitment?.state, "pending");
          assert.deepEqual(view.records, []);
          assert.ok(journal.discardExitedReview(view.generation));
          assert.ok(!journal.discardExitedReview(view.generation));
        }
        final = { ...final, records: view.records, author: view.author ?? null, commitment: view.commitment,
          reserved: names.map(name => journal.reserved("account-" + name)) };
      } finally { journal.close(); }
      if (route === "resume" && scenario === "before") {
        assert.deepEqual(final.reserved, [true, false]);
        host = openHost();
        await enroll();
        assert.equal((await command(1, second)).type, "refused");
        const next = await begin(1, await propose(1));
        assert.ok(next);
        await decide(1, next);
        final = await state();
        assert.deepEqual(final.launched, [0, 1]);
        await host.close();
      }
    } else await host.close();
    row.reserved = final.reserved;
    row.pending = final.commitment?.state === "pending";
    if (final.commitment) assert.equal(final.commitment.holder, names[0]);
    row.result = final.records[0] ?? null;
    row.authorIndex = final.author === null ? -1 : names.indexOf(final.author);
    await Promise.all(pipes.slice(0, 2).map(pipe => pipe.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted review trial", plan, error instanceof Error ? error.stack?.split("\n").filter(l => l.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled(pipes.map(pipe => pipe.stop()));
  } finally {
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
