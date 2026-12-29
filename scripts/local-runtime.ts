import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { clientPath, coreExtensions, hermesRoots } from "./client-installation.ts";
import { clientNode } from "./client-node.ts";
import { qualified } from "../src/space.ts";
import type { ClaimQuestion } from "../src/claim-choice.ts";

export type Runtime = "openclaw" | "hermes";
const run = promisify(execFile);
type Provider = (messages: unknown, signal: AbortSignal) => Promise<string>;

// Each CLI gets a separate loopback provider for its synthetic session.
// It has no room access and returns either a fixture or a local inference.
type Exchange = { prompt: string; answer: string };
type Profile = { dir: string; session?: string; history: Exchange[] };

export function checkHistory(messages: unknown, prompt: string, expected: Exchange[]) {
  assert.ok(Array.isArray(messages));
  // Extra session text can appear inside a legitimate user or system
  // message. Check the synthetic turn markers before filtering by role.
  const markers = (value: unknown) => JSON.stringify(value).replaceAll("\\", "")
    .match(/(?:Turn |"turn":")[a-f0-9-]{36}/g) ?? [];
  assert.deepEqual(markers(messages), markers([...expected, prompt]));
  const contains = (content: unknown, query: string) => typeof content === "string"
    ? content.includes(query) : Array.isArray(content) && content.some(part =>
      part?.type === "text" && typeof part.text === "string" && part.text.includes(query));
  const turns = messages.filter(m => m.role !== "system" && m.role !== "developer");
  assert.equal(turns.length, 2 * expected.length + 1);
  for (const [index, previous] of expected.entries()) {
    const query = turns[2 * index], response = turns[2 * index + 1];
    assert.ok(query.role === "user" && contains(query.content, previous.prompt));
    assert.equal(response.role, "assistant");
    const content = response.content;
    assert.ok(content === previous.answer || (Array.isArray(content) && content.length === 1
      && content[0].type === "text" && content[0].text === previous.answer));
  }
  const last = turns.at(-1);
  assert.ok(last.role === "user" && contains(last.content, prompt));
}

function completion(prompt: string, respond: (messages: unknown) => Promise<string>, model: string,
  key: string, count: () => void, history: Exchange[]) {
  let served = false, invalid = false;
  const server = createServer(async (req, res) => {
    try {
      if (req.headers.authorization !== "Bearer " + key) return res.writeHead(403).end();
      if (req.method === "GET" && ["/models", "/v1/models"].includes(req.url!)) {
        return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({
          object: "list", data: [{ id: model, object: "model", context_length: 64000 }],
        }));
      }
      count();
      assert.ok(!served && req.method === "POST" && req.url === "/v1/chat/completions");
      served = true;
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        assert.ok(raw.length < 131072);
      }
      const body = JSON.parse(raw);
      assert.equal(body.model, model);
      assert.equal(body.stream, true);
      assert.ok(!body.tools?.length);
      checkHistory(body.messages, prompt, history);
      const text = await respond(body.messages);
      res.writeHead(200, { "content-type": "text/event-stream" });
      const base = { id: "chatcmpl-egen", object: "chat.completion.chunk", created: Math.floor(Date.now() / 1000), model };
      for (const [delta, finish_reason] of [[{ role: "assistant", content: text }, null], [{}, "stop"]]) {
        res.write("data: " + JSON.stringify({ ...base, choices: [{ index: 0, delta, finish_reason }] }) + "\n\n");
      }
      res.end("data: [DONE]\n\n");
    } catch {
      invalid = true;
      res.writeHead(400).end();
    }
  });
  return { server, ok: () => served && !invalid };
}

// Load only built-in core surfaces. Scanning optional plugins otherwise
// attempts npm installs even in local mode on some OpenClaw versions.
function stageCore(dir: string, cli: string) {
  const src = join(dirname(cli), "dist"), dist = join(dir, "dist");
  const bundled = join(dist, "extensions");
  mkdirSync(bundled, { recursive: true });
  for (const file of readdirSync(src)) {
    if (file !== "extensions") symlinkSync(join(src, file), join(dist, file));
  }
  symlinkSync(join(dirname(cli), "node_modules"), join(dir, "node_modules"));
  for (const name of coreExtensions) {
    cpSync(join(src, "extensions", name + "-core"), join(bundled, name + "-core"), { recursive: true });
  }
  return bundled;
}

