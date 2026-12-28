import type { ownerRoom } from "../scripts/owner-room.ts";

type State = ReturnType<Awaited<ReturnType<typeof ownerRoom>>["state"]>;
const signer = location.protocol === "file:" || location.pathname === "/sign";
let zh = location.hash ? location.hash === "#zh" : navigator.language.startsWith("zh");
const say = (en: string, cn: string) => zh ? cn : en;
const byId = (id: string) => document.getElementById(id)!;
const main = byId("main"), details = byId("details"), error = byId("error");
function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text: string, id = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  if (id) el.id = id;
  parent.append(el);
  return el;
}
function run(task: () => unknown) {
  error.hidden = true;
  Promise.resolve().then(task).catch(() => {
    error.hidden = false;
    error.textContent = say("Could not verify this step. Check the selected member, code and deadline. A room may already be open.",
      "操作未通过。请核对成员、完整代码和有效时间，或检查是否已有房间。");
  });
}
let busy = false;
function button(parent: HTMLElement, id: string, label: string, task: () => unknown, style = "primary") {
  const el = add(parent, "button", label, id);
  el.className = style;
  el.onclick = () => {
    if (busy) return;
    busy = el.disabled = true;
    run(async () => {
      try { await task(); }
      finally { busy = el.disabled = false; }
    });
  };
}
function field(parent: HTMLElement, id: string, label: string, output?: string) {
  add(parent, "label", label).htmlFor = id;
  const area = add(parent, "textarea", "", id);
  area.className = "exchange";
  area.spellcheck = false;
  area.autocomplete = "off";
  area.maxLength = 1500;
  area.rows = output && output.length > 160 ? 4 : 2;
  if (output) {
    area.value = output;
    area.readOnly = true;
    const copy = add(parent, "button", say("Copy", "复制"));
    copy.className = "secondary";
    copy.onclick = () => run(async () => {
      area.select();
      await navigator.clipboard.writeText(output);
      copy.textContent = say("Copied", "已复制");
    });
  }
  return area;
}
const time = (deadline: number) => new Date(deadline).toLocaleTimeString(zh ? "zh-CN" : "en-US");
const describe = (scope: string) => scope === "clean" ? say("First launch offline with an empty cache", "空缓存首次离线启动")
  : say("Offline launch after online setup", "完成联网设置后离线启动");
