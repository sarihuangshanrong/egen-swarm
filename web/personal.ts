import type { PersonalState } from "../scripts/personal.ts";

const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const input = el("finish") as HTMLInputElement;
const clients = ["hermes", "openclaw"] as const;
const names = { hermes: "Hermes", openclaw: "OpenClaw" };
const zh = location.hash === "#zh" || (!location.hash && (localStorage.getItem("language") ?? navigator.language).startsWith("zh"));
const t = (en: string, cn: string) => zh ? cn : en;
if (zh) {
  document.documentElement.lang = "zh-CN";
  document.title = "个人工作台 · Egen Swarm";
  for (const item of document.querySelectorAll<HTMLElement>("[data-zh]")) item.textContent = item.dataset.zh!;
  button("lang").textContent = "EN";
}
(el("home") as HTMLAnchorElement).href = t("/#en", "/#zh");
button("lang").onclick = () => {
  location.hash = t("zh", "en");
  location.reload();
};

let state: PersonalState | undefined;
let selected: typeof clients[number] = "hermes";
let writing = false;
let sequence = 0;
let timer: number;

function render(data: PersonalState) {
  const { status, client, trip, previous, elapsed } = data;
  const pending = status === "pending";
  const edited = input.value !== data.finish;
  const show = !edited && trip;
  document.body.dataset.status = status;
  document.body.dataset.linked = String(!!client);
  for (const id of clients) {
    button(id).hidden = !!client && id !== client;
    button(id).disabled = !!client || !data.clients[id];
    button(id).setAttribute("aria-pressed", String(id === (client ?? selected) && data.clients[id]));
    button(id).title = data.clients[id] ? "" : t("Client unavailable on this Mac", "本机客户端不可用");
  }
  button("connect").hidden = !!client;
  button("connect").disabled = !data.clients[selected];
  el("missing").hidden = clients.some(id => data.clients[id]);
  button("revoke").hidden = !client;
  button("ask").disabled = !client || pending;
  input.disabled = pending;
  for (const preset of document.querySelectorAll<HTMLButtonElement>("[data-time]")) preset.disabled = pending;
  button("decline").hidden = !show || status !== "answered";
  for (const [id, time] of [["first", "18:55"], ["last", "19:20"]] as const) {
    const chosen = show && trip.train === time;
    el(id).parentElement!.classList.toggle("chosen", !!chosen);
    el(id).textContent = !show ? t("Departure", "发车") : time < trip.arrival ? t("Too late", "赶不上")
      : !chosen ? t("Later", "备选") : t("Earliest", "最早可乘");
  }
  el("by").textContent = client ? names[client] + t(" · Read only", " · 只读已接入")
    + (elapsed !== null && !edited ? "　/　" + (elapsed / 1000).toFixed(1) + " s" : "") : "";
  el("change").textContent = el("why").textContent = "";
  let title = t("Choose your agent to begin", "选择一位出行助手，授权后开始");
  if (status === "revoked") title = t("Access revoked. No more requests.", "授权已撤销，已停止请求");
  if (client) title = t("Ready for your question", "可以询问回程方案了");
  if (pending) title = t("Checking both trains…", "正在核对两班车…");
  else if (!edited && ["failed", "invalid", "timeout"].includes(status)) {
    title = status === "invalid" ? t("Answer failed the timetable check", "回答未通过时刻表校验")
      : status === "timeout" ? t("No answer within 30 seconds", "30 秒内未收到结果")
      : t("Check the local client and Magpie route", "请检查本机客户端与 Magpie 模型服务");
    el("why").textContent = t("No automatic retry. The provider may already have charged for this request.", "不会自动重试。本次请求可能已计费。");
  } else if (show) {
    title = trip.train ? t("Take the " + trip.train + " train", "建议乘坐 " + trip.train + " 的车")
      : t("Neither train is reachable", "两班车都赶不上");
    if (status === "declined") title = t("Declined · No further action", "已拒绝建议，不会继续操作");
    el("why").textContent = trip.finish + t(" finish + 10 min walk = ", " 结束 + 步行 10 分钟 = ") + trip.arrival
      + t(" arrival.", " 到站。") + (trip.arrival > "18:55" ? t(" The 18:55 has left.", "已错过 18:55。") : "");
    if (previous && previous.finish !== trip.finish) {
      const none = t("no train", "无可乘班次");
      el("change").textContent = t("Finish ", "结束时间 ") + previous.finish + " → " + trip.finish
        + t(" · Earliest ", "　/　最早班次 ") + (previous.train ?? none) + " → " + (trip.train ?? none);
    }
  }
  el("answer").textContent = title;
}

async function send(action = "state", fields = {}) {
  if (writing) return;
  const request = ++sequence;
  writing = action !== "state";
  clearTimeout(timer);
  try {
    const res = await fetch("/personal", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(action === "state" ? { action } : action === "revoke" ? { action, grant: state?.grant }
        : { action, version: state?.version, ...fields }),
      signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error();
    const next: PersonalState = await res.json();
    if (request !== sequence) return;
    if (!state && !next.clients.hermes) selected = "openclaw";
    if (!state || next.status === "pending" || (next.status === "revoked" && state.grant)
      || next.finish !== state.finish) input.value = next.finish;
    state = next;
    render(next);
    el("error").hidden = true;
  } catch {
    if (request !== sequence) return;
    el("error").hidden = false;
    el("error").textContent = t("Could not confirm the current state. Reload before trying again.", "状态可能已改变，请刷新核对后再操作。");
    button("ask").disabled = true;
    button("connect").disabled = true;
  } finally {
    if (request === sequence) {
      writing = false;
      if (state?.status === "pending") timer = window.setTimeout(() => send(), 250);
    }
  }
}
for (const id of clients) {
  button(id).prepend((el("face-" + id) as HTMLTemplateElement).content.cloneNode(true));
  button(id).onclick = () => { selected = id; if (state) render(state); };
}
for (const preset of document.querySelectorAll<HTMLButtonElement>("[data-time]")) {
  preset.onclick = () => { input.value = preset.dataset.time!; if (state) render(state); };
}
input.oninput = () => { if (state) render(state); };
button("connect").onclick = () => send("connect", { client: selected });
button("revoke").onclick = () => send("revoke");
button("decline").onclick = () => send("decline");
document.querySelector("form")!.onsubmit = event => {
  event.preventDefault();
  if (writing || button("ask").disabled) return;
  button("ask").disabled = true;
  void send("ask", { finish: input.value });
};
window.addEventListener("focus", () => send());
void send();
