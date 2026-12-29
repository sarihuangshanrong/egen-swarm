import type { PublicEvent } from "../src/space.ts";
import { constellation } from "./constellation.ts";

type Beat = Pick<PublicEvent, "actor" | "message" | "type" | "scope">;
type Story = "open" | "unknown";
const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;

function caption(e: Beat, tr: (english: string, chinese: string) => string) {
  const translations: Record<string, string> = {
    "goal.opened": "这款应用能离线使用吗？请写一句说明，先别发布。",
    "work.invited": "@Mira，你能检查首次启动和之后的使用吗？",
    "work.countered": "我可以查首次启动。之后的使用还需要其他人来查。",
    "work.claimed": e.scope === "draft" ? "我来写一句说明。第 10 分钟一起看。"
      : e.scope === "clean" ? "我来清空缓存，测试首次离线启动。第 5 分钟核对。"
        : "我来测试联网设置后能否离线使用。第 5 分钟核对。",
    "draft.submitted": e.message.startsWith("v1") ? "v1 — 这款应用可以离线使用。"
      : "v2 — 首次联网设置后，你可以离线使用这款应用。",
    "draft.challenged": "首次使用需要联网。",
    "draft.accepted": "已接受 v2，未发布。",
    "sandbox.dispatched": e.scope === "clean" ? "已请求首次启动测试 c1。" : "已请求设置后离线测试 w1。",
    "sandbox.observed": e.scope === "clean" ? "缓存为空时，首次离线启动失败。" : "首次联网设置后，离线启动成功。",
    "work.unknown": "尚未收到回执，保留当前操作，等待核对。",
    "goal.review": "仍然没有收到回执。",
    "goal.question": "先起草一版说明，把尚未确认的情况写明，会有帮助吗？",
  };
  return tr(e.message, translations[e.type] ?? e.message);
}

