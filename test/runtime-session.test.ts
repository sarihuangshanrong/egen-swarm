import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import test from "node:test";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { clientNode } from "../scripts/client-node.ts";
import { checkHistory, hermesText } from "../scripts/local-runtime.ts";
import { runtimeResults, type RuntimeRow } from "../scripts/runtime-metrics.ts";

test("ES-02: detect an extra synthetic turn even inside the current session's messages", () => {
  const prior = randomUUID(), next = randomUUID(), peer = randomUUID();
  const earlier = { prompt: "Turn " + prior, answer: JSON.stringify({ choice: "wait", turn: prior }) };
  const prompt = "Turn " + next;
  const user = { role: "user", content: prompt };
  const messages = [{ role: "user", content: earlier.prompt },
    { role: "assistant", content: [{ type: "text", text: earlier.answer }] }, user];
  checkHistory(messages, prompt, [earlier]);
  checkHistory([user], prompt, []);
  const multiline = 'First line\n{"zh":"说明","en":"Note"}';
  checkHistory([{ role: "user", content: [{ type: "text", text: multiline }] }], multiline, []);
  assert.throws(() => checkHistory([{ role: "user", content: JSON.stringify(multiline) }], multiline, []));
  assert.throws(() => checkHistory(messages, prompt, []));
  assert.throws(() => checkHistory([user], prompt, [earlier]));
  assert.throws(() => checkHistory([{ role: "system", content: "Turn " + peer }, ...messages], prompt, [earlier]));
  assert.throws(() => checkHistory([{ ...user, content: prompt + " Turn " + prior }], prompt, []));
  assert.throws(() => checkHistory([messages[0], { role: "assistant", content: "wait" }, user], prompt, [earlier]));
});

test("ES-19: match the resumed Hermes session on both streams before reading the answer", () => {
  const id = "test_123";
  const banner = "↻ Resumed session test_123 (1 user message, 2 total messages)\r\n";
  const output = "Warning: Unknown toolsets: egen-empty\n" + banner + "{}\n";
  assert.equal(hermesText(output, id, id), "{}");
  assert.equal(hermesText("{}", id), "{}");
  assert.throws(() => hermesText(output, "other", id));
  assert.throws(() => hermesText(output.replace(id, "other"), id, id));
  assert.throws(() => hermesText(output, undefined, id));
  assert.throws(() => hermesText(output + "{}\n", id, id));
  assert.throws(() => hermesText("{}", id, id));
  assert.throws(() => hermesText(output, id));
});

test("ES-02: keep session history checks distinct from CLI starts and completed deliveries", () => {
  const data = JSON.parse(readFileSync("docs/evidence/2026-12-28-runtime-sessions.json", "utf8"));
  const rows: RuntimeRow[] = data.trials;
  assert.deepEqual(runtimeResults(rows, true), { complete: true, summary: data.summary });
  assert.equal(data.summary.resumed.historyChecks, 10);
  assert.equal(data.summary.fresh.historyChecks, 0);
  assert.throws(() => runtimeResults(rows));
  rows.find(row => row.route === "resumed")!.historyChecks = 0;
  assert.equal(runtimeResults(rows, true).complete, false);
});

test("The client can use the current Node binary without exposing a protected installation tree", t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), "egen-install-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, "home"), sibling = join(root, "home-other"), profile = join(root, "profile");
  for (const folder of [home, sibling, profile]) mkdirSync(folder);
  const source = join(home, "node"), other = join(sibling, "node");
  writeFileSync(source, "trusted runtime");
  writeFileSync(other, "system runtime");
  const alias = join(sibling, "link");
  symlinkSync(source, alias);
  assert.equal(clientNode(profile, other, [home]).path, other);
  const first = clientNode(profile, alias, [home]);
  assert.notEqual(first.path, source);
  assert.equal(readFileSync(first.path, "utf8"), "trusted runtime");
  assert.equal(statSync(first.path).mode & 0o777, 0o500);
  first.close();
  assert.ok(!existsSync(first.path));
  const next = clientNode(profile, source, [root]);
  assert.notEqual(next.path, first.path);
  next.close();
  assert.ok(!existsSync(next.path));
  assert.equal(readFileSync(source, "utf8"), "trusted runtime");
});
