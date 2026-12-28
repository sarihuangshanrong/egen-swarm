import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { deskInstaller } from "../scripts/desk-install.ts";

const paths = { codex: ".codex/config.toml", hermes: ".hermes/config.yaml", openclaw: ".openclaw/openclaw.json" };
function fixture(t: TestContext, client: keyof typeof paths, source: string, confirm = true) {
  const home = mkdtempSync(join(tmpdir(), "egen-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const path = join(home, paths[client]);
  mkdirSync(dirname(path));
  writeFileSync(path, source);
  const removed: string[] = [];
  const installer = deskInstaller({ home, confirm: async () => confirm },
    { command: "/bin/node", entry: "/tmp/a b/stdio.ts", port: "4317", strip: false }, id => removed.push(id));
  const install = () => installer.apply({ action: "install", client, name: "小米", mode: "read" });
  const undo = () => installer.apply({ action: "undo", id: installer.status().changes[0]!.id });
  return { installer, install, undo, removed, path, read: () => readFileSync(path, "utf8") };
}

for (const [client, source] of [
  ["codex", '# keep\n[mcp_servers.docs]\ncommand = "docs"\n'],
  ["hermes", '# keep\nmcp_servers:\n  docs:\n    command: docs\nother: 1\n'],
  ["hermes", '# keep\nmcp_servers: {}\n'],
  ["openclaw", '{// keep\n"mcp":{"servers":{"docs":{"command":"docs"},}}, "other":1}'],
  ["openclaw", '{// keep\n"other":1}'],
] as const) {
  test("ES-01, ES-19: scoped one-time pairing and lossless undo for " + client + " / " + source.length, async t => {
    const f = fixture(t, client, source);
    assert.equal(await f.install(), "installed");
    const updated = f.read();
    assert.match(updated, /keep/);
    assert.equal(await f.install(), "exists");
    assert.equal(f.read(), updated);
    const key = updated.match(/[a-f0-9]{64}/)![0]!;
    assert.ok(!JSON.stringify(f.installer.status()).includes(key));
    assert.equal(f.installer.consume("other", key, "p1"), undefined);
    assert.equal(f.installer.consume("小米", "", "p2"), undefined);
    assert.equal(f.installer.consume("小米", key, "p3"), "read");
    assert.equal(f.installer.consume("小米", key, "p4"), undefined);
    writeFileSync(f.path, updated + "\n");
    assert.equal(await f.undo(), "changed");
    assert.equal(f.read(), updated + "\n");
    writeFileSync(f.path, updated);
    assert.equal(await f.undo(), "removed");
    assert.deepEqual(f.removed, ["p3"]);
    assert.equal(f.read(), source);
  });
}

test("Setup refuses cancellation, malformed input, expired grants and linked settings", async t => {
  const cancelled = fixture(t, "codex", "", false);
  assert.equal(await cancelled.install(), "cancelled");
  assert.equal(cancelled.read(), "");
  const broken = fixture(t, "hermes", "bad: {");
  assert.equal(await broken.install(), "unsafe");
  assert.equal(broken.read(), "bad: {");
  const f = fixture(t, "codex", "");
  rmSync(f.path);
  symlinkSync(cancelled.path, f.path);
  assert.equal(await f.install(), "unsafe");
  assert.equal(cancelled.read(), "");
  rmSync(f.path);
  t.mock.timers.enable({ apis: ["Date"], now: 100 });
  assert.equal(await f.install(), "installed");
  const key = f.read().match(/[a-f0-9]{64}/)![0]!;
  t.mock.timers.tick(300_001);
  assert.equal(f.installer.consume("小米", key, "p"), undefined);
  assert.equal(await f.undo(), "removed");
  assert.equal(existsSync(f.path), false);
});
