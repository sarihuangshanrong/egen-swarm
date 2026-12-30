import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkReleaseStep, checkSourcePath, checkSourceText, passedSuites } from "../scripts/verify-archive.ts";

test("Source rehearsals refuse local state, symlinks, user paths and credential-shaped text", () => {
  for (const path of [".local/receipt.json", ".env", "test/../room.db", "owner.sqlite", "profiles/test.json",
    "private/key.ts", "/tmp/out.ts", "nested/.config/data.json", "node_modules/lib/README.md"]) {
    assert.throws(() => checkSourcePath(path, "100644"));
  }
  assert.throws(() => checkSourcePath("test/review.ts", "120000"));
  assert.doesNotThrow(() => checkSourcePath("test/review.ts", "100644"));
  assert.throws(() => checkSourceText("-----BEGIN " + "PRIVATE KEY-----"));
  assert.throws(() => checkSourceText("ghp_" + "x".repeat(25)));
  assert.throws(() => checkSourceText("/Users/" + "fixture/notes"));
  assert.doesNotThrow(() => checkSourceText("A private local notebook."));
});

test("A successful shell exit cannot replace skipped, cancelled or missing suites", () => {
  const tap = "# tests 4\n# pass 4\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n";
  const spec = tap.replaceAll("#", "ℹ");
  assert.deepEqual(passedSuites(tap + spec, 2), [4, 4]);
  assert.throws(() => passedSuites(spec, 2));
  for (const field of ["cancelled", "skipped", "todo", "fail"]) {
    assert.throws(() => passedSuites(tap.replace(field + " 0", field + " 1"), 1));
  }
  assert.throws(() => passedSuites(spec.replace("pass 4", "pass 3"), 1));
});

const header = (command: string) => "> egen-swarm@0.1.0-dev " + command + "\n";
test("Real TAP and spec failures expose only the suite and exported test position", t => {
  const tree = realpathSync(mkdtempSync(join(tmpdir(), "egen-diagnostic-")));
  t.after(() => rmSync(tree, { recursive: true, force: true }));
  mkdirSync(join(tree, "test/e2e"), { recursive: true });
  const files = new Set(["test/unit.test.ts", "test/e2e/cli.test.ts", "test/e2e/browser.test.ts", "test/upgrade-room.test.ts"]);
  for (const [path, prefix, suite] of [
    ["test/unit.test.ts", header("test"), "unit"],
    ["test/e2e/cli.test.ts", header("test:e2e"), "CLI"],
    ["test/e2e/browser.test.ts", header("test:browser") + header("replay"), "browser"],
    ["test/upgrade-room.test.ts", "", "rollback"],
  ] as const) {
    writeFileSync(join(tree, path), [
      'import test from "node:test";',
      'test("control", () => {});',
      'test("private-title", () => {',
      '  console.log("private-body");',
      '  throw new Error("private-error");',
      '});',
    ].join("\n"));
    const stage = prefix ? "Acceptance" : "Prior-version rollback";
    for (const reporter of ["tap", "spec"]) {
      const start = performance.now();
      const result = spawnSync(process.execPath, ["--test", "--test-reporter=" + reporter, path], {
        cwd: tree, encoding: "utf8", timeout: 5000, env: { HOME: tree, PATH: process.env.PATH, LC_ALL: "C" },
      });
      assert.equal(result.status, 1);
      assert.ok(["private-title", "private-body", "private-error"].every(marker => result.stdout.includes(marker)));
      const child = { ...result, stdout: prefix + result.stdout };
      assert.throws(() => checkReleaseStep(stage, child, tree, files), {
        message: stage + " failed · nonzero exit · " + suite + " · " + path + ":3:1",
      });
      t.diagnostic([suite, reporter, Math.ceil(performance.now() - start) + " ms"].join(" / "));
    }
  }
});

