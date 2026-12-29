import { readerCases, readerCriteria } from "./reader-criteria.ts";
import { summarizeReaders } from "../scripts/reader-observations.ts";

const el = (id: string) => document.getElementById(id)!;
const input = el("files") as HTMLInputElement;
const summary = el("summary"), sessions = el("sessions");
let zh = location.hash === "#zh" || (!location.hash && navigator.language.startsWith("zh"));
const tr = (en: string, cn: string) => zh ? cn : en;
function add(parent: HTMLElement, tag: string, text = "", css = "") {
  const item = document.createElement(tag);
  item.textContent = text;
  item.className = css;
  parent.append(item);
  return item;
}
let report: ReturnType<typeof summarizeReaders> | undefined;
let state: "idle" | "reading" | "invalid" | "conflict" = "idle";
let revision = 0;
function paint() {
  document.documentElement.lang = zh ? "zh-CN" : "en";
  el("language").textContent = zh ? "EN" : "中文";
  el("offline").textContent = tr("Local only", "仅本机");
  el("eyebrow").textContent = tr("OBSERVER  /  30-SECOND REVIEW", "观察者  /  30 秒协作复盘");
  const title = tr("Where did readers lose the thread?", "读者在哪一步没看懂？");
  document.title = title + " · Egen Swarm";
  document.querySelector("h1")!.textContent = title;
  el("guide").textContent = tr("Select the observer JSON downloads together. Earlier saves count once when the answers agree. Only the first example in a session is a first exposure.",
    "一起选择观察者保存的 JSON。早期记录与后续记录一致时只计一次。每轮只有第一题是初看，后续题目反映读者如何应用之前的经验。");
  el("choose").textContent = tr("Open observations", "选择观察记录");
  el("clear").textContent = tr("Clear", "清空");
  el("clear").hidden = !report && state === "idle";
  el("privacy").textContent = tr("Only anonymous observer exports, up to 500 files and 16 KiB each. Nothing is uploaded. Do not select keys, room records or private messages.",
    "仅选择匿名观察记录，最多 500 份，每份不超过 16 KiB。本页不上传数据。请勿选择密钥、房间记录或私人消息。");
  el("message").textContent = state === "invalid" ? tr("Invalid files. Previous results cleared.", "文件未通过校验，已清空旧结果。")
    : state === "conflict" ? tr("Earlier answers disagree within one session. Review the originals. No results retained.", "同一轮的早期记录有冲突，请核对原文件。旧结果已清空。")
    : state === "reading" ? tr("Checking observations…", "正在核对记录…") : "";
  el("guide").hidden = el("privacy").hidden = !!report;
  summary.replaceChildren();
  sessions.replaceChildren();
  const { names, criteria, standard, samples, explainExclusions } = readerCriteria(tr);
  const openings = el("openings");
  openings.replaceChildren();
  if (!report) {
    if (state !== "idle") return;
    add(openings, "h2", tr("Start a single 30-second review", "发起一次 30 秒单题验收"));
    add(openings, "p", tr("Choose privately. Show only the new tab to a first-time reader. Use a different person for each example.",
      "请观察者单独选题，只向首次参与者展示新标签页。每题请换一位读者。"));
    const links = add(openings, "div");
    samples.forEach((id, index) => {
      const lang = zh ? "zh" : "en";
      const link = document.createElement("a");
      link.href = "reader-" + lang + ".html#" + lang + "-sample-" + (index + 1);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      add(link, "small", tr("Example ", "单题 ") + (index + 1));
      add(link, "b", names[readerCases.indexOf(id)]);
      links.append(link);
    });
    return;
  }
  const totals = add(summary, "div", "", "totals");
  for (const [count, label] of [[report.slots, tr("Sessions", "记录轮次")], [report.attempts, tr("Examples recorded", "已记录题次")],
    [report.incorrect, tr("Mistaken points", "误解项")], [report.missing, tr("Omitted points", "遗漏项")]] as const) {
    const tile = add(totals, "div");
    add(tile, "b", String(count));
    add(tile, "p", label);
  }
  add(summary, "p", [report.files + tr(" files", " 份文件"), report.partial + tr(" partial sessions", " 轮未完成"),
    report.unrecorded + tr(" unrecorded examples", " 题无记录"), report.prompted + tr(" prompted", " 题有提示"),
    report.interrupted + tr(" interrupted", " 题中断")].join(" · "));
  add(summary, "p", tr("Counts include hints and interruptions. Sessions cannot establish distinct readers or independent comprehension.",
    "统计保留提示和中断。记录轮次不能证明参与人数或独立理解程度。"));

  const firstMistakes = report.groups.flatMap(g => g.points.filter(point => point.firstInSession)
    .map(point => ({ g, point }))).sort((a, b) => b.point.firstInSession - a.point.firstInSession);
  if (firstMistakes.length) {
    const { g, point } = firstMistakes[0]!;
    const i = readerCases.indexOf(g.case);
    const note = add(summary, "div", "", "firstFact");
    add(note, "small", tr("FIRST MISUNDERSTANDING · ALL RECORDS", "首次被误解的事实 · 全部记录"));
    add(note, "strong", new Map(criteria(i)).get(point.id));
    add(note, "p", [names[i], g.language === "zh" ? tr("Chinese", "中文") : tr("English", "英文"),
      g.width + " × " + g.height, point.firstInSession + tr(" session(s)", " 轮")].join(" · "));
  }
  function showPoint(parent: HTMLElement, text: string, point: { correct: number; missing: number; incorrect: number }) {
    const item = add(parent, "div", text, "point");
    const line = add(item, "p");
    add(line, "span", tr("Explained ", "说清 ") + point.correct);
    add(line, "span", tr("Omitted ", "遗漏 ") + point.missing, point.missing ? "risk" : "");
    add(line, "span", tr("Mistaken ", "误解 ") + point.incorrect, point.incorrect ? "risk" : "");
    return line;
  }
  let previous = "";
  for (const g of report.groups) {
    const size = (g.language === "zh" ? tr("Chinese", "中文") : tr("English", "英文")) + " · " + g.width + " × " + g.height;
    if (previous !== size) add(sessions, "h2", size);
    previous = size;
    const i = readerCases.indexOf(g.case);
    const facts = new Map(criteria(i));
    const first = g.firstReading;
    if (first) {
      const box = add(sessions, "section", "", "firstReading");
      add(box, "strong", names[i] + " · " + tr("First example without hints", "无提示初读"));
      add(box, "p", tr("Included " + first.attempts + " of " + g.attempts
        + " first readings. Each took at most 30 seconds without interruption. All observations remain below.",
        "共 " + g.attempts + " 份首题记录，纳入 " + first.attempts + " 份。只看阅读未中断且用时不超过 30 秒的记录。下方保留全部记录。"));
      if (first.excluded.length) {
        const skipped = add(box, "div", "", "excluded");
        add(skipped, "b", tr("Outside first reading", "未计入无提示初读") + " · " + (g.attempts - first.attempts));
        for (const { reasons, attempts } of first.excluded) {
          const line = add(skipped, "p", explainExclusions(reasons));
          add(line, "span", String(attempts));
        }
      }
      if (first.attempts) {
        for (const point of first.points) showPoint(box, facts.get(point.id)!, point);
      } else {
        add(box, "p", tr("No matching readings. Understanding is unknown.", "没有符合条件的记录，暂时无法判断读者是否看懂。"), "risk");
      }
    }
    const panel = add(sessions, "details");
    const label = i < standard.length ? String(i + 1) : tr("Single ", "单题 ") + (samples.indexOf(g.case) + 1);
    const title = add(panel, "summary", label + " · " + names[i]);
    const errors = g.points.reduce((sum, p) => sum + p.incorrect, 0);
    const omissions = g.points.reduce((sum, p) => sum + p.missing, 0);
    add(title, "span", [g.attempts + tr(" recorded", " 次记录"), errors + tr(" mistaken", " 项误解"),
      omissions + tr(" omitted", " 项遗漏"), tr("Mean reading time ", "平均阅读 ") + (g.elapsedMs / g.attempts / 1000).toFixed(2) + " s"].join(" · "));
    for (const point of g.points.filter(p => p.firstInSession)) {
      add(panel, "p", tr("First misunderstanding in ", "全轮首次误解 · ") + point.firstInSession + tr(" session(s) · ", " 轮 · ") + facts.get(point.id), "focus");
    }
    add(panel, "p", [g.prompted + tr(" prompted", " 次有提示"), g.earlierHint + tr(" after prior hint", " 次此前有提示"),
      g.interrupted + tr(" interrupted", " 次中断"), g.timeouts + tr(" timer ended", " 次倒计时结束"),
      g.over30s + tr(" over 30 s", " 次超过 30 秒"), g.allOmitted + tr(" all omitted", " 次全部遗漏")].join(" · "));
    for (const point of g.points) {
      const line = showPoint(panel, facts.get(point.id)!, point);
      if (point.firstInExample) add(line, "span", tr("First error on this example ", "本题首个误解 ") + point.firstInExample, "risk");
    }
  }
}
function clear() {
  revision++;
  state = "idle";
  input.value = "";
  report = undefined;
  paint();
}
input.onchange = async () => {
  const files = [...(input.files ?? [])];
  if (!files.length) return;
  const id = ++revision;
  input.value = "";
  report = undefined;
  state = "reading";
  paint();
  try {
    if (files.length > 500 || files.some(f => f.size > 16384 || !f.name.endsWith(".json"))) throw new Error();
    const rows = await Promise.all(files.map(async f => JSON.parse(await f.text())));
    if (id !== revision) return;
    report = summarizeReaders(rows);
    state = "idle";
  } catch (error) {
    if (id !== revision) return;
    state = error instanceof Error && error.message === "Conflicting observer files" ? "conflict" : "invalid";
  }
  paint();
};
el("language").onclick = () => { zh = !zh; paint(); };
el("choose").onclick = () => input.click();
el("clear").onclick = clear;
window.addEventListener("pagehide", clear);
paint();