let token = "", state: State | undefined;
async function post(action: string, value: unknown) {
  const result = await fetch("/room", { method: "POST", headers: { "content-type": "application/json",
    ...(token && { authorization: "Bearer " + token }) }, body: JSON.stringify([action, value]) });
  if (!result.ok) throw new Error();
  const data = await result.json();
  if (action === "close") { token = ""; state = undefined; }
  else { token = data.token ?? token; state = data; }
  render();
}
function requester() {
  if (!state) {
    add(main, "h2", say("1 · Verify two owners", "1 · 核对两位所有者"));
    add(main, "p", say("Collect each public key directly from its owner over a trusted private channel. Check the full keys before starting.",
      "请通过可信的私密渠道分别获取两位所有者的公钥，开始前逐一核对完整公钥。"));
    const a = field(main, "a", "Mira"), b = field(main, "b", "Jules");
    button(main, "start", say("Create a 10-minute room", "创建 10 分钟房间"), () => post("start", [a.value.trim(), b.value.trim()]));
    add(details, "h2", say("Owner instructions", "所有者如何加入"));
    add(details, "p", say("Each owner opens a trusted copy of the offline page in Chrome on their own device. No installation required.",
      "两位所有者分别用自己设备上的 Chrome 打开可信的离线签署页，无需安装项目。"));
    const download = add(details, "a", say("Download offline page", "下载离线签署页"), "download");
    download.href = "/owner.html";
    download.download = "egen-owner.html";
    details.append(" · ");
    const link = add(details, "a", say("Open local signing page ↗", "打开本机签署页 ↗"));
    link.href = "/sign" + (zh ? "#zh" : "#en");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    add(details, "p", say("Relay individual invitations and signed replies privately. Each member uses fixed rules. A browser run needs separate approval within two minutes.",
      "分别私下传递邀请和签名回复。两个成员使用固定规则，每次浏览器检查都需要在两分钟内单独批准。"));
    return;
  }
  const { phase, until, view, pending, invitations } = state;
  add(main, "h2", {
    enroll: say("2 · Collect consent", "2 · 获取接入授权"), check: say("3 · Request one check", "3 · 单次检查授权"),
    review: say("4 · Review draft", "4 · 审阅草稿"), accepted: say("Draft accepted locally", "已在本地验收草稿"),
    stopped: say("Room stopped", "房间已停止"),
  }[phase]);
  add(main, "p", say("Room expires at ", "房间到期时间 ") + time(until));
  if (phase === "enroll" && invitations.length === 1) {
    add(main, "p", (invitations[0]!.name === "Jules" ? "Mira" : "Jules") + say(" joined. Waiting for the other signature.", " 已加入，等待另一位所有者签署。"));
  }
  if (phase === "enroll") for (const { name, request } of invitations) {
    field(main, "invite" + name, say("Send privately to ", "私下发送给 ") + name + say("’s owner", " 的所有者"), request);
  }
  if (pending) {
    add(main, "p", pending.name + " · " + describe(JSON.parse(pending.request)[3]) + " · " + say("Reply by ", "截止 ") + time(pending.deadline));
    field(main, "request", say("Send to the holder’s owner", "发给当前执行者的所有者"), pending.request);
  }
  if (phase === "review") {
    add(main, "p", view.draft!.text);
    button(main, "accept", say("Accept v2 locally", "本地验收 v2"), () => post("accept", view.draft!.version));
  }
  if (phase !== "accepted" && phase !== "stopped") {
    const reply = field(main, "reply", say("Signed reply or withdrawal", "签名回复或撤回码"));
    button(main, "submit", say("Verify reply", "验证回复"), () => post("reply", reply.value.trim()));
  }
  button(main, "close", say("End and clear room", "结束并清除房间"), () => post("close", null), "remove");
  add(details, "h2", say("Shared activity", "公开动态"));
  if (view.draft) {
    add(details, "p", "v" + view.draft.version + " · " + view.draft.text);
    add(details, "p", view.draft.sources.join(" · "), "sources");
  }
  for (const event of view.events) add(details, "p", event.actor + " · " + event.message);
}

