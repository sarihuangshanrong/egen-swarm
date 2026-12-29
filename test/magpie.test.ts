import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer, type RequestListener } from "node:http";
import { once } from "node:events";
import { resolve } from "node:path";
import test, { type TestContext } from "node:test";
import { promisify } from "node:util";
import { magpieEngine, MagpieError } from "../src/magpie.ts";

const model = "zhipu/glm-5.3-flash";

async function gateway(t: TestContext, handler: RequestListener) {
  const server = createServer(handler).listen(0, "127.0.0.1");
  t.after(() => { server.close(); server.closeAllConnections(); });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return "http://127.0.0.1:" + address.port + "/v1";
}

function demo(baseUrl: string, scenario = "single", key = "") {
  return promisify(execFile)(process.execPath, [resolve(import.meta.dirname, "../src/demo.ts"),
    scenario, "--magpie", "--json"], {
    env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, NODE_NO_WARNINGS: "1",
      MAGPIE_BASE_URL: baseUrl, MAGPIE_API_KEY: key },
    timeout: 10_000,
  });
}

test("Pi streams through Magpie with only the approved observation", async t => {
  const requests: string[] = [];
  const urls: string[] = [];
  const headers: (string | undefined)[] = [];
  const url = await gateway(t, async (req, res) => {
    urls.push(req.url!);
    headers.push(req.headers.authorization);
    if (req.url === "/v1/models") {
      res.end(JSON.stringify({ data: [{ id: "zhipu/glm-5.4" }, { id: model }] }));
      return;
    }
    let body = "";
    for await (const chunk of req) body += chunk;
    requests.push(body);
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    const delta = { role: "assistant", reasoning_content: "fixture-only private block" };
    res.write("data: " + JSON.stringify({ model, choices: [{ index: 0, delta, finish_reason: null }] }) + "\n\n");
    for (const content of ["wa", "ke", ""]) {
      const delta = { role: "assistant", content };
      const choices = [{ index: 0, delta, finish_reason: content ? null : "stop" }];
      res.write("data: " + JSON.stringify({ id: "stub", model, choices }) + "\n\n");
    }
    res.end("data: [DONE]\n\n");
  });
  const { stdout } = await demo(url);
  assert.doesNotMatch(stdout, /fixture-only/);
  const report = JSON.parse(stdout);
  assert.equal(report.mode, "magpie");
  assert.equal(report.status, "accepted");
  assert.equal(report.accepted, 2);
  assert.equal(report.piCalls, 2);
  assert.equal(report.executions, 2);
  assert.deepEqual(urls, ["/v1/models", "/v1/chat/completions", "/v1/chat/completions"]);
  assert.ok(headers.every(value => value === undefined));
  for (const request of requests) {
    const body = JSON.parse(request);
    assert.equal(body.model, model);
    assert.equal(body.stream, true);
    assert.equal(body.max_tokens, 128);
    assert.equal(body.thinking.type, "disabled");
    assert.equal(body.tools, undefined);
    assert.equal(body.messages.length, 2);
    assert.equal(body.messages[0].role, "system");
    assert.equal(body.messages[1].role, "user");
    assert.equal(body.messages[1].content.length, 1);
    assert.deepEqual(JSON.parse(body.messages[1].content[0].text), {
      observation: "Claim: works offline. Evidence: a successful launch with cached dependencies.",
      memories: [],
    });
  }
});

test("A truncated answer or private reasoning alone cannot trigger an intervention", async t => {
  let calls = 0;
  const url = await gateway(t, (req, res) => {
    if (req.url === "/v1/models") {
      res.end(JSON.stringify({ data: [{ id: model }] }));
      return;
    }
    const truncated = ++calls % 2 === 1;
    const delta = truncated ? { content: "wake" } : { reasoning_content: "wake" };
    const choices = [{ index: 0, delta, finish_reason: truncated ? "length" : "stop" }];
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.end("data: " + JSON.stringify({ model, choices }) + "\n\ndata: [DONE]\n\n");
  });
  await assert.rejects(demo(url, "open"), (error: { stdout: string; code: number }) => {
    assert.equal(error.code, 1);
    const report = JSON.parse(error.stdout);
    assert.equal(report.status, "open");
    assert.equal(report.executions, 0);
    return true;
  });
  assert.equal(calls, 4);
});

