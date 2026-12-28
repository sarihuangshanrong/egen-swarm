import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { nativeTurn, type Runtime } from "./local-runtime.ts";
import type { ClaimQuestion } from "../src/claim-choice.ts";

const root = resolve(import.meta.dirname, "../.local");
const executable = join(root, "egen-mlx/bin/mlx_lm.generate");
const model = join(root, "weights/qwen3-0.6b");

export function clientsAvailable() {
  return process.platform === "darwin"
    && existsSync(process.env.OPENCLAW_CLI ?? "/opt/homebrew/bin/openclaw")
    && existsSync(process.env.HERMES_CLI ?? join(homedir(), ".local/bin/hermes"));
}

export function nativeAvailable() {
  return clientsAvailable() && process.arch === "arm64" && existsSync(executable)
    && existsSync(join(model, "model.safetensors"));
}

// Forward the installed client's actual system instructions and user text.
// A fresh CLI profile has no prior turns, attachments or tool definitions.
function context(messages: unknown) {
  if (!Array.isArray(messages) || !messages.length) throw new Error("Missing messages");
  const parts = messages.map(({ role, content }, i) => {
    if (i === messages.length - 1 ? role !== "user" : role !== "system" && role !== "developer") {
      throw new Error("Unexpected role");
    }
    if (typeof content === "string") return content;
    if (!Array.isArray(content) || !content.every(c => c.type === "text" && typeof c.text === "string")) {
      throw new Error("Unexpected content");
    }
    return content.map(c => c.text).join("\n");
  });
  return { user: parts.pop()!, system: parts.join("\n") };
}

async function infer(messages: unknown, signal: AbortSignal) {
  const { user, system } = context(messages);
  signal.throwIfAborted();
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "egen-mlx-"));
  try {
    const pending = promisify(execFile)("/usr/bin/sandbox-exec", ["-p", "(version 1)(allow default)(deny network*)",
      executable, "--model", model, "--temp", "0", "--chat-template-config", '{"enable_thinking":false}',
      "--max-tokens", "16", "--verbose", "false", ...(system ? ["--system-prompt", system] : []), "--prompt", user], {
      cwd: dir, timeout: 45_000, killSignal: "SIGKILL", maxBuffer: 65536,
      env: { HOME: dir, TMPDIR: dir, PATH: "/opt/homebrew/bin:/usr/bin:/bin", HF_HUB_OFFLINE: "1", PYTHONDONTWRITEBYTECODE: "1" },
    });
    function stop() { if (pending.child.exitCode === null) pending.child.kill("SIGKILL"); }
    signal.addEventListener("abort", stop, { once: true });
    const { stdout } = await pending.finally(() => signal.removeEventListener("abort", stop));
    signal.throwIfAborted();
    return stdout.trim();
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// Never load two copies of the weights into shared memory. CLI sessions
// and their deadlines remain independent, including while waiting here.
let ready = Promise.resolve();
function queuedInference(messages: unknown, signal: AbortSignal) {
  const turn = ready.then(() => infer(messages, signal));
  ready = turn.then(() => {}, () => {});
  return turn;
}

export function localChoice(runtime: Runtime, question: ClaimQuestion, signal: AbortSignal, count: () => void) {
  return nativeTurn(runtime, question, queuedInference, signal, count);
}