let key: CryptoKey, pin = "", name = "", identity = "", output = "", ended = false;
let proposal: { raw: string; deadline: number; scope?: string; ticket?: string; statement?: string; id: string } | undefined;
const challenge = (v: unknown) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
function fresh(deadline: number, ms: number) {
  const now = Date.now();
  if (!Number.isSafeInteger(deadline) || deadline <= now || deadline > now + ms) throw new Error();
}
function inspect(raw: string) {
  proposal = undefined;
  const input = JSON.parse(raw);
  if (!Array.isArray(input)) throw new Error();
  if (!identity && input.length === 4 && input[0] === "join" && input[1] === pin && challenge(input[3])) {
    const statement = input[2];
    const data = JSON.parse(statement);
    const member = data[6], deadline = data[7], id = data[8];
    const expected = JSON.stringify(["Egen Swarm local enrollment v2", "release", "offline",
      name === "Mira" ? "Owner-A" : "Owner-B", name, 1, member, deadline, id,
      { actions: ["claim", "dispatch", "challenge", "draft"], execution: "ask", runs: 2, modelCalls: 0,
        backends: [], cleanEnvironments: null, reminder: null }]);
    if (statement !== expected || !challenge(id) || typeof member !== "string"
      || !/^MCowBQYDK2VwAyEA[A-Za-z0-9+/]{43}=$/.test(member) || member === pin) throw new Error();
    fresh(deadline, 600_000);
    proposal = { raw, deadline, statement, ticket: input[3], id };
  } else if (identity && input.length === 6 && input[0] === "check" && input[1] === identity
    && typeof input[2] === "string" && /^[a-f0-9-]{36}$/.test(input[2])
    && ["clean", "workaround"].includes(input[3]) && input[4] === 1) {
    fresh(input[5], 120_000);
    proposal = { raw, deadline: input[5], scope: input[3], id: identity };
  } else throw new Error();
  output = "";
  render();
}
async function sign(value: string) {
  const signature = await crypto.subtle.sign("Ed25519", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}
async function answer(action: string) {
  const request = proposal;
  if (action !== "stop") fresh(request!.deadline, request!.scope ? 120_000 : 600_000);
  const proof = action === "join" ? [await sign(request!.statement!), await sign("Egen Swarm local approval v1/" + request!.ticket)]
    : await sign(JSON.stringify(["Egen Swarm owner reply v1", action === "stop" ? identity || request!.id : request!.raw, action]));
  output = JSON.stringify([name, action, proof]);
  if (action === "join") identity = request!.id;
  ended = action === "stop" || action === "deny";
  proposal = undefined;
  render();
}
function owner() {
  add(main, "h2", name || say("Choose your member", "选择你的成员"));
  if (!name) {
    for (const member of ["Mira", "Jules"]) button(main, member, member, async () => {
      const pair = await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"]) as CryptoKeyPair;
      key = pair.privateKey;
      pin = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey))));
      name = member;
      render();
    });
  } else if (!ended && !proposal) {
    if (!identity) field(main, "pin", say("Give this public key to the requester", "把此公钥交给请求人"), pin);
    const input = field(main, "code", identity ? say("Check request", "检查请求码") : say("Private invitation", "私密邀请"));
    button(main, "inspect", say("Review request", "查看请求"), () => inspect(input.value.trim()));
  } else if (proposal) {
    add(main, "p", (proposal.scope ? describe(proposal.scope) : say("Join release / offline", "加入 release / offline"))
      + " · " + say("Until ", "截止 ") + time(proposal.deadline));
    if (proposal.scope) {
      button(main, "allow", say("Allow once", "允许一次"), () => answer("allow-once"));
      button(main, "deny", say("Deny", "拒绝"), () => answer("deny"), "remove");
    } else {
      add(main, "p", say("Claim work, challenge a claim, submit drafts and request up to two separately approved checks. Zero model calls.",
        "允许认领、质疑、提交草稿及申请最多两次单独审批的检查。模型调用次数为零。"));
      button(main, "join", say("Sign enrollment", "签署接入授权"), () => answer("join"));
    }
  }
  if (!ended && (identity || proposal)) button(main, "stop", say("Sign withdrawal", "签署撤回"), () => answer("stop"), "remove");
  add(details, "h2", output ? say("Send your reply", "发送你的回复") : say("Your consent", "你的授权"));
  if (output) field(details, "output", say("Return privately to the requester", "私下发回给请求人"), output);
  add(details, "p", say("Each check runs only against the host’s local demo in Chrome. A reply or withdrawal takes effect when the requester submits it. Closing this tab loses your key.",
    "检查仅在主机的 Chrome 上运行演示应用。回复或撤回需请求人提交后才生效。关闭此标签页会丢失密钥。"));
}
function render() {
  document.documentElement.lang = zh ? "zh" : "en";
  byId("language").textContent = zh ? "English" : "中文";
  byId("role").textContent = signer ? say("Owner", "所有者") : say("Requester", "请求人");
  byId("title").textContent = signer ? say("Decide what your member can do", "决定你的成员可以做什么") : say("Two owners, one draft", "两位所有者，一份草稿");
  byId("intro").textContent = signer ? say("The signing key stays in this tab. Keep it open.", "签名私钥只保留在此标签页，请保持页面打开。")
    : say("Can we say the app works offline? Test the claim before accepting a sentence.", "这款应用可以离线使用吗？先检查，再验收一句话。");
  byId("foot").textContent = say("Local exercise · Keep this tab open · No model calls or publishing", "本地演练 · 请保持页面打开 · 不调用模型，不对外发布");
  main.replaceChildren();
  details.replaceChildren();
  if (signer) owner(); else requester();
}
byId("language").onclick = () => { if (!busy) { zh = !zh; render(); } };
render();
