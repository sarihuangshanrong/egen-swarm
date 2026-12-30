import { releaseDecision, withdrawalSummary } from "./decision.ts";
import { acceptedStatement, reviewStatement, stoppedReviewStatement, type Verdict } from "../src/owner-outcome.ts";
import { chooseFolder, folderPicker } from "./owner-folder.ts";
import { answerStatement, deviceProtocol, DeviceVersionError, parseInvitation, stoppedStatement, type DeviceMode } from "../src/owner-device.ts";
import type { ownerRoom } from "../scripts/owner-room.ts";
import type { DevicePrices } from "../scripts/desk-usage.ts";
import type { Installation } from "../scripts/client-installation.ts";

type State = ReturnType<Awaited<ReturnType<typeof ownerRoom>>["state"]>;
const deviceMode = document.body.dataset.mode as DeviceMode | undefined;
const localOwner = document.body.dataset.owner;
const checkClient = !!deviceMode && document.body.hasAttribute("data-check-client");
let installation: Installation | "checking" | "unavailable" = "checking";
const signer = !!deviceMode || location.protocol === "file:" || location.pathname === "/sign";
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
let busy: HTMLButtonElement | undefined;
function button(parent: HTMLElement, id: string, label: string, task: () => unknown, style = "primary") {
  const el = add(parent, "button", label, id);
  el.className = style;
  el.onclick = () => {
    if (busy || withdraw.disabled || delivering || stopping) return;
    // This read owns only its button. A new view detaches its result,
    // so switching language or clearing the room need not wait for it.
    if (id !== "checkStopped") busy = el;
    el.disabled = true;
    const old = el.textContent;
    if (id === "clarify") el.textContent = say("Waiting for volunteers…", "正在等待成员自愿认领…");
    if (id === "submit") el.textContent = say("Verifying and waiting for members…", "正在验证并等待成员响应…");
    if ((id === "join" && deviceMode === "zcode") || (id === "start" && document.querySelector("input:checked"))) el.textContent = say("Confirm on your Mac…", "请在本机确认…");
    run(async () => {
      try { await task(); }
      finally {
        if (busy === el) busy = undefined;
        el.disabled = false;
        el.textContent = old;
      }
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
      if (id === "output" && (area !== byId("output") || (replyWindow && !validWindow()))) return;
      if (id === "request") {
        refreshClock?.();
        if (area !== byId("request") || !state?.pending || windowClosed(state.pending)) return;
      }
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
// A local clock can rule out a reply. Only the host can accept one.
class ClockError extends Error {}
class WrongAdmission extends Error {}
class AlreadySigned extends Error {}
// This tab has one admission. Keep only operation IDs after clearing
// a reply so a repeated request cannot prompt for another decision.
const allowedChecks = new Set<string>();
let replyWindow: { raw: string; operation: string; scope: string; deadline: number; end: number; expired: boolean; hiddenReply?: string } | undefined;
let refreshClock: (() => void) | undefined;
let ticking: number | undefined;
function validWindow() {
  refreshClock?.();
  return !replyWindow?.expired;
}
for (const event of ["pageshow", "focus"]) window.addEventListener(event, () => refreshClock?.());
for (const event of ["visibilitychange", "resume"]) document.addEventListener(event, () => refreshClock?.());

// A clock change must not make this tab offer an expired code again.
// The room verifies its own deadline and still accepts a separate withdrawal.
let closedRequest: string | undefined;
function windowClosed(check: NonNullable<State["pending"]>) {
  return check.request === closedRequest || Date.now() >= check.deadline;
}
function countdown(member: string, deadline: number) {
  const clock = add(main, "div", "", "deadline");
  clock.setAttribute("role", "timer");
  add(clock, "strong", member);
  const remaining = add(clock, "span", "");
  function update() {
    // A queued tick from an old request must not rewrite a stopped room.
    if (!clock.isConnected) return;
    const left = deadline - Date.now();
    const windowLeft = replyWindow ? Math.min(left, replyWindow.end - performance.now()) : left;
    const skew = signer && left > 120_000;
    const pending = !signer && state?.pending;
    const closed = skew || replyWindow?.expired || (pending && windowClosed(pending));
    const seconds = closed ? 0 : Math.max(0, Math.ceil(windowLeft / 1000));
    clock.classList.toggle("urgent", seconds <= 30);
    const dial = byId("approvalDial")?.querySelector("circle");
    if (dial) {
      dial.setAttribute("stroke-dashoffset", String(120 - Math.min(120, seconds)));
      dial.classList.toggle("urgent", seconds <= 30);
    }
    remaining.textContent = seconds ? say("Reply in ", "剩余 ") + Math.floor(seconds / 60)
      + ":" + String(seconds % 60).padStart(2, "0") : skew
      ? say("Check device time", "请核对设备时间") : say("Check expired", "检查授权已过期");
    if (!seconds) {
      clearInterval(ticking);
      if (pending && pending.request !== closedRequest) {
        closedRequest = pending.request;
        render();
        return;
      }
      const claim = !signer && state?.phase === "check" && main.querySelector('[data-step="claim"] p');
      if (claim) claim.textContent = say("The approval window closed on this device. No launch was recorded.", "本机授权窗口已关闭，尚无启动记录。");
      if (!signer || dial || (replyWindow && !ended)) {
        const face = byId(member === "Mira" ? "leftFace" : "rightFace");
        face.classList.remove("pending", "waiting");
        byId(face.id + "State").textContent = say("Window closed", "授权窗口已关闭");
      }
      if (signer && replyWindow) {
        replyWindow.expired = true;
        if (dial) {
          byId("title").textContent = name + say(" can no longer run this check", " 的检查授权已截止");
          byId("intro").textContent = say("Check the room status with the requester. Keep this tab open.",
            "请向请求人核对房间状态，并保留当前标签页。");
        }
        byId("allow")?.remove();
        byId("deny")?.remove();
        if (output || replyWindow.hiddenReply) {
          replyWindow.hiddenReply = undefined;
          output = "";
          if (!ended) signedCheckHeader();
          details.replaceChildren();
          add(details, "h2", say("Reply unavailable", "回复已失效"));
          add(details, "p", denied ? say("The reply window closed. You can still verify a receipt for a denial the host received in time.",
            "回复已过期。若主机已及时收到拒绝，仍可在此核验回执。") : say("The host has not confirmed this decision. Check the requester’s screen.",
            "此页无法确认决定是否生效，请查看请求人页面。"));
        }
      }
    }
  }
  refreshClock = update;
  ticking = window.setInterval(update, 500);
}
let token = "", state: State | undefined, uncertain = false;
type Progress = ReturnType<Awaited<ReturnType<typeof ownerRoom>>["progress"]>;
let lastSeen: Progress;
function readProgress(value: unknown): Progress {
  if (!value || typeof value !== "object" || !("phase" in value)) return;
  if (value.phase === "working") return { phase: "working" };
  if (value.phase !== "running" || !("member" in value) || !("scope" in value)) return;
  const { member, scope } = value;
  if ((member === "Mira" || member === "Jules") && (scope === "clean" || scope === "workaround"))
    return { phase: "running", member, scope };
}
let revision = 0;
let actorFilter = "All";
let failure: ReturnType<Awaited<ReturnType<typeof ownerRoom>>["failure"]>;
// The page knows that it submitted a reply, not whether it reached the
// room or started work. Keep the withdrawal control independent.
let submitted: State["pending"];
async function post(action: string, value: unknown) {
  if (action !== "reply" || !state?.pending) return exchangeRoom(action, value);
  const pending = state.pending;
  if (windowClosed(pending)) return render();
  const draft = (byId("reply") as HTMLTextAreaElement | null)?.value;
  submitted = pending;
  render();
  try {
    await exchangeRoom(action, value);
  } finally {
    if (submitted === pending) {
      submitted = undefined;
      // Restore the same request and deadline after a rejected reply.
      if (state?.pending === pending && !uncertain) {
        render();
        const reply = byId("reply") as HTMLTextAreaElement | null;
        if (reply && draft) reply.value = draft;
      }
    }
  }
}
function roomRequest(action: string, value: unknown, signal?: AbortSignal) {
  return fetch("/room", { method: "POST", signal, headers: { "content-type": "application/json",
    ...(token && { authorization: "Bearer " + token }) }, body: JSON.stringify([action, value]) }).catch(() => undefined);
}

// Compare the public steps only. Never replace the original review or request another check.
function compareStoppedRoom(note: HTMLElement, history: State["history"], withdrawals: number) {
  const row = add(note, "div", "", "stoppedComparison");
  const result = add(row, "span", say("Reads the room record without repeating a check.", "只读取房间记录，不会重新检查。"), "stoppedResult");
  const steps = ({ phase, checks, draft, checkClaim, evidenceRequests, retestOnRequest }: State["history"]) =>
    JSON.stringify({ phase, checks, draft, checkClaim, evidenceRequests, retestOnRequest });
  function discrepancy(current: State["history"]["contributors"]) {
    const original = history.contributors;
    const labels = { draft: say("Draft", "起草"), clean: say("First launch", "首次启动"),
      challenge: say("Challenge", "质疑"), workaround: say("Retest", "设置后复测") };
    if (original && current) {
      const keys = Object.keys(labels) as (keyof typeof labels)[];
      const changed = keys.filter(key => current[key] !== original[key]);
      const step = changed.length === 1 && changed[0];
      if (step && original[step] != null) {
        const member = ["Mira", "Jules"][original[step]];
        return say("Records differ. " + labels[step] + " was credited to " + member + " here. Check the original receipt.",
          labels[step] + "的参与者记录不一致。本页记录为 " + member + "，请核对原回执。");
      }
    }
    return say("Records differ. Keep this review and check the original receipt.", "记录有差异，请保留本页并核对原回执。");
  }
  button(row, "checkStopped", say("Compare with room record", "核对房间记录"), async () => {
    result.dataset.status = "checking";
    result.textContent = say("Reading the room record…", "正在读取房间记录…");
    const response = await roomRequest("report", null, AbortSignal.timeout(5000));
    const report = response?.ok && await response.json().catch(() => undefined);
    if (!result.isConnected) return;
    if (report?.format !== "egen.owner-room.v1" || !report.checks || !report.draft) {
      result.dataset.status = "unavailable";
      result.textContent = say("Could not read the room. This review is unchanged.", "无法读取房间记录，已保留原记录。");
    } else if (report.withdrawals !== withdrawals || report.verifiedDeliveries !== 0 || steps(report) !== steps(history)) {
      result.dataset.status = "different";
      result.textContent = discrepancy(undefined);
    } else if (JSON.stringify(report.contributors) !== JSON.stringify(history.contributors)) {
      result.dataset.status = "different";
      result.textContent = discrepancy(report.contributors);
    } else {
      result.dataset.status = "same";
      result.textContent = time(Date.now()) + (history.checks.workaround.unresolved
        ? say(" · Records match. The retest still has no confirmed result.", " · 记录一致，复测结果仍未确认。")
        : say(" · Records match. First launch still has no confirmed result.", " · 记录一致，首次启动结果仍未确认。"));
    }
  }, "secondary");
}

async function exchangeRoom(action: string, value: unknown) {
  const before = revision;
  const result = await roomRequest(action, value);
  const data = result?.ok && await result.json().catch(() => undefined);
  const conflict = action === "state" && result?.status === 409
    ? await result.json().catch(() => undefined) : undefined;
  // An earlier enrollment, check or status response can arrive after a stop.
  if (before !== revision) return;
  if (result && !result.ok && (action !== "state" || result.status !== 409)) {
    if (action === "state" && lastSeen) { lastSeen = undefined; render(); }
    throw new Error();
  }
  if (action === "report" || action === "playback") {
    const html = action === "playback";
    if (html ? typeof data?.html !== "string" : data?.format !== "egen.owner-room.v1") throw new Error();
    const file = html ? new Blob([data.html], { type: "text/html;charset=utf-8" })
      : new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = html ? "egen-room.html" : "egen-room-" + data.phase + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    return;
  }
  if (action === "withdraw" || (data?.phase === "stopped" && state?.phase !== "stopped") || action === "close") {
    revision++;
    busy = undefined;
  }
  if (!data) {
    if (!token || action === "close") throw new Error();
    // Keep the capability in this tab only. A lost reply may follow a
    // successful write. Read the room before showing any further actions.
    lastSeen = readProgress(conflict?.progress);
    uncertain = true;
    render();
    return;
  }
  lastSeen = undefined;
  uncertain = false;
  if (data.receipts?.length > (state?.receipts.length ?? 0)) {
    withdrawal.value = "";
    interrupt.open = false;
  }
  failure = data.failure ? data : undefined;
  if (failure || action === "close") for (const member of links.keys()) unlink(member);
  if (failure) { state = undefined; revision++; }
  else if (action === "close") { token = ""; state = undefined; actorFilter = "All"; }
  else { token = data.token ?? token; state = data; }
  if (state?.pending?.request !== manualCheck) manualCheck = undefined;
  if (state?.pending?.request !== closedRequest) closedRequest = undefined;
  render();
  // Offer newly available envelopes after the submitting control releases
  // its lock. A replaced snapshot must not trigger a stale transfer.
  if (links.size && state) window.setTimeout(() => {
    if (state === data && !uncertain) pollFolders();
  }, 0);
}
// A separate control stays usable during a request or a lost response.
// It only accepts a withdrawal, never a second approval or enrollment.
const interrupt = byId("interrupt") as HTMLDetailsElement;
const withdrawal = byId("withdrawCode") as HTMLTextAreaElement;
const withdraw = byId("withdrawNow") as HTMLButtonElement;
withdraw.onclick = () => {
  withdraw.disabled = true;
  run(async () => {
    try { await post("withdraw", withdrawal.value.trim()); }
    finally { withdraw.disabled = false; }
  });
};
function withdrawalControl() {
  const another = state?.phase === "stopped" && state.receipts.length === 1;
  interrupt.hidden = !state?.canWithdraw;
  if (interrupt.hidden) {
    withdrawal.value = "";
    interrupt.open = false;
    return;
  }
  byId("withdrawLabel").textContent = another ? say("Confirm the other owner’s withdrawal", "确认另一位所有者的撤回")
    : say("Submit an owner’s withdrawal", "提交所有者撤回码");
  byId("withdrawNote").textContent = another
    ? say("The room has stopped. An additional signed withdrawal gets its own receipt.",
      "房间已停止。另一位所有者也可以提交签名撤回码，获取自己的回执。")
    : say("Available while agents are working. A verified withdrawal stops the room. Requests already sent may still be billed.",
    "智能体工作时也可提交。验证撤回签名后，房间会停止。已发出的请求仍可能收费。");
  byId("withdrawPrompt").textContent = say("Signed withdrawal from either owner", "任一所有者签署的撤回码");
  withdraw.textContent = another ? say("Verify withdrawal", "验证撤回") : say("Verify and stop", "验证并停止");
}
type Link = Awaited<ReturnType<typeof chooseFolder>>;
const links = new Map<string, Link>();
const reading = new Set<Link>();
// A device still needs its folder for future offers and stop notices.
// Manual transfer of one check must not change its model route.
let manualCheck: string | undefined;
let delivering = false, stopping = false;
function unlink(member: string) {
  links.get(member)?.close();
  links.delete(member);
}
function restoreEdit(field: HTMLTextAreaElement, next: HTMLTextAreaElement) {
  next.value = field.value;
  next.setSelectionRange(field.selectionStart, field.selectionEnd, field.selectionDirection);
}
// A folder change redraws the form even when the room is still waiting
// for the same approval. Keep edits local to this synchronous redraw.
function renderFolderChange() {
  const pending = state?.pending;
  const reply = pending && !submitted && !uncertain ? byId("reply") : null;
  const focused = reply === document.activeElement;
  render();
  const next = byId("reply");
  if (pending !== state?.pending || !(reply instanceof HTMLTextAreaElement)
    || !(next instanceof HTMLTextAreaElement)) return;
  restoreEdit(reply, next);
  if (focused) next.focus({ preventScroll: true });
}
function manual(member: string) {
  disableDevice();
  unlink(member);
  renderFolderChange();
  error.hidden = false;
  error.textContent = member + say(" · Folder unavailable or unexpected file. Check the room before exchanging codes manually.",
    " · 文件夹不可用或文件不匹配。请先核对房间状态，再手动传码。");
}
const incompatible = new Set<string>();
const version = deviceProtocol.split(".").at(-1)!;
function deviceLabel(mode: DeviceMode) {
  return say("Owner device ", "所有者设备 ") + version + (mode === "zcode"
    ? say(" · up to 3 paid ZCode calls", " · ZCode 最多 3 次付费调用")
    : say(" · scripted rehearsal", " · 脚本演练"));
}
function versionIssue(parent: HTMLElement, member: string) {
  const message = add(parent, "p", member + say(" · Device versions differ. Update both Macs to the same Egen Swarm build (device ",
    " · 设备协议不一致。请在两台 Mac 上使用同一版 Egen Swarm（设备协议 ") + version
    + say("). Restart both pages and reconnect with a new key and empty folder.", "），重启两端页面，用新公钥和空文件夹重新接入。"),
    "versionIssue" + member);
  message.setAttribute("role", "alert");
  message.className = "versionIssue";
}
function syncHostedOptions() {
  const selected = ["Mira", "Jules"].filter(member => (byId("use" + member) as HTMLInputElement)?.checked);
  for (const id of ["specificInvitation", "retestOnRequest"]) {
    const box = byId(id) as HTMLInputElement | null;
    if (!box) continue;
    const available = id === "specificInvitation" ? selected.length > 0 : selected.length === 2;
    const recipients = selected.join(" + ");
    if (!available || box.dataset.recipients !== recipients) box.checked = false;
    box.dataset.recipients = recipients;
    box.disabled = !available;
    box.parentElement!.hidden = !available;
    if (id === "specificInvitation" && available) {
      box.parentElement!.querySelector("p")!.textContent = recipients + say(
        " can request a browser check without local tools. The host runs it after owner approval.",
        " 无需自备工具，认领只会发起申请。所有者批准后，由主机运行浏览器检查。");
    }
  }
}
function syncRoutes() {
  const local = [...links.values()].some(link => link.mode);
  for (const member of ["Mira", "Jules"]) {
    const mode = links.get(member)?.mode;
    const choice = byId("use" + member) as HTMLInputElement | null;
    if (choice) {
      if (local) choice.checked = false;
      choice.disabled = local;
    }
    const label = byId("mode" + member);
    if (label) label.textContent = mode ? deviceLabel(mode) : choice?.checked
      ? say("Up to 3 paid calls", "最多 3 次付费调用") : say("Rules · 0 model calls", "固定规则 · 0 次模型调用");
  }
  syncHostedOptions();
}
// File System Access promises can outlive the page action. Release the UI
// immediately on cancellation and never let a late result attach a folder.
let openingFolder: AbortController | undefined;
window.addEventListener("pagehide", () => openingFolder?.abort());
async function waitForFolder<T>(wrap: HTMLElement, member: string, inputs: HTMLTextAreaElement[],
  task: (signal: AbortSignal, status: (text: string) => void) => Promise<T>) {
  const pending = new AbortController();
  const { signal } = pending;
  openingFolder = pending;
  wrap.querySelector(".folderWait")?.remove();
  const note = add(wrap, "p", "", "folderWait" + member);
  note.className = "folderWait";
  note.setAttribute("role", "status");
  const status = (text: string) => { if (!signal.aborted) note.textContent = member + " · " + text; };
  // The regular action buttons are locked while a task is pending.
  const stop = add(wrap, "button", say("Stop waiting", "停止等待"), "cancelFolder" + member);
  stop.className = "secondary";
  stop.onclick = () => pending.abort();
  const edited = () => pending.abort();
  for (const field of inputs) field.addEventListener("input", edited);
  const cancelled = new Promise<undefined>(resolve => signal.addEventListener("abort", () => resolve(undefined), { once: true }));
  try {
    const result = await Promise.race([task(signal, status), cancelled]);
    if (!signal.aborted && wrap.isConnected) return result;
  } finally {
    if (openingFolder === pending) openingFolder = undefined;
    for (const field of inputs) field.removeEventListener("input", edited);
    const focused = document.activeElement === stop;
    stop.remove();
    if (signal.aborted) {
      note.textContent = member + (signer
        ? say(" · Stopped waiting. A key file may remain. Choose a new empty folder.",
          " · 已停止等待。原文件夹可能留有公钥文件，请改选新的空文件夹。")
        : say(" · Stopped waiting. Check the key before starting. No room was created.",
          " · 已停止等待，未创建房间。开始前请核对公钥。"));
      if (focused) { note.tabIndex = -1; note.focus(); }
    } else note.remove();
  }
}

function connectFolder(parent: HTMLElement, member: string, input?: HTMLTextAreaElement) {
  if (!folderPicker()) return;
  const wrap = add(parent, "div", "", "link" + member);
  wrap.className = "folder";
  function show() {
    wrap.replaceChildren();
    const link = links.get(member);
    if (input) {
      input.readOnly = !!link;
      if (link) input.value = link.pin;
      updateKeys();
      syncRoutes();
    }
    if (link) {
      add(wrap, "strong", member + say(" · Private folder connected", " · 已连接私密文件夹"));
      // The requester can still see a healthy local folder after the
      // remote signer has lost theirs. Only an accepted result can
      // switch a device to manual review without affecting decisions.
      const review = link.mode && !input && (signer ? !!accepted
        : state?.outcomes.some(o => o.name === member && !o.verdict));
      if (link.mode && !input) {
        const pending = state?.pending;
        if (pending?.name === member && !windowClosed(pending) && manualCheck !== pending.request) {
          button(wrap, "manualCheck", say("Enter signed reply", "手动输入签名回复"), () => {
            manualCheck = pending.request;
            render();
            byId("reply").focus();
          }, "secondary");
        }
        if (!review && !ended && state?.denial?.name !== member && !state?.receipts.some(r => r.name === member)) return;
      }
      button(wrap, "unlink" + member, review
        ? say("Manual review for " + member, member + " 改用手动复核") : say("Switch to manual", "改用手动传码"), () => {
        unlink(member);
        if (input) { input.value = ""; show(); }
        else {
          renderFolderChange();
          // A repeated Enter must never cast a vote after navigation.
          if (review) (signer ? byId("output") ?? byId("acceptedOutcome") : byId("outcome" + member))?.focus();
        }
      }, "secondary");
      return;
    }
    if (incompatible.has(member)) versionIssue(wrap, member);
    button(wrap, "folder" + member, signer ? say("Choose empty folder", "选择空文件夹")
      : say("Read key from folder", "从文件夹接入"), async () => {
      try {
        const before = input?.value;
        const linked = await waitForFolder(wrap, member, input ? [input] : [], (signal, status) => {
          status(say("Choose a private folder in Chrome.", "请在 Chrome 中选择私密文件夹。"));
          return chooseFolder(member, signer ? pin : undefined, deviceMode, signal, step => {
            status(step === "check" ? say("Checking folder contents…", "正在核对文件夹内容…")
              : step === "write" ? say("Saving the public key…", "正在保存公钥…")
              : say("Reading the public key…", "正在读取公钥…"));
          });
        });
        if (!linked || input?.value !== before) return;
        if ([...links.values()].some(other => other.pin === linked.pin)) throw new Error();
        incompatible.delete(member);
        links.set(member, linked);
        linked.watch(() => {
          if (links.get(member) !== linked) return;
          if (linked.mode && !signer) void relayChoices();
          pollLink(linked);
        });
        if (signer) render(); else show();
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        if (input && cause instanceof DeviceVersionError) return resetFolder(member, input, cause);
        error.hidden = false;
        error.textContent = member + (signer ? say(" · Choose a new empty private folder.", " · 请选择新的空白私密文件夹。")
          : say(" · Choose this owner’s folder containing only their new key.", " · 请选择仅含这位所有者新公钥的文件夹。"));
      }
    }, deviceMode ? "primary" : "secondary");
  }
  show();
}
function resetFolder(member: string, input: HTMLTextAreaElement, cause: unknown) {
  unlink(member);
  input.value = "";
  const paid = byId("use" + member) as HTMLInputElement | null;
  if (paid) paid.checked = false;
  if (cause instanceof DeviceVersionError) incompatible.add(member);
  else {
    error.hidden = false;
    error.textContent = member + say(" · Folder changed or unavailable. Reconnect and verify the new key.",
      " · 文件夹已变更或不可用。请重新接入并核对新公钥。");
  }
  byId("link" + member).remove();
  connectFolder(input.parentElement!, member, input);
  byId("folder" + member).focus();
}
function folderStatus() {
  if (!links.size) return;
  const box = add(main, "section", "", "folderStatus");
  for (const member of links.keys()) connectFolder(box, member);
  if (!signer && state?.pending && windowClosed(state.pending)) return;
  const manualReply = signer ? transfer === "manual" && !!output && !!replyWindow : !!manualCheck;
  add(box, "p", manualReply ? say("Using a code for this reply. Keep the folder connected for other messages.",
    "本次回复改用手动传码。请保留文件夹连接以收发其他消息。") : say("Signed replies travel automatically. Keep both tabs open. Files remain until you remove them.",
    "已签署的回复会自动传递。请保持双方页面打开，文件需自行清理。"));
}

// Only an owner-operated loopback page can invoke a local client. The
// downloadable page and /sign retain their no-network policy.
const openings = ["draft", "clean", "workaround"] as const;
type Opening = typeof openings[number];
type Decision = "deciding" | "offer" | "wait" | "failed" | "interrupted";
const decisions = new Map<Opening, Decision>();
const unavailable = new Set<Opening>();
const noRequest = new Set<Opening>();
type Estimate = { turns: number; attempts: number; matched: number | null; usd: number | null; checked: boolean; breakdown?: DevicePrices };
let capability = "", readToken = "", readingUsage = false, usageRevision = 0;
let estimate: Estimate | undefined, readError = false;
function coverageNote(turns: number, attempts: number, matched: number | null) {
  if (!attempts || matched !== attempts || turns <= attempts) return "";
  const skipped = turns - attempts;
  return say(skipped + (skipped === 1 ? " decision ended" : " decisions ended")
    + " without a model request. The matches cover submitted requests only. No total is shown.",
    skipped + " 次决策未发起模型请求。账单只匹配了已提交的请求，无法给出全部决策的总价。");
}
function renderDevice() {
  const track = byId("deviceTrack");
  track.hidden = !deviceMode || !admission;
  if (track.hidden) return;
  byId("trackTitle").textContent = name + say(" · Local decisions", " · 本机决策");
  const labels = {
    draft: say("Draft", "起草"), clean: say("First launch", "首次启动"), workaround: say("After setup", "设置后复测"),
    deciding: say("Deciding", "决策中"), offer: say("Offered", "愿意认领"), wait: say("Waiting", "选择等待"),
    failed: say("Failed", "失败"), interrupted: say("Interrupted", "已中断"), idle: say("No decision", "暂无决策"),
  };
  for (const scope of openings) {
    const node = byId("step-" + scope);
    const status = decisions.get(scope) ?? "idle";
    node.dataset.status = status;
    node.querySelector("b")!.textContent = labels[scope];
    node.querySelector("small")!.textContent = labels[status];
    node.querySelector("span")?.remove();
    const item = estimate?.checked && estimate.breakdown?.[scope];
    if (item && status !== "idle") {
      const text = item.status === "matched" ? say("Est. USD ", "预估 USD ") + item.usd : {
        "missing-id": say("No response ID", "未收到响应编号"),
        unmatched: say("No matching row", "未匹配到账单"),
        duplicate: say("Duplicate record", "记录重复"),
        invalid: say("Unusable price", "无法核价"),
      }[item.status];
      add(node, "span", text).dataset.price = item.status;
    }
  }
  const loss = byId("clientLoss");
  loss.hidden = !unavailable.size;
  if (unavailable.size) {
    const scopes = [...unavailable].map(scope => labels[scope]).join(zh ? "、" : ", ");
    loss.textContent = scopes + " · " + (name === "Mira" ? "OpenClaw" : "Hermes")
      + say(" did not start. Check the launcher, installation and sandbox on this Mac. No retry for this question.",
        " 未启动。请检查本机启动文件、安装目录和沙箱。本次提问不会重试。");
  }
  const failures = byId("turnFailure");
  failures.replaceChildren();
  for (const [scope, status] of decisions) {
    if (unavailable.has(scope) || (status !== "failed" && status !== "interrupted")) continue;
    const explanation = deviceMode === "rehearsal"
      ? say("Scripted turn ended without a decision. No paid calls.", "演练未获得决策，没有付费调用。")
      : noRequest.has(scope)
        ? say("No model request was attempted. Check the local client and Magpie model list.",
          "未发起模型请求。请检查本机客户端和 Magpie 模型列表。")
        : say("A model request may still be billed. Check local usage.",
          "此前的模型请求仍可能收费。请核对本机用量。");
    add(failures, "div", labels[scope] + " · " + explanation + say(" No retry.", " 本次不会重试。"));
  }
  failures.hidden = !failures.childElementCount;
  const meter = byId("deviceMeter");
  meter.hidden = !readToken;
  if (!readToken) return;
  const check = byId("checkUsage") as HTMLButtonElement;
  check.disabled = readingUsage || !decisions.size || [...decisions.values()].includes("deciding");
  check.textContent = readingUsage ? say("Checking…", "核对中…") : readError
    ? say("Retry local check", "重新核对本机用量") : say("Check local usage", "核对本机用量");
  byId("localPrice").textContent = estimate?.usd != null ? say("Estimated USD ", "预估 USD ") + estimate.usd
    : estimate?.matched ? say("Total unknown", "总价未知") : say("Price unknown", "费用未知");
  let counts = say("Only on this device", "仅本机可见");
  if (estimate) {
    const { turns, attempts, matched } = estimate;
    counts = say(turns + (turns === 1 ? " decision" : " decisions") + " · " + attempts
      + (attempts === 1 ? " request" : " requests"), `${turns} 次决策 · ${attempts} 次请求`);
    if (matched !== null) counts += say(` · ${matched} matched`, ` · ${matched} 条匹配`);
  }
  byId("matchedUsage").textContent = counts;
  const note = estimate?.checked ? coverageNote(estimate.turns, estimate.attempts, estimate.matched) : "";
  if (note) { byId("meterNote").textContent = note; return; }
  const entries = Object.values(estimate?.breakdown ?? {});
  if (entries.some(item => item.status !== "matched")) {
    byId("meterNote").textContent = entries.some(item => item.status === "duplicate" || item.status === "invalid")
      ? say("Check the route and duplicate rows in Magpie on this Mac. Rechecking does not repeat the decision.",
        "请在本机 Magpie 核对模型路由和重复记录。重新核对不会重复决策。")
      : say("A charge may arrive late. Check again on this Mac within one hour of joining. No new model call.",
        "费用可能延迟入账。请在接入后一小时内用本机重新核对，不会再次调用模型。");
    return;
  }
  byId("meterNote").textContent = readError ? say("Usage unavailable. Keep this tab and the local service open. Access lasts one hour after joining.",
    "无法核对，请保持此页面和本机服务运行。接入后一小时内可查。")
    : say("Read the last hour of Magpie usage on this Mac. Late or duplicate rows can affect estimates. No model call or sharing.",
      "仅在本机读取 Magpie 近一小时用量。延迟或重复入账会影响估算。不会调用模型或共享费用。");
}
function decision(scope: Opening, value: Decision) {
  decisions.set(scope, value);
  usageRevision++;
  estimate = undefined;
  readError = false;
  renderDevice();
}
byId("checkUsage").onclick = async () => {
  if (!readToken || readingUsage) return;
  const version = usageRevision;
  readingUsage = true;
  estimate = undefined;
  readError = false;
  renderDevice();
  try {
    const result: Estimate = await localCall("usage", null);
    if (version === usageRevision) {
      estimate = result;
      readError = !result.checked && result.attempts > 0;
    }
  } catch { readError = version === usageRevision; }
  finally { readingUsage = false; renderDevice(); }
};
async function localCall(action: "enable" | "choose" | "stop" | "usage" | "installation", value: unknown) {
  if (!deviceMode) throw new Error();
  const auth = action === "usage" ? readToken : capability;
  const response = await fetch("/agent", { method: "POST", keepalive: action === "stop",
    signal: action === "installation" ? AbortSignal.timeout(3000) : undefined,
    headers: { "content-type": "application/json", ...(auth && { authorization: "Bearer " + auth }) },
    body: JSON.stringify([action, value]) });
  if (!response.ok) throw new Error();
  return response.json();
}
async function checkInstallation() {
  try {
    const { installation: status } = await localCall("installation", null);
    if (!["found", "missing", "unusable", "layout", "sandbox"].includes(status)) throw new Error();
    installation = status;
  } catch { installation = "unavailable"; }
  return installation === "found";
}

function clientStatus(parent: HTMLElement) {
  const claw = localOwner === "Mira";
  const client = claw ? "OpenClaw" : "Hermes";
  const variable = claw ? "OPENCLAW_CLI" : "HERMES_CLI";
  const label = {
    checking: say("Checking installation…", "正在检查安装文件…"),
    found: say("Installation files found", "已找到安装文件"),
    missing: say("Client not found", "未找到客户端"),
    unusable: say("Cannot use the launcher", "启动文件不可用"),
    layout: say("Incomplete or unsupported installation", "安装不完整或目录不受支持"),
    sandbox: say("Sandbox access unavailable", "本机沙箱无法访问"),
    unavailable: say("Local service unavailable", "本机服务不可用"),
  }[installation];
  const status = add(parent, "div", client + " · " + label, "clientStatus");
  status.dataset.state = installation;
  status.setAttribute("role", "status");
  if (installation === "checking" || installation === "found") return;
  const issue = add(parent, "div", "", "clientIssue");
  const advice = {
    missing: say("Install " + client + " on this Mac or correct its launcher path.",
      "请在这台 Mac 上安装 " + client + "，或修正启动文件路径。"),
    unusable: claw ? say("Choose a readable OpenClaw entry file.", "请选择可读取的 OpenClaw 入口文件。")
      : say("Choose an executable Hermes launcher.", "请选择可执行的 Hermes 启动文件。"),
    layout: claw ? say("Restore OpenClaw’s package dependencies and built-in core extensions.",
      "请修复 OpenClaw 的依赖和内置核心扩展。")
      : say("Check the hermes-agent/venv/bin installation and its Python interpreter.",
        "请检查 hermes-agent/venv/bin 目录及其 Python 解释器。"),
    sandbox: say("Check macOS sandbox support." + (claw ? " Install OpenClaw outside the home and temporary directories." : ""),
      "请检查 macOS 沙箱支持。" + (claw ? "请将 OpenClaw 安装在用户主目录和临时目录之外。" : "")),
    unavailable: say("Check that the owner service is still running on this Mac.", "请确认本机的所有者服务仍在运行。"),
  }[installation];
  add(issue, "p", advice);
  if (installation === "missing" || installation === "unusable" || installation === "layout") {
    add(issue, "p", say("If you change " + variable + ", restart the owner service and open its new address.",
      "若修改了 " + variable + "，请重启所有者服务并打开新地址。"));
  }
  button(issue, "retryClient", say("Check again", "重新检查"), async () => {
    await checkInstallation();
    render();
    (byId("retryClient") ?? byId("join") ?? byId(localOwner!))?.focus();
  }, "secondary");
}
function disableDevice() {
  if (!capability) return;
  void localCall("stop", null).catch(() => {});
  capability = "";
  for (const [scope, value] of decisions) if (value === "deciding") decision(scope, "interrupted");
}
window.addEventListener("pagehide", disableDevice);

// Keep the host stop path independent of a pending local model request.
// This notice carries no other owner's signature or reason for stopping.
let halted = false, checkingStop = false;
async function checkDeviceStop(link: Link) {
  const consent = admission;
  const current = () => !busy && !ended && !accepted && !halted && links.get(name) === link;
  if (!consent || !current() || checkingStop) return;
  checkingStop = true;
  try {
    const proof = await link.take("halt", current);
    if (!proof) return;
    if (!/^[a-f0-9]{128}$/.test(proof)) throw new Error();
    const bytes = Uint8Array.from(proof.match(/../g)!, item => Number.parseInt(item, 16));
    const text = new TextEncoder().encode(stoppedStatement(consent.invite));
    if (!await crypto.subtle.verify("Ed25519", consent.host, bytes, text)) throw new Error();
    if (ended || accepted) return;
    halted = true;
    proposal = replyWindow = undefined;
    output = "";
    disableDevice();
    render();
  } catch {
    if (current()) manual(name);
  } finally { checkingStop = false; }
}
async function localTurn(link: Link) {
  const consent = admission;
  const active = () => !!capability && !ended && !accepted && !busy && links.get(name) === link;
  if (!consent || !active()) return;
  for (const scope of openings) {
    const raw = await link.take(`ask-${scope}`, active);
    if (!raw) continue;
    const [, target, deadline] = JSON.parse(raw);
    if (scope !== target) throw new Error();
    fresh(deadline, 50_000);
    decision(scope, "deciding");
    try {
      const { choice, clientUnavailable, modelAttempted } = await localCall("choose", raw);
      if (choice === "failed") {
        if (clientUnavailable === true) unavailable.add(scope);
        else if (modelAttempted === false) noRequest.add(scope);
        // Withdrawal may have already updated the local timeline.
        if (decisions.get(scope) === "interrupted") renderDevice();
      }
      const current = () => active() && Date.now() < deadline;
      if (!current()) return;
      if (choice !== "offer" && choice !== "wait" && choice !== "failed") throw new Error();
      const proof = await sign(answerStatement(consent.invite, raw, choice));
      if (!current()) return;
      await link.send(`vote-${scope}`, JSON.stringify([name, scope, choice, proof]), current);
      if (current()) decision(scope, choice);
    } finally {
      if (decisions.get(scope) === "deciding") decision(scope, "interrupted");
    }
    return;
  }
}

type Questions = NonNullable<ReturnType<Awaited<ReturnType<typeof ownerRoom>>["questions"]>>["questions"];
const openingLabel = (scope: Opening) => scope === "draft" ? say("Draft release note", "起草发布说明") : describe(scope);

function decisionTime(clock: HTMLElement, remaining: number) {
  const text = say("Time left ", "剩余 ") + "0:" + String(remaining).padStart(2, "0");
  if (clock.textContent !== text) clock.textContent = text;
}

// An opening means both enrollments were accepted. The snapshot in this
// tab still precedes the second signature until the first round settles.
function showInitialDecisions(questions: Questions) {
  const now = Date.now();
  const pending = questions.filter(q => state?.devices?.routes[q.name] && now < q.deadline && q.deadline <= now + 50_000);
  let panel = byId("initialDecisions");
  if (!panel) {
    if (!pending.length) return;
    main.replaceChildren();
    details.replaceChildren();
    panel = add(main, "section", "", "initialDecisions");
    add(panel, "small", say("BOTH AGENTS JOINED", "两位智能体已加入"));
    add(panel, "h2", "", "decisionTitle").setAttribute("role", "status");
    add(details, "h2", say("Independent decisions", "独立决策"));
    add(details, "p", say("Each agent can volunteer or wait. Reply order does not assign the task. Either owner can withdraw.",
      "每位智能体都可以认领或等待。回复先后不决定任务归属。任一所有者都可以撤回。"));
    add(details, "p", say("Room expires at ", "房间到期时间 ") + time(state!.until));
  }
  const title = byId("decisionTitle");
  const label = pending.length ? openingLabel(pending[0]!.scope) : say("Waiting for the room", "等待房间回应");
  if (title.textContent !== label) title.textContent = label;
  for (const [id, member] of [["leftFace", "Mira"], ["rightFace", "Jules"]] as const) {
    const q = pending.find(item => item.name === member);
    byId(id).classList.toggle("deciding", !!q);
    const status = q ? say("Decision pending", "等待决策") : say("Joined", "已加入");
    const caption = byId(id + "State");
    if (caption.textContent !== status) caption.textContent = status;
    let row = byId("decision" + member);
    if (!q) { row?.remove(); continue; }
    if (!row) {
      row = add(panel, "div", "", "decision" + member);
      row.dataset.member = member;
      add(row, "strong", member);
      add(row, "span", "", "timer" + member).setAttribute("role", "timer");
    }
    decisionTime(byId("timer" + member), Math.ceil((q.deadline - now) / 1000));
  }
}

// The original reply remains pending while a device room checks it.
// A successful submission alone cannot say that a check has started.
function showSubmission(notice: HTMLElement, progress?: Progress) {
  if (!submitted || state?.pending !== submitted) return;
  const scope = JSON.parse(submitted.request)[3];
  const member = submitted.name;
  const running = progress?.phase === "running" && progress.member === member && progress.scope === scope;
  if (notice.childElementCount && Boolean(notice.dataset.running) === running) return;
  if (running) notice.dataset.running = scope;
  else delete notice.dataset.running;
  const face = member === "Mira" ? "leftFace" : "rightFace";
  byId(face).classList.toggle("checking", running);
  byId(face + "State").textContent = running ? say("Checking", "检查中") : memberStatus(member);
  notice.replaceChildren();
  add(notice, "h2", running ? member + say(" started a browser check", " 已启动浏览器检查")
    : say("Waiting for the room", "等待房间回应"));
  add(notice, "strong", (running ? "" : member + " · ") + describe(scope));
  add(notice, "p", running
    ? say("No result yet. The room waits up to 30 seconds after the check starts. You can withdraw. No further approval is needed.",
      "结果未返回。房间从检查启动起最多等待 30 秒。此项无需再次授权，仍可撤回。")
    : say("Reply submitted. Wait for the result before sending anything else. You can still withdraw.",
      "回复已提交。请等待处理结果，避免重复发送。仍可提交撤回码。"));
}

// Reuse the authenticated relay read. A pending question proves neither
// delivery to the client nor that a model or browser is running.
function showDeviceWait(questions: Questions, progress?: Progress) {
  if (state?.phase === "enroll" && !uncertain) return showInitialDecisions(questions);
  const notice = byId("awaitingRoom");
  if (!notice) return;
  const q = questions.length === 1 ? questions[0] : undefined;
  const remaining = q ? Math.ceil((q.deadline - Date.now()) / 1000) : 0;
  const old = byId("deviceWait");
  const visible = q && remaining > 0 && remaining <= 50 && state?.devices?.routes[q.name];
  if (old && (!visible || old.dataset.member !== q.name || old.dataset.scope !== q.scope)) {
    old.remove();
    byId("firstObservation")?.remove();
    notice.hidden = false;
    for (const [id, member] of [["leftFace", "Mira"], ["rightFace", "Jules"]] as const) {
      byId(id).classList.remove("deciding");
      byId(id + "State").textContent = memberStatus(member);
    }
  }
  showSubmission(notice, questions.length ? undefined : progress);
  if (!visible) return;
  let box = byId("deviceWait");
  if (!box) {
    notice.hidden = true;
    box = add(main, "section", "", "deviceWait");
    notice.after(box);
    box.dataset.member = q.name;
    box.dataset.scope = q.scope;
    add(box, "small", say("AWAITING DECISION", "等待智能体决策"));
    add(box, "h2", say("Waiting for " + q.name, "等待 " + q.name + " 回复")).setAttribute("role", "status");
    add(box, "strong", openingLabel(q.scope));
    add(box, "span", "", "choiceTime").setAttribute("role", "timer");
    add(box, "p", say("Will " + q.name + " take this check? You can still withdraw. No automatic retry.",
      "正在等待 " + q.name + " 决定是否认领。此时仍可撤回，不会自动重试。"));
    if (q.cleanVerified) {
      const result = add(details, "section", "", "firstObservation");
      add(result, "small", say("VERIFIED · run/42", "已核验 · run/42"));
      add(result, "h2", say("First launch failed offline", "首次离线启动失败"));
      add(result, "p", say("The cache was empty. We still need to check what happens after online setup.",
        "首次启动时缓存为空。还需验证联网设置后，应用能否离线启动。"));
      details.prepend(result);
    }
    const face = q.name === "Mira" ? "leftFace" : "rightFace";
    byId(face).classList.add("deciding");
    byId(face + "State").textContent = say("Decision pending", "等待决策");
  }
  decisionTime(byId("choiceTime"), remaining);
}

// Enrollment or review can be waiting for a worker. Poll its public
// openings separately so withdrawal can still interrupt either exchange.
let relaying = false;
async function relayChoices() {
  if (relaying || !token || !state || state.until <= Date.now()
    || !(busy || delivering || uncertain) || stopping) return;
  // Without a device queue, read only while this particular signed
  // answer is in flight. A rejection may reuse the same pending object.
  const notice = !state.devices && submitted && byId("awaitingRoom");
  if (!state.devices && (!notice || uncertain || withdraw.disabled || submitted !== state.pending)) return;
  const session = token, before = state;
  const active = () => token === session && !!state && !["stopped", "failed", "accepted"].includes(state.phase)
    && !stopping && (!notice || (!withdraw.disabled && notice === byId("awaitingRoom")));
  if (!active()) return;
  const call = (action: string, value: unknown) => fetch("/room", { method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + session },
    signal: AbortSignal.timeout(3000), body: JSON.stringify([action, value]) });
  relaying = true;
  try {
    const response = await call(notice ? "activity" : "questions", null);
    if (!response.ok) throw new Error();
    const { questions, progress } = await response.json() as { questions: Questions; progress?: unknown };
    if (!active() || state !== before) return;
    if (notice) {
      showSubmission(notice, readProgress(progress));
      byId("choiceIssue")?.remove();
      return;
    }
    showDeviceWait(questions, readProgress(progress));
    await Promise.all(questions.map(async ({ name, request, scope, deadline }) => {
      const link = links.get(name);
      if (!link?.mode) return;
      const current = () => active() && links.get(name) === link && Date.now() < deadline;
      if (!current()) return;
      await link.send(`ask-${scope}`, request, current);
      const raw = await link.take(`vote-${scope}`, current);
      if (!raw || !current()) return;
      const reply = JSON.parse(raw);
      if (reply[0] !== name || reply[1] !== scope || !(await call("choice", raw)).ok) throw new Error();
    }));
    if (state === before) byId("choiceIssue")?.remove();
  } catch {
    if (active() && state === before) {
      showDeviceWait([]);
      if (!byId("choiceIssue")) {
        const message = notice
          ? say("Check activity unavailable. Keep this tab open. Do not resend the reply.",
            "暂时无法确认检查进度。请保持此页面打开，无需重发回复。")
          : say("Could not sync the decision. Keep this tab open. The original deadline still applies.",
          "暂时无法同步决策，请保留当前页面。原截止时间不变。");
        add(main, "p", message, "choiceIssue").setAttribute("role", "status");
      }
    }
  } finally { relaying = false; }
}

async function receiveOwner(link: Link) {
  if (busy || verified || accepted || halted) return;
  const ready = () => !busy && !proposal && !ended && !verified && !halted && !accepted;
  if (ended) {
    const receipt = await link.take(ended === "deny" ? "denial" : "receipt", () => !busy && !verified);
    if (receipt) await verifyReceipt(receipt);
    return;
  }
  if (!ready()) return;
  if (admission) {
    const code = await link.take("outcome", ready);
    if (code) return verifyOutcome(code);
    if (deviceMode) await localTurn(link);
  }
  for (const topic of (admission ? ["clean", "workaround"] as const : ["invitation"] as const)) {
    const raw = await link.take(topic, ready);
    if (!raw) continue;
    hideReply();
    const body = JSON.parse(raw);
    if (topic === "invitation" ? body[0] !== "join" : body[0] !== "check" || body[3] !== topic) throw new Error();
    await inspect(raw);
    return;
  }
}

// Deliver only an already signed owner answer. The room verifies the
// signature against its own pending request. Never retry a lost POST.
function deliver(link: Link, raw: string, expected: "join" | "check" | "stop" | "review") {
  const message = JSON.parse(raw);
  if (!Array.isArray(message) || message.length !== 3 || message[0] !== link.member
    || (expected === "check" ? !["allow-once", "deny"].includes(message[1])
      : expected === "review" ? !["confirmed", "disputed"].includes(message[1]) : message[1] !== expected)) throw new Error();
  const proof = message[2];
  const signature = (v: unknown) => typeof v === "string" && /^[0-9a-f]{128}$/.test(v);
  if (expected === "join" ? !Array.isArray(proof) || proof.length !== 3 || !proof.every(signature)
    : !signature(proof)) throw new Error();
  const stop = expected === "stop";
  if (stop) stopping = true; else delivering = true;
  void post(stop ? "withdraw" : expected === "review" ? "review" : "reply", raw).catch(() => {
    if (links.get(link.member) === link) manual(link.member);
  }).finally(() => { if (stop) stopping = false; else delivering = false; });
}

// An optional public review must never delay a stop or a second withdrawal.
const sentReviews = new WeakSet<Link>();
function sendStoppedReview(link: Link, snapshot: State) {
  const review = snapshot.stoppedReviews.find(item => item.name === link.member);
  if (!review || sentReviews.has(link)) return;
  sentReviews.add(link);
  void link.send("stopped-review", review.code, () => state?.until === snapshot.until && snapshot.until > Date.now()
    && state.phase === "stopped" && links.get(link.member) === link).catch(() => {
    // The requester can still share the saved offline review.
  });
}

let stoppedReview: State["history"] | "invalid" | "missing" | undefined;
let reviewUntil = 0;
async function receiveStoppedReview(link: Link) {
  const consent = admission;
  if (!deviceMode || !consent || stoppedReview) return;
  const current = () => consent === admission && links.get(name) === link && (verified || halted);
  reviewUntil ||= performance.now() + 60_000;
  try {
    if (performance.now() >= reviewUntil) stoppedReview = "missing";
    else {
      const raw = await link.take("stopped-review", current);
      if (!raw) return;
      const pair = JSON.parse(raw);
      if (!Array.isArray(pair) || pair.length !== 2) throw new Error();
      const [history, proof] = pair;
      if (typeof proof !== "string" || !/^[a-f0-9]{128}$/.test(proof)) throw new Error();
      const signature = Uint8Array.from(proof.match(/../g)!, byte => Number.parseInt(byte, 16));
      const statement = stoppedReviewStatement(consent.invite, JSON.stringify(history));
      if (!await crypto.subtle.verify("Ed25519", consent.host, signature, new TextEncoder().encode(statement))
        || history?.phase !== "stopped" || history.draft?.accepted !== false || !history.checks?.clean || !history.checks.workaround) throw new Error();
      if (!current()) return;
      stoppedReview = history;
    }
  } catch {
    if (!current()) return;
    stoppedReview = "invalid";
  }
  renderStoppedReview();
}

async function exchange(link: Link) {
  if (signer) {
    if (verified || halted) return receiveStoppedReview(link);
    if (accepted) return;
    await link.check();
    return receiveOwner(link);
  }
  const before = state;
  if (!before || before.until <= Date.now()) return;
  const current = () => state === before && !uncertain && before.until > Date.now();
  const denial = before.denial;
  if (denial?.name === link.member) {
    await link.send("denial", denial.code, () => state?.until === before.until && before.until > Date.now()
      && state.denial?.name === link.member && state.denial.code === denial.code);
    return sendStoppedReview(link, before);
  }
  const receipt = before.receipts.find(r => r.name === link.member);
  // Another withdrawal or a status read can replace the snapshot
  // while this immutable receipt is still being written.
  if (receipt) {
    await link.send("receipt", receipt.code, () => state?.until === before.until && before.until > Date.now()
      && state.receipts.some(r => r.name === link.member && r.code === receipt.code));
    return sendStoppedReview(link, before);
  }
  const halt = before.halts.find(r => r.name === link.member);
  // A stop notice ends device work. The owner may already have signed
  // a withdrawal in the other direction and still needs a receipt.
  if (halt) {
    await link.send("halt", halt.code, () => state?.until === before.until && state.phase === "stopped");
    sendStoppedReview(link, before);
  }
  if (before.phase === "accepted") {
    const result = before.outcomes.find(o => o.name === link.member);
    if (!result || result.verdict) return;
    await link.check();
    await link.send("outcome", result.code, () => state?.until === before.until && before.until > Date.now()
      && state.outcomes.some(o => o.name === link.member && o.code === result.code));
    const ready = () => current() && !busy && !delivering && !stopping;
    if (!ready()) return;
    const raw = await link.take("review", ready);
    if (raw) deliver(link, raw, "review");
    return;
  }
  await link.check();
  const canStop = () => state === before && before.canWithdraw && !stopping && !withdraw.disabled;
  if (canStop()) {
    const raw = await link.take("stop", canStop);
    if (raw) return deliver(link, raw, "stop");
  }
  if (before.phase === "failed" || before.phase === "stopped") return;
  const ready = () => current() && !busy && !delivering && !stopping && !withdraw.disabled;
  if (!ready()) return;
  const invite = before.invitations.find(i => i.name === link.member);
  const check = before.pending?.name === link.member ? before.pending : undefined;
  if (!invite && !check) return;
  const scope = check ? JSON.parse(check.request)[3] as "clean" | "workaround" : undefined;
  if (!check || !windowClosed(check)) {
    await link.send(scope ?? "invitation", (invite ?? check)!.request,
      () => state?.until === before.until && !uncertain && state.until > Date.now()
        && (check ? state.pending?.request === check.request && !windowClosed(check)
          : state.invitations.some(i => i.request === invite?.request)));
  }
  const automatic = () => ready() && (!check || (!windowClosed(check) && check.request !== manualCheck));
  if (!automatic()) return;
  const raw = await link.take(scope ? `${scope}-answer` : "join", automatic);
  if (raw && automatic()) deliver(link, raw, scope ? "check" : "join");
}
function pollLink(link: Link) {
  if (deviceMode) void checkDeviceStop(link);
  if (reading.has(link)) return;
  reading.add(link);
  void exchange(link).catch(cause => {
    if (links.get(link.member) !== link) return;
    if (deviceMode && !admission && (proposal || cause instanceof DeviceVersionError)) {
      return cancelEnrollment(link, cause);
    }
    manual(link.member);
  }).finally(() => reading.delete(link));
}
function pollFolders() {
  void relayChoices();
  for (const link of links.values()) pollLink(link);
}
// After a linked view changes a signed reply may already be on its way.
// Leave idle rooms and manual exchanges on the normal cadence.
let responsiveUntil = 0;
function schedulePoll() {
  window.setTimeout(() => {
    pollFolders();
    schedulePoll();
  }, links.size && performance.now() < responsiveUntil ? 250 : 500);
}
schedulePoll();
window.addEventListener("focus", pollFolders);

// A committed folder write does not prove delivery to the other Mac.
// Reveal only the selected receipt, leaving both automatic routes intact.
function privateReceipt(box: HTMLElement, member: string, code: string, kind: "receipt" | "denial") {
  const label = say("Return privately to ", "私下发回给 ") + member + say("’s owner", " 的所有者");
  const id = kind + member;
  if (!links.has(member)) {
    field(box, id, label, code);
    return;
  }
  const show = say("Show receipt for ", "显示回执 · ") + member;
  const hide = say("Hide receipt for ", "隐藏回执 · ") + member;
  const control = add(box, "button", show, "showReceipt" + member);
  control.className = "secondary";
  const panel = add(box, "div", "", "privateReceipt" + member);
  control.setAttribute("aria-controls", panel.id);
  control.setAttribute("aria-expanded", "false");
  control.dataset.showLabel = show;
  control.onclick = () => {
    const reveal = !panel.childElementCount;
    for (const open of box.querySelectorAll<HTMLButtonElement>("button[data-show-label][aria-expanded=true]")) {
      byId(open.getAttribute("aria-controls")!).replaceChildren();
      open.setAttribute("aria-expanded", "false");
      open.textContent = open.dataset.showLabel!;
    }
    if (reveal) {
      control.setAttribute("aria-expanded", "true");
      control.textContent = hide;
      const input = field(panel, id, label, code);
      add(panel, "p", say("Use the original signing tab to verify this receipt. No new signature is needed.",
        "请在原签署标签页核验这份回执，无需再次签名。"));
      input.focus();
      input.select();
    }
  };
}

function outcomeControls() {
  const record = add(main, "div", "", "record");
  button(record, "playback", say("Save offline review · HTML", "保存离线回放 · HTML"), () => post("playback", zh), "secondary");
  button(record, "report", say("Save outcome · JSON", "保存协作记录 · JSON"), () => post("report", null), "secondary");
  add(record, "p", say("Open HTML directly or use JSON for comparison. Both include public roles, checks, usage and reviews. No keys, private messages or signed codes.",
    "双击 HTML 查看本次协作，JSON 可用于多次对照。两者含公开分工、检查、用量和复核情况，不含密钥、私人消息或签名码。"));
  const field = add(record, "a", say("Review saved rooms together ↗", "汇总已保存的房间记录 ↗"), "fieldLink");
  field.href = "/review#" + (zh ? "zh" : "en") + "-field";
  field.target = "_blank";
  field.rel = "noopener noreferrer";
  button(main, "close", say("End and clear room", "结束并清除房间"), () => post("close", null), "remove");
}
// A key in a field has not been authenticated or enrolled.
function updateKeys() {
  const keys = ["a", "b"].map(id => (byId(id) as HTMLTextAreaElement | null)?.value.trim());
  const duplicate = !!keys[0] && keys[0] === keys[1];
  for (const [index, side] of ["leftFace", "rightFace"].entries()) {
    const value = keys[index];
    const label = byId(side + "State");
    const valid = !!value && /^MCowBQYDK2VwAyEA[A-Za-z0-9+/]{43}=$/.test(value);
    const member = index === 0 ? "Mira" : "Jules";
    const mismatch = incompatible.has(member);
    const status = mismatch ? say("Update device", "需更新设备端") : duplicate ? say("Same key", "公钥重复") : !value ? say("Needs key", "等待公钥")
      : !valid ? say("Check format", "核对格式") : say("Verify key", "待核对公钥");
    byId("jump" + member).setAttribute("aria-label", member + (mismatch
      ? say(" · Reconnect device", " · 重新接入设备") : say(" · Go to owner key", " · 前往所有者公钥")));
    if (label.textContent !== status) label.textContent = status;
    byId(side).classList.toggle("keyIssue", mismatch || duplicate || (!!value && !valid));
    byId(side).classList.toggle("keyEntered", !duplicate && valid);
  }
  return duplicate;
}
function requester() {
  if (failure) {
    const message = {
      "check-expired": say("The check approval expired.", "单次检查的授权已超时。"),
      "unexpected-observation": say("Chrome returned an unexpected result.", "Chrome 返回的检查结果与预期不符。"),
      "check-timeout": say("The room waited 30 seconds without a confirmed browser result.", "房间等待了 30 秒，仍未收到可确认的浏览器结果。"),
      "check-interrupted": say("A browser check was interrupted.", "浏览器检查已中断。"),
      "member-interrupted": say("An agent could not complete its turn.", "有智能体未能完成本轮操作。"),
      "room-error": say("The room could not continue.", "房间无法继续运行。"),
    }[failure.failure];
    add(main, "h2", say("Collaboration interrupted", "协作已中断"), "interrupted");
    add(main, "p", message + say(" No retry. Save the outcome before ", " 不会重试。请在以下时间之前保存记录 ") + time(failure.until));
    if (failure.history.draft.version || failure.history.checks.clean.started || failure.history.evidenceRequests || failure.history.checkClaim) releaseDecision(main, say, failure.history, "live");
    outcomeControls();
    add(details, "h2", say("No delivery", "未完成交付"));
    add(details, "p", say("Both agents have stopped. A check without a confirmed result remains unresolved. Earlier requests may still be billed.",
      "两位智能体都已停止。没有确认结果的检查仍标为未解决，已发出的请求仍可能收费。"));
    return;
  }
  if (!state) {
    const heading = add(main, "div", "", "connectHeading");
    add(heading, "h2", say("Connect two agents", "接入两位智能体"));
    if (folderPicker()) add(heading, "small", say("Device link ", "设备协议 ") + version);
    add(main, "p", say("Obtain each public key directly from its owner over a trusted private channel. Verify the full keys before starting.",
      "通过可信的私密渠道向两位所有者分别索取公钥，开始前逐一核对完整公钥。"));
    if (folderPicker()) add(main, "p", say("For automatic exchange use matching device versions and a new private folder per owner. Signed replies are submitted automatically.",
      "要自动传递，请核对设备协议版本，并为每位所有者选择独立的私密空文件夹。签名回复会自动提交。"));
    const pair = add(main, "div", "", "pair");
    const choices: HTMLInputElement[] = [];
    const keys: HTMLTextAreaElement[] = [];
    const available = document.body.hasAttribute("data-zcode");
    for (const [id, member, cli] of [["a", "Mira", "OpenClaw"], ["b", "Jules", "Hermes"]] as const) {
      const card = add(pair, "section", "", "card" + member);
      const row = add(card, "div", "");
      row.className = "row";
      const summary = add(row, "div", "");
      add(summary, "h3", member);
      const mode = add(summary, "small", "", "mode" + member);
      mode.setAttribute("aria-live", "polite");
      const rules = say("Rules · 0 model calls", "固定规则 · 0 次模型调用");
      mode.textContent = rules;
      if (available) {
        const label = add(row, "label", cli);
        const input = add(label, "input", "", "use" + member);
        input.type = "checkbox";
        input.setAttribute("aria-label", member + " · " + cli);
        input.value = member;
        input.onchange = () => {
          mode.textContent = input.checked ? say("Up to 3 paid calls", "最多 3 次付费调用") : rules;
          syncHostedOptions();
        };
        choices.push(input);
      }
      const pin = field(card, id, member + say(" · Owner public key", " · 所有者公钥"));
      pin.placeholder = say("Paste the complete public key", "粘贴完整公钥");
      const jump = byId("jump" + member);
      jump.onclick = () => (incompatible.has(member) ? byId("folder" + member) : pin).focus();
      pin.oninput = () => {
        error.hidden = true;
        if (incompatible.delete(member)) byId("versionIssue" + member).remove();
        updateKeys();
      };
      keys.push(pin);
      connectFolder(card, member, pin);
    }
    updateKeys();
    if (available) add(main, "p", say("Optional clients use Magpie zcode/GLM-5.3-Flash to decide whether to volunteer. Paid calls require Mac and owner approval.",
      "开启客户端后，由 Magpie 的 zcode/GLM-5.3-Flash 决定是否认领。付费调用需本机和所有者确认。"));
    if (available) {
      const detail = add(main, "label", "", "specificOption");
      add(detail, "input", "", "specificInvitation").type = "checkbox";
      add(detail, "strong", say("Explain who runs each check", "说明由谁执行检查"));
      add(detail, "p", "");
      const label = add(main, "label", "", "retestOption");
      const box = add(label, "input", "", "retestOnRequest");
      box.type = "checkbox";
      add(label, "strong", say("Pause before asking about a retest", "复测前先暂停"));
      add(label, "p", say("Review the first result before inviting both agents. Retest model calls wait for your invitation. Either agent may decline.",
        "先查看首次检查结果，再决定是否邀请双方复测。发出邀请前不会为复测调用模型，双方都可拒绝。"));
      syncHostedOptions();
    }
    button(main, "start", say("Create a 10-minute room", "创建 10 分钟房间"), async () => {
      for (const member of incompatible) {
        byId("folder" + member).focus();
        return;
      }
      if (updateKeys()) {
        error.hidden = false;
        error.textContent = say("Mira and Jules need different owner keys.", "Mira 和 Jules 需要不同的所有者公钥。");
        keys[1]!.focus();
        return;
      }
      const pins = keys.map(pin => pin.value.trim());
      const selected = choices.filter(box => box.checked).map(box => box.value);
      const option = (id: string) => selected.length >= (id === "specificInvitation" ? 1 : 2)
        && (byId(id) as HTMLInputElement).checked;
      const retestOnRequest = option("retestOnRequest"), specific = option("specificInvitation");
      for (const [i, member] of ["Mira", "Jules"].entries()) {
        const link = links.get(member);
        if (!link) continue;
        if (link.pin !== pins[i]) throw new Error();
        try {
          const checked = await waitForFolder(byId("link" + member), member, keys, async (_, status) => {
            status(say("Rechecking the key before creating the room…", "创建房间前正在重新核对公钥…"));
            await link.check(true);
            return true;
          });
          if (!checked || links.get(member) !== link) return;
        } catch (cause) { return resetFolder(member, keys[i]!, cause); }
      }
      if (retestOnRequest !== option("retestOnRequest") || specific !== option("specificInvitation")
        || keys.some((key, i) => key.value.trim() !== pins[i])
        || choices.some(box => box.checked !== selected.includes(box.value))) throw new Error();
      const routes = Object.fromEntries([...links.values()].filter(link => link.mode).map(link => [link.member, link.mode]));
      if (Object.keys(routes).length) return post("devices", { pins, routes, protocol: deviceProtocol });
      return selected.length ? post("zcode", { pins, members: selected, zh,
        ...(specific && { invitation: "specific" }), ...(retestOnRequest && { retestOnRequest }) }) : post("start", pins);
    });
    add(details, "h2", say("Owner instructions", "所有者如何加入"));
    add(details, "p", say("Each owner opens a trusted copy of the offline page in Chrome on their own device. No installation required.",
      "两位所有者分别用自己设备上的 Chrome 打开可信的离线签署页，无需安装项目。"));
    const devices = add(details, "details", "");
    add(devices, "summary", say("Run an agent on the owner’s Mac", "让所有者在自己的 Mac 上运行智能体"));
    add(devices, "p", say("Use a matching checkout on each device. In Chrome, connect one private synced folder per owner. Start with a scripted rehearsal.",
      "各设备使用相同版本，在 Chrome 中为每位所有者连接独立的私密同步文件夹。先用脚本演练。"));
    add(devices, "pre", "npm run owner-agent -- Mira --rehearsal\nnpm run owner-agent -- Jules --rehearsal");
    add(devices, "p", say("For paid choices use --zcode on that device. The account and confirmation stay with its owner.",
      "付费决策可在对应设备使用 --zcode，账户和授权均留在所有者本机。"));
    const download = add(details, "a", say("Download offline page", "下载离线签署页"), "download");
    download.href = "/owner.html";
    download.download = "egen-owner.html";
    details.append(" · ");
    const link = add(details, "a", say("Open local signing page ↗", "打开本机签署页 ↗"));
    link.href = "/sign" + (zh ? "#zh" : "#en");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    add(details, "p", say("Each owner can choose a new empty folder shared only with you. Connect the matching folder above or exchange codes privately. Each browser check needs approval within two minutes.",
      "每位所有者可选择仅与你共享的新空文件夹。你在上方接入对应文件夹，也可私下手动传码。每次检查仍需在两分钟内单独批准。"));
    return;
  }
  if (uncertain) {
    if (lastSeen) {
      const notice = add(main, "section", "", "lastCheck");
      notice.setAttribute("role", "status");
      add(notice, "small", say("LAST ROOM UPDATE", "上次同步"));
      if (lastSeen.phase === "running") {
        notice.dataset.member = lastSeen.member;
        add(notice, "h2", lastSeen.member + say(" was running a check", " 正在检查"));
        add(notice, "strong", describe(lastSeen.scope));
      } else add(notice, "h2", say("The room was processing a reply", "房间正在处理回复"));
      add(notice, "p", say("No result yet. Check again in a moment. You can still withdraw.",
        "尚未收到结果。稍后可再次同步，也可以撤回。"));
    } else {
      add(main, "h2", say("Waiting for room status", "等待同步房间状态"));
      add(main, "p", say("The last action may have succeeded. Keep this tab open. Check the room before sending another reply.",
        "上一步可能已生效。请保留此标签页，先同步房间状态，再决定是否提交回复。"));
    }
    button(main, "recover", say("Check room status", "同步房间状态"), () => post("state", null));
    add(main, "p", say("Room expires at ", "房间到期时间 ") + time(state.until));
    add(details, "h2", say("Read only", "只读同步"));
    add(details, "p", say("This reads the current room without resending a signature, calling a model or running Chrome.",
      "只读取房间当前进度，不会重发签名、调用模型或执行浏览器检查。"));
    return;
  }
  const { phase, until, view, pending, invitations, clarification } = state;
  if (pending && submitted === pending) {
    const notice = add(main, "section", "", "awaitingRoom");
    notice.setAttribute("role", "status");
    showSubmission(notice);
    if (state.history.draft.version || state.history.evidenceRequests || state.history.checkClaim) releaseDecision(main, say, state.history, "pending");
    add(details, "p", say("Room expires at ", "房间到期时间 ") + time(until));
    return;
  }
  const expired = pending && windowClosed(pending);
  const issues = state.models?.issues;
  const opening = view.work.draft.phase === "open" ? "draft" : view.work.clean.phase === "open" ? "clean" : "workaround";
  const earlierOnly = phase === "failed" && !!issues?.length && !issues.some(row => row.scope === opening);
  const paused = state.models?.retestOnRequest && clarification?.scope === "workaround";
  add(main, "h2", {
    enroll: invitations.map(i => i.name).join(" · ") + say(" · Awaiting owner consent", " · 等待所有者签署"),
    check: expired ? say("Reply window closed on this device", "本机回复时间已到")
      : pending?.name + say(" is asking to run a check", " 正在申请检查"),
    review: view.work.draft.holder + say(" revised the draft", " 已修订草稿"), accepted: say("Draft accepted locally", "已在本地验收草稿"),
    stopped: say("Room stopped", "房间已停止"),
    idle: paused ? say("Review the first result", "先核对首次检查结果") : say("No further offers", "暂无人继续认领"),
    failed: earlierOnly ? say("No further offers", "暂无人继续认领") : say("Decision unavailable", "未获得有效决策"),
  }[phase]);
  add(main, "p", (state.receipts.length
    ? say("Return private receipts before ", "请在 ") + time(until) + say("", " 前私下发回回执")
    : say("Room expires at ", "房间到期时间 ") + time(until)));
  folderStatus();
  if (state.receipts.length) {
    const note = add(main, "section", "", "withdrawalSummary");
    note.setAttribute("role", "status");
    add(note, "strong", say("Permission withdrawn", "授权已撤回"));
    add(note, "p", withdrawalSummary(state.history, say));
    if (phase === "stopped" && (state.history.checks.clean.unresolved || state.history.checks.workaround.unresolved)) {
      compareStoppedRoom(note, state.history, state.receipts.length);
    }
  }
  if (paused) add(main, "p", say("You paused here. Neither agent has been asked to retest.", "已按你的设置暂停。尚未询问两位智能体是否愿意复测。"), "gap");
  else if (phase === "idle" || phase === "failed") {
    const gap = opening === "draft" ? say("Draft the release note", "起草发布说明") : describe(opening);
    const checker = state.history.contributors?.clean;
    const member = checker == null ? undefined : ["Mira", "Jules"][checker];
    if (issues && member && state.history.checks.clean.observed && !state.history.checks.workaround.started) {
      const result = add(main, "p", "", "confirmedCheck");
      add(result, "strong", member);
      result.append(say(" confirmed that first launch failed offline.", " 已确认首次离线启动失败。"));
      add(result, "code", "run/42");
    }
    const unclaimed = phase === "idle" && !clarification && state.history.evidenceRequests === "clean"
      && !state.history.checks.clean.started;
    const incomplete = phase === "failed" && !earlierOnly && state.models?.failed && state.history.checks.clean.observed
      && !state.history.checks.workaround.started;
    add(main, "p", earlierOnly && opening === "workaround"
      ? say("The first result still stands. No one claimed the retest. No automatic retry.",
        "首次检查结果仍有效。复测尚未认领，不会自动重试。")
      : incomplete
      ? say("A decision was incomplete. The first result still stands. The retest never started. No automatic retry.",
        "有一次决策未完成，首次检查结果仍有效。复测没有启动，不会自动重试。")
      : unclaimed ? say("Both agents were invited. No one took the first check. The browser never ran and there is no draft to approve. No automatic retry.",
        "已邀请双方，首次检查仍无人认领。浏览器未启动，没有待验收的初稿，也不会自动重试。")
      : say("Still open · ", "尚未认领 · ") + gap + say(". No automatic retry.", "。不会自动重试。"), "gap");
  }
  if (issues) {
    const task = { draft: say("Draft", "起草"), clean: say("First check", "首次检查"), workaround: say("Retest", "复测") };
    const detail = {
      setup: say("Stopped before sending the model request", "发送模型请求前已停止"),
      exchange: say("No complete, valid model reply", "未收到完整有效的模型回复"),
      choice: say("Model replied, but the client returned no valid offer or wait", "模型已回复，但客户端未返回有效的认领或等待选择"),
      handoff: say("The room could not accept the client reply", "房间未能接收客户端的选择"),
      timeout: say("The decision deadline passed", "决策已超时"),
      unknown: say("Decision failed at an unknown step", "决策失败，环节未知"),
    };
    const box = add(main, "section", "", "decisionIssue");
    for (const { scope, stage, count } of issues) {
      const row = add(box, "p", "");
      add(row, "strong", task[scope]);
      row.append(" · " + detail[stage] + " ");
      add(row, "span", "× " + count);
    }
  }
  if (clarification) {
    const note = add(main, "section", "", "evidence");
    add(note, "strong", clarification.scope === "clean"
      ? say("run/41 · Cached files were present", "run/41 · 启动时已有缓存")
      : say("run/42 · Only first launch was tested", "run/42 · 只验证了首次启动"));
    add(note, "p", say("Share this gap with both agents. They can still wait. Each check needs separate approval.",
      "向两位智能体说明还缺什么证据。成员可以继续等待，每次检查仍需单独批准。"));
    if (paused) add(note, "p", say("Inviting both agents may use up to two paid decisions within the signed limits.",
      "公开邀请双方可能使用已授权额度中的最多 2 次付费决策。"));
    else if (state.models?.members.some(member => member === view.work.draft.holder) || Object.values(state.devices?.routes ?? {}).includes("zcode")) {
      add(note, "p", say("May use one more paid choice within the signed limit.", "可能使用已授权额度中的 1 次付费决策。"));
    }
    button(note, "clarify", say("Invite volunteers", "公开邀请补位"), () => post("evidence", clarification.after));
  }
  if (phase === "enroll" && invitations.length === 1) {
    add(main, "p", (invitations[0]!.name === "Jules" ? "Mira" : "Jules") + say(" joined. Waiting for the other signature.", " 已加入，等待另一位所有者签署。"));
  }
  if (phase === "enroll") for (const { name, request } of invitations) {
    if (links.has(name)) continue;
    field(main, "invite" + name, say("Send privately to ", "私下发送给 ") + name + say("’s owner", " 的所有者"), request);
  }
  if (pending) {
    add(main, "p", pending.name + " · " + describe(JSON.parse(pending.request)[3]) + " · " + say("Reply by ", "截止 ") + time(pending.deadline));
    countdown(pending.name, pending.deadline);
    if (view.work.clean.phase === "verified") {
      if (state.statusAfterClean) {
        add(main, "p", say("run/42 · First result rechecked. No repeat launch.",
          "run/42 · 已核对首次检查记录，未重复执行。"), "statusAfterClean");
      } else button(main, "readStatus", say("Recheck first result", "复核首次检查记录"), async () => {
        const reply = byId("reply") as HTMLTextAreaElement | null;
        await post("state", null);
        const next = byId("reply") as HTMLTextAreaElement | null;
        if (next && reply && state?.pending?.request === pending.request) next.value = reply.value;
      }, "secondary");
    }
    if (expired) {
      add(main, "p", say(
        "Discard the old code. Save the room record to check its status. A new check needs fresh approval. You can still withdraw.",
        "请丢弃旧码。保存房间记录，核对实际状态。重新检查需要另行授权，仍可单独撤回。"), "expiredReply").setAttribute("role", "status");
    } else if (!links.has(pending.name) || manualCheck === pending.request) field(main, "request", say("Send privately to ", "私下发给 ") + pending.name + say("’s owner", " 的所有者"), pending.request);
    if (!expired && manualCheck === pending.request) add(main, "p", say("Automatic pickup paused for this check. If a reply is hidden, privately return the original request above to the same owner.",
      "仅暂停本次检查的自动收取。若签名回复被隐藏，请将上方原请求码私下发回给同一位所有者。"), "manualNotice");
  }
  if (state.history.draft.version || state.history.checks.clean.started || state.history.evidenceRequests || state.history.checkClaim) {
    releaseDecision(main, say, state.history, "live", state.outcomes.filter(o => o.verdict === "disputed").length);
  }
  if (phase === "review") {
    button(main, "accept", say("Accept v2 locally", "本地验收 v2"), () => post("accept", view.draft!.version));
  }
  if (!expired && (links.size < 2 || (pending && manualCheck === pending.request)) && ["enroll", "check", "review", "idle"].includes(phase)) {
    const reply = field(main, "reply", phase === "idle" ? say("Signed withdrawal", "签名撤回码") : say("Signed reply or withdrawal", "签名回复或撤回码"));
    button(main, "submit", say("Verify reply", "验证回复"), () => post("reply", reply.value.trim()));
  }
  if (state.outcomes.length) {
    const box = add(main, "section", "", "returnOutcome");
    add(box, "strong", say("Owner reviews", "所有者复核"));
    add(box, "p", say("Return each receipt privately. A review is optional and leaves v2 unchanged.",
      "请将各自的回执私下发给所有者。复核自愿参与，不会改动已验收的 v2。"));
    let manualReview = false;
    for (const { name, code, verdict } of state.outcomes) {
      const line = add(box, "p", name + " · " + verdictLabel(verdict), "review" + name);
      line.className = verdict ?? "waiting";
      if (!verdict && !links.has(name)) {
        field(box, "outcome" + name, name + say(" · Private receipt", " · 私密回执"), code);
        manualReview = true;
      }
    }
    if (manualReview) {
      const input = field(box, "ownerReview", say("Signed review", "所有者签署的复核码"));
      button(box, "submitReview", say("Verify review", "核验复核意见"), () => post("review", input.value.trim()), "secondary");
    }
  }
  if (state.denial) {
    const { name, scope, code } = state.denial;
    const box = add(main, "section", "", "returnDenial");
    add(box, "strong", name + say(" · Owner denied this check", " · 所有者已拒绝本次检查"));
    add(box, "p", describe(scope) + say(" · Never started", " · 未启动"));
    privateReceipt(box, name, code, "denial");
    add(box, "p", say("Keep the room open until the owner verifies the receipt.", "请等待所有者核验回执后再清除房间。"));
  }
  if (state.receipts.length) {
    const box = add(main, "section", "", "returnReceipt");
    add(box, "strong", say("Withdrawal received", "已收到撤回签名"));
    for (const { name, code } of state.receipts) privateReceipt(box, name, code, "receipt");
    add(box, "p", links.size ? say("Keep the room open until each owner verifies their receipt. Send any visible code privately.", "请等待所有者核验回执再清除房间。若显示回执码，请私下转交。") : say("Send this receipt before clearing the room. The owner can verify the stop in the original signing tab.",
      "请在清除房间前发回此回执。所有者可在原签署页离线验证房间已停止。"));
  }
  if (phase === "stopped" && [view.work.clean, view.work.workaround].some(
    item => item.phase === "unknown" || item.phase === "in-flight")) {
    add(main, "p", state.history.checks.workaround.unresolved
      ? say("Retest result unknown. No automatic retry.", "设置后复测结果未确认，不会自动重试。")
      : say("First launch result unknown. No automatic retry.", "首次启动结果未确认，不会自动重试。"), "unresolved");
  }
  if (state.devices) {
    const { routes, turns, failed, cancelled, timeouts } = state.devices;
    if (timeouts.length && phase === "failed") {
      const box = add(main, "section", "", "deviceMiss");
      box.setAttribute("role", "status");
      add(box, "strong", say("No decision before the deadline", "未在截止前收到决策"));
      for (const { name, scope } of timeouts) add(box, "p", name + " · " + openingLabel(scope));
      if (view.work.clean.phase === "verified") add(box, "p", say("run/42 · First launch failed offline.",
        "run/42 · 首次离线启动失败"));
    }
    for (const [member, mode] of Object.entries(routes)) add(main, "p", member + " · " + deviceLabel(mode));
    add(main, "p", turns + say(" openings · ", " 次提问 · ") + failed + say(" failed · ", " 次失败 · ")
      + cancelled + say(" cancelled", " 次取消"), "deviceTurns");
    if (Object.values(routes).includes("zcode")) add(main, "p", say("Device cost unknown", "设备费用未知"));
  }
  if (state.models) {
    const { members, turns, failed, cancelled, usage } = state.models;
    if (state.models.invitation) add(main, "p", say("Check invitations explain that the host runs the browser after owner approval.",
      "检查邀请会说明，所有者批准后由主机运行浏览器检查。"), "specificMode");
    add(main, "p", "ZCode · " + members.join(" + ") + " · " + turns + say(" decisions", " 次决策")
      + " · " + failed + say(" failed", " 次失败")
      + (cancelled ? " · " + cancelled + say(" cancelled", " 次已取消") : ""), "turns");
    if (usage.attempts) {
      const status = usage.refreshing ? say("Checking…", "核对中…")
        : usage.unavailable ? say("Usage unavailable", "无法核对用量")
        : usage.matched === null ? say("Not checked", "尚未核对") : say("Matched ", "已匹配 ") + usage.matched + "/" + usage.attempts;
      const note = coverageNote(turns, usage.attempts, usage.matched);
      const price = usage.usd === null ? say("Cost unknown", "费用未知")
        : say("Gateway estimate USD ", "网关估算 USD ") + usage.usd;
      add(main, "p", status + " · " + price + (note ? " · " + note : ""), "cost");
      button(main, "usage", say("Check usage", "核对用量"), () => post("usage", null), "secondary");
    } else if (phase === "stopped" && cancelled > 0) {
      add(main, "p", say("0 model requests · Cost unknown. The room stopped before submission.",
        "0 次模型请求 · 费用未知。房间在提交请求前已停止。"), "cost");
    } else if (phase === "failed" && turns > 0 && failed === turns) {
      add(main, "p", say("0 model requests · Cost unknown. Check the local clients and Magpie model list.",
        "0 次模型请求 · 费用未知。请检查本机客户端和 Magpie 模型列表。"), "cost");
    }
  }
  outcomeControls();
  add(details, "h2", say("Shared activity", "公开动态"));
  if (view.draft) {
    add(details, "p", "v" + view.draft.version + " · " + view.draft.text);
    add(details, "p", view.draft.sources.join(" · "), "sources");
  }
  activity(view);
}

function follow(member: string, control: HTMLElement, selected: boolean) {
  const jump = byId("jump" + member);
  jump.hidden = false;
  jump.setAttribute("aria-label", say("Follow ", "追踪 ") + member);
  jump.setAttribute("aria-controls", control.id);
  jump.setAttribute("aria-pressed", String(selected));
  jump.onclick = () => {
    control.focus();
    control.click();
    control.scrollIntoView({ block: "nearest" });
  };
}
function portrait(member: string) {
  const icon = byId(member === "Mira" ? "leftFace" : "rightFace").cloneNode(true) as HTMLElement;
  icon.removeAttribute("id");
  icon.className = "avatar";
  return icon;
}
function activity(view: State["view"]) {
  const filters = add(details, "div", "", "focusAgents");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", say("Filter public activity", "筛选公开动态"));
  const timeline = add(details, "ol", "", "recent");
  const events = view.events.slice().reverse();
  const controls = ["All", "Mira", "Jules"].map(actor => {
    const filter = add(filters, "button", actor === "All" ? say("All", "全部") : actor, "focus" + actor);
    filter.setAttribute("aria-controls", "recent");
    if (actor !== "All") filter.prepend(portrait(actor));
    filter.onclick = () => { actorFilter = actor; show(); };
    return { actor, filter };
  });
  function show() {
    for (const { actor, filter } of controls) {
      filter.setAttribute("aria-pressed", String(actorFilter === actor));
      if (actor !== "All") follow(actor, filter, actorFilter === actor);
    }
    timeline.replaceChildren();
    for (const event of events) {
      if (actorFilter !== "All" && event.actor !== actorFilter) continue;
      const entry = add(timeline, "li", "");
      entry.dataset.actor = event.actor;
      const line = add(entry, "div", "");
      line.className = "row";
      add(line, "strong", event.actor);
      add(line, "small", event.id.toUpperCase());
      add(entry, "p", activityText(event));
    }
    if (!timeline.childElementCount) add(timeline, "li", say("No public actions yet", "暂无公开动作"));
  }
  show();
}

function activityText(event: State["view"]["events"][number]) {
  if (event.type === "work.open" && state?.phase === "stopped") {
    const task = event.scope === "draft" ? say("Draft", "起草") : describe(event.scope!);
    return task + say(" · Task released. The room is stopped.", " · 已释放任务，房间已停止。");
  }
  if (!zh) return event.message;
  const scope = event.scope === "draft" ? "起草发布说明" : describe(event.scope!);
  switch (event.type) {
    case "goal.opened": return "应用能离线使用吗？请起草一句说明，暂不发布。";
    case "goal.evidence": return event.scope === "clean"
      ? "run/41 使用了缓存。谁愿意验证空缓存首次离线启动？"
      : "run/42 只覆盖了首次启动。谁愿意验证联网设置后能否离线使用？";
    case "work.claimed": return "已认领 · " + scope;
    case "sandbox.dispatched": return "已启动检查 · " + scope;
    case "sandbox.observed": return (event.scope === "clean" ? "首次离线启动失败" : "完成联网设置后离线启动成功")
      + " · " + event.sources?.[0];
    case "draft.submitted": return "提交了草稿 " + event.message.split(" ")[0] + "，引用 " + event.sources?.join("、");
    case "draft.challenged": return "质疑 v1 · 首次使用仍需联网，见 run/42。";
    case "draft.accepted": return "已在本地验收 v2，未对外发布。";
    default: return event.message;
  }
}

let key: CryptoKey, pin = "", name = "", output = "";
let transfer: "writing" | "saved" | "manual" = "manual";
// Never offer an old reply for a different request. Only a signed
// check is recoverable, in this tab, with its existing deadline.
function hideReply() {
  if (replyWindow && output && allowedChecks.has(replyWindow.operation)) replyWindow.hiddenReply = output;
  output = "";
}
function signedCheckHeader() {
  if (!replyWindow || proposal || ended) return;
  const mode = replyWindow.expired ? "expired" : replyWindow.hiddenReply ? "hidden" : links.has(name) ? transfer : "manual";
  const face = byId(name === "Mira" ? "leftFace" : "rightFace");
  face.classList.toggle("sending", mode === "writing");
  byId("context").textContent = "EGEN / " + (replyWindow.scope === "clean" ? "01" : "02") + " · " + say("SIGNED", "已签署");
  byId("title").textContent = name + {
    hidden: say(" needs the original request", " 需要核对原请求"),
    writing: say("’s reply is being sent", " 的回复正在传递"),
    saved: say("’s reply is in the folder", " 的回复已写入文件夹"),
    manual: say("’s reply is ready to share", " 的回复待手动传递"),
    expired: say("’s reply window closed", " 的回复已过期"),
  }[mode];
  byId("intro").textContent = describe(replyWindow.scope) + say(" · Check delivery with the requester. Keep this tab open.",
    " · 请向请求人确认是否送达，并保持本页打开。");
}
function relayStatus() {
  const notice = byId("relayNotice");
  if (!notice) return;
  notice.dataset.transfer = transfer;
  notice.textContent = transfer === "writing"
    ? say("Writing to the private folder. Delivery is unconfirmed.", "正在写入私密文件夹，尚未确认送达。")
    : say("Saved in the private folder. Check delivery with the requester.", "已写入私密文件夹，请向请求人确认是否送达。");
}
let accepted: { writer: string; text: string; code: string; verdict?: Verdict } | undefined;
let admission: { id: string; invite: string; host: CryptoKey; deadline: number } | undefined;
let denied: { scope: string; statement: string } | undefined;
let ended: "stop" | "deny" | undefined, verified = false;
let proposal: { raw: string; deadline: number; scope?: string; runtime?: string; specific?: boolean; ticket?: string; statement?: string; host?: CryptoKey; id: string } | undefined;
function fresh(deadline: number, ms: number) {
  const now = Date.now();
  if (!Number.isSafeInteger(deadline)) throw new Error();
  if (deadline <= now || deadline > now + ms) throw new ClockError();
}
async function inspect(raw: string) {
  proposal = undefined;
  const input = JSON.parse(raw);
  if (!Array.isArray(input)) throw new Error();
  if (admission && input.length === 3) return verifyOutcome(raw);
  if (!admission && input.length === 6 && input[0] === "join") {
    const invitation = parseInvitation(raw, name, pin, deviceMode);
    fresh(invitation.deadline, 600_000);
    const bytes = Uint8Array.from(atob(invitation.hostPin), c => c.charCodeAt(0));
    const host = await crypto.subtle.importKey("spki", bytes, "Ed25519", false, ["verify"]);
    proposal = { ...invitation, host };
  } else if (admission && input.length === 6 && input[0] === "check"
    && typeof input[2] === "string" && /^[a-f0-9-]{36}$/.test(input[2])
    && ["clean", "workaround"].includes(input[3]) && input[4] === 1) {
    if (input[1] !== admission.id) throw new WrongAdmission();
    if (allowedChecks.has(input[2])) throw new AlreadySigned();
    fresh(input[5], 120_000);
    replyWindow = { raw, operation: input[2], scope: input[3], deadline: input[5],
      end: performance.now() + (input[5] - Date.now()), expired: false };
    proposal = { raw, deadline: input[5], scope: input[3], id: admission.id };
  } else throw new Error();
  output = "";
  render();
}
async function sign(value: string) {
  const signature = await crypto.subtle.sign("Ed25519", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}
let enrollmentLost = false;
function cancelEnrollment(link: Link, cause: unknown) {
  disableDevice();
  if (links.get(name) !== link) return;
  unlink(name);
  proposal = undefined;
  output = "";
  if (cause instanceof DeviceVersionError) incompatible.add(name);
  else enrollmentLost = true;
  render();
}

// A poll may be two seconds old. The folder can also change while
// checking the installation, signing or waiting for local consent.
async function enrollmentCurrent(link: Link) {
  try {
    await link.check(true);
    if (links.get(name) === link && proposal && !admission && !halted) return true;
    disableDevice();
  } catch (cause) {
    cancelEnrollment(link, cause);
  }
  return false;
}

async function answer(action: "join" | "stop" | "deny" | "allow-once") {
  if (halted) return;
  const request = proposal;
  const enrollment = action === "join" && deviceMode ? links.get(name) : undefined;
  if (action === "join" && deviceMode && !enrollment) return;
  if (action === "join" && checkClient && !await checkInstallation()) { render(); return; }
  if (action !== "stop") {
    if (!validWindow()) return;
    fresh(request!.deadline, request!.scope ? 120_000 : 600_000);
  }
  const subject = action === "stop" ? admission?.invite ?? request!.raw : request!.raw;
  let proof: string | string[];
  if (action === "join") {
    proof = [];
    for (const statement of [request!.statement!, "Egen Swarm local approval v1/" + request!.ticket,
      JSON.stringify(["Egen Swarm invitation consent v1", request!.raw])]) {
      if (enrollment && !await enrollmentCurrent(enrollment)) return;
      fresh(request!.deadline, 600_000);
      proof.push(await sign(statement));
    }
  } else proof = await sign(JSON.stringify(["Egen Swarm owner reply v1", subject, action]));
  if (halted) return;
  if (enrollment) {
    if (!await enrollmentCurrent(enrollment)) return;
    fresh(request!.deadline, 600_000);
    let result;
    try { result = await localCall("enable", [subject, pin, proof[2], zh]); }
    catch (cause) {
      if (checkClient && !await checkInstallation()) { render(); return; }
      throw cause;
    }
    if (!result.token) throw new Error();
    capability = result.token;
    if (!await enrollmentCurrent(enrollment)) return;
    readToken = result.readToken ?? "";
  }
  if (action === "stop" || action === "deny") disableDevice();
  if (action === "stop") replyWindow = undefined;
  else {
    if (!validWindow()) return;
    fresh(request!.deadline, request!.scope ? 120_000 : 600_000);
  }
  if (request?.host) admission = { id: request.id, host: request.host, invite: request.raw, deadline: request.deadline };
  if (action === "allow-once") allowedChecks.add(replyWindow!.operation);
  output = JSON.stringify([name, action, proof]);
  if (action === "stop" || action === "deny") ended = action;
  // The reply can expire before the host confirmation reaches this tab.
  if (action === "deny") denied = { scope: request!.scope!, statement: JSON.stringify(
    ["Egen Swarm denial receipt v1", admission!.invite, subject, output, "stopped"]) };
  proposal = undefined;
  const link = links.get(name);
  transfer = link ? "writing" : "manual";
  render();
  if (link) {
    const topic = action === "join" || action === "stop" ? action
      : request!.scope === "clean" ? "clean-answer" : "workaround-answer";
    const signed = output;
    // A stalled filesystem must not hold the signing UI lock. A later
    // withdrawal or manual handoff invalidates an uncommitted write.
    const current = () => links.get(name) === link && signed === output && transfer === "writing" && validWindow();
    void link.send(topic, signed, current).then(() => {
      if (!current()) return;
      transfer = "saved";
      relayStatus();
      signedCheckHeader();
      byId(name === "Mira" ? "leftFaceState" : "rightFaceState").textContent = memberStatus(name);
    }, () => { if (current()) manual(name); });
  }
}
async function verifyReceipt(code: string) {
  if (!admission || !ended || !/^[0-9a-f]{128}$/.test(code)) throw new Error();
  const bytes = Uint8Array.from(code.match(/../g)!, byte => Number.parseInt(byte, 16));
  const text = denied?.statement ?? JSON.stringify(["Egen Swarm withdrawal receipt v1", admission.invite, output, "stopped"]);
  if (!await crypto.subtle.verify("Ed25519", admission.host, bytes, new TextEncoder().encode(text))) throw new Error();
  replyWindow = undefined;
  output = "";
  verified = true;
  error.hidden = true;
  const reading = document.activeElement?.closest("#missingStopReceipt");
  render();
  if (reading) {
    byId("verified").tabIndex = -1;
    byId("verified").focus();
  }
}
function verdictLabel(verdict?: Verdict) {
  return verdict === "disputed" ? say("Discrepancy flagged", "有异议")
    : verdict === "confirmed" ? say("Confirmed", "已确认") : say("No review yet", "尚未复核");
}
async function verifyOutcome(raw: string, manualInput?: HTMLTextAreaElement) {
  if (!admission || ended || halted || accepted || proposal) throw new Error();
  const entry = JSON.parse(raw);
  if (!Array.isArray(entry) || entry.length !== 3) throw new Error();
  const [writer, text, signature] = entry;
  if (!["Mira", "Jules"].includes(writer) || typeof text !== "string" || !text || text.length > 256
    || typeof signature !== "string" || !/^[0-9a-f]{128}$/.test(signature)) throw new Error();
  const bytes = Uint8Array.from(signature.match(/../g)!, byte => Number.parseInt(byte, 16));
  const statement = acceptedStatement(admission.invite, writer, text);
  if (!await crypto.subtle.verify("Ed25519", admission.host, bytes, new TextEncoder().encode(statement))
    || ended || halted || proposal) throw new Error();
  // The folder may finish delivery while the same code is being verified.
  if (accepted) return;
  if (manualInput) {
    if (busy || !manualInput.isConnected || !links.has(name)) throw new Error();
    unlink(name);
  }
  const readingReceipt = manualInput || document.activeElement?.closest("#receiptRecovery");
  accepted = { writer, text, code: JSON.stringify(entry) };
  output = "";
  replyWindow = undefined;
  render();
  if (readingReceipt) byId("acceptedOutcome").focus();
}

function invalidReceipt(help: HTMLElement) {
  add(help, "p", say("Receipt not verified. Check the member, original signing tab and complete receipt.",
    "回执未通过核验。请核对成员、原签署标签页和完整回执。"), "invalidFinal").setAttribute("role", "alert");
}
function delayedReceipt(parent: HTMLElement) {
  const help = add(parent, "details", "", "receiptRecovery");
  add(help, "summary", say("Final receipt missing?", "未收到最终回执？"), "receiptHelp");
  add(help, "p", say("Ask the requester for your private receipt. A valid receipt switches this review to manual delivery. You decide whether to sign.",
    "请向请求人索取你的私密回执。核验成功后，本次复核改为手动传码。是否签署由你决定。"));
  const input = field(help, "finalCode", say("Final receipt for ", "最终回执 · ") + name);
  input.oninput = () => help.querySelector("#invalidFinal")?.remove();
  const verify = add(help, "button", say("Verify receipt", "核验回执"), "verifyFinal");
  verify.className = "secondary";
  // A bad paste must never interrupt a local decision or act as a check
  // request. Leave the global action lock and signed reply alone.
  verify.onclick = async () => {
    if (busy || verify.disabled) return;
    verify.disabled = true;
    byId("invalidFinal")?.remove();
    const raw = input.value.trim();
    input.value = "";
    try { await verifyOutcome(raw, input); }
    catch {
      if (!input.isConnected) return;
      invalidReceipt(help);
      input.focus();
    } finally {
      verify.disabled = false;
      if (verify.hasAttribute("data-switch-language") && (input.isConnected || accepted)) changeLanguage();
    }
  };
}
async function reviewOutcome(verdict: Verdict) {
  if (!admission || !accepted || accepted.verdict) return;
  fresh(admission.deadline, 600_000);
  const proof = await sign(reviewStatement(admission.invite, accepted.code, verdict));
  fresh(admission.deadline, 600_000);
  accepted.verdict = verdict;
  output = JSON.stringify([name, verdict, proof]);
  render();
  const link = links.get(name);
  if (link) {
    try { await link.send("review", output, () => Date.now() < admission!.deadline); }
    catch { manual(name); }
  }
}
function showOutcome(result: NonNullable<typeof accepted>, linked: boolean) {
  const box = add(main, "section", "", "acceptedOutcome");
  box.tabIndex = -1;
  add(box, "strong", say("v2 · Host signature verified", "v2 · 已核验主机签名"));
  add(box, "blockquote", result.text);
  add(box, "p", say("The requester accepted this version locally. Nothing was published.",
    "请求人已在本地验收这个版本，未对外发布。"));
  add(details, "h2", say("How the draft changed", "草稿如何修订"));
  const checker = result.writer === "Mira" ? "Jules" : "Mira";
  const path = add(details, "div", "", "revisionPath");
  const stops = [checker, result.writer].map(member => {
    const card = add(path, "div", "");
    card.dataset.actor = member;
    const step = add(card, "button", member, "trace" + member);
    step.prepend(portrait(member));
    add(step, "small", member === checker ? say("Challenge", "提出质疑") : say("Revision", "修订文稿"));
    step.onclick = () => { actorFilter = actorFilter === member ? "All" : member; highlight(); };
    return { member, step };
  });
  function highlight() {
    for (const { member, step } of stops) {
      step.setAttribute("aria-pressed", String(actorFilter === member));
      follow(member, step, actorFilter === member);
    }
  }
  highlight();
  const challenge = byId("trace" + checker).parentElement!;
  const revision = byId("trace" + result.writer).parentElement!;
  add(challenge, "p", "run/42 · " + say("First use offline with an empty cache failed.", "空缓存首次离线启动失败。"), "cleanResult");
  add(challenge, "p", say("This contradicted the offline claim in v1.", "这次检查推翻了 v1 中无条件离线使用的说法。"));
  add(revision, "p", "run/43 · " + say("Offline use worked after online setup.", "完成联网设置后离线启动成功。"), "setupResult");
  add(revision, "p", say("The revision states when offline use works.", "v2 补充了离线使用的前提条件。"));
  add(details, "p", say("These observations come from the room host.", "以上为房间主机提供的检查记录。"));
  if (!result.verdict && Date.now() < admission!.deadline) {
    add(main, "p", say("Optional · Sign one review by ", "可选 · 可签署一次复核意见，截止 ") + time(admission!.deadline)
      + say(". This grants no permissions and leaves v2 unchanged.", "。不会新增授权或改动 v2。"));
    button(main, "confirmOutcome", say("Confirm result", "确认结果"), () => reviewOutcome("confirmed"));
    button(main, "disputeOutcome", say("Flag discrepancy", "提出异议"), () => reviewOutcome("disputed"), "remove");
  } else if (result.verdict) {
    add(main, "p", verdictLabel(result.verdict) + say(" · Signed here. Check delivery with the requester.",
      " · 已在本机签名，请向请求人核对是否送达。"), "signedReview");
    if (!linked) field(main, "output", say("Return privately to the requester", "私下发回给请求人"), output);
  } else add(main, "p", say("The review window has closed.", "复核已截止。"));
}
const keyAction = (member: string) => say("Create " + member + "’s public key", "为 " + member + " 生成公钥");

function renderStoppedReview() {
  const box = byId("stoppedReview");
  if (!box) return;
  box.replaceChildren();
  if (!stoppedReview || typeof stoppedReview === "string") {
    const notice = !stoppedReview ? say("Waiting for the collaboration record.", "正在等待协作记录。")
      : stoppedReview === "invalid" ? say("Could not verify the collaboration record.", "未能核验协作记录。")
      : say("The collaboration record has not arrived.", "尚未收到协作记录。");
    add(box, "p", notice + say(" The stop stands. You can ask the requester for the offline review.",
      " 停止仍然有效。可向请求人索取离线回放。"));
    return;
  }
  add(box, "strong", say("What the agents established", "智能体确认了什么"));
  add(box, "small", say("Host record verified", "已核验主机记录"));
  if (!stoppedReview.draft.version && !stoppedReview.checks.clean.started && !stoppedReview.evidenceRequests && !stoppedReview.checkClaim) {
    add(box, "p", say("No draft or browser check was recorded before the stop.", "停止前没有提交初稿，也没有启动浏览器检查。"));
    return;
  }
  releaseDecision(box, say, stoppedReview, "saved");
}

function stopCostNote() {
  add(main, "p", deviceMode === "rehearsal" ? say("Scripted rehearsal. No paid calls.", "本次为脚本演练，没有付费调用。")
    : say("Earlier requests may still be billed.", "此前已发出的请求仍可能收费。"), "stopCost");
  if (deviceMode && admission && links.has(name)) {
    add(main, "section", "", "stoppedReview").setAttribute("aria-live", "polite");
    renderStoppedReview();
  }
}

function owner() {
  const start = byId("deviceStart");
  const welcome = !!deviceMode && !name;
  document.body.classList.toggle("welcome", welcome);
  start.hidden = !welcome;
  start.replaceChildren();
  byId("context").textContent = welcome ? "EGEN / " + (localOwner === "Mira" ? "OPENCLAW" : "HERMES") : "EGEN / DUAL";
  if (welcome) {
    byId("title").textContent = localOwner!;
    byId("intro").textContent = say("Let " + localOwner + " decide whether to volunteer. You approve each browser check.",
      "让 " + localOwner + " 自主决定是否认领任务。每次浏览器检查都由你单独批准。");
  }
  const linked = links.has(name);
  const pairing = deviceMode && name && !admission && !linked && !proposal && !ended;
  add(main, "h2", pairing ? say("Connect " + name, "连接 " + name) : name || say("Choose your member", "选择你的成员"));
  if (deviceMode) {
    add(welcome ? start : main, "strong", (welcome ? "" : (localOwner === "Mira" ? "OpenClaw" : "Hermes")
      + " · ") + deviceLabel(deviceMode), "deviceLabel");
  }
  if (enrollmentLost) {
    const message = add(main, "p", say("The private folder changed or is unavailable. Enrollment cancelled. Restart both pages and services with a new key and empty folder.",
      "私密文件夹已变更或无法访问。接入已取消。请重启双方服务和页面，使用新公钥和空文件夹重新接入。"), "enrollmentIssue");
    message.className = "versionIssue";
    message.setAttribute("role", "alert");
    return;
  }
  if (checkClient && !admission && !ended) {
    clientStatus(welcome ? start : main);
    if (welcome && installation !== "found") return;
  }
  if (incompatible.has(name)) {
    versionIssue(main, name);
    return;
  }
  if (linked && !verified && !halted && !ended) {
    folderStatus();
    if (!admission) {
      const compare = add(main, "details", "");
      add(compare, "summary", say("Verify my public key", "核对我的公钥"));
      field(compare, "folderKey", name, pin);
    }
  }
  if (halted) {
    byId("title").textContent = say("Room stopped", "房间已停止");
    byId("intro").textContent = say("Your device verified the host’s stop notice.", "你的设备已核验主机的停止通知。");
    add(main, "p", say("This notice confirms the room stopped. It does not confirm a withdrawal by you.",
      "这份通知只确认房间已停止，不能证明你已撤回授权。"), "deviceStopped");
    stopCostNote();
    return;
  }
  if (accepted) return showOutcome(accepted, linked);
  if (deviceMode && admission && linked && !ended && !proposal) delayedReceipt(byId("folderStatus"));
  if (!name) {
    for (const member of (localOwner ? [localOwner] : ["Mira", "Jules"])) button(welcome ? start : main, member,
      welcome ? keyAction(member) : member, async () => {
      const pair = await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"]) as CryptoKeyPair;
      key = pair.privateKey;
      pin = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey))));
      name = member;
      stopPortrait?.();
      render();
      if (welcome) (byId("folder" + member) ?? byId("pin")).focus();
    });
    if (welcome) {
      add(start, "p", say("Next, share the public key in a private folder. The private key stays in this tab. No model calls.",
        "下一步，通过私密文件夹分享公钥。私钥留在本页，生成密钥不会调用模型。"));
      return;
    }
  } else if (verified) {
    add(main, "p", denied ? describe(denied.scope) + say(" · Denial verified. The host stopped the room before this check started.",
      " · 拒绝已核验。主机已停止协作，本次检查未启动。") : say("Verified · The room host confirmed your withdrawal and stopped this exercise.",
      "验证通过 · 房间主机已确认你的撤回，本次协作已停止。"), "verified");
    byId("title").textContent = denied ? say("Denial verified", "拒绝回执已核验") : say("Withdrawal verified", "撤回回执已核验");
    stopCostNote();
  } else if (ended) {
    byId("title").textContent = denied ? say("Awaiting denial receipt", "等待拒绝回执") : say("Awaiting withdrawal receipt", "等待撤回回执");
    byId("intro").textContent = say("Keep this tab open. Your signature alone cannot confirm delivery.",
      "请保留这个标签页。仅凭本机签名还无法确认主机已收到。");
    add(main, "p", linked ? say("Waiting for the host receipt. Keep this tab open.", "等待主机回执，请保留此标签页。")
      : denied ? say("Awaiting confirmation. Keep this tab open to verify the host’s reply to your denial.",
        "等待主机确认拒绝。请保留此页面以核验回执。")
      : say("Awaiting confirmation. Return the signed withdrawal privately and keep this tab open.",
      "等待确认。请私下发回撤回码，并保留此标签页。"), "awaitReceipt");
    const help = linked ? add(main, "details", "", "missingStopReceipt") : undefined;
    if (help) {
      add(help, "summary", denied ? say("Denial receipt missing?", "未收到拒绝回执？")
        : say("Withdrawal receipt missing?", "未收到撤回回执？"));
      add(help, "p", say("First ask the requester whether they received your signature for ", "先请请求人核对是否收到了你为 ") + name
        + say(". Keep the folder connected. No need to sign again.", " 发出的签名。保持文件夹连接，无需再次签名。"));
      if (ended === "stop" && output) {
        add(help, "p", say("If they have no record, send the original withdrawal privately. They can select Submit an owner’s withdrawal. Check for a receipt before submitting.",
          "若对方没有收到，请私下发送原撤回码。请对方选择“提交所有者撤回码”，提交前再次确认是否已有回执。"));
        const show = say("Show original withdrawal", "显示原撤回码");
        const toggle = add(help, "button", show, "showWithdrawal");
        toggle.className = "secondary";
        const panel = add(help, "div", "", "withdrawalPanel");
        toggle.setAttribute("aria-controls", panel.id);
        const hide = () => {
          panel.replaceChildren();
          toggle.setAttribute("aria-expanded", "false");
          toggle.textContent = show;
        };
        hide();
        help.ontoggle = () => { if (!help.open) hide(); };
        toggle.onclick = () => {
          if (panel.childElementCount || verified || !output || !help.isConnected) return hide();
          toggle.setAttribute("aria-expanded", "true");
          toggle.textContent = say("Hide original withdrawal", "隐藏原撤回码");
          const code = field(panel, "withdrawalCopy", say("Send only to the requester", "仅私下发给请求人"), output);
          code.focus();
          code.select();
        };
      }
      add(help, "p", say("If they have it, ask them to choose Show receipt for ", "若对方已收到，请让请求人选择“显示回执 · ") + name
        + say(" and send it privately.", "”，私下发给你。"));
    }
    const input = field(help ?? main, "receiptCode", say("Receipt from the requester", "请求人发回的回执"));
    input.maxLength = 600;
    button(help ?? main, "verifyReceipt", say("Verify offline", "离线验证"), async () => {
      const code = input.value.trim();
      input.value = "";
      try { await verifyReceipt(code); }
      catch {
        if (!input.isConnected || verified) return;
        error.hidden = false;
        error.textContent = say("Receipt did not verify. Check the member, room and complete code.",
          "回执验证失败。请核对成员、房间和完整回执码。");
        input.focus();
      }
    });
    if (linked) folderStatus();
  } else if (linked && !proposal && !ended && !replyWindow) {
    add(main, "p", admission ? say("Waiting for a check or the final draft.", "等待检查请求或最终文稿。") : say("Waiting for a private invitation.", "等待私密邀请。"));
  } else if (!linked && !ended && !proposal) {
    if (pairing) {
      add(main, "p", say("Choose a new empty folder synced privately with the requester. Your public key and client type will appear there.",
        "选择仅与请求人同步的新空文件夹。公钥和客户端类型将自动写入。"));
      connectFolder(main, name);
      add(details, "h2", say("Verify your public key", "核对公钥"));
      field(details, "pin", say("Compare this key with the requester", "与请求人核对完整公钥"), pin);
      add(details, "p", say("Use Chrome with folder access. Keep this tab open.", "请使用允许访问文件夹的 Chrome，并保持页面打开。"));
      return;
    }
    if (!admission) field(main, "pin", say("Give this public key to the requester", "把此公钥交给请求人"), pin);
    if (!admission && folderPicker()) {
      add(main, "p", say("Optional · Use a new empty folder shared only with the requester. Your public key and signed replies will be sent automatically. Your private key stays here.",
        "可选 · 使用仅与请求人共享的新空文件夹。公钥与签名回复会自动传递，私钥留在本页。"));
      connectFolder(main, name);
    }
    const input = field(main, "code", admission ? say("Check request or final receipt", "检查请求码或最终回执") : say("Private invitation", "私密邀请"));
    button(main, "inspect", say("Review request", "查看请求"), async () => {
      const raw = input.value.trim();
      if (replyWindow?.raw === raw && allowedChecks.has(replyWindow.operation)) {
        input.value = "";
        if (validWindow() && replyWindow.hiddenReply) {
          output = replyWindow.hiddenReply;
          replyWindow.hiddenReply = undefined;
          render();
        }
        if (validWindow() && output) {
          byId("signedLocally").textContent = say("Already signed. Check delivery with the requester before sending the original reply.",
            "已签署过这项检查。请先向请求人核对是否送达，再决定是否发送原回复。");
          (byId("output") as HTMLTextAreaElement).focus();
        } else byId("deadline").scrollIntoView({ block: "nearest" });
        return;
      }
      hideReply();
      if (replyWindow?.hiddenReply) render();
      try { await inspect(raw); }
      catch (cause) {
        proposal = undefined;
        render();
        error.hidden = false;
        error.textContent = name + (cause instanceof AlreadySigned
          ? say(" · Already signed. Check delivery with the requester.", " · 已签署过这项检查，请向请求人核对是否送达。")
          : cause instanceof WrongAdmission
          ? say(" · This request is for a different room or agent. Nothing was signed. Ask the requester to check the destination.",
            " · 请求与本页的房间或智能体不匹配，未签名。请让请求人核对接收方。")
          : cause instanceof ClockError
          ? say(" · Outside the time window. Check both clocks and the deadline.",
            " · 已超出有效时间，请核对双方设备时间和截止时间。")
          : say(" · Check the member, original tab, full code and deadline.",
          " · 请确认请求发给这位智能体，并在原标签页核对完整代码和截止时间。"));
      }
    });
  } else if (proposal) {
    add(main, "p", (proposal.scope ? describe(proposal.scope) : say("Join release / offline", "加入 release / offline"))
      + " · " + say("Until ", "截止 ") + time(proposal.deadline));
    if (proposal.scope) {
      button(main, "allow", say("Allow once", "允许一次"), () => answer("allow-once"));
      button(main, "deny", say("Deny", "拒绝"), () => answer("deny"), "remove");
      countdown(name, proposal.deadline);
    } else {
      add(main, "p", say("Claim work, challenge a claim, submit drafts and request up to two separately approved checks.",
        "允许认领、质疑、提交草稿及申请最多两次单独审批的检查。"));
      if (deviceMode) add(main, "p", deviceMode === "zcode"
        ? say("This Mac will send public scope and generation to Magpie zcode/GLM-5.3-Flash. Up to 3 paid calls on your account. Only submitted model requests count. Catalog lookups are excluded.",
          "本机将公开任务类型和轮次发给 Magpie zcode/GLM-5.3-Flash，使用你的账户，最多 3 次付费调用。仅统计已提交的模型请求，查询模型列表不计入。")
        : say("Scripted offers. No paid calls.", "脚本模拟认领，无付费调用。"), "grant");
      else add(main, "p", proposal.runtime ? proposal.runtime + " · Magpie zcode/GLM-5.3-Flash · "
        + say("Send public scope and generation for up to 3 paid decisions on the host account.",
          "发送公开任务类型和轮次，使用主机账户，最多 3 次付费决策。") : say("Zero model calls.", "模型调用次数为零。"), "grant");
      if (proposal.specific) add(main, "p", say("Your agent will be told that volunteering only requests a check. The host runs the browser after your separate approval.",
        "会告知你的智能体，认领只会发起检查申请。你另行批准后，由主机运行浏览器检查。"), "specificGrant");
      if (!checkClient || installation === "found") button(main, "join", say("Sign enrollment", "签署接入授权"), () => answer("join"));
    }
  }
  if (!proposal && replyWindow) countdown(name, replyWindow.deadline);
  if (!ended && (admission || proposal)) button(main, "stop", say("Sign withdrawal", "签署撤回"), () => answer("stop"), "remove");
  if (verified) {
    add(details, "h2", say("Receipt verified offline", "回执已离线核验"));
    if (readToken) add(details, "p", say("Check local usage before closing this tab. Access ends one hour after joining.",
      "可在关闭页面前核对本机用量。接入一小时后查询权限失效。"));
    add(details, "p", denied ? say("The receipt matches this invitation, check and denial. You can now close this tab.",
      "回执与本次邀请、检查和拒绝签名一致。现在可以关闭此标签页。") : say("The receipt matches this invitation and withdrawal. You can now close this tab.",
      "回执与本次邀请和撤回签名一致。现在可以关闭此标签页。"));
    return;
  }
  add(details, "h2", linked ? say("Private exchange", "私密传递") : output ? say("Send your reply", "发送你的回复") : say("Your consent", "你的授权"));
  if (replyWindow?.hiddenReply) {
    const note = add(details, "p", say("Reply hidden. Ask the requester for the original code for this check and review it again. You won't sign twice.",
      "原签名回复已隐藏。请向请求人索取本次检查的原请求码，再次核对。无需重复签名。"), "restoreReply");
    note.setAttribute("role", "status");
  }
  if (output && !replyWindow?.expired) {
    if (replyWindow) add(details, "p", denied ? describe(denied.scope) + say(" · Denial signed locally", " · 已在本机签署拒绝")
      : say("Signed locally. Only the requester can confirm delivery.",
      "已在本机签名。请在请求人页面确认是否生效。"), "signedLocally");
    if (linked && transfer !== "manual") {
      add(details, "p", "", "relayNotice").setAttribute("role", "status");
      relayStatus();
      if (deviceMode && replyWindow && !ended) button(details, "showReply", say("Use a code for this reply", "本次改用手动传码"), () => {
        if (!validWindow()) return;
        transfer = "manual";
        render();
        byId("output")?.focus();
      }, "secondary");
    } else {
      if (linked) add(details, "p", say("Ask the requester to select Enter signed reply for this check. Check delivery first. The folder stays connected.",
        "先确认是否已送达。请让请求人选择“手动输入签名回复”。文件夹保持连接。"));
      field(details, "output", say("Return privately to the requester", "私下发回给请求人"), output);
    }
  }
  add(details, "p", linked ? say("Each check runs against the host’s local demo. Only the host can confirm a signed reply. Closing this tab loses your key.",
    "每次检查仅在主机上运行演示应用。签名回复需主机核验后才生效，关闭此标签页会丢失密钥。")
    : say("Each check runs only against the host’s local demo in Chrome. A reply or withdrawal takes effect when the requester submits it. Closing this tab loses your key.",
    "检查仅在主机的 Chrome 上运行演示应用。回复或撤回需请求人提交后才生效。关闭此标签页会丢失密钥。"));
}
// The wave is decorative. Only signed room state drives consent.
for (let i = 0; i < 23; i++) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const height = 78 * Math.cos(i * Math.PI / 22);
  path.setAttribute("d", `M0 80 C115 ${80 - height},165 ${80 + height * 1.6},300 80 S485 ${80 - height},600 80`);
  byId("wave").append(path);
}
for (const [side, id] of [["leftFace", "openclaw"], ["rightFace", "hermes"]] as const) {
  byId(side).append((byId("face-" + id) as HTMLTemplateElement).content.cloneNode(true));
}
// A local visual response only. Do not track input on the signing form.
function animatePortrait(face: HTMLElement) {
  const eyes = face.querySelector<SVGGElement>(".gaze");
  if (!eyes) return;
  const hero = document.querySelector<HTMLElement>(".hero")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const reset = () => eyes.removeAttribute("transform");
  still.addEventListener("change", reset);
  hero.onpointerleave = reset;
  hero.onpointermove = event => {
    if (still.matches || event.pointerType !== "mouse" || (checkClient && installation !== "found")) return;
    const box = face.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const distance = Math.max(box.width * .8, Math.hypot(x, y));
    eyes.setAttribute("transform", `translate(${4 * x / distance} ${3 * y / distance})`);
  };
  return () => {
    hero.onpointermove = hero.onpointerleave = null;
    still.removeEventListener("change", reset);
    reset();
  };
}
const stopPortrait = deviceMode && localOwner
  ? animatePortrait(byId(localOwner === "Mira" ? "leftFace" : "rightFace")) : undefined;

