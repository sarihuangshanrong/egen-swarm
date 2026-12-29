import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { once } from "node:events";
import { deskUsage } from "../scripts/desk-usage.ts";
import { startDesk } from "../scripts/desk.ts";
import { zcodeCompletion, zcodeModel } from "../src/magpie.ts";

const header = "response_id,requested_model,provider,served_model,swapped,status,cost_usd,other\n";
const row = "synthetic-id,zcode/GLM-5.3-Flash,zcode,GLM-5.3-Flash,false,200,0.00023,private-account\n";

test("A truncated decision remains billable and only aggregate estimates reach the desk", async t => {
  const server = createServer((req, res) => {
    res.end(JSON.stringify(req.url === "/v1/models" ? { data: [{ id: zcodeModel }] }
      : { id: "synthetic-id", model: zcodeModel, choices: [{ finish_reason: "length", message: { content: "offer" } }] }));
  }).listen(0, "127.0.0.1");
  t.after(() => { server.close(); server.closeAllConnections(); });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const usage = deskUsage(async () => header + row + row.replace("synthetic-id", "unrelated"));
  await assert.rejects(zcodeCompletion("public", new AbortController().signal, "http://127.0.0.1:" + address.port + "/v1",
    "", { begin: () => usage.begin("draft") }), /Incomplete/);
  const desk = await startDesk(0, false, undefined, { native: { remoteModel: zcodeModel, usage, async choose() {} } });
  t.after(() => desk.close());
  const post = (payload: object) => fetch(desk.url + "/desk", {
    method: "POST", headers: { origin: desk.url, "sec-fetch-site": "same-origin", "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal((await post({ action: "usage", csv: row })).status, 400);
  const body = await (await post({ action: "usage" })).text();
  assert.doesNotMatch(body, /synthetic-id|private-account|unrelated/);
  assert.deepEqual(JSON.parse(body).usage, { attempts: 1, matched: 1, usd: 0.00023, refreshing: false, unavailable: false });
});

test("Usage rejects missing, repeated, rerouted, unpriced and failed rows", async () => {
  for (const bad of ["", row + row, row.replace("false", "true"), row.replace("200", "503"),
    row.replace("0.00023", "0"), row.replace("0.00023", ""), row.replace("0.00023", "Infinity"),
    row.replace("zcode/", "zhipu/"), row.replace(",zcode,", ",other,"), row.replace(",GLM-", ",GLX-")]) {
    const usage = deskUsage(async () => header + bad);
    usage.begin()("synthetic-id");
    await usage.refresh();
    assert.equal(usage.state().matched, 0);
    assert.equal(usage.state().usd, null);
  }
  const usage = deskUsage(async () => header + row);
  usage.begin()("synthetic-id");
  const second = usage.begin();
  await usage.refresh();
  assert.equal(usage.state().matched, 1);
  assert.equal(usage.state().usd, null);
  second("synthetic-id");
  await usage.refresh();
  assert.equal(usage.state().matched, 0);
  assert.equal(usage.state().usd, null);
});

test("Usage refresh fails closed when another request arrives or the export fails", async () => {
  let fail = false;
  const usage = deskUsage(async () => {
    if (fail) throw new Error("private");
    return header + row + row.replace("synthetic-id", "second");
  });
  assert.ok(!await usage.refresh());
  usage.begin()("synthetic-id");
  const pending = usage.refresh();
  const overlapping = usage.refresh();
  usage.begin()("second");
  assert.ok(!await overlapping);
  assert.ok(!await pending);
  assert.equal(usage.state().unavailable, false);
  assert.equal(usage.state().matched, null);
  assert.equal(usage.state().usd, null);
  assert.ok(await usage.refresh());
  assert.equal(usage.state().usd, 0.00046);
  fail = true;
  assert.ok(!await usage.refresh());
  assert.equal(usage.state().usd, null);
});

test("Desk and comparison agree on positive decimal gateway prices", async () => {
  const { charges } = await import("../scripts/metrics.ts");
  const receipt = { backend: "remote", responseId: "synthetic-id" } as const;
  const inputs = ["0x10", "0b11", "0o10", " 2 ", "1e309", "0", "", "1.3e-5", "0.001", "7"];
  const fixtures = inputs.map((value, i) => ({ csv: header + row.replace("0.00023", value), expected: i < 7 ? null : Number(value) }));
  for (const key of ["cost_usd", "provider", "response_id"]) {
    fixtures.push({ csv: header.replace("other", key) + row.replace("private-account",
      key === "cost_usd" ? "0.00023" : key === "provider" ? "zcode" : "synthetic-id"), expected: null });
  }
  const actual = [];
  for (const { csv } of fixtures) {
    const meter = deskUsage(async () => csv);
    meter.begin()(receipt.responseId);
    await meter.refresh();
    actual.push([meter.state().usd, charges(csv, [receipt], "zcode").get(receipt) ?? null]);
  }
  assert.deepEqual(actual, fixtures.map(({ expected }) => [expected, expected]));
});

test("An empty export fails, while a valid header alone records a successful check", async () => {
  let csv = header + row;
  const usage = deskUsage(async () => csv);
  usage.begin()("synthetic-id");
  for (const empty of ["", "\n", "\uFEFF", "  "]) {
    csv = header + row;
    assert.ok(await usage.refresh());
    assert.equal(usage.state().usd, 0.00023);
    csv = empty;
    assert.equal(await usage.refresh(), false);
    assert.equal(usage.state().usd, null);
    assert.equal(usage.state().matched, null);
    assert.equal(usage.state().unavailable, true);
    csv = header;
    assert.ok(await usage.refresh());
    assert.equal(usage.state().matched, 0);
    assert.equal(usage.state().usd, null);
  }
});

test("ZCode counts completion attempts even on rejection, but never counts discovery or cancellation before submission", async t => {
  let mode: "offline" | "missing" | "abort" | "rejected" | "complete" = "offline";
  let posts = 0, reads = 0;
  const stop = new AbortController();
  const server = createServer((req, res) => {
    if (req.url === "/v1/models") {
      if (mode === "offline") return res.writeHead(503).end();
      if (mode === "abort") stop.abort();
      return res.end(JSON.stringify({ data: mode === "missing" ? [] : [{ id: zcodeModel }] }));
    }
    posts++;
    if (mode === "rejected") return res.writeHead(503).end();
    res.end(JSON.stringify({ id: "synthetic-id", model: zcodeModel,
      choices: [{ finish_reason: "stop", message: { content: "wait" } }] }));
  }).listen(0, "127.0.0.1");
  t.after(() => { server.close(); server.closeAllConnections(); });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const usage = deskUsage(async () => { reads++; return header + row; });
  const run = () => zcodeCompletion("public", mode === "abort" ? stop.signal : AbortSignal.timeout(3000),
    "http://127.0.0.1:" + address.port + "/v1", "", usage);
  for (mode of ["offline", "missing", "abort"] as const) {
    await assert.rejects(run());
    assert.equal(usage.state().attempts, 0);
    assert.equal(await usage.refresh(), false);
  }
  assert.equal(reads, 0);
  assert.equal(posts, 0);
  mode = "complete";
  assert.equal(await run(), "wait");
  assert.equal(await usage.refresh(), true);
  assert.equal(usage.state().usd, 0.00023);
  mode = "rejected";
  await assert.rejects(run());
  assert.equal(posts, 2);
  assert.equal(usage.state().attempts, 2);
  assert.equal(usage.state().usd, null);
  assert.equal(await usage.refresh(), true);
  assert.equal(usage.state().matched, 1);
  assert.equal(usage.state().usd, null);
});

test("Swap the matching receipt without changing the aggregate, then reject ambiguous charges", async () => {
  const next = row.replace("synthetic-id", "second");
  let csv = header + row;
  const usage = deskUsage(async () => csv);
  const draft = usage.begin("draft");
  usage.begin("clean")("second");
  draft("synthetic-id");
  const matched = { status: "matched", usd: 0.00023 };
  const unmatched = { status: "unmatched" };
  const duplicate = { status: "duplicate" };
  assert.ok(await usage.refresh());
  const aggregate = usage.state();
  assert.deepEqual(usage.breakdown(), { draft: matched, clean: unmatched });
  csv = header + next;
  assert.ok(await usage.refresh());
  assert.deepEqual(usage.state(), aggregate);
  assert.deepEqual(usage.breakdown(), { draft: unmatched, clean: matched });
  csv = header + row + row + next.replace("false", "true");
  assert.ok(await usage.refresh());
  assert.deepEqual(usage.breakdown(), { draft: duplicate, clean: { status: "invalid" } });
  usage.begin("workaround")("second");
  assert.equal(usage.breakdown(), undefined);
  csv = header + row + next;
  assert.ok(await usage.refresh());
  assert.deepEqual(usage.breakdown(), { draft: matched, clean: duplicate, workaround: duplicate });
  assert.equal(usage.state().usd, null);
});

test("Late receipts invalidate an in-flight local breakdown and stale prices never survive a failed read", async () => {
  let csv = header + row;
  const usage = deskUsage(async () => csv);
  const receive = usage.begin("workaround");
  assert.ok(await usage.refresh());
  assert.deepEqual(usage.breakdown(), { workaround: { status: "missing-id" } });
  const pending = usage.refresh();
  assert.equal(usage.breakdown(), undefined);
  receive("synthetic-id");
  assert.equal(await pending, false);
  assert.equal(usage.breakdown(), undefined);
  assert.ok(await usage.refresh());
  assert.deepEqual(usage.breakdown(), { workaround: { status: "matched", usd: 0.00023 } });
  csv = "";
  assert.equal(await usage.refresh(), false);
  assert.equal(usage.breakdown(), undefined);
});
