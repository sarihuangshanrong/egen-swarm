import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CheckTarget } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import { ReviewOwners } from "../src/review-owners.ts";
import { enrollReviewers } from "./admission-trial.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { ownerRow, type OwnerPlan } from "./owner-continuity-metrics.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

type Pipe = ReturnType<typeof privatePipe>;
const prior = { snapshot: "118", operation: "Sync", revision: "Finch 9", target: "offline changes" };

export async function ownerTrial(plan: OwnerPlan) {
  const { route, snapshot, scenario, reverse } = plan;
  const start = performance.now(), signal = AbortSignal.timeout(findingDeadlineMs);
  const row = ownerRow(plan);
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const next = snapshot === "120"
    ? { snapshot, operation: "Search", revision: "Elm 6", target: "offline index" }
    : { snapshot, operation: "Import", revision: "Cove 2", target: "UTF-8" };
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-owner-")));
  const rooms = join(root, "rooms"), host = join(rooms, "host"), store = join(host, "owners.db");
  const live = new Set<Pipe>();
  const payer = (member: string) => "account-" + member;
  const binding = (member: string) => ({ space: "archive", member, payer: payer(member) });
  function signer(index: number, targets: CheckTarget[], substitute = false) {
    const member = names[index]!;
    const dir = join(root, substitute ? "alternate" : "owner-" + index);
    mkdirSync(dir);
    const scopes = targets.map(required => ({ space: "archive", required, member, payer: payer(member),
      version: "1", ask: false, answerScope: false, review: "share" }));
    const pipe = privatePipe(restrictedClient(dir, rooms, [JSON.stringify(scopes), "continuity",
      "300", index ? "500" : "200"], "inspection-owner"), signal);
    live.add(pipe);
    return pipe;
  }
  type Previous = { members: string; keys: string[]; approvals: string[] };
  async function round(signers: Pipe[], previous?: Previous) {
    const begin = performance.now();
    const stats = previous ? row.second : row.first;
    const target = previous ? next : prior;
    const folder = join(rooms, previous ? "return" : "initial");
    mkdirSync(folder);
    const active = new Set([...names, "Requester"]);
    const state = previous ? scenario : "renew";
    const now = state === "expired" ? 200 : 100;
    const journalFile = join(host, previous ? "second.db" : "first.db");
    const journal = new InspectionJournal(journalFile, "archive", { required: target, records: [] },
      name => active.has(name) ? { payer: payer(name), version: "1", review: "share" } : undefined, () => now);
    const owners = new ReviewOwners(store);
    const clients: Pipe[] = [];
    const keys: string[] = [], approvals: string[] = [];
    try {
      if (!previous) {
        for (const [index, name] of names.entries()) {
          const { pin } = await signers[index]!.ready as { pin: string };
          const key = createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
          assert.ok(owners.register(binding(name), key));
        }
      }
      const policies = [state === "decline" || state === "withhold" ? state : "public",
        state === "uncovered" || state === "withhold" ? "decline" : "public"];
      const participants = await enrollReviewers({ root: folder, names, policies, start, signal, journal,
        ceiling: () => "share", pipes: clients, row: stats, target, route: "brief",
        continuity: { owners: route === "pinned" ? owners : undefined, signers, previous, keys, approvals,
          host, protectedFiles: [store, journalFile] } });
      assert.equal(approvals.length, 2);
      const requester = journal.bind("Requester");
      const choices = await Promise.all(participants.map(p => p?.propose()));
      for (const p of participants) {
        if (!p) continue;
        const { member, index, session, pipe } = p;
        const choice = choices[index]!;
        if (choice.type === "wait") continue;
        assert.equal(choice.type, "offer");
        let offer = session.request(choice);
        if (offer.type === "refused") {
          stats.staleOffers++;
          if (requester.read()!.records.length) continue;
          offer = session.request(await p.propose());
        }
        assert.equal(offer.type, "offered");
        stats.offers++;
        assert.equal(requester.read()!.commitment?.holder, member);
        const action = await pipe.ask(offer);
        const receipt = session.request(action);
        assert.equal(receipt.type, "review");
        assert.equal(session.request(action).type, "refused");
        stats.retriesBlocked++;
        const decision = await pipe.ask(receipt);
        if (state === "revoked" && !index) active.delete(member);
        const outcome = session.request(decision);
        if (outcome.type === "posted" && previous) row.postUs = Math.ceil((performance.now() - begin) * 1000);
        assert.equal(session.request(decision).type, "refused");
        stats.retriesBlocked++;
        if (state === "revoked" && !index) assert.equal(outcome.type, "refused");
        else assert.equal(outcome.type, state === "withhold" ? "withheld" : "posted");
      }
      const view = requester.read()!;
      assert.ok(view.records.length <= 1);
      assert.doesNotMatch(JSON.stringify(view), /account-|canShare|ticket|signature|pin|private|admission|token/);
      stats.closed = !view.commitment;
      stats.reserved = names.map(name => journal.reserved(payer(name)));
      stats.authorIndex = view.author ? names.indexOf(view.author) : -1;
      stats.result = view.records[0] ?? null;
      await Promise.all(clients.map(pipe => pipe.close()));
      return { members: join(folder, "members"), keys, approvals };
    } catch (error) {
      stats.interrupted = true;
      await Promise.allSettled(clients.map(pipe => pipe.stop()));
      throw error;
    } finally {
      owners.close();
      journal.close();
      stats.wallUs = Math.ceil((performance.now() - begin) * 1000);
    }
  }
  try {
    mkdirSync(rooms);
    mkdirSync(host);
    const signers = names.map((_, index) => signer(index, [prior, next]));
    const previous = await round(signers);
    if (scenario === "substitute" || scenario === "uncovered") signers[0] = signer(0, [next], true);
    await round(signers, previous);
    await Promise.all([...live].map(pipe => pipe.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted owner continuity trial", plan, error instanceof Error
      ? error.stack?.split("\n").filter(line => line.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled([...live].map(pipe => pipe.stop()));
  } finally {
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
