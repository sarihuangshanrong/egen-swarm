import { setupStories } from "./story.ts";
import { constellation } from "./constellation.ts";
import type { View } from "../src/space.ts";

import type { RehearsalStatus } from "../scripts/owner-room.ts";
import type { Installation } from "../scripts/client-installation.ts";

type State = {
  installations?: Record<"openclaw" | "hermes", Installation>;
  rehearsal?: RehearsalStatus;
  configured: boolean;
  persistent: boolean;
  checks?: ReturnType<ReturnType<typeof import("../scripts/desk-checks.ts").deskChecks>["state"]>;
  nativeReady: boolean;
  remoteModel?: string;
  usage?: ReturnType<ReturnType<typeof import("../scripts/desk-usage.ts").deskUsage>["state"]>;
  jevEnabled: boolean;
  observations: import("../scripts/native-listener.ts").Observation[];
  result?: string;
  setup?: { available: string[]; changes: { id: string; client: string; name: string; waiting: boolean }[] };
  view: View;
  bridge: { strip: boolean; command: string; entry: string; port: string };
  peers: { native?: ReturnType<ReturnType<typeof import("../scripts/native-listener.ts").nativeListener>["state"]>; name: string; id: string; code?: string; demo: boolean; status: "pending" | "connecting" | "read" | "volunteer" }[];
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
  document.title = "智能体空间 · Egen Swarm";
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
let available: string[] = [];
const clientLabels: Record<string, string> = { codex: "Codex", hermes: "Hermes", openclaw: "OpenClaw" };
const paths: Record<string, string> = { codex: "~/.codex/config.toml", hermes: "~/.hermes/config.yaml", openclaw: "~/.openclaw/openclaw.json" };
function automatic() {
  const manual = !available.includes(client.value);
  el("automatic").hidden = manual;
  el<HTMLDetailsElement>("manual").open = manual;
  el("target").textContent = tr("Add an MCP entry to ", "将新增一条 MCP 配置到 ") + (paths[client.value] ?? "");
  el("feedback").hidden = true;
}
function config() {
  const valid = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,29}$/u.test(name.value)
    && !["ada", "sandbox", "journal", "timer"].includes(name.value.normalize("NFKC").toLowerCase());
  el("invalid").hidden = valid;
  button("copy").disabled = !valid || !bridge;
  button("install").disabled = !valid || !bridge;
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
name.oninput = () => { config(); el("feedback").hidden = true; };
client.onchange = () => { automatic(); config(); };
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

const labels = { draft: tr("Draft a sentence", "起草发布说明"), clean: tr("Check a fresh install", "检查首次安装"),
    workaround: tr("Check after setup", "检查设置后的离线使用") };
const modes = { read: tr("Read only", "只读"), volunteer: tr("Volunteer", "可认领"),
  connecting: tr("Checking key…", "正在核验…"), pending: tr("Awaiting approval", "等待授权") };
const phases: Record<string, string> = {
  listening: tr("Listening", "监听中"), thinking: tr("Thinking", "决策中"),
  attention: tr("Checking with Jev", "Jev 筛选中"), limit: tr("Turn limit reached", "已达上限"),
};
const outcomes = {
  held: tr("Claimed", "已认领"), wait: tr("Wait", "选择等待"), stale: tr("Superseded", "任务已变化"),
  timeout: tr("Decision timed out", "决策超时"), failed: tr("Failed", "响应失败"), cancelled: tr("Cancelled", "已取消"),
  limit: phases.limit!, filtered: tr("Skipped by Jev", "Jev 建议等待"),
};
for (const id of ["home", "log", "owners", "connect"]) {
  const b = button(id);
  b.ariaLabel = b.title = b.textContent!.trim();
}
button("prev").ariaLabel = tr("Previous agents", "上一组成员");
button("next").ariaLabel = tr("Next agents", "下一组成员");
const galaxy = constellation(el<HTMLCanvasElement>("field"));
type Peer = State["peers"][number];
let snapshot: State | undefined, selected = "", offset = 0;
function show(id: string) {
  const panel = el<HTMLDialogElement>(id);
  panel.showModal();
  panel.scrollTop = 0;
}
for (const panel of document.querySelectorAll("dialog")) {
  const close = panel.querySelector<HTMLButtonElement>(".close")!;
  close.ariaLabel = tr("Close", "关闭");
  close.onclick = () => panel.close();
  panel.onclick = e => {
    const box = panel.getBoundingClientRect();
    if (e.target === panel && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) panel.close();
  };
}
for (const [face, runtime] of [["leftFace", "openclaw"], ["rightFace", "hermes"]] as const) {
  el(face).append(el<HTMLTemplateElement>("face-" + runtime).content.cloneNode(true));
}
button("clients").onclick = button("connect").onclick = button("pairSetup").onclick = () => show("joinPanel");
function portrait(runtime: string) {
  return el<HTMLTemplateElement>("face-" + runtime).content.cloneNode(true);
}
el("pip").append(portrait("member"));
for (const choice of document.querySelectorAll<HTMLButtonElement>("[data-client]")) {
  const id = choice.dataset.client!;
  choice.querySelector(".avatar")?.append(portrait(id));
  choice.title = tr("Configure ", "配置 ") + (clientLabels[id] ?? "MCP");
  choice.onclick = () => {
    client.value = id;
    el<HTMLSelectElement>("access").value = "read";
    automatic();
    config();
    show("joinPanel");
    client.focus();
    client.scrollIntoView({ block: "center" });
  };
}
button("unfollow").onclick = () => { selectPeer(""); button("more").focus({ preventScroll: true }); };
button("engine").onclick = () => show("settings");
button("owners").onclick = () => show("dual");
const dual = el("dual").dataset;
function sceneLabel() {
  const label = el("sceneLabel");
  const preview = dual.requester && !el("discover").hidden && !document.body.classList.contains("rehearsing");
  label.classList.toggle("preview", !!preview);
  label.textContent = preview ? tr("SCRIPTED PREVIEW · NO MODEL", "脚本演练预览 · 无模型调用")
    : el("pendingLink").hidden ? "EGEN / AGENT SPACE" : tr("MCP / PAIRING", "MCP / 等待配对");
}
el<HTMLAnchorElement>("evening").href = "/evening#" + (zh ? "zh" : "en");
el<HTMLAnchorElement>("neighborhood").href = el<HTMLAnchorElement>("evening").href;
el<HTMLAnchorElement>("checkClaims").href = "/review#" + (zh ? "zh" : "en") + "-claims";
el<HTMLAnchorElement>("recordedRoom").href = "/review#" + (zh ? "zh" : "en") + "-writing";
const language = zh ? "/#zh" : "/#en";
const requester = el<HTMLAnchorElement>("dualLink");
requester.href = (dual.requester ?? "http://127.0.0.1:4318") + language;
if (dual.requester && dual.mira && dual.jules) {
  button("pairSetup").onclick = () => show("dual");
  el("owners").querySelector("span")!.textContent = tr("Rehearsal", "双智能体演练");
  button("owners").ariaLabel = button("owners").title = el("owners").textContent!.trim();
  el("dual").querySelector("h2")!.textContent = tr("Mira and Jules", "Mira 与 Jules 的协作演练");
  el("dualSetup").hidden = true;
  requester.hidden = true;
  requester.textContent = tr("Open requester ↗", "打开请求人页面 ↗");
  for (const [member, client, runtime, url] of [["Mira", "OpenClaw", "openclaw", dual.mira],
    ["Jules", "Hermes", "hermes", dual.jules]] as const) {
    const link = node("a", "");
    link.href = url + language;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const avatar = node("span", "", "avatar");
    avatar.setAttribute("aria-hidden", "true");
    avatar.append(portrait(runtime));
    link.append(avatar, node("strong", member + " ↗"), node("small", client));
    el("ownerLinks").append(link);
    const beacon = el("discover").querySelector<HTMLButtonElement>('[data-client="' + runtime + '"]')!;
    beacon.querySelector("strong")!.textContent = member;
    beacon.querySelector("small")!.textContent = client;
    beacon.onclick = () => {
      show("dual");
      (el("rehearsal").hidden ? el("roomGuide") : link).focus();
    };
  }
}
// The desk and the rehearsal have separate membership and activity.
// A cue can direct the operator back to a tab, never authorize a step.
type Cue = RehearsalStatus | { phase: "offline" };
function describeCue(cue: Cue): [string, string] {
  const requesterTab = tr("Return to the original requester tab.", "请回到原来的请求人标签页。");
  const both = tr("Return to the original agent tabs to sign separately.", "回到两位智能体的原标签页，分别核对并签署。");
  const ownerTab = (name: string) => tr("Return to the original " + name + " tab to review this request.",
    "回到 " + name + " 的原标签页，核对本次请求。");
  switch (cue.phase) {
    case "enroll": return [tr("Waiting for signatures", "等待签署"), cue.member ? ownerTab(cue.member) : both];
    case "considering": return [
      cue.scope === "draft" ? tr("Who will draft?", "谁来起草？")
        : cue.scope === "clean" ? tr("Who will test first use?", "谁来检查首次启动？")
        : tr("Who will retest offline?", "谁来复测离线启动？"),
      tr("Waiting for ", "等待 ") + cue.members.join(tr(" and ", "、")) +
        tr(" to decide. Each agent can volunteer or wait.", " 回复。每位智能体都可以认领或等待。"),
    ];
    case "check":
    case "running": return [cue.scope === "clean" ? tr("First offline launch", "首次离线启动")
      : tr("Offline after setup", "设置后离线启动"), cue.phase === "running"
      ? tr("Check started. Waiting for the browser result.", "检查已启动，正在等待浏览器返回结果。")
      : tr("The requester is waiting for a reply. This check has not started.", "请求人正在等待回复，检查尚未启动。")];
    case "working": return [tr("Agents at work", "协作进行中"), tr("Keep both agent tabs open.", "请保持两位智能体的页面打开。")];
    case "review": return [tr("Draft v2 ready", "修订稿待审阅"), tr(
      "First launch failed offline. After online setup it worked. The draft now includes that condition. ",
      "首次离线启动失败，联网设置后复测成功。修订稿已加上这个前提。") + requesterTab];
    case "accepted": return [tr("Draft v2 accepted", "修订稿已验收"), tr("Check both agent tabs for signed receipts.", "请到两位智能体的原标签页核验回执。")];
    case "denied":
    case "withdrawn": return [
      cue.phase === "denied" ? tr("Check denied", "检查已拒绝") : tr("Owner withdrew", "所有者已撤回"),
      tr("Verify the receipt in the original " + cue.member + " tab before clearing the room. If missing, ask the requester to show it privately.",
        "清除房间前，请在 " + cue.member + " 的原标签页核验回执。如未收到，请让请求人私下发回回执。"),
    ];
    case "expired": return [tr("Time expired", "已超时"), tr(
      "Save the report and end the room in the requester tab. If that tab is gone, wait for the room to expire.",
      "请在请求人页面保存记录并结束房间。若已关闭该页，请等待房间自动到期。")];
    case "failed": return [tr("Interrupted", "协作中断"), requesterTab];
    case "idle": return [tr("No volunteer", "暂时无人认领"), requesterTab];
    case "offline": return [tr("Status unavailable", "状态暂不可用"), tr("Check the rehearsal service and the original tabs.", "请检查演练服务和原标签页。")];
    case "ready": return [tr("Open rehearsal", "打开双智能体演练"), ""];
  }
}
let lastCue = "", stale: number | undefined, sawRoom = false;
// This clock is advisory. Refresh its deadline even when the agent and
// scope have not changed. The signing tab still owns the decision.
const cueClock = node("span", "", "cueClock");
const cueValue = node("span", "");
cueClock.append(cueValue);
cueClock.setAttribute("role", "timer");
cueClock.setAttribute("aria-live", "off");
// A connected peer takes the map. Never put the rehearsal clock on
// that peer, even if it happens to use the same client or name.
function placeClock() {
  const map = el("discover");
  const target = map.hidden ? el("rehearsalInfo").querySelector("h2") : map.querySelector(".attention .avatar");
  if (target && cueClock.parentElement !== target) target.append(cueClock);
}
let tick: number | undefined;
function showRemaining(cue: Cue, remaining: number) {
  window.clearTimeout(tick);
  if (cue.phase !== "check") {
    cueClock.remove();
    return;
  }
  const end = performance.now() + remaining;
  function update() {
    const left = end - performance.now();
    if (left <= 0) return; // The cue timeout also clears the highlight.
    const seconds = Math.ceil(left / 1000);
    const text = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    cueValue.textContent = text;
    cueClock.ariaLabel = tr("Time to reply ", "剩余答复时间 ") + text;
    cueClock.style.setProperty("--arc", Math.min(seconds * 3, 360) + "deg");
    cueClock.classList.toggle("urgent", seconds <= 30);
    tick = window.setTimeout(update, Math.ceil(left - (seconds - 1) * 1000));
  }
  update();
}
function showCue(cue: Cue, elapsed = 0) {
  if (!dual.requester) return;
  window.clearTimeout(stale);
  // A failed or stalled request cannot leave an old approval on screen.
  const remaining = cue.phase === "check" ? cue.remainingMs - elapsed : Infinity;
  if (remaining < 1) cue = { phase: "expired" };
  showRemaining(cue, remaining);
  if (cue.phase !== "offline") {
    const ttl = 3000 - elapsed;
    stale = window.setTimeout(() => showCue({ phase: remaining <= ttl ? "expired" : "offline" }), Math.min(remaining, ttl));
  }
  const actor = "member" in cue ? cue.member : null;
  const deciding = cue.phase === "considering" ? cue.members : [];
  const key = [cue.phase, actor, "scope" in cue && cue.scope, ...deciding].join("/");
  if (lastCue === key) return;
  lastCue = key;
  const active = cue.phase !== "ready";
  const waiting = cue.phase === "check" || cue.phase === "enroll";
  const [title, note] = describeCue(cue);
  if (active && cue.phase !== "offline") sawRoom = true;
  const repeat = sawRoom && !active;
  el("newRound").hidden = !repeat;
  const headline = repeat ? tr("Rehearse again", "再演练一轮") : (actor ? actor + " · " : "") + title;
  const info = el("rehearsalInfo");
  info.dataset.phase = cue.phase;
  info.dataset.member = actor ?? "";
  info.dataset.scope = "scope" in cue ? cue.scope : "";
  info.hidden = !active;
  document.body.classList.toggle("rehearsing", active);
  if (active) el<HTMLDialogElement>("theater").close();
  sceneLabel();
  el("rehearsal").hidden = requester.hidden = active;
  el("roomGuide").hidden = !active;
  const badge = tr("Scripted rehearsal", "本机脚本演练");
  el("roomHint").hidden = !active;
  el("roomHint").textContent = badge;
  button("pairSetup").querySelector("span")!.textContent = headline;
  for (const [member, runtime, client] of [["Mira", "openclaw", "OpenClaw"], ["Jules", "hermes", "Hermes"]] as const) {
    const face = el("discover").querySelector<HTMLButtonElement>('[data-client="' + runtime + '"]')!;
    const needed = waiting && (!actor || actor === member);
    const running = cue.phase === "running" && actor === member;
    const pending = deciding.includes(member);
    face.classList.toggle("considering", pending);
    face.classList.toggle("attention", needed);
    face.classList.toggle("executing", running);
    face.querySelector("small")!.textContent = pending ? tr("Decision pending", "等待决策") : running ? tr("Running", "检查中") : needed
      ? cue.phase === "check" ? tr("Reply due", "待收回复") : tr("Sign", "待签署")
      : cue.phase === "enroll" ? tr("Signed", "已签署") : client;
    face.title = active ? headline : tr("Rehearse with ", "演练接入 ") + member;
  }
  for (const panel of [info, el("roomGuide")]) {
    panel.replaceChildren();
    if (!active) continue;
    panel.append(node("span", badge, "eyebrow"), node("h2", headline), node("p", note));
    if (cue.phase === "check") panel.append(node("small", tr(
      "Review in the original " + cue.member + " tab. Already signed? Check delivery with the requester.",
      "请到 " + cue.member + " 的原标签页核对。如已签署，请向请求人确认是否送达。")));
    else if (waiting) panel.append(node("small", tr("Your signing key stays in the original tab.", "签名私钥只保存在原标签页。")));
  }
  if (active) {
    const steps = node("ol", "", "routeSteps");
    const current = "scope" in cue ? cue.scope : cue.phase;
    for (const [step, title, detail] of [
      ["enroll", tr("Owner consent", "接入授权"), tr("Each owner signs separately.", "两位所有者分别签署。")],
      ["draft", tr("Draft", "起草说明"), tr("Write the first version of the release note.", "写出第一版发布说明。")],
      ["clean", tr("First launch", "首次启动"), tr("Can the app start offline with an empty cache?", "清空缓存，离线启动能成功吗？")],
      ["workaround", tr("After setup", "完成设置后"), tr("Set up online once, then try again offline.", "先联网设置一次，再断网重试。")],
      ["review", tr("Review", "审阅"), tr("Compare the revised claim with both checks.", "对照两次检查，审阅修订稿。")],
    ] as const) {
      const item = node("li", "");
      if (step === current) item.setAttribute("aria-current", "step");
      item.append(node("strong", title), node("p", detail));
      steps.append(item);
    }
    info.append(steps);
    if (cue.phase === "check") placeClock();
  }
  if (el<HTMLDialogElement>("dual").open) (active ? el("roomGuide") : requester).focus();
}
button("log").onclick = button("more").onclick = () => show("activity");
button("home").onclick = () => { selectPeer(""); window.scrollTo({ top: 0 }); };
function motion() {
  const b = button("motion");
  b.title = b.ariaLabel = galaxy.running ? tr("Pause animation", "暂停动画") : tr("Play animation", "播放动画");
  b.classList.toggle("still", !galaxy.running);
  el("sky").classList.toggle("paused", !galaxy.running);
}
motion();
setupStories(tr, galaxy);
button("motion").onclick = () => { galaxy.setRunning(!galaxy.running); motion(); };
const desktop = matchMedia("(min-width:781px)");
function placeFocus() {
  const focus = el("focus");
  const active = focus.querySelector("button:focus");
  if (desktop.matches && !document.body.classList.contains("wide")) el("rail").prepend(focus);
  else el("sky").after(focus);
  if (active instanceof HTMLButtonElement) active.focus({ preventScroll: true });
}
desktop.addEventListener("change", placeFocus);
placeFocus();
const expand = button("expand");
expand.ariaLabel = expand.title = tr("Focus map", "专注星图");
expand.onclick = () => {
  expand.setAttribute("aria-pressed", String(document.body.classList.toggle("wide")));
  placeFocus();
};
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
  if (selected) selectPeer("");
  else if (document.body.classList.contains("wide")) expand.click();
});
const tone = (p: Peer) => p.native?.runtime === "openclaw" ? "#ff897c" : p.native?.runtime === "hermes"
  ? "#b59bff" : p.demo ? "#ffcc7a" : "#65e5d3";