function claw(state: Profile, baseUrl: string, apiKey: string, prompt: string, model: string, node: string) {
  const { dir } = state;
  const cli = clientPath("openclaw");
  const bundled = state.session ? join(dir, "dist/extensions") : stageCore(dir, cli);
  const config = join(dir, "openclaw.json");
  writeFileSync(config, JSON.stringify({
    agents: { defaults: { workspace: dir, skipBootstrap: true, model: { primary: "egen/" + model } } },
    tools: { deny: ["*"] }, plugins: { enabled: false, slots: { memory: "none" } },
    models: { providers: { egen: { baseUrl, apiKey, api: "openai-completions",
      models: [{ id: model, name: model, contextWindow: 64000, maxTokens: 512 }] } } },
    logging: { file: join(dir, "cli.log") },
  }), { mode: 0o600 });
  const session = state.session ??= randomUUID();
  return {
    args: [node, cli, "agent", "--local", "--session-id", session, "--json", "--message", prompt],
    env: { OPENCLAW_HOME: dir, OPENCLAW_STATE_DIR: dir, OPENCLAW_CONFIG_PATH: config,
      OPENCLAW_BUNDLED_PLUGINS_DIR: bundled, OPENCLAW_DISABLE_PLUGIN_REGISTRY_MIGRATION: "1",
      OPENCLAW_NO_RESPAWN: "1", npm_config_offline: "true" },
    params: ["-D", "RUNTIME=" + dirname(node)], reads: '(deny file-write* (subpath (param "RUNTIME")))',
    answer(stdout: string) {
      const result = JSON.parse(stdout);
      assert.equal(result.meta.agentMeta.sessionId, session);
      assert.equal(result.payloads.length, 1);
      return result.payloads[0].text;
    },
  };
}

function hermes(state: Profile, baseUrl: string, apiKey: string, prompt: string, model: string) {
  const { dir } = state;
  const cli = clientPath("hermes");
  const { code, python } = hermesRoots(cli);
  return {
    args: [cli, "chat", "--provider", "custom", "--model", model, "--ignore-user-config", "--ignore-rules",
      ...(state.session ? ["--resume", state.session] : []), "--toolsets", "egen-empty", "--max-turns", "1", "-Q", "-q", prompt],
    env: { HERMES_HOME: dir, PYTHONDONTWRITEBYTECODE: "1", OPENAI_API_KEY: apiKey, CUSTOM_BASE_URL: baseUrl },
    params: ["-D", "CODE=" + code, "-D", "PY=" + python, "-D", "DOTENV=" + join(code, ".env")],
    reads: '(allow file-read* (subpath (param "CODE")) (subpath (param "PY"))) (deny file-read* (literal (param "DOTENV")))',
    answer(stdout: string, stderr: string) {
      const id = stderr.match(/^session_id: ([A-Za-z0-9_-]{1,100})$/m)?.[1];
      const text = hermesText(stdout, id, state.session);
      state.session = id;
      return text;
    },
  };
}

// Even in quiet mode Hermes 0.12 adds a session banner. Accept only
// the exact expected ID. Never extract a plausible JSON line from prose.
export function hermesText(stdout: string, id: string | undefined, prior?: string) {
  if (!id || !/^[A-Za-z0-9_-]{1,100}$/.test(id) || (prior && prior !== id)) throw new Error("Hermes session mismatch");
  const lines = stdout.trim().split(/\r?\n/);
  if (lines[0] === "Warning: Unknown toolsets: egen-empty") lines.shift();
  if (prior) {
    const banner = lines.shift()?.match(/^↻ Resumed session ([A-Za-z0-9_-]+) \(\d+ user messages?, \d+ total messages?\)$/);
    if (banner?.[1] !== prior) throw new Error("Missing or unexpected session banner");
  }
  if (lines.length !== 1) throw new Error("Ambiguous Hermes output");
  return lines[0]!;
}

export type Invitation = "opening" | "verified" | "specific";