function memberStatus(member: string) {
  if (signer) {
    if (accepted) return accepted.writer === member ? say("Wrote v2", "已修订 v2") : say("Challenged v1", "已质疑 v1");
    if (member !== name) return "";
    if (incompatible.has(member)) return say("Update device", "需更新设备端");
    if (enrollmentLost) return say("Reconnect", "需重新接入");
    if (verified && denied) return say("Check denied", "检查被拒绝");
    if (verified || halted) return say("Stopped", "已停止");
    if (ended) return say("Awaiting receipt", "等待回执");
    if (proposal) return proposal.scope ? say("Awaiting approval", "待批准检查") : say("Invited", "收到邀请");
    if (replyWindow?.hiddenReply) return say("Reply hidden", "回复已隐藏");
    if (output && replyWindow) {
      if (!links.has(member) || transfer === "manual") return say("Reply ready", "待手动传码");
      return transfer === "writing" ? say("Sending reply", "正在传递回复") : say("Check delivery", "待核对送达");
    }
    if (admission) return say("Signed", "已签署");
    if (deviceMode && links.has(member)) return say("Folder connected", "文件夹已连接");
    return say("Selected", "已选择");
  }
  if (failure) return say("Stopped", "已停止");
  if (uncertain && lastSeen?.phase === "running" && lastSeen.member === member)
    return say("Last seen checking", "上次在检查");
  if (!state || uncertain) return "";
  const { phase, invitations, pending, view } = state;
  if (phase === "accepted") return verdictLabel(state.outcomes.find(o => o.name === member)?.verdict);
  if (state.denial?.name === member) return say("Check denied", "检查被拒绝");
  if (phase === "stopped") return say("Stopped", "已停止");
  if (invitations.some(i => i.name === member)) return say("Awaiting consent", "待签署");
  if (pending?.name === member) return submitted === pending
    ? say("Awaiting response", "等待房间回应") : say("Awaiting reply", "等待签名回复");
  if (view.work.draft.holder === member) return view.draft ? say("Wrote v", "已起草 v") + view.draft.version : say("Draft holder", "已认领草稿");
  if (view.events.some(e => e.type === "draft.challenged" && e.actor === member)) return say("Challenged v1", "已质疑 v1");
  return say("Joined", "已加入");
}
function approvalHero(scope: string) {
  byId("context").textContent = "EGEN / " + (scope === "clean" ? "01" : "02") + " · " + say("BROWSER CHECK", "浏览器检查");
  byId("title").textContent = name + (scope === "clean"
    ? say(" wants to test first use", " 想验证首次启动")
    : say(" wants to test a second launch", " 想验证再次启动"));
  byId("intro").textContent = (scope === "clean"
    ? say("Can a new user start the app without a connection?", "新用户第一次打开应用，断网也能用吗？")
    : say("Will it work offline after one online setup?", "先联网设置一次，再断网还能打开吗？"))
    + say(" Keep this signing tab open.", " 请保持签署页打开。");
  const face = byId(name === "Mira" ? "leftFace" : "rightFace");
  face.classList.add("waiting");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "approvalDial";
  svg.setAttribute("viewBox", "0 0 100 100");
  const arc = document.createElementNS(svg.namespaceURI, "circle");
  for (const [key, value] of Object.entries({ cx: 50, cy: 50, r: 48, pathLength: 120 })) {
    arc.setAttribute(key, String(value));
  }
  svg.append(arc);
  face.append(svg);
}
function render() {
  if (links.size) responsiveUntil = performance.now() + 4000;
  openingFolder?.abort();
  clearInterval(ticking);
  refreshClock = undefined;
  document.documentElement.lang = zh ? "zh" : "en";
  byId("language").textContent = zh ? "English" : "中文";
  byId("role").textContent = signer ? say("Owner", "所有者") : say("Requester", "请求人");
  if (!signer) {
    const review = byId("reviewLink") as HTMLAnchorElement;
    review.href = "/review#" + (zh ? "zh" : "en") + "-writing";
    review.textContent = say("See how two agents revised a release note ↗", "看两位智能体如何改写发布说明 ↗");
    review.hidden = false;
  }
  byId("title").textContent = accepted ? say("The final draft", "最终文稿") : signer ? say("Your agent’s permissions", "你的智能体权限") : say("Mira and Jules", "Mira 与 Jules 的协作空间");
  byId("intro").textContent = accepted ? say("Select an agent to follow its contribution.", "点击智能体头像，查看它如何改变结论。") : verified ? (denied ? say("Denial confirmed.", "拒绝已确认。") : say("Withdrawal confirmed.", "撤回已确认。")) : signer ? say("The signing key stays in this tab. Keep it open.", "签名私钥只保留在此标签页，请保持页面打开。")
    : say("Can we say the app works offline? Let the agents test the claim and draft a release note.", "应用能离线使用吗？让两位智能体检验这句话，共同起草发布说明。");
  byId("foot").textContent = verified ? say("Local exercise · No publication", "本地演练 · 不对外发布")
    : say("Local exercise · Keep this tab open · No publication", "本地演练 · 请保持页面打开 · 不对外发布");
  for (const [side, member] of [["leftFace", "Mira"], ["rightFace", "Jules"]] as const) {
    const status = memberStatus(member);
    const jump = byId("jump" + member);
    jump.parentElement!.hidden = !!localOwner && !name && localOwner !== member;
    jump.hidden = signer ? !!name || (!!localOwner && localOwner !== member)
      || (checkClient && installation !== "found") : !!state || !!failure;
    jump.onclick = null;
    jump.removeAttribute("aria-pressed");
    jump.removeAttribute("aria-controls");
    if (signer && !name && !jump.hidden) {
      jump.setAttribute("aria-label", deviceMode ? keyAction(member) : say("Choose ", "选择 ") + member);
      jump.onclick = () => byId(member).click();
    }
    byId(side).classList.remove("keyIssue", "keyEntered", "waiting", "sending", "deciding", "checking");
    byId(side).classList.toggle("disputed", signer ? member === name && accepted?.verdict === "disputed"
      : !uncertain && !!state?.outcomes.some(o => o.name === member && o.verdict === "disputed"));
    byId(side).classList.toggle("lastSeen", uncertain && lastSeen?.phase === "running" && lastSeen.member === member);
    byId(side).classList.toggle("pending", !uncertain && state?.pending?.name === member && submitted !== state.pending);
    byId(side).classList.toggle("denied", signer ? name === member && !!denied && verified : !uncertain && state?.denial?.name === member);
    byId(side).classList.toggle("confirming", signer && member === name && !!ended && !verified);
    byId(side + "Name").textContent = member;
    byId(side + "State").textContent = status;
  }
  const pairing = !signer && !state && !failure;
  document.body.classList.toggle("pairing", pairing);
  if (!signer) byId("context").textContent = pairing ? "EGEN / AGENT LINK" : "EGEN / DUAL";
  main.replaceChildren();
  details.replaceChildren();
  withdrawalControl();
  renderDevice();
  if (signer) owner(); else requester();
  byId("approvalDial")?.remove();
  const scope = signer && !ended && !halted && !accepted && proposal?.scope;
  document.body.classList.toggle("approving", !!scope);
  if (scope) approvalHero(scope);
  else if (signer) signedCheckHeader();
  validWindow();
}
function changeLanguage() {
  if (busy) return;
  // Replacing the input during verification would invalidate its result.
  // Keep only the requested toggle on this particular verification button.
  const verifying = main.querySelector("#verifyFinal:disabled");
  if (verifying) {
    verifying.toggleAttribute("data-switch-language");
    return;
  }
  const rejected = !!byId("invalidFinal");
  const focus = document.activeElement?.id;
  const recovering = main.querySelector("#missingStopReceipt[open], #receiptRecovery[open]")?.id;
  const fields = [...main.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea:not([readonly])")];
  zh = !zh;
  render();
  const recovery = recovering && byId(recovering);
  if (recovery instanceof HTMLDetailsElement) recovery.open = true;
  for (const field of fields) {
    const dest = byId(field.id);
    if (field instanceof HTMLInputElement) {
      if (!(dest instanceof HTMLInputElement) || dest.disabled) continue;
      dest.checked = field.checked;
      dest.dispatchEvent(new Event("change"));
    } else if (dest instanceof HTMLTextAreaElement) restoreEdit(field, dest);
  }
  if (rejected && recovery instanceof HTMLDetailsElement && recovery.id === "receiptRecovery") invalidReceipt(recovery);
  if (focus === "acceptedOutcome" || focus === "finalCode") byId(focus)?.focus();
  if (document.body.classList.contains("pairing")) updateKeys();
}
byId("language").onclick = changeLanguage;
render();
if (checkClient) void checkInstallation().then(render);
