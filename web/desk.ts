import type { View } from "../src/space.ts";

type State = {
  configured: boolean;
  view: View;
  bridge: { strip: boolean; command: string; entry: string; port: string };
  peers: { name: string; id: string; code?: string; demo: boolean; status: "pending" | "connecting" | "read" | "volunteer" }[];
};
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const button = (id: string) => el<HTMLButtonElement>(id);
const name = el<HTMLInputElement>("name");
const client = el<HTMLSelectElement>("client");
if (location.hash === "#zh" || location.hash === "#en") {
  localStorage.setItem("language", location.hash.slice(1));
  history.replaceState(null, "", "/");
}
const zh = (localStorage.getItem("language") ?? navigator.language).startsWith("zh");
const tr = (en: string, cn: string) => zh ? cn : en;
if (zh) {
  document.documentElement.lang = "zh-CN";
  document.title = "智能体接入 · Egen Swarm";
  for (const tag of document.querySelectorAll<HTMLElement>("[data-zh]")) tag.textContent = tag.dataset.zh!;
  button("language").textContent = "EN";
}
button("language").onclick = () => {
  localStorage.setItem("language", zh ? "en" : "zh");
  location.reload();
};
function node<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, cls = "") {
  const item = document.createElement(tag);
  item.className = cls;
  item.textContent = text;
  return item;
}

let bridge: State["bridge"] | undefined;
let fields = false;
function config() {
  const valid = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,29}$/u.test(name.value)
    && !["ada", "sandbox", "journal", "timer"].includes(name.value.normalize("NFKC").toLowerCase());
  el("invalid").hidden = valid;
  button("copy").disabled = !valid || !bridge;
  if (!valid || !bridge) {
    el("code").textContent = valid ? "…" : tr("Choose another name.", "请换一个昵称。");
    return;
  }
  const { command, entry, port } = bridge;
  const args = [...(bridge.strip ? ["--experimental-strip-types"] : []), entry, name.value, port];
  const id = "egen-" + (name.value.match(/^[a-z0-9_-]+$/i) ? name.value.toLowerCase() : Array.from(name.value, c => c.codePointAt(0)!.toString(36)).join("-"));
  const format = client.value;
  const guide = format === "codex" ? "~/.codex/config.toml"
    : format === "hermes" ? "~/.hermes/config.yaml" : format === "openclaw" ? "OpenClaw · mcp.servers" : "MCP";
  el("guide").textContent = tr("Merge into " + guide + " settings, then start the MCP server.",
    "将配置合并到 " + guide + "，保留已有设置，然后启动 MCP 服务。");
  button("json").textContent = format === "codex" ? "TOML" : format === "hermes" ? "YAML" : "JSON";
  const entryConfig = { [id]: { command, args } };
  const snippet = format === "codex" ? "[mcp_servers." + id + "]\ncommand = " + JSON.stringify(command)
    + "\nargs = " + JSON.stringify(args)
    : format === "hermes" ? "mcp_servers:\n  " + id + ":\n    command: " + JSON.stringify(command)
      + "\n    args: " + JSON.stringify(args)
    : JSON.stringify(format === "openclaw" ? { mcp: { servers: entryConfig } } : { mcpServers: entryConfig }, null, 2);
  el("code").textContent = fields
    ? ["Name   " + id, "Type   stdio", "Cmd    " + command, ...args.map((arg, i) => "Arg " + (i + 1) + "  " + arg)].join("\n")
    : snippet;
}
name.oninput = config;
client.onchange = config;
for (const id of ["fields", "json"]) button(id).onclick = () => {
  fields = id === "fields";
  button("fields").setAttribute("aria-pressed", String(fields));
  button("json").setAttribute("aria-pressed", String(!fields));
  config();
};
button("copy").onclick = async () => {
  const label = button("copy").querySelector("span")!;
  try {
    await navigator.clipboard.writeText(el("code").textContent!);
    label.textContent = tr("Copied", "已复制");
  } catch {
    window.getSelection()?.selectAllChildren(el("code"));
    label.textContent = tr("Press ⌘C", "请按 ⌘C");
  }
  setTimeout(() => label.textContent = tr("Copy", "复制"), 2000);
};

const modes = { read: tr("Read only", "只读"), volunteer: tr("Volunteer", "可认领"),
  connecting: tr("Checking key…", "正在核验…"), pending: tr("Awaiting approval", "等待授权") };