export function volunteerPrompt(input: ClaimQuestion, includeTurn = true, draft: Invitation = "verified") {
  const check = { clean: "test a fresh installation without cached files", workaround: "check offline use after online setup",
    draft: "draft the release note" }[input.scope];
  if (!check || !Number.isSafeInteger(input.generation)) throw new Error("Invalid public task");
  if (input.scope === "draft" && draft === "verified") {
    return "Run/42 failed offline with an empty cache. Run/43 succeeded offline after online setup. "
      + "Would you volunteer to submit this exact sentence for review with both references? " + qualified
      + " Draft generation " + input.generation + "." + (includeTurn ? " Turn " + input.turn + "." : "")
      + " No publication. Answer only offer or wait. No tools.";
  }
  return "The team is checking an offline claim for a release note. "
    + "An open task is to " + check + " (generation " + input.generation + ")."
    + (includeTurn ? " Turn " + input.turn + "." : "")
    + (draft === "specific" && input.scope !== "draft"
      ? " Your offer would request one offline launch test. The host runs the browser only after separate approval. You need no local tools."
      : "")
    + " Would you volunteer for this task? There is no assignment. Answer only offer or wait. No tools.";
}

async function runTurn(state: Profile, runtime: Runtime, input: ClaimQuestion, choice: "offer" | "wait" | Provider,
  signal: AbortSignal, count: () => void, liveModel = "Qwen3-0.6B", draft?: Invitation) {
  if (process.platform !== "darwin") throw new Error("The paired CLI sandbox requires macOS");
  signal.throwIfAborted();
  assert.match(input.turn, /^[a-f0-9-]{36}$/);
  assert.ok(["draft", "clean", "workaround"].includes(input.scope) && Number.isSafeInteger(input.generation));
  const live = typeof choice === "function";
  const model = live ? liveModel : "egen-fixture";
  const prompt = live ? volunteerPrompt(input, true, draft)
    : "Release note about offline use. Choose offer or wait for " + input.scope
    + " generation " + input.generation + ". Return choice and turn as JSON. Turn " + input.turn;
  const reply = await exchange(state, runtime, prompt, model, live ? choice : JSON.stringify({ choice, turn: input.turn }), signal, count);
  if (live) return { choice: nativeChoice(reply), turn: input.turn };
  state.history.push({ prompt, answer: reply });
  return JSON.parse(reply) as unknown;
}

// The authoring experiment has no room authority. The external provider
// receives only the synthetic question, never CLI context or system messages.
export async function writingTurn(runtime: Runtime, prompt: string, signal: AbortSignal,
  answer: (question: string, signal: AbortSignal) => Promise<string>) {
  if (process.platform !== "darwin") throw new Error("The paired CLI sandbox requires macOS");
  signal.throwIfAborted();
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "egen-writing-"));
  try {
    return await exchange({ dir, history: [] }, runtime, prompt, "GLM-5.3-Flash",
      (_, active) => answer(prompt, active), signal, () => {});
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); }
}

