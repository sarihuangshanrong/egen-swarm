import { strict as assert } from "node:assert";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { WebSocket } from "ws";
import { deskRoom } from "../scripts/desk-room.ts";
import { startDesk } from "../scripts/desk.ts";
import { jevConfig } from "../src/jev-config.ts";

test("Jev accepts a local alias without importing unrelated settings or leaking the key to the UI", async t => {
  const dir = mkdtempSync(join(tmpdir(), "egen-env-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = pathToFileURL(join(dir, ".env"));
  writeFileSync(file, 'jev_api_key=" sample-private-text "\nOTHER=test\nJEV_USD_PER_REQUEST=0.01\n');
  const env = {};
  const settings = jevConfig(env, file);
  assert.deepEqual(settings, { key: "sample-private-text", rate: "0.01" });
  assert.deepEqual(env, {});
  assert.equal(jevConfig({ TYPESAFE_API_KEY: "priority" }, file).key, "priority");
  assert.equal(jevConfig({ JEV_API_KEY: "alt" }, file).key, "alt");
  assert.equal(jevConfig({ EGEN_IGNORE_DOTENV: "1" }, file).key, undefined);
  const desk = await startDesk(0, !!settings.key);
  t.after(() => desk.close());
  const headers = { "content-type": "application/json", origin: desk.url, "sec-fetch-site": "same-origin" };
  const res = await fetch(desk.url + "/desk", { method: "POST", headers, body: '{"action":"state"}' });
  assert.equal(res.status, 200);
  const raw = await res.text();
  assert.equal(JSON.parse(raw).configured, true);
  assert.doesNotMatch(raw, /sample-private-text|token|secret|api.key|ticket|statement|proof|privateKey/i);
  for (const path of ["/.env", "/src/jev-config.ts", "/desk", "/member"]) {
    assert.equal((await fetch(desk.url + path)).status, 403);
  }
  for (const change of [{ origin: "http://example.invalid" }, { "sec-fetch-site": "cross-site" },
    { "content-type": "text/plain" }]) {
    const response = await fetch(desk.url + "/desk", { method: "POST", headers: { ...headers, ...change },
      body: '{"action":"example"}' });
    assert.equal(response.status, 403);
  }
  const ws = new WebSocket(desk.url.replace("http:", "ws:") + "/member", { origin: desk.url });
  await new Promise<void>((resolve, reject) => {
    ws.on("open", () => { ws.close(); reject(new Error("Browser member connection accepted")); });
    ws.on("error", () => resolve());
  });
});

test("ES-01, ES-07, ES-19: stale requests, invalid proof and unapproved work stay outside the room", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const room = deskRoom();
  t.after(() => room.close());
  const key = generateKeyPairSync("ed25519").publicKey.export({ type: "spki", format: "der" }).toString("base64");
  const join = () => room.attach("Sam", key, () => {}, () => {});
  const first = join(), id = room.state().peers[0]!.id;
  assert.equal(first.request("read", {}).type, "refused");
  t.mock.timers.tick(300_001);
  assert.equal(room.approve(id, "volunteer"), false);
  const second = join(), next = room.state().peers[0]!.id;
  assert.equal(room.approve(next, "read"), true);
  assert.equal(room.approve(next, "volunteer"), false);
  assert.equal(second.proof("0".repeat(128)), false);
  assert.equal(second.request("read", {}).type, "refused");
  t.mock.timers.tick(10_001);
  assert.equal(room.state().peers.length, 0);
  assert.equal(room.state().view.events.length, 1);
});

test("Desk rejects arbitrary native commands and a cancelled Jev opt-in never starts inference", async t => {
  let calls = 0, prompts = 0;
  const home = mkdtempSync(join(tmpdir(), "egen-confirm-"));
  const desk = await startDesk(0, true, { home, async confirm() { prompts++; return false; } }, {
    native: { async choose() { calls++; }, async jev() { calls++; return "wake"; } },
  });
  t.after(() => { desk.close(); rmSync(home, { recursive: true, force: true }); });
  const post = (data: object) => fetch(desk.url + "/desk", {
    method: "POST", body: JSON.stringify(data),
    headers: { "content-type": "application/json", origin: desk.url, "sec-fetch-site": "same-origin" },
  });
  const command = { action: "native", jev: true, zh: false };
  assert.equal((await post({ ...command, command: "extra" })).status, 400);
  assert.equal((await post({ action: "ask", scope: "unknown" })).status, 400);
  const state = await (await post(command)).json();
  assert.equal(state.result, "cancelled");
  assert.equal(state.peers.length, 0);
  assert.equal(prompts, 1);
  assert.equal(calls, 0);
});

test("Only the configured model can be approved and an old local-only page cannot start remote calls", async t => {
  const { deskModel } = await import("../src/jev-config.ts");
  const { deskEngine } = await import("../scripts/desk-model.ts");
  const { zcodeModel } = await import("../src/magpie.ts");
  const dir = mkdtempSync(join(tmpdir(), "egen-route-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = pathToFileURL(join(dir, ".env"));
  writeFileSync(file, "EGEN_DESK_MODEL=" + zcodeModel);
  assert.equal(deskModel({}, file), zcodeModel);
  assert.equal(deskModel({ EGEN_IGNORE_DOTENV: "1" }, file), undefined);
  assert.equal(deskModel({ EGEN_DESK_MODEL: "Qwen3-0.6B" }, file), "Qwen3-0.6B");
  assert.throws(() => deskEngine("other/model"));
  let calls = 0;
  const desk = await startDesk(0, false, undefined, { native: {
    remoteModel: zcodeModel,
    async choose(_, { turn }, _signal, count) { calls++; count(); return { turn, choice: "wait" }; },
  } });
  t.after(() => desk.close());
  const start = (remoteModel?: string) => fetch(desk.url + "/desk", {
    method: "POST", headers: { "content-type": "application/json", origin: desk.url, "sec-fetch-site": "same-origin" },
    body: JSON.stringify({ action: "native", jev: false, zh: false, remoteModel }),
  });
  assert.equal((await start()).status, 400);
  assert.equal((await start("other/model")).status, 400);
  assert.equal(calls, 0);
  assert.equal((await (await start(zcodeModel)).json()).remoteModel, zcodeModel);
  assert.equal(calls, 2);
});