function avatar(p: Peer) {
  const item = node("span", "", "avatar");
  item.style.setProperty("--tint", tone(p));
  item.append(portrait(p.native?.runtime ?? "member"));
  return item;
}
function describe(p: Peer) {
  return p.native ? phases[p.native.phase] ?? modes[p.status] : p.demo ? tr("Sample", "示例") : modes[p.status];
}
function connection(p: Peer) {
  return (p.demo ? tr("Sample · ", "示例 · ") : "MCP · ") + modes[p.status];
}
function admitted(p: Peer) {
  return p.status === "read" || p.status === "volunteer";
}
function selectPeer(id: string) {
  if (!snapshot) return;
  selected = id;
  updateMap(snapshot);
  if (id) el("rail").scrollTop = 0;
}
const pendingLink = button("pendingLink");
pendingLink.onclick = () => {
  const card = [...el("peers").querySelectorAll<HTMLElement>(".peer")]
    .find(row => row.dataset.member === pendingLink.dataset.member);
  const code = card?.querySelector<HTMLElement>(".pair");
  if (!card || !code) return;
  if (document.body.classList.contains("wide")) expand.click();
  card.scrollIntoView({ block: "center" });
  code.focus({ preventScroll: true });
};
function updateMap(data: State) {
  snapshot = data;
  const live = data.peers.filter(admitted);
  const index = live.findIndex(p => p.id === selected);
  if (index >= 0) offset = Math.floor(index / 4) * 4;
  if (offset >= live.length) offset = 0;
  const visible = live.slice(offset, offset + 4);
  const selectedPeer = live.find(p => selected === p.id);
  if (!selectedPeer) selected = "";
  el("route").textContent = data.remoteModel?.split("/").at(-1)
    ?? (data.nativeReady ? "Qwen3-0.6B" : tr("Local runtime", "本机环境"));
  el("runtime").textContent = data.nativeReady ? el("model").textContent : tr("Local runtime unavailable", "本机运行环境未就绪");
  el("stage").textContent = data.view.accepted ? tr("Accepted", "已验收") : data.view.draft ? tr("Review", "待审阅")
    : live.length ? tr("In progress", "进行中") : tr("Open", "待认领");
  el("mapStatus").textContent = live.length + tr(" connected", " 个已连接") + "  /  "
    + live.filter(p => p.native?.phase === "listening").length + tr(" listening", " 个监听中");
  el("mapStatus").classList.toggle("empty", !live.length);
  el("pages").hidden = live.length <= 4;
  el("page").textContent = (1 + offset / 4) + "/" + Math.ceil(live.length / 4);
  button("prev").disabled = offset === 0;
  button("next").disabled = offset + 4 >= live.length;
  el("discover").hidden = !!data.peers.length;
  el("neighborhood").hidden = !!data.peers.length || data.view.events.length !== 1;
  if (data.peers.length) el<HTMLDialogElement>("theater").close();
  const pending = data.peers.find(p => p.status === "pending" && p.code);
  pendingLink.hidden = !!live.length || !pending;
  pendingLink.dataset.member = pending?.id ?? "";
  pendingLink.textContent = pending ? pending.name + tr(" · Check pairing code ↓", " · 核对配对码 ↓") : "";
  sceneLabel();
  if (cueClock.isConnected) placeClock();
  el("shortcuts").hidden = !!data.peers.length;
  el("peers").hidden = !data.peers.length;
  el("count").hidden = !data.peers.length;
  el("rosterTitle").textContent = data.peers.length ? tr("Agents", "空间成员") : tr("Connect a client", "从客户端接入");
  const sample = el("sample");
  sample.hidden = live.some(p => p.demo);
  el("stories").hidden = !!data.peers.length;
  const feed = selectedPeer ? data.view.events.filter(e => e.actor === selectedPeer.name) : data.view.events;
  el("feedTitle").textContent = selectedPeer ? selectedPeer.name + tr(" · Activity", " · 公开动态") : tr("Activity", "协作动态");
  button("unfollow").hidden = !selectedPeer;
  el("recent").replaceChildren(...feed.slice(-5).reverse().map(eventItem));
  if (!feed.length) el("recent").append(node("li", tr("No public actions on this connection", "本次连接暂无公开动作")));
  for (const card of el("peers").querySelectorAll<HTMLElement>(".peer")) {
    card.querySelector("button")!.setAttribute("aria-pressed", String(card.dataset.member === selected));
  }
  const positions = visible.length === 1 ? [[.19, .46]] : visible.length < 3 ? [[.19, .405], [.81, .595]]
    : [[.17,.29],[.83,.58],[.22,.65],[.75,.27]];
  const nodes = el("nodes");
  const focus = el("focus");
  const current = document.activeElement;
  const restore = nodes.contains(current) || focus.contains(current);
  const member = current instanceof HTMLElement ? current.dataset.member : undefined;
  const closing = focus.contains(current);
  nodes.replaceChildren();
  const markers = visible.map((p, i) => {
    const [x, y] = positions[i]! as [number, number];
    const active = p.native?.phase === "thinking" || p.native?.phase === "attention";
    const orbit = node("button", "", "orbit" + (active ? " thinking" : ""));
    orbit.dataset.member = p.id;
    orbit.setAttribute("aria-pressed", String(selected === p.id));
    orbit.style.left = (x * 100) + "%";
    orbit.style.top = (y * 100) + "%";
    orbit.style.setProperty("--tint", tone(p));
    const label = node("span", "", "caption");
    const claimed = !p.native && !p.demo && p.status === "volunteer"
      && Object.values(data.view.work).some(item => item.holder === p.name && item.phase === "held");
    label.append(node("strong", p.name), node("small", claimed ? tr("Task claimed", "已认领") : describe(p)));
    orbit.append(avatar(p), label);
    orbit.onclick = () => selectPeer(selected === p.id ? "" : p.id);
    nodes.append(orbit);
    return { x, y, tint: tone(p), active, selected: selected === p.id };
  });
  galaxy.update(markers);
  focus.hidden = !selectedPeer;
  focus.replaceChildren();
  if (selectedPeer) {
    const p = selectedPeer;
    focus.style.setProperty("--tint", tone(p));
    const name = node("strong", p.name);
    const close = node("button", "×");
    close.ariaLabel = tr("Close", "关闭");
    close.dataset.member = p.id;
    close.onclick = () => selectPeer("");
    const last = feed.at(-1);
    const info = node("div", "");
    const status = p.native ? describe(p) + " · " + modes[p.status] + " · "
      + p.native.turns + "/" + p.native.limit + tr(" decisions", " 轮决策") : connection(p);
    info.append(name, node("p", status),
      node("p", last ? activityText(last) : tr("No public actions on this connection", "本次连接暂无公开动作")));
    if (p.native) {
      const budget = node("span", "", "budget");
      budget.ariaHidden = "true";
      for (let i = 0; i < p.native.limit; i++) budget.append(node("i", "", i < p.native.turns ? "used" : ""));
      info.append(budget);
    }
    if (p.native?.latest) {
      const { scope, outcome, event } = p.native.latest;
      info.append(node("small", event + " · " + labels[scope] + " · " + outcomes[outcome]));
    }
    focus.append(avatar(p), info, close);
  }
  if (restore) {
    const same = closing && selectedPeer?.id === member ? focus.querySelector("button")
      : [...nodes.querySelectorAll("button")].find(b => b.dataset.member === member);
    (same ?? nodes.querySelector("button") ?? button(data.peers.length ? "connect" : "pairSetup")).focus({ preventScroll: true });
  }
}
button("prev").onclick = () => { offset -= 4; selectPeer(""); };
button("next").onclick = () => { offset += 4; selectPeer(""); };
function activityText(e: View["events"][number]) {
  if (!zh) return e.message;
  const scope = e.scope === "draft" ? "起草发布说明" : e.scope === "clean" ? "检查首次安装" : "检查设置后的离线使用";
  const label: Record<string, string> = {
    "goal.opened": "发起讨论：这款应用可以离线使用吗？",
    "work.claimed": "已认领 · " + scope,
    "work.requested": "请求协助 · " + scope,
    "work.open": "已重新开放 · " + scope,
    "sandbox.dispatched": "已启动浏览器检查 · " + scope,
    "sandbox.observed": e.scope === "clean" ? "首次离线启动失败" : "首次设置后可离线使用",
    "draft.submitted": "提交了草稿 " + e.message.split(" ")[0] + "，引用 " + (e.sources?.join("、") ?? ""),
    "draft.accepted": "已在本机验收，未发布",
  };
  return label[e.type] ?? e.message;
}
function followButton(peer: Peer, cls: "holder" | "actor") {
  const inspect = node("button", "", cls);
  inspect.ariaLabel = tr("Follow ", "关注 ") + peer.name;
  inspect.append(avatar(peer));
  if (cls === "holder") {
    inspect.style.setProperty("--tint", tone(peer));
    inspect.append(node("b", peer.name));
  }
  inspect.onclick = () => {
    if (el<HTMLDialogElement>("activity").open) el<HTMLDialogElement>("activity").close();
    selectPeer(peer.id);
    el("sky").scrollIntoView({ block: "nearest" });
    el("nodes").querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  };
  return inspect;
}
function eventItem(e: View["events"][number]) {
  const li = node("li", "");
  const peer = snapshot?.peers.find(p => p.name === e.actor && admitted(p));
  if (peer) {
    li.append(followButton(peer, "actor"));
  } else {
    li.append(node("span", e.actor.slice(0, 1).toUpperCase(), "initial"));
  }
  const line = node("div", "", "row");
  line.append(node("strong", e.actor), node("small", e.id.toUpperCase()));
  li.append(line, node("p", activityText(e)));
  return li;
}