test("Partial and malformed runs never emit private text or gain a passing status", () => {
  const tree = "/private/fixture";
  const file = "test/e2e/owners-web.test.ts";
  const files = new Set([file]);
  const secret = "synthetic-private-title";
  const stdout = header("test:browser") + [
    "✖ failing tests:", "test at " + file + ":12:1", "test at " + file + ":12:1",
    "test at /outside/" + file + ":25:3", "test at test/private.test.ts:2:3",
    "test at " + file + ":1:2\x1b[2J" + secret, "test at " + file + ":999999999999:3",
    "test at " + file + ":11:3 " + secret, "test at " + tree + "/" + file + ":29:2",
    "test at test/../" + file + ":22:2", secret,
  ].join("\n");
  const child = { stdout, status: 1, stderr: secret };
  const run = (result: Parameters<typeof checkReleaseStep>[1]) => checkReleaseStep("Acceptance", result, tree, files);
  assert.throws(() => run(child), { message: "Acceptance failed · nonzero exit · browser · " + file + ":12:1 · " + file + ":29:2" });
  for (const [code, reason] of [["ETIMEDOUT", "timeout"], ["ENOBUFS", "output limit"], ["OTHER", "interrupted"]]) {
    const error = Object.assign(new Error(secret), { code });
    assert.throws(() => run({ stdout: header("typecheck") + secret, status: null, error }),
      { message: "Acceptance failed · " + reason + " · types" });
  }
  const ok = "# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n";
  const accept = header("test") + ok + header("test:e2e") + ok + header("test:browser") + ok;
  assert.deepEqual(run({ status: 0, stdout: accept }), [2, 2, 2]);
  assert.throws(() => run({ status: 0, stdout: accept.replace("skipped 0", "skipped 1") }),
    { message: "Acceptance failed · incomplete or unsuccessful test summary · unit" });
  assert.throws(() => run({ status: 0, stdout: accept.slice(0, -4) }), /incomplete or unsuccessful test summary · browser/);
  assert.throws(() => checkReleaseStep("Offline install", child, tree, files), { message: "Offline install failed · nonzero exit" });
  assert.throws(() => checkReleaseStep("Prior-version rollback", { stdout: secret, status: 0 }, tree, files),
    { message: "Prior-version rollback failed · incomplete or unsuccessful test summary · rollback" });
});

test("Folder failures identify the interrupted exchange without forwarding diagnostic text", t => {
  const tree = realpathSync(mkdtempSync(join(tmpdir(), "egen-folder-diagnostic-")));
  t.after(() => rmSync(tree, { recursive: true, force: true }));
  mkdirSync(join(tree, "test/e2e"), { recursive: true });
  const path = "test/e2e/owner-folder.test.ts";
  const known = "folder exchange overlap · last completed withdraw";
  const files = new Set([path, "test/e2e/desk.test.ts"]);
  writeFileSync(join(tree, path), [
    'import test from "node:test";',
    'test("private-title", t => {',
    '  t.after(() => t.diagnostic("' + known + '"));',
    '  t.diagnostic("folder exchange unrelated · last completed private-data");',
    '  throw new Error("private-error");',
    '});',
  ].join("\n"));
  const run = (text: string) => checkReleaseStep("Acceptance", {
    status: 1, stdout: header("test:browser") + header("replay") + text,
  }, tree, files);
  for (const reporter of ["tap", "spec"]) {
    const child = spawnSync(process.execPath, ["--test", "--test-reporter=" + reporter, path], {
      cwd: tree, encoding: "utf8", timeout: 5000, env: { HOME: tree, PATH: process.env.PATH, LC_ALL: "C" },
    });
    assert.equal(child.status, 1);
    assert.ok(child.stdout.includes(known));
    const clean = "Acceptance failed · nonzero exit · browser · " + path + ":2:1";
    assert.throws(() => run(child.stdout), { message: clean + " · " + known });
    const pending = "folder exchange Mira/switch · interrupted at recovery";
    for (const member of ["Mira", "Jules"]) for (const action of ["switch", "failure", "withdraw", "occupied"]) {
      const label = pending.replace("Mira/switch", member + "/" + action);
      assert.throws(() => run(child.stdout.replace(known, label)), { message: clean + " · " + label });
    }
    for (const step of ["retest approval", "retest submission", "local acceptance"]) {
      const point = "folder exchange Jules/occupied · interrupted at " + step;
      assert.throws(() => run(child.stdout.replace(known, point)), { message: clean + " · " + point });
      assert.throws(() => run(child.stdout.replace(known, point + " private-data")), { message: clean });
    }
    for (const text of [pending + " private-data", pending.replace("Mira", "other"), pending.replace("switch", "other"),
      pending.replace("recovery", "other"), pending + "\n# " + known]) {
      assert.throws(() => run(child.stdout.replace(known, text)), { message: clean });
    }
    for (const altered of [known + " private-data", known.replace("withdraw", "forward"), known + "\x1b[2J",
      "folder exchange private-data · last completed withdraw"]) {
      assert.throws(() => run(child.stdout.replace(known, altered)), { message: clean });
    }
    assert.throws(() => run(child.stdout + "\n# " + known), { message: clean });
    if (reporter === "spec") {
      const more = [3, 4, 5, 6, 7].map(line => "\ntest at " + path + ":" + line + ":1").join("");
      const five = [3, 4, 5, 6].map(line => " · " + path + ":" + line + ":1").join("");
      assert.throws(() => run(child.stdout + more + "\nℹ " + known), { message: clean + five });
    }
    const other = "test/e2e/desk.test.ts";
    assert.throws(() => run(child.stdout.replaceAll(path, other)), { message: clean.replace(path, other) });
  }
});

