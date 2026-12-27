import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { finding, type CheckResult } from "../src/check-evidence.ts";
import { inspectionAttention, InspectionJournal, replyAttention } from "../src/inspection-journal.ts";
import type { Decision } from "../src/inner-world.ts";
import { amendments, expected } from "./amendment-cases.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { packet, queryArchive } from "./finding-trial.ts";
import { overlapKey } from "./overlap-metrics.ts";

const routes = ["journal", "defer"] as const;
export const amendmentPlan = (Object.keys(amendments) as (keyof typeof amendments)[]).flatMap((id, i) =>
  [false, true].flatMap(reverse => routes.map((_, j) => ({
    id, reverse, route: routes[(i + Number(reverse) + j) % 2]!,
  }))));

type Plan = typeof amendmentPlan[number];
export type AmendmentRow = Plan & {
  first: Decision;
  after: Decision | null;
  launches: [number, number];
  result: CheckResult | null;
  interrupted: boolean;
  wallUs: number;
};

export function prepareReply(host: InspectionJournal, names: readonly [string, string], id: Plan["id"]) {
  const holder = host.bind(names[0]), peer = host.bind(names[1]);
  const [, state, anchor, text] = amendments[id];
  const original = holder.volunteer(findingDeadlineMs)!;
  assert.ok(original);
  const offered = peer.read()!;
  let offer = original;
  if (state !== "held") {
    assert.ok(holder.release(original));
    if (state === "renewed") {
      offer = holder.volunteer(findingDeadlineMs)!;
      assert.ok(offer);
    }
  }
  const reply = { text, parent: anchor === "offer" ? offered : peer.read()! };
  return { offer, reply };
}

export function amendmentTrial(plan: Plan) {
  const start = performance.now();
  const [key, state, , , followUp] = amendments[plan.id];
  const row: AmendmentRow = { ...plan, first: "uncertain", after: null, launches: [0, 0],
    result: null, interrupted: false, wallUs: 0 };
  const grant = (name: string) => ({ payer: name === "Mira" ? "Ada" : "Bo", version: "1" });
  const host = new InspectionJournal(":memory:", "checks", packet(key).parsed, grant);
  const names = plan.reverse ? ["Ren", "Mira"] as const : ["Mira", "Ren"] as const;
  try {
    const holder = host.bind(names[0]), peer = host.bind(names[1]);
    const { offer, reply } = prepareReply(host, names, plan.id);
    // Neither local policy interprets the words. Only the second uses their public parent.
    const decide = () => plan.route === "journal" ? inspectionAttention(peer.read())
      : replyAttention(peer.read(), reply.parent);
    const before = holder.read();
    row.first = decide();
    assert.deepEqual(peer.read(), before);
    if (followUp) {
      assert.ok(holder.release(offer));
      row.after = decide();
    }
    const willingHolder = state === "renewed" || plan.id === "h";
    const actor = willingHolder ? holder : peer;
    const id = willingHolder ? offer : (row.after ?? row.first) === "wake" ? peer.volunteer(findingDeadlineMs) : undefined;
    if (id) {
      const target = actor.start(id);
      assert.ok(target);
      assert.equal(actor.start(id), undefined);
      assert.equal(peer.volunteer(findingDeadlineMs), undefined);
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(remaining > 0);
      row.launches[willingHolder ? 0 : 1]++;
      assert.ok(host.settle(id, queryArchive(target, remaining)));
      assert.equal(host.settle(id), false);
    }
    const view = peer.read()!;
    assert.deepEqual(view, holder.read());
    row.result = finding(view.required, view.records) ?? null;
    for (const [index, name] of names.entries()) {
      assert.equal(host.reserved(grant(name).payer), row.launches[index] === 1);
    }
  } catch {
    row.interrupted = true;
  } finally {
    host.close();
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}

export function amendmentResults(rows: AmendmentRow[]) {
  assert.ok(rows.length && rows.length <= amendmentPlan.length);
  const scored = rows.map((row, index) => {
    const { id, route, reverse, first, after, launches, result, wallUs, interrupted } = row;
    assert.deepEqual({ id, route, reverse }, amendmentPlan[index]);
    assert.deepEqual(Object.keys(row).sort(), ["after","first","id","interrupted","launches","result","reverse","route","wallUs"]);
    assert.ok([first, after ?? first].every(d => ["wait", "wake", "uncertain"].includes(d)));
    assert.ok(launches.length === 2 && launches.every(n => n === 0 || n === 1));
    assert.ok(Number.isSafeInteger(wallUs) && wallUs > 0);
    assert.equal(typeof interrupted, "boolean");
    if (interrupted) assert.equal(index, rows.length - 1);
    const [key, state, anchor, , released] = amendments[id];
    const [snapshot, operation, revision, target, status] = overlapKey[key];
    const due = expected[id];
    const units = launches[0] + launches[1];
    const timely = !interrupted && wallUs <= findingDeadlineMs * 1000;
    const cited = timely && units === 1 && isDeepStrictEqual(result,
      { snapshot, operation, revision, target, status, source: "run-" + snapshot });
    const correct = timely && first === due && after === (released ? "wake" : null);
    const missed = Number(due === "wake" && (!timely || first !== "wake"))
      + Number(released && (!timely || after !== "wake"));
    const local = state === "released" ? "wake" : "wait";
    const current = state === "held" || anchor === "opening";
    const predicted = route === "defer" && current ? "uncertain" : local;
    const byHolder = state === "renewed" || id === "h";
    const byPeer = released || predicted === "wake";
    const reproduced = timely && first === predicted && after === (released ? "wake" : null)
      && launches[0] === Number(byHolder) && launches[1] === Number(byPeer)
      && (units ? cited : result === null);
    return { route, units, wallUs, reproduced, cited, correct, missed,
      qualified: cited && correct && launches[0] === Number(due === "wait"),
      falseWake: first === "wake" && due !== "wake", ignored: due === "uncertain" && first !== due,
      deferred: first === "uncertain", unnecessary: first === "uncertain" && first !== due };
  });
  const summary = Object.fromEntries(routes.map(route => {
    const group = scored.filter(s => s.route === route);
    const sum = (field: Exclude<keyof typeof scored[number], "route">) =>
      group.reduce((n, s) => n + Number(s[field]), 0);
    const qualified = sum("qualified"), units = sum("units"), wallUs = sum("wallUs");
    return [route, { attempted: group.length, correct: sum("correct"), cited: sum("cited"), qualified,
      missed: sum("missed"), falseWakes: sum("falseWake"), ignored: sum("ignored"),
      deferred: sum("deferred"), unnecessary: sum("unnecessary"), units, wallUs,
      unitsPerQualified: qualified ? units / qualified : null,
      msPerQualified: qualified ? wallUs / 1000 / qualified : null }];
  }));
  return { complete: rows.length === amendmentPlan.length && scored.every(s => s.reproduced), summary };
}
