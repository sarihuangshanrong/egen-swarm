import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { coreExtensions, inspectInstallation, type Installation } from "../scripts/client-installation.ts";
import { ownerAgent } from "../scripts/device-runtime.ts";
import { ownerRoom } from "../scripts/owner-room.ts";
import { owner } from "./fixtures/owner-field.ts";

test("Installation checks use only metadata for the selected client", { skip: process.platform !== "darwin" }, t => {
  const root = mkdtempSync(join(tmpdir(), "egen-client-"));
  const marker = join(root, "executed");
  const stub = "#!/bin/sh\ntouch '" + marker + "'\n";
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [runtime, variable] of [["openclaw", "OPENCLAW_CLI"], ["hermes", "HERMES_CLI"]] as const) {
    const original = process.env[variable];
    t.after(() => {
      if (original === undefined) delete process.env[variable];
      else process.env[variable] = original;
    });
    const dir = join(root, runtime);
    process.env[variable] = dir;
    assert.equal(inspectInstallation(runtime), "missing");
    mkdirSync(dir);
    assert.equal(inspectInstallation(runtime), "unusable");
    const entry = join(dir, "client");
    process.env[variable] = entry;
    writeFileSync(entry, "", { mode: 0o755 });
    assert.equal(inspectInstallation(runtime), "unusable");
    writeFileSync(entry, stub);
    assert.equal(inspectInstallation(runtime), "layout");
  }
  mkdirSync(join(root, "openclaw/node_modules"));
  for (const name of coreExtensions) {
    assert.equal(inspectInstallation("openclaw"), "layout");
    mkdirSync(join(root, "openclaw/dist/extensions", name + "-core"), { recursive: true });
  }
  assert.equal(inspectInstallation("openclaw"), "sandbox");
  const bin = join(root, "hermes-agent/venv/bin");
  mkdirSync(bin, { recursive: true });
  const cli = join(bin, "hermes");
  process.env.HERMES_CLI = cli;
  writeFileSync(cli, stub, { mode: 0o600 });
  assert.equal(inspectInstallation("hermes"), "unusable");
  chmodSync(cli, 0o755);
  assert.equal(inspectInstallation("hermes"), "layout");
  writeFileSync(join(bin, "python3"), stub, { mode: 0o755 });
  assert.equal(inspectInstallation("hermes"), "found");
  assert.equal(existsSync(marker), false);
});

test("Client loss before or during mock account confirmation withholds activation",
  { skip: process.platform !== "darwin" }, async t => {
    const a = owner("Mira"), b = owner("Jules");
    const room = await ownerRoom([a.pin, b.pin], async () => { throw new Error("Unexpected check"); },
      Date.now, undefined, "local", undefined, { Mira: "zcode", Jules: "zcode" });
    t.after(room.close);
    let status: Installation = "missing", confirmations = 0, choices = 0;
    const agent = ownerAgent({ name: "Mira", mode: "zcode", installation: () => status,
      async confirm() { if (++confirmations === 1) status = "unusable"; return true; },
      async choose() { choices++; throw new Error("Unexpected decision"); },
    });
    t.after(agent.stop);
    const request = room.state().invitations[0]!.request;
    const proof = JSON.parse(a.enroll(request))[2][2];
    const enable = () => agent.handle("enable", [request, a.pin, proof, false]);
    assert.deepEqual(await agent.handle("installation", null), { installation: "missing" });
    assert.equal(await agent.handle("installation", "another/file"), undefined);
    assert.equal(await agent.handle("installation", null, "Bearer other"), undefined);
    assert.equal(await enable(), undefined);
    assert.equal(confirmations, 0);
    status = "found";
    assert.equal(await enable(), undefined);
    assert.deepEqual(await agent.handle("installation", null), { installation: "unusable" });
    status = "found";
    const activated = await enable();
    assert.ok(activated && "token" in activated);
    assert.equal(await agent.handle("installation", null), undefined);
    assert.equal(confirmations, 2);
    assert.equal(choices, 0);
  });