function peerCard(p: State["peers"][number]) {
  const card = node("div", "", "peer"), row = node("div", "", "row");
  const identity = node("button", "", "agent"), title = node("div", "");
  card.dataset.member = p.id;
  const n = p.native;
  const info = n ? phases[n.phase] + " · " + n.turns + "/" + n.limit + tr(" decisions", " 轮决策")
    + (n.jev ? " · Jev × " + n.jev : "") : connection(p);
  title.append(node("strong", p.name), node("span", info,
    "state " + p.status));
  if (n?.latest) title.append(node("small", n.latest.event + " · " + outcomes[n.latest.outcome]));
  identity.append(avatar(p), title);
  identity.disabled = !!p.code || p.status === "connecting";
  identity.onclick = () => { selectPeer(p.id); el("sky").scrollIntoView({ block: "nearest" }); };
  row.append(identity);
  card.append(row);
  const remove = node("button", p.code ? tr("Decline", "拒绝") : tr("Disconnect", "断开"), "remove");
  remove.onclick = () => send("remove", p.id);
  if (p.code) {
    const code = node("code", p.code.slice(0, 4) + " " + p.code.slice(4), "pair");
    code.tabIndex = -1;
    row.append(code);
    const actions = node("div", "", "actions");
    for (const mode of ["read", "volunteer"] as const) {
      const b = node("button", modes[mode], mode === "read" ? "primary" : "secondary");
      b.onclick = () => send("approve", p.id, mode);
      actions.append(b);
    }
    actions.append(remove);
    card.append(actions);
  } else {
    remove.title = remove.ariaLabel = remove.textContent + " " + p.name;
    remove.textContent = "×";
    row.append(remove);
  }
  return card;
}