test("A timed out replay reports only a recognized width and last completed step", t => {
  const tree = realpathSync(mkdtempSync(join(tmpdir(), "egen-replay-diagnostic-")));
  t.after(() => rmSync(tree, { recursive: true, force: true }));
  mkdirSync(join(tree, "test/e2e"), { recursive: true });
  const path = "test/e2e/replay.test.ts";
  const other = "test/e2e/browser.test.ts";
  const files = new Set([path, other]);
  const known = "public replay 320 · last completed recording";
  writeFileSync(join(tree, path), [
    'import test from "node:test";',
    'test("private-title", { timeout: 50 }, async t => {',
    '  t.after(() => t.diagnostic("' + known + '"));',
    '  t.diagnostic("private-data");',
    '  await new Promise(resolve => setTimeout(resolve, 120));',
    '});',
  ].join("\n"));
  const run = (stdout: string) => checkReleaseStep("Acceptance", {
    status: 1, stdout: header("test:browser") + header("replay") + stdout,
  }, tree, files);
  for (const reporter of ["tap", "spec"]) {
    const child = spawnSync(process.execPath, ["--test", "--test-reporter=" + reporter, path], {
      cwd: tree, encoding: "utf8", timeout: 5000, env: { HOME: tree, PATH: process.env.PATH, LC_ALL: "C" },
    });
    assert.equal(child.status, 1);
    assert.ok(child.stdout.includes(known) && child.stdout.includes("private-data"));
    const clean = "Acceptance failed · nonzero exit · browser · " + path + ":2:1";
    assert.throws(() => run(child.stdout), { message: clean + " · " + known });
    const desktop = "public replay 1280 · last completed challenge";
    assert.throws(() => run(child.stdout.replace(known, desktop)), { message: clean + " · " + desktop });
    for (const bad of [known + " private-data", known.replace("320", "321"), known.replace("recording", "private-step"),
      known + "\n# " + desktop]) {
      assert.throws(() => run(child.stdout.replace(known, bad)), { message: clean });
    }
    assert.throws(() => run(child.stdout.replaceAll(path, other)), { message: clean.replace(path, other) });
  }
});

