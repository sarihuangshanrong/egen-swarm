import { execFile } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { isDeepStrictEqual, promisify } from "node:util";
import { findNodeAtLocation, getNodeValue, parseTree, type ParseError } from "jsonc-parser";
import { parse as toml } from "smol-toml";
import { isMap, parseDocument } from "yaml";

type Client = "codex" | "hermes" | "openclaw";
type Mode = "read" | "volunteer";
type Bridge = { command: string; entry: string; strip: boolean; port: string };
export type InstallOptions = { home: string; confirm: (text: string) => Promise<boolean> };

const targets = {
  codex: [".codex/config.toml", "Codex", "/opt/homebrew/bin/codex"],
  hermes: [".hermes/config.yaml", "Hermes", ".local/bin/hermes"],
  openclaw: [".openclaw/openclaw.json", "OpenClaw", "/opt/homebrew/bin/openclaw"],
} as const;
const clients = Object.keys(targets) as Client[];
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export function desktopOptions(): InstallOptions | undefined {
  if (process.platform !== "darwin") return;
  return {
    home: homedir(),
    async confirm(message) {
      // Literal script. The user-controlled label is a separate argument.
      const script = 'on run argv\nset answer to display dialog (item 1 of argv) with title "Egen Swarm" buttons {"Cancel", "OK"} default button "Cancel" cancel button "Cancel" giving up after 60\nreturn button returned of answer\nend run';
      try {
        const result = await promisify(execFile)("/usr/bin/osascript", ["-e", script, "--", message],
          { timeout: 65_000, env: { PATH: "/usr/bin:/bin" } });
        return result.stdout.trim() === "OK";
      } catch { return false; }
    },
  };
}

type Entry = { command: string; args: string[]; env: { EGEN_FIRST_PAIR: string } };
type Tree = Record<string, unknown>;
function object(input: unknown): Tree {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Unsupported map");
  return input as Tree;
}

function parse(client: Client, text: string) {
  if (client === "codex") return object(toml(text));
  if (client === "hermes") {
    const doc = parseDocument(text);
    if (doc.errors.length || doc.warnings.length) throw new Error("Invalid YAML");
    return object(doc.toJS({ maxAliasCount: 0 }) ?? {});
  }
  const errors: ParseError[] = [];
  const tree = parseTree(text, errors, { allowTrailingComma: true });
  if (!tree || errors.length) throw new Error("Unsupported JSON");
  return object(getNodeValue(tree));
}

function servers(client: Client, root: Tree) {
  const parent = client === "openclaw" ? object(root.mcp ?? {}) : root;
  return object(parent[client === "openclaw" ? "servers" : "mcp_servers"] ?? {});
}

// Insert a single block without serializing other settings. Verify that
// removing the new key from the parsed result recovers the original tree.
function insertion(client: Client, raw: string, id: string, entry: Entry) {
  const text = raw || (client === "openclaw" ? "{}" : "");
  const before = parse(client, text);
  if (Object.hasOwn(servers(client, before), id)) return;
  const literal = JSON.stringify;
  const line = text.includes("\r\n") ? "\r\n" : "\n";
  let offset = text.length, block: string;
  if (client === "codex") {
    block = ["", "[mcp_servers." + id + "]", "command = " + literal(entry.command),
      "args = " + literal(entry.args), "env = { EGEN_FIRST_PAIR = " + literal(entry.env.EGEN_FIRST_PAIR) + " }", ""].join(line);
  } else if (client === "hermes") {
    const map = parseDocument(text).get("mcp_servers", true);
    if (map === undefined && !Object.hasOwn(before, "mcp_servers")) {
      block = line + "mcp_servers:" + line + "  " + id + ": " + literal(entry) + line;
    } else {
      if (!isMap(map) || !map.range) throw new Error("Unsupported YAML mapping");
      offset = map.range[0];
      if (map.flow) {
        offset++;
        block = id + ": " + literal(entry) + (map.items.length ? ", " : "");
      } else {
        const indent = text.slice(text.lastIndexOf("\n", offset) + 1, offset);
        if (!/^ +$/.test(indent)) throw new Error("Unsupported indentation");
        block = id + ": " + literal(entry) + line + indent;
      }
    }
  } else {
    const tree = parseTree(text, [], { allowTrailingComma: true })!;
    const path = !Object.hasOwn(before, "mcp") ? [] : Object.hasOwn(object(before.mcp), "servers")
      ? ["mcp", "servers"] : ["mcp"];
    const map = findNodeAtLocation(tree, path);
    if (map?.type !== "object") throw new Error("Unsupported JSON object");
    const leaf = { [id]: entry };
    const item = path.length === 2 ? leaf : path.length ? { servers: leaf } : { mcp: { servers: leaf } };
    offset = map.offset + 1;
    block = line + "  ".repeat(path.length + 1) + literal(item).slice(1, -1) + (map.children?.length ? "," : "") + line;
  }
  const next = text.slice(0, offset) + block + text.slice(offset);
  const after = parse(client, next);
  const table = servers(client, after);
  if (literal(table[id]) !== literal(entry)) throw new Error("Entry mismatch");
  delete table[id];
  if (client === "openclaw") {
    if (!Object.hasOwn(before, "mcp")) delete after.mcp;
    else if (!Object.hasOwn(object(before.mcp), "servers")) delete object(after.mcp).servers;
  } else if (!Object.hasOwn(before, "mcp_servers")) delete after.mcp_servers;
  if (!isDeepStrictEqual(before, after)) throw new Error("Other settings changed");
  return { next, offset, size: block.length };
}