test("An unlisted model cannot fall back to another route, and a local-only owner stops live mode", async t => {
  const urls: string[] = [];
  const url = await gateway(t, (req, res) => {
    urls.push(req.url!);
    res.end(JSON.stringify({ data: [{ id: "zhipu/glm-5.4" }] }));
  });
  await assert.rejects(demo(url), { code: 1, stdout: "", stderr: /Enable glm-5.3-flash/ });
  await assert.rejects(demo(url, "cancelled"), { code: 1, stdout: "", stderr: /local inference only/ });
  assert.deepEqual(urls, ["/v1/models"]);
});

test("A rejected provider call cannot trigger a check or leak a gateway error", async t => {
  const auth: (string | undefined)[] = [];
  const url = await gateway(t, (req, res) => {
    auth.push(req.headers.authorization);
    if (req.url === "/v1/models") res.end(JSON.stringify({ data: [{ id: model }] }));
    else res.writeHead(403).end("private gateway response");
  });
  await assert.rejects(demo(url, "open", "fixture-only"), (error: { stdout: string; stderr: string; code: number }) => {
    assert.equal(error.code, 1);
    assert.doesNotMatch(error.stderr + error.stdout, /fixture-only|private gateway response/);
    const report = JSON.parse(error.stdout);
    assert.equal(report.piCalls, 4);
    assert.equal(report.executions, 0);
    assert.equal(report.status, "open");
    assert.equal(report.accepted, null);
    return true;
  });
  assert.deepEqual(auth, Array(5).fill("Bearer fixture-only"));
});

test("Magpie rejects external addresses, embedded secrets and redirects", async t => {
  for (const invalid of ["http://example.org/v1", "http://127.0.0.1:8/v1?key=secret",
    "http://secret@localhost/v1", "http://localhost/v1/extra", "bad"]) {
    await assert.rejects(magpieEngine(invalid, ""), /loopback/);
  }
  let count = 0;
  const url = await gateway(t, (_req, res) => {
    count++;
    res.writeHead(307, { location: "/v1/elsewhere" }).end();
  });
  await assert.rejects(magpieEngine(url, ""), MagpieError);
  assert.equal(count, 1);
});

test("ZCode volunteering sends only the public question and accepts one complete answer", async t => {
  const { zcodeCompletion, zcodeModel } = await import("../src/magpie.ts");
  const { volunteerPrompt } = await import("../scripts/local-runtime.ts");
  const { claimChoice } = await import("../src/claim-choice.ts");
  const { input } = claimChoice({ type: "claim", scope: "clean", generation: 2 }, 60_000);
  const prompt = volunteerPrompt(input, false);
  const calls: string[] = [];
  const url = await gateway(t, async (req, res) => {
    if (req.url === "/v1/models") return void res.end(JSON.stringify({ data: [{ id: model }, { id: zcodeModel }] }));
    let raw = "";
    for await (const chunk of req) raw += chunk;
    calls.push(raw);
    const message = { content: " wait ", reasoning_content: "private" };
    res.end(JSON.stringify({ model: "GLM-5.3-Flash", choices: [{ finish_reason: "stop", message }] }));
  });
  assert.equal(await zcodeCompletion(prompt, new AbortController().signal, url, "test-key"), "wait");
  assert.equal(calls.length, 1);
  assert.ok(!calls[0]!.includes(input.turn));
  assert.doesNotMatch(calls[0]!, /test-key|private|OPENCLAW|Hermes/i);
  const body = JSON.parse(calls[0]!);
  assert.equal(body.model, "zcode/GLM-5.3-Flash");
  assert.equal(body.max_tokens, 2048);
  assert.equal(body.reasoning_effort, "low");
  assert.equal(await zcodeCompletion(prompt, new AbortController().signal, url, "test-key", undefined, "none"), "wait");
  assert.deepEqual(JSON.parse(calls[1]!), { ...body, reasoning_effort: "none" });
  assert.deepEqual(body.messages, [{ role: "user", content: prompt }]);
  assert.match(prompt, /fresh installation/);
});

