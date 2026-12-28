import assert from "node:assert/strict";
import { createPublicKey } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CheckTarget } from "../src/check-evidence.ts";
import { InspectionJournal } from "../src/inspection-journal.ts";
import type { ReviewOwners } from "../src/review-owners.ts";
import { reviewAdapter, reviewAdmission } from "../src/local-adapter.ts";
import { admissionRow, type AdmissionRow, type AdmissionPlan } from "./admission-metrics.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import { queryArchive, readArchive } from "./finding-trial.ts";
import { privatePipe, restrictedClient } from "./restricted-client.ts";

const publicKey = (pin: string) => createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });

// Keep both the provisioning path and the charge counter identical across
// the admission and external observer experiments.
export async function enrollReviewers(options: {
  root: string;
  names: string[];
  policies: string[];
  start: number;
  signal: AbortSignal;
  journal: InspectionJournal;
  ceiling: (name: string) => "share" | "withhold";
  pipes: ReturnType<typeof privatePipe>[];
  row: Pick<AdmissionRow, "denied" | "proofs" | "signatures" | "launched" | "retriesBlocked" | "rejected" | "briefs">;
  target: CheckTarget;
  route: AdmissionPlan["route"];
  continuity?: {
    signers: ReturnType<typeof privatePipe>[];
    owners?: ReviewOwners;
    host: string;
    protectedFiles: string[];
    previous?: { members: string; keys: string[]; approvals: string[] };
    keys: string[];
    approvals: string[];
  };
  substitute?: boolean;
  observer?: boolean;
  deadline?: number;
  receiver?: "blocking" | "async";
  slowFirst?: boolean;
  loseFirst?: boolean;
}) {
  const { root, names, start, signal, journal, ceiling, pipes, row, target, route } = options;
  const members = join(root, "members");
  const { continuity } = options;
  const previous = continuity?.previous;
  const requester = journal.bind("Requester");
  const payer = (name: string) => "account-" + name;
  mkdirSync(members);
  for (const name of names) {
    mkdirSync(join(members, name));
    writeFileSync(join(members, name, "own.db"), "", { flag: "wx" });
  }
  const clients = names.map((name, index) => {
    const own = join(members, name), peer = join(members, names[1 - index]!);
    const policy = options.policies[index]!;
    const pipe = privatePipe(restrictedClient(own, peer, [name, payer(name), join(own, "own.db"),
      join(peer, "own.db"), policy, index ? "answered" : "unanswered",
      ...(previous ? [join(previous.members, name, "own.db")] : []), ...(continuity?.protectedFiles ?? [])],
      "inspection", previous?.members, continuity?.host), signal);
    pipes.push(pipe);
    return pipe;
  });
  // Trusted provisioning happens once, before constructing candidate admissions.
  const pins = await Promise.all(clients.map(async (pipe, index) => {
    const ready = await pipe.ready as { pin: string; denied: number };
    assert.deepEqual(ready, { pin: ready.pin, denied: (previous ? 4 : 2) + 2 * (continuity?.protectedFiles.length ?? 0) });
    if (previous) assert.ok(!previous.keys.includes(ready.pin));
    if (continuity) continuity.keys[index] = ready.pin;
    row.denied += ready.denied;
    return ready.pin;
  }));
  const enrollments = await Promise.all(names.map(async (member, index) => {
    const pipe = clients[index]!;
    const expiresAt = options.deadline ?? (index === 0 ? 200 : 500);
    const reviewMs = options.deadline ? findingDeadlineMs : 300;
    const candidate = pins[options.substitute && index === 0 ? 1 : index]!;
    const memberKey = publicKey(candidate);
    const reserve = () => {
      const remaining = Math.floor(findingDeadlineMs - (performance.now() - start));
      assert.ok(!row.launched[index] && remaining > 0);
      row.launched[index] = 1;
      return remaining;
    };
    const slow = index === 0 && options.slowFirst;
    const lose = index === 0 && options.loseFirst;
    const inspect = options.receiver === "async" ? {
      async read(scope: CheckTarget) {
        const receipt = await readArchive(scope, reserve(), slow);
        return lose ? undefined : receipt;
      },
    } : (scope: CheckTarget) => {
      const receipt = queryArchive(scope, reserve(), slow);
      return lose ? undefined : receipt;
    };
    let adapter: ReturnType<typeof reviewAdapter>;
    if (route === "local") {
      if (candidate !== pins[index]) { row.rejected++; return; }
      adapter = reviewAdapter(journal.bind(member, expiresAt), memberKey, reviewMs, inspect);
    } else {
      let signer: ReturnType<typeof privatePipe>;
      if (continuity) signer = continuity.signers[index]!;
      else {
        const directory = join(root, "signer-" + index);
        mkdirSync(directory);
        const scope = { space: "archive", required: target, member, payer: payer(member), version: "1",
          ask: false, answerScope: false, review: ceiling(member), ...(options.observer && index === 0 && { localObserver: true }) };
        signer = privatePipe(restrictedClient(directory, members, [JSON.stringify(scope), "review",
          String(reviewMs), String(expiresAt)], "inspection-owner"), signal);
        pipes.push(signer);
      }
      const trust = continuity?.owners ? { owners: continuity.owners }
        : { ownerKey: publicKey((await signer.ready as { pin: string }).pin) };
      assert.deepEqual(await signer.ask({ type: "setup", pin: pins[index] }), { type: "configured" });
      const admission = reviewAdmission(journal, member, { memberKey, ...trust, expiresAt, reviewMs, inspect });
      if (previous) {
        assert.ok(!admission.approve(previous.approvals[index]));
        row.retriesBlocked++;
      }
      const authorization = await signer.ask({ type: "admit", statement: admission.statement });
      if (continuity) {
        assert.ok(typeof authorization === "string");
        continuity.approvals[index] = authorization;
      }
      const approved = admission.approve(authorization);
      if (!approved) {
        if (!continuity) assert.deepEqual(authorization, { type: "refused" });
        row.rejected++;
        return;
      }
      row.signatures++;
      assert.ok(!admission.approve(authorization));
      row.retriesBlocked++;
      adapter = approved;
    }
    const proof = await pipe.ask({ type: "review-connect", ticket: adapter.ticket });
    const session = adapter.connect(adapter.ticket, proof);
    assert.ok(session && !adapter.connect(adapter.ticket, proof));
    row.proofs++;
    row.retriesBlocked++;
    void pipe.exited.then(session.close, session.close);
    const propose = async () => {
      const view = session.request({ type: route === "brief" ? "brief" : "read" });
      assert.ok(view.type === "view" || view.type === "brief");
      if (view.type === "brief") {
        row.briefs++;
        assert.equal(view.canShare, ceiling(member) === "share");
      }
      assert.deepEqual(view.view, requester.read());
      assert.doesNotMatch(JSON.stringify(view.view), /canShare|account-|ticket|expiresAt|token|private|admission|withhold/);
      return await pipe.ask(view) as { type: string };
    };
    return { member, index, pipe, session, propose };
  }));
  return enrollments;
}