async function exchange(state: Profile, runtime: Runtime, prompt: string, model: string, choice: string | Provider,
  signal: AbortSignal, count: () => void): Promise<string> {
  const live = typeof choice === "function";
  const key = randomUUID();
  let text: string | undefined;
  let inference: Promise<string> | undefined;
  const controller = new AbortController();
  const { server, ok } = completion(prompt, async messages => {
    if (live) {
      inference = choice(messages, AbortSignal.any([controller.signal, signal]));
      text = await inference;
    } else text = choice;
    return text;
  }, model, key, count, state.history);
  const base = realpathSync(tmpdir()), home = realpathSync(homedir());
  const { dir } = state;
  let node: ReturnType<typeof clientNode> | undefined;
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = "http://127.0.0.1:" + address.port + "/v1";
    if (runtime === "openclaw") node = clientNode(dir, process.execPath, [home, base]);
    const spec = node ? claw(state, url, key, prompt, model, node.path) : hermes(state, url, key, prompt, model);
    const profile = `(version 1)
      (allow default)
      (deny network*)
      (allow network-outbound (remote ip "localhost:${address.port}"))
      (deny file-write*)
      (allow file-write* (subpath (param "TEMP")) (literal "/dev/null"))
      (deny file-read* (subpath (param "HOME")) (subpath (param "BASE")))
      (allow file-read-metadata (literal (param "BASE")))
      (allow file-read* (subpath (param "TEMP")))
      ${spec.reads}`;
    // The built-in signal path may reject before a CLI which handles
    // SIGTERM exits. Wait for execFile to drain and close before cleanup.
    signal.throwIfAborted();
    const pending = run("/usr/bin/sandbox-exec", ["-D", "HOME=" + home,
      "-D", "BASE=" + base, "-D", "TEMP=" + dir, ...spec.params, "-p", profile, ...spec.args], {
      cwd: dir, timeout: live ? 55_000 : 18_000, killSignal: "SIGKILL", maxBuffer: 262144,
      env: { HOME: dir, TMPDIR: dir, PATH: "/opt/homebrew/bin:/usr/bin:/bin",
        NO_COLOR: "1", LANG: "en_US.UTF-8", ...spec.env },
    });
    function stop() {
      const child = pending.child;
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    }
    signal.addEventListener("abort", stop, { once: true });
    const { stdout, stderr } = await pending.finally(() => signal.removeEventListener("abort", stop));
    signal.throwIfAborted();
    assert.ok(ok());
    const result = spec.answer(stdout, stderr);
    assert.ok(text);
    assert.equal(result, text);
    return text;
  } finally {
    controller.abort();
    await inference?.catch(() => {});
    server.close();
    server.closeAllConnections();
    node?.close();
  }
}

export function nativeChoice(text: string) {
  const answer = text.trim().toLowerCase().replace(/\.$/, "");
  if (answer !== "offer" && answer !== "wait") throw new Error("Invalid model answer");
  return answer;
}

// Native turns always require a provider. They have no fixture fallback.
export async function nativeTurn(runtime: Runtime, input: ClaimQuestion, infer: Provider, signal: AbortSignal,
  count: () => void, model?: string, draft?: Invitation) {
  if (typeof infer !== "function") throw new Error("A live local provider is required");
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "egen-live-"));
  try { return await runTurn({ dir, history: [] }, runtime, input, infer, signal, count, model, draft); }
  finally { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); }
}

// One disposable profile per signed synthetic member and release. Failed
// exchanges invalidate the profile rather than admitting partial history.
export function scriptedSession(runtime: Runtime) {
  const state: Profile = { dir: mkdtempSync(join(realpathSync(tmpdir()), "egen-cli-")), history: [] };
  let busy = false, closed = false;
  function close() {
    if (busy) throw new Error("Runtime turn still active");
    closed = true;
    rmSync(state.dir, { recursive: true, force: true, maxRetries: 3 });
  }
  return {
    close,
    async turn(input: ClaimQuestion, choice: "offer" | "wait", signal: AbortSignal, count: () => void) {
      if (busy || closed) throw new Error("Unavailable runtime session");
      busy = true;
      try { return await runTurn(state, runtime, input, choice, signal, count); }
      catch { closed = true; throw new Error("Runtime exchange failed for " + runtime); }
      finally { busy = false; }
    },
  };
}

export async function scriptedTurn(runtime: Runtime, input: ClaimQuestion, choice: "offer" | "wait",
  signal: AbortSignal, count: () => void) {
  const session = scriptedSession(runtime);
  try { return await session.turn(input, choice, signal, count); }
  finally { session.close(); }
}

// A connection signal has a unique identity even if two clients share
// a display name, runtime, member version and release.
export function scriptedProfiles() {
  const sessions = new Map<AbortSignal, { runtime: Runtime; session: ReturnType<typeof scriptedSession> }>();
  return {
    forConnection(connection: AbortSignal, runtime: Runtime) {
      connection.throwIfAborted();
      const existing = sessions.get(connection);
      if (existing) {
        assert.equal(existing.runtime, runtime);
        return { session: existing.session, resumed: true };
      }
      const session = scriptedSession(runtime);
      sessions.set(connection, { runtime, session });
      return { session, resumed: false };
    },
    close() {
      for (const { session } of sessions.values()) session.close();
      sessions.clear();
    },
  };
}