test("Device failures share only one recognized exercise and checkpoint", t => {
  const tree = realpathSync(mkdtempSync(join(tmpdir(), "egen-device-diagnostic-")));
  t.after(() => rmSync(tree, { recursive: true, force: true }));
  mkdirSync(join(tree, "test/e2e"), { recursive: true });
  const path = "test/e2e/owner-device.test.ts";
  const other = "test/e2e/desk.test.ts";
  const known = "device exercise receipt-writer · interrupted at second approval";
  const stopped = "test/e2e/owner-stopped.test.ts";
  const signing = "test/e2e/owners-web.test.ts";
  const files = new Set([path, other, stopped, signing]);
  writeFileSync(join(tree, path), [
    'import test from "node:test";',
    'test("private-title", t => {',
    '  t.after(() => t.diagnostic("' + known + '"));',
    '  t.diagnostic("device exercise unrelated · interrupted at private-data");',
    '  throw new Error("private-error");',
    '});',
  ].join("\n"));
  const run = (text: string) => checkReleaseStep("Acceptance", {
    status: 1, stdout: header("test:browser") + header("replay") + text,
  }, tree, files);
  for (const reporter of ["tap", "spec"]) {
    const child = spawnSync(process.execPath, ["--test", "--test-reporter=" + reporter, path], {
      cwd: tree, encoding: "utf8", timeout: 5000, env: { HOME: tree, PATH: process.env.PATH, LC_ALL: "C" },
    });
    assert.equal(child.status, 1);
    const clean = "Acceptance failed · nonzero exit · browser · " + path + ":2:1";
    assert.throws(() => run(child.stdout), { message: clean + " · " + known });
    const receipt = "device exercise forward · interrupted at Mira receipt controls";
    assert.throws(() => run(child.stdout.replace(known, receipt.replace("Mira", "private"))), { message: clean });
    assert.throws(() => run(child.stdout.replace(known, receipt) + "\n# " + receipt.replace("Mira", "Jules")), { message: clean });
    const stop = "stop exercise active-reverse · interrupted at second approval";
    const sample = child.stdout.replaceAll(path, stopped).replace(known, stop);
    const cleanStop = clean.replace(path, stopped);
    assert.throws(() => run(sample), { message: cleanStop + " · " + stop });
    const label = "signer exercise delayed-reverse · interrupted at first approval";
    const signer = child.stdout.replaceAll(path, signing).replace(known, label);
    const cleanSigner = clean.replace(path, signing);
    assert.throws(() => run(signer), { message: cleanSigner + " · " + label });
    const click = "stop exercise active · interrupted at second approval click";
    assert.throws(() => run(sample.replace(stop, click)), { message: cleanStop + " · " + click });
    assert.throws(() => run(sample.replace(stop, click + " private-data")), { message: cleanStop });
    const activity = "signer exercise activity-forward · interrupted at first progress";
    for (const point of [activity, "signer exercise activity-reverse · interrupted at retest progress"]) {
      assert.throws(() => run(signer.replace(label, point)), { message: cleanSigner + " · " + point });
      assert.throws(() => run(signer.replace(label, point + " private-data")), { message: cleanSigner });
      assert.throws(() => run(sample.replace(stop, point)), { message: cleanStop });
    }
    assert.throws(() => run(signer + "\n# " + activity), { message: cleanSigner });
    assert.throws(() => run(signer.replace(label, activity.replace("forward", "private"))), { message: cleanSigner });
    assert.throws(() => run(signer.replace(label, activity.replace("activity-forward", "delayed"))), { message: cleanSigner });
    for (const bad of [label + " private-data", label.replace("delayed-reverse", "private"),
      label.replace("first approval", "unknown"), label + "\n# " + label, stop]) {
      assert.throws(() => run(signer.replace(label, bad)), { message: cleanSigner });
    }
    assert.throws(() => run(signer.replaceAll(signing, other)), { message: clean.replace(path, other) });
    const startup = "stop exercise outgoing-checker · interrupted at Mira folder read";
    assert.throws(() => run(sample.replace(stop, startup)), { message: cleanStop + " · " + startup });
    assert.throws(() => run(sample.replace(stop, startup + " private-data")), { message: cleanStop });
    assert.throws(() => run(sample.replace(stop, stop + " private-data")), { message: cleanStop });
    assert.throws(() => run(sample.replace(stop, stop.replace("active-reverse", "private"))), { message: cleanStop });
    assert.throws(() => run(sample + "\n# " + stop), { message: cleanStop });
    assert.throws(() => run(sample.replaceAll(stopped, path)), { message: clean });
    for (const extra of ["device exercise forward · interrupted at requester tab",
      "device exercise forward · interrupted at waiting for acceptance",
      "device exercise forward · interrupted at Mira receipt controls",
      "device exercise reverse · interrupted at Jules receipt controls",
      "device exercise reverse · interrupted at Jules folder read",
      "device exercise forward · interrupted at Mira folder write",
      "device exercise version-Mira · interrupted at owner warning",
      "device exercise consent-Jules · interrupted at signing"]) {
      assert.throws(() => run(child.stdout.replace(known, extra)), { message: clean + " · " + extra });
      assert.throws(() => run(child.stdout.replace(known, extra + " private-data")), { message: clean });
    }
    for (const altered of [known + " private-data", known + "\x1b[2J", known.replace("receipt-writer", "private"),
      known.replace("second approval", "arbitrary")]) {
      assert.throws(() => run(child.stdout.replace(known, altered)), { message: clean });
    }
    assert.throws(() => run(child.stdout + "\n# " + known.replace("receipt-writer", "forward")), { message: clean });
    assert.throws(() => run(child.stdout.replaceAll(path, other)), { message: clean.replace(path, other) });
  }
});