test("ZCode refuses missing routes, substitutions, truncation and tool calls without fallback", async t => {
  const { zcodeCompletion, zcodeModel } = await import("../src/magpie.ts");
  let listed = false, posts = 0;
  const url = await gateway(t, (req, res) => {
    if (req.url === "/v1/models") return void res.end(JSON.stringify({ data: [{ id: listed ? zcodeModel : model }] }));
    posts++;
    const message = { content: "offer", ...(posts === 3 ? { tool_calls: [{}] } : {}) };
    res.end(JSON.stringify({ model: posts === 1 ? model : zcodeModel,
      choices: [{ finish_reason: posts === 2 ? "length" : "stop", message }] }));
  });
  const run = () => zcodeCompletion("public", new AbortController().signal, url, "");
  await assert.rejects(run(), MagpieError);
  assert.equal(posts, 0);
  listed = true;
  for (let i = 0; i < 3; i++) await assert.rejects(run(), MagpieError);
  assert.equal(posts, 3);
  await assert.rejects(zcodeCompletion("public", new AbortController().signal, "https://example.org/v1"), MagpieError);
});

test("ZCode must be explicit, with no fallback to Zhipu or the unprefixed model", async t => {
  const ids = ["zcode/GLM-5.3-Flash"];
  const url = await gateway(t, (req, res) => {
    assert.equal(req.url, "/v1/models");
    res.end(JSON.stringify({ data: ids.map(id => ({ id })) }));
  });
  await assert.rejects(magpieEngine(url, ""), /Zhipu/);
  ids.push(model, "glm-5.3-flash");
  assert.equal((await magpieEngine(url, "")).model.id, model);
  assert.equal((await magpieEngine(url, "", "zcode")).model.id, ids[0]);
  ids.shift();
  await assert.rejects(magpieEngine(url, "", "zcode"), /ZCode/);
});

test("Measurement preview reads only the local catalog and never starts a paid comparison", async t => {
  const requests: string[] = [];
  const url = await gateway(t, (req, res) => {
    requests.push(req.method + " " + req.url);
    res.end(JSON.stringify({ data: [{ id: "zcode/GLM-5.3-Flash" }] }));
  });
  const preview = (options: string[], price = "") => promisify(execFile)(process.execPath,
    [resolve(import.meta.dirname, "../scripts/measure.ts"), ...options], {
      env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, NODE_NO_WARNINGS: "1",
        MAGPIE_BASE_URL: url, EGEN_IGNORE_DOTENV: "1", JEV_API_KEY: "fixture-only", JEV_USD_PER_REQUEST: price },
      timeout: 10_000,
    });
  const args = ["--paired", "--zcode", "--plan"];
  const { stdout, stderr } = await preview(args, "0.003");
  assert.equal(stderr, "");
  assert.deepEqual(JSON.parse(stdout), { experiment: "paired", provider: "zcode", model: "zcode/GLM-5.3-Flash",
    listed: true, maximumRequests: { pi: 48, jev: 24 }, jev: { keyConfigured: true, positiveRateConfigured: true },
    inference: "none", upstreamAccess: "untested", pricing: "unverified" });
  await assert.rejects(preview(args), { code: 1, stdout: /"positiveRateConfigured":false/ });
  const tokenPlan = JSON.parse((await preview([...args, "--jev-pricing=typesafe"])).stdout);
  assert.equal(tokenPlan.jev.jevPricing, "typesafe-global-2026-12-28");
  assert.equal(tokenPlan.jev.positiveRateConfigured, true);
  assert.equal(tokenPlan.inference, "none");
  assert.equal(tokenPlan.pricing, "unverified");
  await assert.rejects(preview(["--baseline", "--plan"]), { code: 1, stdout: /"listed":false/ });
  await assert.rejects(preview(["--mixed", "--zcode"]), { code: 1, stderr: /requires JEV_USD_PER_REQUEST/ });
  for (const invalid of [["--mixed-rules", "--zcode"], [...args, "--plan"], ["--paired", "--z-code"]]) {
    await assert.rejects(preview(invalid), { code: 1, stderr: /Choose/ });
  }
  assert.deepEqual(requests, Array(4).fill("GET /v1/models"));
});