export function setupStories(tr: (english: string, chinese: string) => string, desk: ReturnType<typeof constellation>) {
  const stories = JSON.parse(el("storyData").textContent!) as Record<Story, Beat[]>;
  const theater = el("theater") as HTMLDialogElement;
  const step = el("storyStep") as HTMLInputElement;
  const play = button("playStory");
  const titles = { open: tr("A second opinion", "Mira 的不同意见"), unknown: tr("The missing receipt", "消失的回执") };
  const system: Record<string, string> = {
    Sandbox: tr("Sandbox", "测试环境"), Timer: tr("Timer", "计时器"), Journal: tr("Journal", "操作记录"),
  };
  const wave = el("ribbons");
  for (let i = 0; i < 32; i++) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M-8 " + (66 - i) + " C92 " + (115 - i * 4.4) + " 95 " + (i * 4 - 54) +
      " 193 48 S294 " + (102 - i * 4.2) + " 390 " + (20 + i * 1.55));
    wave.append(path);
  }
  const cast = [
    ["Mira", "openclaw", "#ff9986", .19, .32], ["Kai", "member", "#6dfbdd", .5, .16],
    ["Jules", "hermes", "#bba1ff", .81, .32], ["Ren", "member", "#79bbff", .28, .69],
    ["Sol", "member", "#ffc96c", .72, .69],
  ] as const;
  let scene: Story = "open", selected = "", timer: number | undefined, resume = false;
  const field = constellation(el("stageField") as HTMLCanvasElement);
  field.setRunning(false);
  const faces = cast.map(([name, face, tint, x, y]) => {
    const b = document.createElement("button");
    const icon = document.createElement("span");
    icon.className = "avatar";
    icon.append((el("face-" + face) as HTMLTemplateElement).content.cloneNode(true));
    b.style.setProperty("--tint", tint);
    b.style.left = x * 100 + "%";
    b.style.top = y * 100 + "%";
    b.append(icon, name);
    b.onclick = () => {
      pause();
      selected = selected === name ? "" : name;
      render();
    };
    el("cast").append(b);
    return { b, name, tint, x, y };
  });
  // These two fixed simulations each contain one public invitation
  // and response or one draft, objection and revision. Only look back
  // from the displayed action, including when inspecting an older turn.
  function showContext(visible: Beat[], beat: Beat | undefined) {
    const quote = button("priorAction");
    const arc = el("exchange");
    const kind = beat?.type === "draft.challenged" ? "draft.submitted"
      : beat?.type === "draft.submitted" ? "draft.challenged"
        : beat?.type === "work.countered" ? "work.invited" : undefined;
    const index = beat && kind ? visible.slice(0, visible.indexOf(beat)).findLastIndex(e => e.type === kind) : -1;
    const previous = visible[index];
    const from = faces.find(f => f.name === previous?.actor);
    const to = faces.find(f => f.name === beat?.actor);
    const label = quote.querySelector("strong")!;
    const text = quote.querySelector("span")!;
    label.textContent = text.textContent = "";
    quote.onclick = null;
    quote.removeAttribute("aria-label");
    quote.hidden = arc.hidden = true;
    el("inspectHint").hidden = false;
    if (!previous || !from || !to || from === to) return;
    el("inspectHint").hidden = true;
    quote.hidden = arc.hidden = false;
    label.textContent = from.name;
    text.textContent = caption(previous, tr);
    quote.ariaLabel = tr("Rewind to ", "回到") + from.name + " · " + text.textContent;
    quote.style.setProperty("--source", from.tint);
    quote.onclick = () => {
      pause();
      seek(index + 1);
      step.focus();
    };
    arc.style.setProperty("--source", from.tint);
    arc.style.setProperty("--target", to.tint);
    const x1 = from.x * 100, y1 = from.y * 100 - 2;
    const x2 = to.x * 100, y2 = to.y * 100 - 2;
    for (const [attr, value] of Object.entries({ x1, y1, x2, y2 })) {
      el("replyColors").setAttribute(attr, String(value));
    }
    el("replyArc").setAttribute("d", `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 9} ${x2} ${y2}`);
  }
  function render() {
    const events = stories[scene];
    const pos = step.valueAsNumber;
    const visible = events.slice(0, pos);
    const beat = selected ? visible.findLast(e => e.actor === selected) : visible.at(-1);
    showContext(visible, beat);
    const name = selected || beat!.actor;
    const face = faces.find(f => f.name === name);
    field.update(faces.map(f => {
      f.b.setAttribute("aria-pressed", String(selected === f.name));
      f.b.classList.toggle("speaking", !!beat && face === f);
      return { x: f.x, y: f.y, tint: f.tint, active: false, selected: face === f };
    }));
    el("speaker").style.color = face?.tint ?? "#bcd5ff";
    el("speaker").textContent = (system[name] ?? name) + (selected ? tr(" · Last action", " · 最近动态") : "");
    el("line").textContent = beat ? caption(beat, tr) : tr("No public action so far.", "到这一步暂无公开动作。");
    const last = visible.findLast(e => e.type.startsWith("draft.") || e.type === "work.unknown");
    el("verdict").textContent = last?.type === "work.unknown" ? tr("Unresolved", "回执待核实")
      : last?.type === "draft.challenged" ? tr("Challenged", "初稿被质疑")
        : last?.type === "draft.accepted" ? tr("Accepted · v2", "已接受 · v2")
          : last ? tr("Draft ", "草稿 ") + last.message.split(" ")[0] : tr("Open", "讨论中");
    el("elapsed").textContent = pos + " / " + events.length;
    button("backBeat").disabled = pos === 1;
    button("nextBeat").disabled = pos === events.length;
    if (pos === events.length) pause();
  }
  function pause() {
    window.clearInterval(timer);
    timer = undefined;
    field.setRunning(false);
    play.ariaLabel = play.title = tr("Play replay", "播放回放");
    play.querySelector("path")!.setAttribute("d", "M6 4v16l13-8Z");
  }
  function seek(n: number) {
    selected = "";
    step.valueAsNumber = n;
    render();
  }
  function start() {
    if (step.value === step.max) seek(1);
    else if (selected) seek(step.valueAsNumber);
    play.ariaLabel = play.title = tr("Pause replay", "暂停回放");
    play.querySelector("path")!.setAttribute("d", "M5 4h4v16H5ZM15 4h4v16h-4Z");
    field.setRunning(resume);
    timer = window.setInterval(() => seek(step.valueAsNumber + 1), 3400);
  }
  function open(story: Story, autoplay = false) {
    pause();
    scene = story;
    step.max = String(stories[scene].length);
    el("storyTitle").textContent = titles[scene];
    button("alternate").textContent = titles[scene === "open" ? "unknown" : "open"] + " ↗";
    if (!theater.open) {
      resume = desk.running;
      desk.setRunning(false);
      theater.showModal();
    }
    seek(1);
    if (autoplay && resume) start();
  }
  // Keep the quote available while a keyboard user decides to rewind.
  button("priorAction").onfocus = pause;
  button("watch").onclick = () => open("open", true);
  button("challenge").onclick = () => {
    open("open");
    const at = stories.open.findIndex(e => e.type === "draft.challenged");
    if (at >= 0) seek(at + 1);
  };
  button("missing").onclick = () => open("unknown", true);
  button("alternate").onclick = () => open(scene === "open" ? "unknown" : "open");
  button("exitStory").onclick = () => theater.close();
  button("backBeat").ariaLabel = tr("Previous event", "上一步");
  button("nextBeat").ariaLabel = tr("Next event", "下一步");
  step.ariaLabel = tr("Event number", "事件序号");
  step.oninput = () => { pause(); seek(step.valueAsNumber); };
  button("backBeat").onclick = () => { pause(); seek(step.valueAsNumber - 1); };
  button("nextBeat").onclick = () => { pause(); seek(step.valueAsNumber + 1); };
  play.onclick = () => timer === undefined ? start() : pause();
  theater.onclose = () => {
    pause();
    desk.setRunning(resume);
    if (document.activeElement === document.body) button("connect").focus({ preventScroll: true });
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden && theater.open) pause(); });
}