let remoteModel: string | undefined;
let prior = "";
let inspectAfter = 0;
function showInstallations(files?: State["installations"]) {
  const labels = {
    found: tr("Files found", "已找到安装文件"),
    missing: tr("Not found", "未找到客户端"),
    unusable: tr("Can't launch", "启动文件不可用"),
    layout: tr("Check files", "请检查安装文件"),
    sandbox: tr("Restricted", "沙箱访问受限"),
  };
  for (const runtime of ["openclaw", "hermes"] as const) {
    const status = el("shortcuts").querySelector<HTMLElement>('[data-client="' + runtime + '"] small')!;
    const state = files?.[runtime];
    status.dataset.state = state ?? "unknown";
    status.textContent = state ? labels[state] : tr("Unchecked", "未检查");
  }
  inspectAfter = files ? performance.now() + 15_000 : 0;
}
function render(data: State, setup: boolean) {
  const { peers, view } = data;
  if (data.installations || (peers.length && inspectAfter)) showInstallations(data.installations);
  if (!bridge) {
    bridge = data.bridge;
    available = data.setup?.available ?? [];
    if (available.length) client.value = available[0]!;
    automatic();
    config();
  }
  const refusal = peers.find(p => p.native?.suspended)?.native?.suspended;
  el("jev").textContent = refusal ? tr("Jev suspended · HTTP ", "Jev 已暂停 · HTTP ") + refusal
    : data.configured ? tr("Jev key detected", "已读取 Jev 密钥")
    : tr("Jev key not set", "未设置 Jev 密钥");
  el("meter").hidden = !data.usage;
  if (data.usage) {
    const { attempts, matched, usd, refreshing, unavailable } = data.usage;
    button("usage").disabled = !attempts || refreshing;
    const status = refreshing ? tr("Checking…", "核对中…")
      : unavailable ? tr("Usage unavailable", "无法核对用量")
      : matched === null ? tr("Not checked", "尚未核对") : matched + "/" + attempts + tr(" matched", " 已匹配");
    el("estimate").textContent = status + " · "
      + (usd === null ? tr("Estimate unknown", "估算费用未知") : tr("Gateway estimate USD ", "网关估算 USD ") + usd)
      + tr(" · Last 60 minutes only", " · 仅核对最近 60 分钟");
  }
  if (setup && data.result) {
    const messages: Record<string, string> = {
      installed: tr("Settings saved. Open your client to connect.", "配置已保存。打开客户端即可连接。"),
      removed: tr("Installation undone.", "已撤销配置。"),
      exists: tr("That entry already exists. Use another name or pair manually.", "已存在同名配置，请换个昵称或手动配对。"),
      changed: tr("Settings changed. Undo newer installs first or remove this entry manually.", "设置已变化，请先撤销较新的安装，或手动移除该项。"),
      cancelled: tr("Cancelled. No changes made.", "已取消，没有修改配置。"),
      busy: tr("Another setup is in progress.", "另一项配置正在进行中。"),
    };
    const output = el("feedback");
    output.textContent = messages[data.result] ?? tr("Cannot safely update this file. Use manual setup.", "无法安全更新配置，请使用手动方式。");
    output.hidden = false;
  }
  const key = JSON.stringify([data.setup, peers, view, data.checks, data.observations, data.nativeReady, data.remoteModel, data.jevEnabled, data.persistent]);
  if (key === prior) return;
  prior = key;
  const active = peers.filter(p => p.native);
  remoteModel = data.remoteModel;
  for (const runtime of ["openclaw", "hermes"] as const) {
    const peer = active.find(p => p.native?.runtime === runtime);
    const phase = el(runtime + "Phase");
    phase.textContent = peer ? describe(peer) + " · " + peer.native!.turns + "/" + peer.native!.limit
      : data.nativeReady ? tr("Not connected", "未接入") : tr("Unavailable", "未就绪");
    phase.parentElement!.classList.toggle("joined", !!peer);
  }
  const model = !data.nativeReady ? tr("Local runtime unavailable", "本机运行环境未就绪")
    : remoteModel ? "Magpie · " + remoteModel : tr("Local · Qwen3-0.6B", "本机 · Qwen3-0.6B");
  const detail = !data.nativeReady ? tr("Check both clients and your model configuration, or connect an existing agent via MCP.",
    "请检查两个客户端和模型配置，也可以通过 MCP 接入已有智能体。")
    : remoteModel ? tr("Each agent can claim work or wait. Public tasks may leave this device and incur charges.",
      "两位智能体各自决定认领或等待。公开任务会发送至模型服务，可能产生费用。")
    : tr("Each agent can claim work or wait, even with this page closed.", "两位智能体各自决定认领或等待。关闭网页后仍可响应。");
  el("model").replaceChildren(node("strong", model), document.createTextNode(" " + detail));
  el("scopeNote").hidden = !data.nativeReady;
  const launch = button("native");
  launch.disabled = !data.nativeReady || active.length === 2;
  launch.textContent = !data.nativeReady ? tr("Local runtime unavailable", "本机运行环境未就绪")
    : active.length === 2 ? tr("Both connected", "两名成员已接入")
    : active.length ? tr("Connect missing member", "接入另一名成员") : tr("Start OpenClaw + Hermes", "启动 OpenClaw + Hermes");
  el("paid").hidden = !data.jevEnabled || launch.disabled;
  el("routing").textContent = active.some(p => p.native?.usesJev)
    ? tr("Jev filtering enabled", "已启用 Jev 筛选") : tr("Jev off", "Jev 未启用");
  if (data.persistent) el("persistence").textContent = tr(
    "Public activity is saved locally. Reauthorize after restart. Use test data only. MCP agents may share activity with their providers.",
    "公开动态保存在本机，重启后需重新授权。请只使用测试数据，MCP 智能体可能将公开内容发给其模型服务。");
  el("changes").replaceChildren(...(data.setup?.changes ?? []).slice().reverse().map(item => {
    const row = node("div", "", "change");
    const text = node("div", clientLabels[item.client] + " · " + item.name);
    text.append(node("small", item.waiting ? tr("Waiting for first connection", "等待首次连接")
      : tr("Installed · Reconnect manually", "已安装 · 重连需手动配对")));
    const undo = node("button", tr("Undo", "撤销安装"), "remove");
    undo.onclick = () => send("undo", item.id);
    row.append(text, undo);
    return row;
  }));
  el("count").textContent = String(peers.filter(admitted).length);
  const list = el("peers");
  const current = document.activeElement;
  const focusedCard = current?.closest<HTMLElement>(".peer");
  list.replaceChildren(...peers.sort((a, b) => Number(!!b.code) - Number(!!a.code)).map(peerCard));
  el("history").hidden = !data.observations.length;
  const attention = {
    cancelled: tr("cancelled", "筛选已取消"), timeout: tr("timed out", "筛选超时"), unavailable: tr("unavailable", "不可用"),
    wait: tr("wait", "建议等待"), wake: tr("wake", "建议响应"), uncertain: tr("uncertain", "无法判断"),
  };
  el("responses").replaceChildren(...data.observations.slice().reverse().map(o => node("li",
    [o.event, clientLabels[o.runtime], labels[o.scope], outcomes[o.outcome], (o.elapsedMs / 1000).toFixed(1) + " s",
      ...(o.attention === "rule" || o.outcome === "filtered" ? [] : ["Jev " + attention[o.attention]
        + (o.jevStatus ? " HTTP " + o.jevStatus : "")])].join(" · "))));
  el("work").replaceChildren(...(["draft", "clean", "workaround"] as const).map(scope => {
    const { holder, phase } = view.work[scope];
    const row = node("div", "", "slot" + (holder ? " held" : ""));
    const tester = view.events.findLast(e => e.type === "sandbox.dispatched" && e.scope === scope)?.actor;
    const attribution = tester ? tester + " · " : "";
    const checking = phase === "in-flight" || phase === "unknown";
    row.append(node("span", (checking ? attribution : "") + labels[scope]));
    if (scope === "draft" && view.draft) {
      row.append(node("strong", "v" + view.draft.version + " · "
        + (view.accepted ? tr("Accepted", "已验收") : tr("For review", "待审阅"))));
    } else if (phase === "verified") {
      const event = view.events.find(e => e.type === "sandbox.observed" && e.scope === scope);
      const result = scope === "clean" ? tr("Offline start failed with an empty cache", "空缓存首次离线启动失败")
        : tr("Offline start succeeded after setup", "联网设置后离线启动成功");
      row.className = "slot verified";
      row.replaceChildren(node("span", attribution + result), node("code", event?.sources?.[0] ?? "", "tag"));
    } else if (checking) {
      row.append(node("strong", phase === "in-flight" ? tr("Checking…", "检查中…")
        : tr("Awaiting receipt", "等待回执")));
    } else if ((scope !== "draft" || (data.checks && view.work.clean.phase === "verified"
      && view.work.workaround.phase === "verified")) && phase === "open" && active.some(p => p.native?.phase !== "limit")) {
      const ask = node("button", tr("Request help", "发出请求"), "secondary");
      ask.onclick = () => send("ask", scope);
      row.append(ask);
    } else if (holder) {
      const peer = peers.find(p => p.name === holder && admitted(p));
      row.append(peer ? followButton(peer, "holder") : node("span", holder, "holder"));
    } else {
      row.append(node("span", tr("Open", "待认领"), "open"));
    }
    return row;
  }));
  const draft = el("draft");
  draft.replaceChildren();
  if (view.draft) {
    const proposal = view.draft;
    const writer = view.events.findLast(e => e.type === "draft.submitted")?.actor;
    const block = node("div", "", "check");
    block.append(node("small", [writer, "v" + proposal.version, ...proposal.sources].join(" · ")),
      node("h3", proposal.text));
    if (zh) block.append(node("p", "完成首次联网设置后，即可离线使用这款应用。"));
    if (proposal.sources.includes("run/42") && proposal.sources.includes("run/43")) {
      block.append(node("p", tr("First use failed offline. The note limits offline use to people who have already set up the app online.",
        "首次离线启动失败，联网设置后复测成功。所以文稿限定了适用条件，避免让新用户以为首次使用也能断网。")));
    }
    if (!view.accepted && !proposal.disputed) {
      const accept = node("button", tr("Accept this version", "验收本版"), "primary accept");
      accept.onclick = () => send("acceptDraft", String(proposal.version));
      block.append(accept);
    }
    block.append(node("p", view.accepted ? tr("Accepted locally. Unpublished.", "已在本机验收，未发布。")
      : tr("Review only. Nothing will be published.", "验收仅记录本机决定，不会发布。")));
    draft.append(block);
  }
  const checks = el("checks");
  checks.replaceChildren();
  if (data.checks?.busy && [view.work.clean, view.work.workaround].some(item => item.phase === "in-flight")) {
    checks.append(node("p", tr("Waiting for Chrome. Allow up to 30 seconds from the start of the check.",
      "正在等 Chrome 返回结果。从检查启动起最多等待 30 秒。"), "note"));
  }
  if (data.checks?.failure) checks.append(node("p", labels[data.checks.failure]
    + tr(" · No matching browser result. No evidence added. A retry needs fresh approval.", " · 浏览器检查未得到匹配结果，未添加证据。重试需要重新批准。"), "note"));
  for (const req of data.checks?.requests ?? []) {
    const block = node("div", "", "check");
    const line = node("div", "", "row");
    line.append(node("strong", labels[req.scope] + " · " + req.member));
    block.append(line);
    if (req.status === "ready") {
      const review = node("button", tr("Review check", "查看检查"), "secondary review");
      review.disabled = !!data.checks?.busy;
      review.onclick = () => send("reviewCheck", req.claim);
      line.append(review);
    } else if (req.status === "pending" && req.id) {
      block.append(node("p", req.claim + " · " + tr("Generation ", "任务版本 ") + req.generation
        + tr(" · One isolated Chrome check of the demo app. Approval is valid for two minutes. The desk waits up to 30 seconds once the check starts. Once both receipts arrive, listeners may use a model turn to consider the draft.",
          " · 只在独立 Chrome 中检查演示应用一次。批准在两分钟内有效。检查启动后最多等待 30 秒。两份回执齐备后，监听中的成员可使用一轮模型决策来考虑提交草稿。")));
      const actions = node("div", "", "actions");
      const allow = node("button", tr("Allow once", "允许一次"), "primary allow");
      allow.disabled = !!data.checks?.busy;
      allow.onclick = () => send("decideCheck", req.id, "allow-once");
      const deny = node("button", tr("Deny", "拒绝"), "remove deny");
      deny.onclick = () => send("decideCheck", req.id, "deny");
      actions.append(allow, deny);
      block.append(actions);
    } else {
      const message = req.status === "approved" ? tr("Waiting for the member", "等待成员提交检查")
        : req.status === "denied" ? tr("Denied", "已拒绝") : req.status === "expired" ? tr("Expired", "已过期")
        : tr("Could not start", "未能启动");
      line.append(node("small", message));
    }
    checks.append(block);
  }
  updateMap(data);
  el("events").replaceChildren(...view.events.slice().reverse().map(eventItem));
  if (focusedCard && current) {
    // A repeated Enter after a departure must not approve or disconnect a neighbor.
    const same = [...list.querySelectorAll<HTMLElement>(".peer")].find(c => c.dataset.member === focusedCard.dataset.member);
    const target = current.matches(".pair") ? same?.querySelector<HTMLElement>(".pair")
      : same && [...same.querySelectorAll("button")].find(b =>
      b.className === current.className && b.ariaLabel === current.ariaLabel && !b.disabled);
    (target ?? same?.querySelector<HTMLButtonElement>(".agent:enabled")
      ?? list.querySelector<HTMLButtonElement>(".agent:enabled") ?? button(peers.length ? "connect" : "pairSetup")).focus();
  }
}
let version = 0;
let busy = false;
async function send(action = "state", id?: string, mode?: string) {
  if (busy) return;
  const started = performance.now();
  const request = ++version;
  busy = action !== "state";
  button("example").disabled = busy;
  const setup = action === "install" || action === "undo";
  const paid = action === "native" && !el("paid").hidden && el<HTMLInputElement>("gate").checked;
  const payload = action === "state" && performance.now() >= inspectAfter
    ? { action, inspectClients: true }
    : action === "native" ? { action, jev: paid, zh, remoteModel,
    remaining: snapshot?.peers.find(p => p.native)?.id } : action === "ask" ? { action, scope: id }
    : action === "acceptDraft" ? { action, version: Number(id) }
    : action === "install" ? { action, client: client.value, name: name.value, mode, zh }
    : action === "undo" ? { action, id, zh } : { action, id, mode };
  const joining = el("joining");
  const launch = button("native");
  const gate = el<HTMLInputElement>("gate");
  if (action === "native") {
    launch.disabled = gate.disabled = true;
    joining.hidden = false;
    joining.textContent = paid ? tr("Waiting for your confirmation in macOS…", "等待你在 macOS 中确认…")
      : tr("Connecting agents…", "正在接入智能体…");
  }
  if (setup) {
    el("feedback").hidden = false;
    el("feedback").textContent = tr("Confirm in the macOS dialog…", "请在 macOS 弹窗中确认…");
    for (const input of document.querySelectorAll<HTMLInputElement>(".setup input,.setup select,.setup button")) input.disabled = true;
  }
  try {
    const response = await fetch("/desk", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(setup || paid ? 70_000 : action === "usage" ? 15_000 : 4000) });
    if (action === "native" && response.status === 409) {
      joining.textContent = tr("Connection busy or members changed. Review the current agents before trying again.",
        "接入正在进行或成员已变化，请核对当前智能体后重试。");
      prior = "";
      return;
    }
    if (!response.ok) throw new Error();
    const data: State = await response.json();
    if (request !== version) return;
    el("server").textContent = tr("Local desk", "本机在线");
    el("server").className = "flag";
    el("error").hidden = true;
    if (action === "native") {
      joining.hidden = !data.result;
      if (data.result === "cancelled") joining.textContent = tr("Cancelled. No new agents joined.", "已取消，没有新增成员。");
    }
    if (dual.requester) {
      const elapsed = performance.now() - started;
      showCue(data.rehearsal && elapsed < 3000 ? data.rehearsal : { phase: "offline" }, elapsed);
    }
    render(data, setup);
    if (action === "native" && !data.result) el<HTMLDialogElement>("joinPanel").close();
  } catch {
    if (request !== version) return;
    showCue({ phase: "offline" });
    if (setup) el("feedback").hidden = true;
    if (action === "native") joining.hidden = true;
    el("server").textContent = tr("Check desk", "请检查连接");
    el("server").className = "flag offline";
    showInstallations();
    const panel = document.querySelector("dialog[open]");
    if (panel) panel.prepend(el("error"));
    else document.body.append(el("error"));
    el("error").textContent = tr("Could not update. Check that the desk is running and refresh.",
      "更新失败，请确认服务仍在运行并刷新。");
    el("error").hidden = false;
  } finally {
    if (action === "native") {
      gate.checked = false;
      gate.disabled = false;
      launch.disabled = !snapshot?.nativeReady || snapshot.peers.filter(p => p.native).length === 2;
    }
    if (setup) {
      for (const input of document.querySelectorAll<HTMLInputElement>(".setup input,.setup select,.setup button")) input.disabled = false;
      config();
    }
    if (request === version) { busy = false; button("example").disabled = false; }
  }
}
button("install").onclick = () => send("install", undefined, el<HTMLSelectElement>("access").value);
button("usage").onclick = () => send("usage");
button("native").onclick = () => send("native");
button("example").onclick = () => send("example");
config();
if (dual.requester) document.addEventListener("visibilitychange", () => {
  if (!document.hidden) void send();
});
await send();
setInterval(() => { if (!document.hidden) void send(); }, 1200);