function snapshot(path: string) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return { text: "", present: false, mode: 0o600 };
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 2_000_000 || stat.uid !== process.getuid?.()) {
    throw new Error("Unsupported file");
  }
  const bytes = readFileSync(path);
  const text = bytes.toString("utf8");
  if (!Buffer.from(text).equals(bytes)) throw new Error("Invalid encoding");
  return { text, present: true, mode: stat.mode & 0o777 };
}

function replace(path: string, before: ReturnType<typeof snapshot>, next?: string) {
  const dir = dirname(path);
  if (realpathSync(dir) !== dir) throw new Error("Unsafe directory");
  const temp = join(dir, ".egen-" + randomUUID());
  if (next !== undefined) writeFileSync(temp, next, { flag: "wx", mode: 0o600 });
  try {
    if (!isDeepStrictEqual(snapshot(path), before)) throw new Error("Concurrent edit");
    if (next === undefined) unlinkSync(path);
    else {
      chmodSync(temp, before.mode & 0o600);
      renameSync(temp, path);
    }
  } finally {
    if (existsSync(temp)) unlinkSync(temp);
  }
}

type Change = { id: string; client: Client; name: string; mode: Mode; until: number; hash: string;
  before: string; after: string; offset: number; size: number; present: boolean; peer?: string };

export function deskInstaller(options: InstallOptions, bridge: Bridge, disconnect: (id: string) => void) {
  const home = realpathSync(options.home);
  const changes: Change[] = [];
  let busy = false;
  const available = clients.filter(client => {
    const [file, , binary] = targets[client];
    return existsSync(join(home, file)) || existsSync(resolve(home, binary)) || existsSync(join(home, ".local/bin", client));
  });
  return {
    status() {
      return { available, changes: changes.map(({ client, id, name, mode, until, peer }) =>
        ({ client, id, name, mode, waiting: !peer && Date.now() < until })) };
    },
    consume(name: string, secret: unknown, peer: string) {
      if (typeof secret !== "string" || secret.length !== 64) return;
      const item = changes.find(c => c.name === name && !c.peer && c.until > Date.now() && c.hash === digest(secret));
      if (!item) return;
      item.peer = peer;
      return item.mode;
    },
    async apply(request: { action: string; client?: Client; name?: string; mode?: Mode; id?: string; zh?: boolean }) {
      if (busy) return "busy";
      const { action, zh } = request;
      const undo = action === "undo";
      const change = undo ? changes.find(item => item.id === request.id) : undefined;
      const { client, name, mode } = change ?? request;
      if ((undo && !change) || (!undo && action !== "install") || !client || !available.includes(client)
        || !mode || !["read", "volunteer"].includes(mode) || typeof name !== "string"
        || !/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,29}$/u.test(name)
        || ["ada", "sandbox", "journal", "timer"].includes(name.normalize("NFKC").toLowerCase())) return "unsupported";
      const [file, label] = targets[client];
      const path = join(home, file);
      busy = true;
      try {
        const permission = mode === "read" ? (zh ? "只读" : "Read only") : (zh ? "可认领" : "Volunteer");
        const prompt = zh ? (undo ? "撤销安装并断开首次自动连接" : "安装本机 MCP 服务，五分钟内首次连接将自动授权 · " + permission)
          : (undo ? "Undo installation and disconnect the first automatic session" : "Install local MCP server and approve the first connection within five minutes · " + permission);
        if (!await options.confirm([prompt, label + " · " + name, path, bridge.entry].join("\n"))) return "cancelled";
        const dir = dirname(path);
        if (!lstatSync(dir, { throwIfNoEntry: false })) mkdirSync(dir, { mode: 0o700 });
        if (realpathSync(dir) !== dir) return "unsafe";
        const current = snapshot(path);
        if (change) {
          if (!current.present || digest(current.text) !== change.after) return "changed";
          const original = current.text.slice(0, change.offset) + current.text.slice(change.offset + change.size);
          const restored = change.before === digest("") ? "" : original;
          if (digest(restored) !== change.before) return "changed";
          replace(path, current, change.present ? restored : undefined);
          changes.splice(changes.indexOf(change), 1);
          if (change.peer) disconnect(change.peer);
          return "removed";
        }
        const secret = randomBytes(32).toString("hex");
        const id = "egen-" + (/^[a-z0-9_-]+$/i.test(name) ? name.toLowerCase()
          : Array.from(name, c => c.codePointAt(0)!.toString(36)).join("-"));
        const edit = insertion(client, current.text, id, { command: bridge.command,
          args: [...(bridge.strip ? ["--experimental-strip-types"] : []), bridge.entry, name, bridge.port],
          env: { EGEN_FIRST_PAIR: secret } });
        if (!edit) return "exists";
        replace(path, current, edit.next);
        changes.push({ id: randomUUID(), client, name, mode, hash: digest(secret), until: Date.now() + 300_000,
          offset: edit.offset, size: edit.size, present: current.present, before: digest(current.text), after: digest(edit.next) });
        return "installed";
      } catch { return "unsafe"; }
      finally { busy = false; }
    },
  };
}
