import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import type { ClaimQuestion } from "../src/claim-choice.ts";

export type Runtime = "openclaw" | "hermes";
const run = promisify(execFile);
const model = "egen-fixture";

// Each CLI gets one synthetic provider on a different loopback port. The
// provider has no upstream, room access, API keys, transcripts or tools.
function completion(prompt: string, text: string, key: string, count: () => void) {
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
      const last = body.messages.at(-1);
      assert.ok(last.role === "user" && JSON.stringify(last.content).includes(prompt));
      served = true;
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
function claw(dir: string, baseUrl: string, apiKey: string, prompt: string) {
  const cli = realpathSync(process.env.OPENCLAW_CLI ?? "/opt/homebrew/bin/openclaw");
  const src = join(dirname(cli), "dist"), dist = join(dir, "dist");
  const bundled = join(dist, "extensions");
  mkdirSync(bundled, { recursive: true });
  for (const file of readdirSync(src)) {
    if (file !== "extensions") symlinkSync(join(src, file), join(dist, file));
  }
  symlinkSync(join(dirname(cli), "node_modules"), join(dir, "node_modules"));
  for (const name of ["speech", "memory", "image-generation", "media-understanding", "video-generation"]) {
    cpSync(join(src, "extensions", name + "-core"), join(bundled, name + "-core"), { recursive: true });
  }
  const config = join(dir, "openclaw.json");
  writeFileSync(config, JSON.stringify({
    agents: { defaults: { workspace: dir, skipBootstrap: true, model: { primary: "egen/" + model } } },
    tools: { deny: ["*"] }, plugins: { enabled: false, slots: { memory: "none" } },
    models: { providers: { egen: { baseUrl, apiKey, api: "openai-completions",
      models: [{ id: model, name: model, contextWindow: 64000, maxTokens: 512 }] } } },
    logging: { file: join(dir, "cli.log") },
  }), { mode: 0o600 });
  const session = randomUUID();
  return {
    args: [process.execPath, cli, "agent", "--local", "--session-id", session, "--json", "--message", prompt],
    env: { OPENCLAW_HOME: dir, OPENCLAW_STATE_DIR: dir, OPENCLAW_CONFIG_PATH: config,
      OPENCLAW_BUNDLED_PLUGINS_DIR: bundled, OPENCLAW_DISABLE_PLUGIN_REGISTRY_MIGRATION: "1",
      OPENCLAW_NO_RESPAWN: "1", npm_config_offline: "true" },
    params: [] as string[], reads: "",
    answer(stdout: string) {
      const result = JSON.parse(stdout);
      assert.equal(result.meta.agentMeta.sessionId, session);
      assert.equal(result.payloads.length, 1);
      return result.payloads[0].text;
    },
  };
}

function hermes(dir: string, baseUrl: string, apiKey: string, prompt: string) {
  const cli = realpathSync(process.env.HERMES_CLI ?? join(homedir(), ".local/bin/hermes"));
  const code = dirname(dirname(dirname(cli)));
  const python = dirname(dirname(realpathSync(join(dirname(cli), "python3"))));
  // The development checkout and the Python installation may live under
  // HOME. Never allow an inferred prefix as broad as the user's home.
  assert.equal(dirname(cli), join(code, "venv/bin"));
  assert.ok(code.endsWith("/hermes-agent") && code !== homedir() && python !== homedir() && python !== "/");
  return {
    args: [cli, "chat", "--provider", "custom", "--model", model, "--ignore-user-config", "--ignore-rules",
      "--toolsets", "egen-empty", "--max-turns", "1", "-Q", "-q", prompt],
    env: { HERMES_HOME: dir, PYTHONDONTWRITEBYTECODE: "1", OPENAI_API_KEY: apiKey, CUSTOM_BASE_URL: baseUrl },
    params: ["-D", "CODE=" + code, "-D", "PY=" + python, "-D", "DOTENV=" + join(code, ".env")],
    reads: '(allow file-read* (subpath (param "CODE")) (subpath (param "PY"))) (deny file-read* (literal (param "DOTENV")))',
    answer(stdout: string) {
      // Hermes 0.12 prints an unknown-toolset warning even in quiet mode.
      return stdout.replace(/^Warning: Unknown toolsets: egen-empty\r?\n/, "").trim();
    },
  };
}

export async function scriptedTurn(runtime: Runtime, input: ClaimQuestion, choice: "offer" | "wait",
  signal: AbortSignal, count: () => void) {
  if (process.platform !== "darwin") throw new Error("The paired CLI sandbox requires macOS");
  signal.throwIfAborted();
  assert.match(input.turn, /^[a-f0-9-]{36}$/);
  assert.ok(["draft", "clean", "workaround"].includes(input.scope) && Number.isSafeInteger(input.generation));
  const prompt = "Release note about offline use. Choose offer or wait for " + input.scope
    + " generation " + input.generation + ". Return choice and turn as JSON. Turn " + input.turn;
  const key = randomUUID();
  const text = JSON.stringify({ choice, turn: input.turn });
  const { server, ok } = completion(prompt, text, key, count);
  const base = realpathSync(tmpdir());
  const dir = mkdtempSync(join(base, "egen-cli-"));
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = "http://127.0.0.1:" + address.port + "/v1";
    const spec = (runtime === "openclaw" ? claw : hermes)(dir, url, key, prompt);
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
    const { stdout } = await run("/usr/bin/sandbox-exec", ["-D", "HOME=" + realpathSync(homedir()),
      "-D", "BASE=" + base, "-D", "TEMP=" + dir, ...spec.params, "-p", profile, ...spec.args], {
      cwd: dir, timeout: 18_000, signal, killSignal: "SIGKILL", maxBuffer: 262144,
      env: { HOME: dir, TMPDIR: dir, PATH: "/opt/homebrew/bin:/usr/bin:/bin",
        NO_COLOR: "1", LANG: "en_US.UTF-8", ...spec.env },
    });
    assert.ok(ok());
    const result = spec.answer(stdout);
    assert.equal(result, text);
    return JSON.parse(result) as unknown;
  } finally {
    server.close();
    server.closeAllConnections();
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
