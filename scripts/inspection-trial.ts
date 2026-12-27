import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finding, type CheckPacket, type CheckResult } from "../src/check-evidence.ts";
import type { InspectionView } from "../src/inspection-journal.ts";
import { startReader } from "./archive-process.ts";
import { packet } from "./finding-trial.ts";
import type { Command } from "./fixtures/inspection-host.ts";
import { findingDeadlineMs } from "./finding-metrics.ts";
import type { InspectionPlan, InspectionRow } from "./inspection-metrics.ts";

export function openInspectionHost(file: string, initial: CheckPacket, timeout: number) {
  const child = fork(join(import.meta.dirname, "fixtures/inspection-host.ts"), [file, JSON.stringify(initial)], {
    env: { SYSTEMROOT: process.env.SYSTEMROOT }, execArgv: [], stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  const timer = setTimeout(() => child.kill("SIGKILL"), timeout);
  let rejectPending: ((e: Error) => void) | undefined;
  child.on("error", e => rejectPending?.(e));
  const closed = new Promise<boolean>(resolve => child.once("exit", (code, signal) => {
    clearTimeout(timer);
    rejectPending?.(new Error("Host exited during a command"));
    resolve(signal === "SIGKILL" && code === null);
  }));
  return {
    ask<T>(cmd: Command) {
      return new Promise<T>((resolve, reject) => {
        rejectPending = reject;
        child.once("message", (value: T) => { rejectPending = undefined; resolve(value); });
        child.send(cmd);
      });
    },
    close(kill = false) {
      if (kill) child.kill("SIGKILL");
      else if (child.connected) child.disconnect();
      return closed;
    },
  };
}

export async function inspectionTrial(plan: InspectionPlan): Promise<InspectionRow> {
  const start = performance.now();
  const { point, reverse, route } = plan;
  const remaining = () => Math.max(1, Math.floor(findingDeadlineMs - (performance.now() - start)));
  const row: InspectionRow = { ...plan, launches: [0, 0], reserved: [false, false], killed: false, observed: null,
    waiting: false, blocked: false, discarded: 0, additions: 0, pending: false, result: null, interrupted: false, wallUs: 0 };
  const { parsed } = packet(plan.caseId);
  const dir = mkdtempSync(join(tmpdir(), "egen-trial-"));
  const file = join(dir, "host.db");
  const first = reverse ? 1 : 0, second = reverse ? 0 : 1;
  const readers: ReturnType<typeof startReader>[] = [];
  let host = openInspectionHost(file, parsed, remaining());
  const view = () => host.ask<InspectionView>({ op: "view", index: second });
  const offer = async (index: number) => {
    const id = await host.ask<string>({ op: "offer", index });
    assert.ok(id);
    return id;
  };
  const authorize = async (index: 0 | 1, id: string) => {
    const scope = await host.ask<CheckPacket["required"]>({ op: "start", index, id });
    assert.deepEqual(scope, parsed.required);
    return scope;
  };
  async function launch(index: 0 | 1, id: string) {
    const reader = startReader(await authorize(index, id), remaining());
    readers.push(reader);
    row.launches[index]++;
    assert.ok(await reader.ready);
    return reader;
  }
  async function finish(reader: typeof readers[number], id: string, allowed: boolean) {
    reader.resume();
    const result = await reader.done;
    assert.ok(result);
    const accepted = await host.ask({ op: "settle", id, result });
    if (!accepted) row.discarded++;
    assert.equal(accepted, allowed);
    return result;
  }
  const replay = async (id: string, result: CheckResult) =>
    assert.equal(await host.ask({ op: "settle", id, result }), false);
  try {
    const id = await offer(first);
    let reader, receipt;
    if (point === "unknown") await authorize(first, id);
    else if (point !== "offered") reader = await launch(first, id);
    if (point === "published") receipt = await finish(reader!, id, true);
    if (route === "restart") {
      row.killed = await host.close(true);
      host = openInspectionHost(file, parsed, remaining());
    }
    const recovered = await view();
    row.observed = recovered.commitment?.state ?? (finding(recovered.required, recovered.records) ? "published" : null);
    if (recovered.commitment) assert.equal(recovered.commitment.holder, reverse ? "Ren" : "Mira");
    row.waiting = reader?.waiting ?? false;
    assert.equal(await host.ask({ op: "offer", index: second }), null);
    assert.equal(await host.ask({ op: "start", index: second, id }), null);
    if (point === "offered") reader = await launch(first, id);
    assert.equal(await host.ask({ op: "start", index: first, id }), null);
    row.blocked = true;
    if (point === "withdrawn") {
      assert.equal(await host.ask({ op: "withdraw", index: first }), true);
      assert.equal(await host.ask({ op: "offer", index: second }), null);
      const discarded = await finish(reader!, id, false);
      assert.deepEqual(await view(), { ...parsed, generation: 1, commitment: null });
      const replacement = await offer(second);
      const next = await launch(second, replacement);
      await replay(id, discarded);
      await replay(replacement, await finish(next, replacement, true));
    } else if (point !== "unknown") {
      await replay(id, receipt ?? await finish(reader!, id, true));
    }
    const current = await view();
    row.additions = current.records.length - parsed.records.length;
    row.pending = current.commitment?.state === "pending";
    row.result = finding(parsed.required, current.records) ?? null;
    row.reserved = await host.ask({ op: "reserved" });
  } catch (error) {
    row.interrupted = true;
    console.error(error);
  } finally {
    for (const reader of readers) reader.stop();
    await Promise.all(readers.map(reader => reader.done));
    await host.close();
    rmSync(dir, { recursive: true, force: true });
    row.wallUs = Math.ceil((performance.now() - start) * 1000);
  }
  return row;
}
