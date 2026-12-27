import assert from "node:assert/strict";
import { finding, type CheckPacket } from "../src/check-evidence.ts";
import { clarificationAttention, InspectionJournal, replyAttention } from "../src/inspection-journal.ts";
import { amendments } from "./amendment-cases.ts";
import { prepareReply } from "./amendments.ts";
import type { ClarificationPlan, ClarificationRow } from "./clarification-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { packet, queryArchive } from "./finding-trial.ts";

export function clarificationTrial(plan: ClarificationPlan, initial?: CheckPacket, start = performance.now()): ClarificationRow {
  const { id, schedule, policy, reverse } = plan;
  const [key, , , , spontaneous] = amendments[id];
  const row: ClarificationRow = { ...plan, sends: 0, posts: 0, scope: null, release: null,
    launches: 0, byHolder: false, result: null, interrupted: false, wallUs: 0 };
  const grant = (name: string) => ({ payer: "account-" + name, version: "1",
    ask: name === "Mira" || name === "Ren", answerScope: name === "Requester" });
  const host = new InspectionJournal(":memory:", "checks", initial ?? packet(key).parsed, grant);
  try {
    const names = reverse ? ["Ren", "Mira"] as const : ["Mira", "Ren"] as const;
    const peers = names.map(name => host.bind(name));
    const holder = host.bind("Jules"), requester = host.bind("Requester");
    const { offer, reply } = prepareReply(host, ["Jules", names[0]], id);
    const revision = 1;
    assert.ok(host.linkReply(revision, reply.parent.generation, reply.parent.commitment ? "offered" : "open"));
    const drafts = peers.map(peer => {
      assert.equal(replyAttention(peer.read(), reply.parent), "uncertain");
      return () => { row.sends++; peer.ask(revision); };
    });
    function ask() {
      for (const send of drafts) send();
      const questions = requester.questions()!;
      row.posts = questions.length;
      for (const member of [...peers, holder]) assert.deepEqual(member.questions(), questions);
      if (!row.posts) return;
      assert.equal(questions[0]!.askedBy, names[0]);
      if (schedule === "absent" || (schedule === "brief" && policy === "delayed")) return;
      if (questions[0]!.position === "open") {
        const scope = id === "i" && schedule === "brief" ? "changed" : "confirmed";
        assert.ok(requester.answerScope(revision, scope));
        assert.equal(requester.answerScope(revision, scope), false);
      } else if (id === "f") {
        assert.ok(holder.release(offer));
        row.release = "prompted";
      }
    }
    function run(actor: typeof holder, handle: string) {
      const target = actor.start(handle);
      assert.ok(target);
      assert.equal(actor.start(handle), undefined);
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(remaining > 0);
      row.byHolder = actor === holder;
      row.launches++;
      const receipt = queryArchive(target, remaining);
      assert.ok(host.settle(handle, receipt));
      assert.equal(host.settle(handle, receipt), false);
    }
    if (policy === "immediate") ask();
    // These actions occur independently of any question or answer.
    if (spontaneous) {
      assert.ok(holder.release(offer));
      row.release = "spontaneous";
    }
    if (id === "h") run(holder, offer);
    if (policy === "delayed") ask();

    // Both readers decide before either attempts to volunteer.
    const willing = peers.filter(peer => clarificationAttention(peer.read(), revision) === "wake");
    const offers = willing.map(peer => ({ peer, handle: peer.volunteer(findingDeadlineMs, revision) }));
    for (const { peer, handle } of offers) if (handle) run(peer, handle);
    const view = requester.read()!;
    row.scope = view.reply?.question?.answer?.scope ?? null;
    row.result = finding(view.required, view.records) ?? null;
    for (const member of [...peers, holder]) assert.deepEqual(member.read(), view);
    assert.equal([...names, "Jules", "Requester"].filter(n => host.reserved(grant(n).payer)).length, row.launches);
    assert.equal(host.reserved(grant("Requester").payer), false);
  } catch {
    row.interrupted = true;
  } finally {
    host.close();
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
