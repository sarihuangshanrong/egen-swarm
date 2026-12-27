import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { finding, type CheckTarget } from "../src/check-evidence.ts";
import { InspectionThread } from "../src/inspection-thread.ts";
import { startReader } from "./archive-process.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { packet } from "./finding-trial.ts";
import { controlDecision } from "./mixed.ts";
import type { OverlapPlan, OverlapRow } from "./overlap-metrics.ts";

export const timeoutMs = 25;

export async function overlapTrial(plan: OverlapPlan, paired = false): Promise<OverlapRow> {
  const start = performance.now();
  const { route, reverse, caseId } = plan;
  const row: OverlapRow = { ...plan, reads: [0, 0], ready: 0, simultaneous: false, offers: 0, busy: 0,
    timeouts: 0, discarded: 0, additions: 0, result: null, open: true, interrupted: false, wallUs: 0 };
  const { parsed, excerpt } = packet(caseId);
  const readers: ReturnType<typeof startReader>[] = [];
  const thread = new InspectionThread(parsed, findingDeadlineMs);
  const actors = [{ name: "Mira", principal: "Ada" }, { name: "Ren", principal: "Bo" }];
  if (reverse) actors.reverse();
  const accounts = new Map(actors.map(a => [a.principal, { member: a.name, spent: 0 }]));
  const clients = actors.map(({ name, principal }, i) => {
    const account = accounts.get(principal)!;
    const allowed = () => account.member === name;
    const inspect = (scope: CheckTarget) => {
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(allowed() && !account.spent && remaining > 0);
      const child = startReader(scope, remaining);
      readers.push(child);
      row.reads[i] = ++account.spent;
      return child.done;
    };
    const port = thread.bind({ name, active: allowed, allowed, inspect });
    // A private wake is necessary but does not oblige the member to make an offer.
    const awake = controlDecision(excerpt, "rules") === "wake";
    const willing = awake && route !== "silent" && !(route === "decline" && i === 0);
    return { port, inspect, willing, propose() {
      if (!willing) return;
      const offer = port.volunteer();
      if (offer) row.offers++;
      return offer;
    } };
  });
  const first = clients[0]!, second = clients[1]!;
  function recordResultTime() {
    if (paired && row.findingUs === undefined) row.findingUs = Math.ceil((performance.now() - start) * 1000);
  }
  async function expireFirst() {
    const child = readers[0]!;
    await wait(timeoutMs);
    assert.ok(child.waiting);
    child.stop();
    assert.equal(await child.done, undefined);
    row.timeouts++;
  }
  async function releaseReaders(startAt: number) {
    const current = readers.slice(startAt);
    assert.ok(current.length);
    for (const child of current) {
      assert.ok(await child.ready);
      row.ready++;
    }
    if (readers.filter(r => r.waiting).length === 2) row.simultaneous = true;
    if (route === "parallel-departure") first.port.leave();
    if (route === "parallel-timeout") {
      current[1]!.resume();
      await expireFirst();
    } else {
      for (const child of current) child.resume();
    }
  }
  try {
    let shared = structuredClone(parsed);
    if (route === "serial" || route === "overlap" || route.startsWith("parallel-")) {
      // Both controls reread before starting and deduplicate before posting.
      const attempt = async (client: typeof first) => {
        if (!client.willing || finding(shared.required, shared.records)) return;
        const result = await client.inspect({ ...shared.required });
        if (route === "parallel-timeout" && client === first) {
          assert.equal(result, undefined);
          return;
        }
        assert.ok(result);
        if (!client.port.read()) {
          row.discarded++;
          return;
        }
        const citation = finding(shared.required, [result]);
        assert.ok(citation);
        if (!shared.records.some(r => r.source === citation.source)) {
          shared.records.push(citation);
          recordResultTime();
        }
      };
      const pending = attempt(first);
      const parallel = route === "serial" ? undefined : attempt(second);
      await Promise.all([pending, parallel, releaseReaders(0)]);
      if (route === "serial") await attempt(second);
    } else {
      const offer = first.propose();
      if (offer) {
        const publicOffer = second.port.read()!.commitment;
        assert.ok(publicOffer && publicOffer.holder === actors[0]!.name && publicOffer.state === "offered");
        assert.equal(second.propose(), undefined);
        row.busy++;
        if (route === "release") {
          assert.ok(offer.release());
          assert.equal(await offer.start(), false);
        } else {
          const pending = offer.start();
          const child = readers[0]!;
          assert.ok(await child.ready);
          row.ready++;
          if (route === "departure") first.port.leave();
          assert.equal(second.port.read()!.commitment?.state, "reading");
          assert.equal(second.propose(), undefined);
          row.busy++;
          if (route === "timeout") await expireFirst();
          else child.resume();
          const posted = await pending;
          if (route === "departure") {
            assert.ok(await child.done);
            assert.equal(posted, false);
            row.discarded++;
          } else assert.equal(posted, route !== "timeout");
        }
      }
      // Nobody is assigned. The second member can reconsider the reopened gap.
      const next = second.propose();
      if (next) {
        const from = readers.length;
        const pending = next.start();
        await releaseReaders(from);
        assert.ok(await pending);
        recordResultTime();
      }
      shared = thread.view();
      assert.equal(thread.view().commitment, null);
    }
    assert.doesNotMatch(JSON.stringify(shared), /Ada|Bo|principal|allowance|grant|budget|private|reason/);
    row.result = finding(shared.required, shared.records) ?? null;
    row.additions = shared.records.length - parsed.records.length;
    row.open = !row.result;
    for (const [i, actor] of actors.entries()) assert.equal(accounts.get(actor.principal)!.spent, row.reads[i]);
  } catch {
    // Stop the series on a boundary failure. Keep actual starts, never private payloads.
    row.interrupted = true;
  } finally {
    for (const reader of readers) reader.stop();
    await Promise.all(readers.map(r => r.done));
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