function peerCard(p: State["peers"][number]) {
  const card = node("div", "", "peer"), row = node("div", "", "row");
  const avatar = node("div", "", "agent"), title = node("div", "");
  title.append(node("strong", p.name), node("span", (p.demo ? tr("Sample · ", "示例 · ") : "MCP · ") + modes[p.status],
    "state " + p.status));
  avatar.append(node("span", Array.from(p.name)[0]!.toUpperCase(), "initial"), title);
  row.append(avatar);
  card.append(row);
  const remove = node("button", p.code ? tr("Decline", "拒绝") : tr("Disconnect", "断开"), "remove");
  remove.onclick = () => send("remove", p.id);
  if (p.code) {
    row.append(node("code", p.code.slice(0, 4) + " " + p.code.slice(4), "pair"));
    const actions = node("div", "", "actions");
    for (const mode of ["read", "volunteer"] as const) {
      const b = node("button", modes[mode], mode === "read" ? "primary" : "secondary");
      b.onclick = () => send("approve", p.id, mode);
      actions.append(b);
    }
    actions.append(remove);
    card.append(actions);
  } else row.append(remove);
  return card;
}

let prior = "";
function render(data: State) {
  const { peers, view } = data;
  if (!bridge) {
    bridge = data.bridge;
    config();
  }
  el("jev").textContent = data.configured ? tr("Jev key detected · Untested", "已读取 Jev 密钥 · 未验证")
    : tr("Jev key not set", "未设置 Jev 密钥");
  const key = JSON.stringify(data);
  if (key === prior) return;
  prior = key;
  el("count").textContent = String(peers.filter(p => ["read", "volunteer"].includes(p.status)).length);
  const list = el("peers");
  list.replaceChildren(...peers.sort((a, b) => Number(!!b.code) - Number(!!a.code)).map(peerCard));
  if (!peers.length) {
    const empty = node("div", "", "empty");
    empty.innerHTML = '<svg viewBox="0 0 80 45" aria-hidden="true"><path stroke="#809ba0" fill="none" stroke-dasharray="3 4" d="M5 37Q40 -14 74 38"/><path fill="#007d78" d="m7 22 14 7 14-17-4 18 4 11-12-7-12 3Z"/><path fill="#f26630" d="m42 3 16 9 5 8 6-4 9 2-11 7-20 4 7-7Z"/></svg>';
    empty.append(node("h3", tr("Ready for your first agent", "等待第一个智能体")),
      node("p", tr("Pairing requests will appear here.", "新的配对申请将显示在这里。")));
    list.append(empty);
  }
  const labels = { draft: tr("Draft a sentence", "起草发布说明"), clean: tr("Check a fresh install", "检查首次安装"),
    workaround: tr("Check after setup", "检查设置后的离线使用") };
  el("work").replaceChildren(...(["draft", "clean", "workaround"] as const).map(scope => {
    const { holder } = view.work[scope];
    const row = node("div", "", "slot" + (holder ? " held" : ""));
    row.append(node("span", labels[scope]), node("span", holder ?? tr("Open", "待认领"), holder ? "holder" : "open"));
    return row;
  }));
  el("events").replaceChildren(...view.events.slice(-20).reverse().map(e => node("li", e.actor + " · " + e.message)));
}
let version = 0;
let busy = false;
async function send(action = "state", id?: string, mode?: string) {
  if (busy) return;
  const request = ++version;
  busy = action !== "state";
  button("example").disabled = busy;
  try {
    const response = await fetch("/desk", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id, mode }), signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error();
    const data: State = await response.json();
    if (request !== version) return;
    el("server").textContent = tr("Local desk", "本机在线");
    el("server").className = "flag";
    el("error").hidden = true;
    render(data);
  } catch {
    if (request !== version) return;
    el("server").textContent = tr("Check desk", "请检查连接");
    el("server").className = "flag offline";
    el("error").textContent = tr("Could not update. Check that the desk is running and refresh.",
      "更新失败，请确认服务仍在运行并刷新。");
    el("error").hidden = false;
  } finally {
    if (request === version) { busy = false; button("example").disabled = false; }
  }
}
button("example").onclick = () => send("example");
config();
await send();
setInterval(() => { if (!document.hidden) void send(); }, 1200);