export async function admissionTrial(plan: AdmissionPlan) {
  const start = performance.now();
  const { route, scenario, snapshot, reverse } = plan;
  const row = admissionRow(plan);
  const names = reverse ? ["Ren", "Mira"] : ["Mira", "Ren"];
  const target = snapshot === "109" ? { snapshot, operation: "Captions", revision: "Quartz 2", target: "Italian" }
    : { snapshot, operation: "Restore", revision: "Vale 4", target: "encrypted backup" };
  const signal = AbortSignal.timeout(findingDeadlineMs);
  const root = realpathSync(mkdtempSync(join(tmpdir(), "egen-admission-")));
  const pipes: ReturnType<typeof privatePipe>[] = [];
  const active = new Set([...names, "Requester"]);
  const payer = (name: string) => "account-" + name;
  const ceiling = (name: string) => scenario === "limit" && name === names[0] ? "withhold" as const : "share" as const;
  // A separate logical clock crosses the first member's deadline exactly.
  let now = 100;
  const journal = new InspectionJournal(":memory:", "archive", { required: target, records: [] }, name =>
    active.has(name) ? { payer: payer(name), version: "1", review: ceiling(name) } : undefined, () => now);
  const requester = journal.bind("Requester");
  try {
    const policy = scenario === "silent" ? "withhold" : route === "brief" ? "public" : "share";
    const enrollments = await enrollReviewers({ root, names, start, signal, journal, ceiling, pipes, row, target,
      route, policies: [policy, policy], substitute: scenario === "substitute" });
    assert.ok(enrollments[1]);
    assert.equal(!enrollments[0], scenario === "substitute");
    const choices = await Promise.all(enrollments.map(c => c?.propose()));
    for (const client of enrollments) {
      if (!client) continue;
      const { member, index, pipe, session } = client;
      const choice = choices[index]!;
      if (choice.type === "wait") {
        assert.ok(route === "brief" && index === 0 && scenario === "limit");
        continue;
      }
      assert.equal(choice.type, "offer");
      let offer = session.request(choice);
      if (offer.type === "refused") {
        assert.equal(index, 1);
        row.staleOffers++;
        if (requester.read()?.records.length) continue;
        // Only the peer can choose to send another offer on the new generation.
        offer = session.request(await client.propose());
      }
      assert.equal(offer.type, "offered");
      row.offers++;
      assert.equal(requester.read()?.commitment?.holder, member);
      const launch = await pipe.ask(offer);
      if (!index && scenario === "before") now = 200;
      const receipt = session.request(launch);
      assert.equal(session.request(launch).type, "refused");
      row.retriesBlocked++;
      if (!index && scenario === "before") {
        assert.equal(receipt.type, "refused");
        assert.equal(session.request({ type: "read" }).type, "refused");
        assert.equal(row.launched[0], 0);
        continue;
      }
      assert.equal(receipt.type, "review");
      const decision = await pipe.ask(receipt);
      if (!index && scenario === "after") now = 200;
      if (!index && scenario === "revoke") active.delete(member);
      const answer = session.request(decision);
      assert.equal(session.request(decision).type, "refused");
      row.retriesBlocked++;
      if (scenario === "silent") assert.equal(answer.type, "withheld");
      else if (!index && scenario !== "normal") {
        assert.equal(answer.type, "refused");
        assert.deepEqual(requester.read()?.records, []);
      } else assert.equal(answer.type, "posted");
    }
    const view = requester.read()!;
    assert.ok(view.records.length <= 1);
    row.closed = !view.commitment;
    row.reserved = names.map(name => journal.reserved(payer(name)));
    row.authorIndex = view.author ? names.indexOf(view.author) : -1;
    row.result = view.records[0] ?? null;
    await Promise.all(pipes.map(pipe => pipe.close()));
  } catch (error) {
    row.interrupted = true;
    console.error("Interrupted owner trial", plan, error instanceof Error ? error.stack?.split("\n").filter(l => l.includes(" at ")).slice(0, 3) : "unknown");
    await Promise.allSettled(pipes.map(pipe => pipe.stop()));
  } finally {
    journal.close();
    rmSync(root, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
