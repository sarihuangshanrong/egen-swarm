import { readerSession } from "./reader.ts";
import type { historyReview } from "../scripts/history-review.ts";
import type { attentionReview } from "../scripts/attention-review.ts";
import type { WritingTrial } from "../scripts/writing.ts";
import { releaseDecision, withdrawalSummary } from "./decision.ts";
import { caseId, compareObservations, conditions, groupOutcomes, operatorChecks, PacketProblem, preparePacket, summarizeOutcomes, usageEvidence } from "../scripts/owner-observations.ts";

type Report = ReturnType<typeof summarizeOutcomes>;
type Group = ReturnType<typeof compareObservations>["groups"][number];
type Example = "example" | "interruptions" | "zcode" | "routes" | "overlap";
type Input = Example | "packets" | "rooms";
type ExportSet = Report & { experiment: "owner-field"; basis: string };
type Assessment = { packet: ExportSet & { started: string }; reviewed: boolean; confirmed: Set<string>; saved?: boolean };
type CopyStatus = { kind: "matched" } | { kind: "timestamp"; original: string; copy: string }
  | { kind: "records"; changes: { row: number; original?: Trial; copy?: Trial }[]; selected: number };
type Review = ReturnType<typeof compareObservations> & {
  comparison?: { open: boolean; positions: number[] };
  openIssues?: Set<number>;
  copyStatus?: CopyStatus; batch?: ExportSet; assessment?: Assessment; rows: Report["trials"][]; kind: Input; count: number };

// Parsed JSON only. Compare every own field, including unexpected ones,
// without trusting object key order or coercing a string to a number.
function sameJSON(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== "object" || typeof right !== "object"
    || Array.isArray(left) !== Array.isArray(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key)
    && sameJSON(Reflect.get(left, key), Reflect.get(right, key)));
}

async function packetBasis(trials: Report["trials"]) {
  const bytes = new TextEncoder().encode(JSON.stringify(trials));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
}

async function inspectRecords(values: unknown[], example?: Example): Promise<Review> {
  const rooms = values.every(v => (v as { format?: string })?.format === "egen.owner-room.v1");
  const result = rooms ? summarizeOutcomes(values) : undefined;
  let entries = result ? [{ result, reviewed: false }]
    : await Promise.all(values.map(async value => {
      const packet = preparePacket(value);
      return packet.verify(await packetBasis(packet.trials), sameJSON);
    }));
  // Both files have passed their own full checks. Only an exact pair may
  // share a single read-only view. Repeated observations alone do not suffice.
  let copyStatus: CopyStatus | undefined;
  if (!snapshot && !example && entries.length === 2 && entries[0]!.reviewed !== entries[1]!.reviewed) {
    const index = entries[0]!.reviewed ? 0 : 1;
    const original = values[1 - index] as Assessment["packet"];
    const copy = values[index] as Assessment["packet"] & { review: unknown };
    const { review, ...source } = copy;
    if (sameJSON(original, source)) {
      copyStatus = { kind: "matched" };
      entries = [entries[index]!];
      values = [copy];
    } else {
      const changes = [];
      const count = Math.max(original.trials.length, source.trials.length);
      for (let i = 0; i < count; i++) {
        const left = original.trials[i], right = source.trials[i];
        if (!sameJSON(left, right)) changes.push({ row: i + 1, original: left, copy: right });
      }
      copyStatus = changes.length ? { kind: "records", changes, selected: 0 }
        : { kind: "timestamp", original: original.started, copy: source.started };
    }
  }
  // Preserve selection order. Flattening the displayed groups here would
  // silently rearrange interleaved clients and change the review basis.
  const batch: ExportSet | undefined = result && !snapshot && !example
    ? { experiment: "owner-field", basis: await packetBasis(result.trials), ...result } : undefined;
  // Preserve the verified original order, including cases split across client configurations.
  const assessment = !snapshot && !example && !result && values.length === 1
    ? { packet: values[0] as Assessment["packet"], reviewed: entries[0]!.reviewed, confirmed: new Set<string>() } : undefined;
  return { ...compareObservations(entries), copyStatus, batch, assessment, rows: entries.flatMap(entry => groupOutcomes(entry.result)),
    kind: example ?? (rooms ? "rooms" : "packets"), count: values.length };
}

const snapshot = document.body.dataset.snapshot;
const initialView = location.hash || (document.body.dataset.start ? "#" + document.body.dataset.start : "");
const guided = document.body.dataset.start?.endsWith("-invites");
const field = !snapshot && /^#(zh|en)-(field|expiry)$/.test(initialView);
let exampleOpen = field && initialView.endsWith("-expiry");
document.body.classList.toggle("field", field);
const timedSample = /^#(zh|en)-sample-([1-9]|10)$/.exec(initialView);
let chinese = snapshot ? snapshot === "zh" : timedSample ? timedSample[1] === "zh" : initialView ? /^#zh(-(interruptions|zcode|routes|recovery|invites|claims|pause|overlap|writing|attention|disputes|reader|field|expiry))?$/.test(initialView) : navigator.language.startsWith("zh");
const tr = (en: string, zh: string) => chinese ? zh : en;
const get = (id: string) => document.getElementById(id)!;
const input = get("files") as HTMLInputElement;
if (guided) {
  get("collaboration").hidden = false;
  get("collaboration").append(get("invites"), get("claims"), get("writing"));
}
function append<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = "", css = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (css) element.className = css;
  parent.append(element);
  return element;
}
function portrait(parent: Element, index: number) {
  const template = get(index ? "face-hermes" : "face-openclaw") as HTMLTemplateElement;
  parent.prepend(template.content.cloneNode(true));
}
document.querySelectorAll(".art span").forEach(portrait);
const ren = append(document.querySelector(".art")!, "span", "", "ren");
ren.append((get("face-member") as HTMLTemplateElement).content.cloneNode(true));
const amount = (usd: number | null) => usd === null ? tr("Unknown", "未知") : "USD " + Number(usd.toPrecision(12));
const duration = (ms: number) => (ms / 1000).toFixed(3) + " s";
const orders = ["forward", "reverse"];
const members = ["Mira", "Jules"];
function usageLine({ turns, requests, matched, status }: ReturnType<typeof usageEvidence>) {
  const decisions = tr(turns + (turns === 1 ? " decision" : " decisions"), "决策 " + turns + " 次");
  if (requests === null) return decisions + tr(" · Device usage undisclosed", " · 设备未提供用量");
  const parts = [decisions, tr(requests + (requests === 1 ? " model request" : " model requests"), "模型请求 " + requests + " 次")];
  if (!requests) return parts.join(" · ");
  if (matched !== null) parts.push(tr("Usage matched ", "用量匹配 ") + matched + "/" + requests);
  else if (status === "unchecked") parts.push(tr("Usage unchecked", "尚未核对用量"));
  else if (status === "unavailable") parts.push(tr("Usage unavailable", "无法核对用量"));
  else if (status === "refreshing") parts.push(tr("Lookup in progress at export", "导出时正在核对"));
  else parts.push(tr("Match status unknown", "匹配状态未知"));
  const gap = turns - requests;
  if (gap > 0) parts.push(tr(gap + (gap === 1 ? " decision" : " decisions") + " without a request", gap + " 次决策未发起请求"));
  return parts.join(" · ");
}

function caseLabels() {
  return chinese ? ["正常验收", "回执恢复", "超时", "撤回", "拒绝"] : ["Accepted", "Recovery", "Expiry", "Withdrawal", "Denial"];
}

function compareRecords(panel: HTMLElement, review: Review, trials: Trial[]) {
  const packet = !!review.assessment;
  const basis = append(panel, "div", "", "fileBasis");
  const heading = append(basis, "div", "", "batchHead");
  if (packet) {
    append(heading, "strong", tr(trials.length + " records in this set", "这份汇总含 " + trials.length + " 条记录"));
    append(basis, "p", tr("Several rows may show the same room. Check the original saves with both owners before adding costs.",
      "多条记录可能来自同一房间。合计费用前，请与双方核对原始记录。"));
  } else {
    append(heading, "strong", tr("Totals across " + trials.length + " files", "按 " + trials.length + " 份文件合计"));
    append(heading, "button", tr("Choose files again", "重新选择文件")).onclick = () => input.click();
    append(basis, "p", tr("Multiple saves of one room repeat checks and costs. Keep one final file per room, including stopped attempts.",
      "同一房间的多次保存会重复计算检查和费用。每个房间只选一份最终记录，也要保留中止的尝试。"));
  }

  // Positions are local to this selection. They never identify a room or change the saved set.
  const comparison = review.comparison ??= { open: false, positions: [0, 1] };
  const details = append(basis, "details");
  append(details, "summary", packet ? tr("Compare two rows", "对照两条记录") : tr("Compare two files", "对照两份记录"));
  const pair = append(details, "div", "", "filePair");
  const label = (i: number) => packet ? tr("Row " + (i + 1), "第 " + (i + 1) + " 行") : tr("File " + (i + 1), "第 " + (i + 1) + " 份");
  const selectors: HTMLSelectElement[] = [];
  const sides = comparison.positions.map((position, side) => {
    const card = append(pair, "div");
    if (trials.length === 2) append(card, "b", label(position));
    else {
      const select = append(card, "select");
      select.setAttribute("aria-label", tr("Comparison record ", "对照记录 ") + (side + 1));
      trials.forEach((_, i) => append(select, "option", label(i)).value = String(i));
      select.selectedIndex = position;
      selectors.push(select);
      select.onchange = () => {
        comparison.positions[side] = select.selectedIndex;
        render(side);
      };
    }
    const content = append(card, "div");
    content.setAttribute("aria-live", "polite");
    return content;
  });
  function render(side: number) {
    const index = comparison.positions[side]!;
    const other = selectors[1 - side];
    if (other) Array.from(other.options).forEach((option, i) => option.disabled = i === index);
    const content = sides[side]!;
    content.replaceChildren();
    showRecord(content, trials[index]!);
  }
  details.open = comparison.open;
  details.ontoggle = () => {
    if (!details.isConnected) return;
    comparison.open = details.open;
    if (details.open && !sides[0]!.childElementCount) {
      render(0);
      render(1);
    }
  };
}

function usageAndPrice(trial: Trial) {
  const { pricing, usd } = trial.inference;
  const price = pricing === "fixture" || pricing === "device-fixture" ? tr("Simulated ", "模拟 ")
    : pricing === "gateway-estimate" ? tr("Estimate ", "预估 ")
    : pricing === "rules" ? tr("Rules ", "规则 ") : tr("Owner cost ", "所有者费用 ");
  return usageLine(usageEvidence(trial)) + " · " + price + amount(usd);
}

function caseLabel(row: Trial) {
  const [order, kind] = caseId(row)?.split("/") ?? [];
  return kind ? members[orders.indexOf(order!)] + tr(" first", " 先加入") + " · "
    + caseLabels()[conditions.indexOf(kind)] : tr("Outside comparison", "未纳入对照");
}

function showDifferences(data: Review, status: Extract<CopyStatus, { kind: "records" }>) {
  const { changes } = status;
  const single = changes.length === 1;
  const panel = get("next");
  const rowLabel = (row: number) => tr("Row " + row, "第 " + row + " 行");
  if (!single) {
    const picker = append(panel, "label", tr(changes.length + " differing rows", changes.length + " 行存在差异"), "copyPicker");
    const select = append(picker, "select");
    for (const { row } of changes) append(select, "option", rowLabel(row)).value = String(row);
    select.selectedIndex = status.selected;
    select.onchange = () => {
      status.selected = select.selectedIndex;
      render();
    };
  }
  const result = append(panel, "span");
  result.setAttribute("aria-live", "polite");
  function render() {
    const { row, original, copy } = changes[status.selected]!;
    result.replaceChildren();
    append(result, "span", (status.selected === 0 ? tr("First difference in the saved order · ", "按原文件顺序，首处差异在")
      : tr("Saved order · ", "按原文件顺序 · ")) + rowLabel(row), "copyDetail");
    if (!original || !copy) {
      append(result, "span", !original ? tr("Missing from the original", "原始汇总缺少这一行")
        : tr("Missing from the reviewed copy", "评审副本缺少这一行"), "copyAdvice");
      return;
    }
    // Positions identify a place in each file. They do not establish that
    // the same work was done or priced on the same basis.
    if (original.inference.pricing !== copy.inference.pricing || original.inference.attempts !== copy.inference.attempts
      || !sameJSON({ ...original, inference: copy.inference }, copy)) {
      const line = (trial: Trial) => caseLabel(trial) + (trial.reviews ? " · " + ownerFeedback(trial) : "");
      append(result, "span", tr("Original · ", "原始汇总 · ") + line(original), "copyRecord");
      append(result, "span", tr("Reviewed copy · ", "评审副本 · ") + line(copy), "copyRecord");
      append(result, "span", tr("Check the work, order and pricing source before comparing amounts.",
        "请先核对协作内容、记录顺序和定价来源，再比较金额。"), "copyAdvice");
      return;
    }
    if (!single) {
      const disputes = original.reviews?.disputed ?? 0;
      append(result, "span", caseLabel(original)
        + (disputes ? tr(" · Disputed receipts " + disputes, " · 异议回执 " + disputes) : ""), "copyAdvice");
    }
    showUsageChange(result, data, tr("Original · ", "原始汇总 · "), original, single);
    showUsageChange(result, data, tr("Reviewed copy · ", "评审副本 · "), copy, single);
    if (!single) append(result, "span", tr("Other rows also differ. Check both sets before attributing a change in cost to this attempt.",
      "其他行也有变化。请核对两份汇总，再判断这次尝试对费用的影响。"), "copyAdvice");
    append(result, "span", tr("Verify the usage with both owners. Open the corrected set alone for a new review.",
      "请与双方核对用量。单独打开更正后的汇总，重新评审。"), "copyAdvice");
  }
  render();
}

function showUsageChange(parent: HTMLElement, data: Review, label: string, trial: Trial, onlyChange: boolean) {
  const card = append(parent, "span", label + usageAndPrice(trial), "copyUsage");
  if (!onlyChange) return;
  // Each file has its own validated groups. Use the exact row object to
  // avoid pooling matching work across files or unrelated configurations.
  const group = data.groups[data.rows.findIndex(rows => rows.includes(trial))];
  if (!group) return;
  const { rooms, verified, usdPerVerifiedDelivery } = group;
  const kind = caseId(trial)?.split("/")[1];
  const outcome = kind === "withdrawn"
    ? tr("Withdrawal before check · No delivery from this attempt", "检查前撤回授权，本次未交付")
    : kind ? caseLabels()[conditions.indexOf(kind)] : tr("Outside comparison", "未纳入对照");
  const attempts = tr("Same configuration · " + rooms + (rooms === 1 ? " attempt" : " attempts"),
    "同一配置 · " + rooms + " 次尝试");
  const perDelivery = group.pricing === "gateway-estimate" ? tr("Estimate per delivery ", "每次交付预估 ")
    : tr("Cost per delivery ", "单次交付费用 ");
  const cost = verified ? tr(verified + (verified === 1 ? " verified delivery" : " verified deliveries"),
    verified + " 次核验交付") + " · " + perDelivery + amount(usdPerVerifiedDelivery)
    : tr("No verified delivery", "无核验交付");
  append(card, "span", [outcome, attempts, cost].join(" · "), "copyImpact");
}

function showRecord(content: HTMLElement, trial: Trial) {
  append(content, "p", usageAndPrice(trial), "usage");
  explain(content, trial);
  const stop = content.querySelector(".blocked");
  if (stop) content.prepend(stop);
}

function showExpiryExample() {
  const example = get("expiryExample") as HTMLDetailsElement;
  example.replaceChildren();
  example.hidden = !field || state !== "empty";
  if (example.hidden) {
    exampleOpen = false;
    example.open = false;
    return;
  }
  append(example, "summary", tr("Why keep just one file per room?", "为什么每个房间只保留一份记录？"));
  append(example, "p", tr("One scripted room on one Mac. Jules wrote the draft. Mira challenged it after one check. The two saves share the same four decisions. No retest ran.",
    "单机脚本演练，同一房间保存了两次。Jules 提交初稿，Mira 做了一次检查并提出质疑。两份记录里的四次决策相同，复测始终没有启动。"));
  const pair = append(example, "div", "", "filePair");
  const rows: Trial[] = JSON.parse(get("fixtures").textContent!).expiry;
  rows.forEach((trial, i) => {
    const card = append(pair, "div");
    append(card, "b", i ? tr("Later · Withdrawal", "后来 · 撤回授权") : tr("Earlier · Reply expired", "先前 · 回复过期"));
    showRecord(append(card, "div"), trial);
  });
  example.open = exampleOpen;
  example.ontoggle = () => { exampleOpen = example.open; };
}

function showBatch(batch: ExportSet, review: Review, single: boolean) {
  const groups = review.groups;
  const panel = get("batch");
  if (single) get("groups").after(panel);
  else get("source").parentElement!.before(panel);
  panel.hidden = false;
  const checks = operatorChecks(batch);
  const s = batch.summary;
  const total = conditions.length * orders.length;
  const unique = total - s.missing.length - s.repeated.length;
  const unpriced = groups.reduce((n, group) => n + group.unpricedRooms, 0);
  const heading = append(panel, "div", "", "batchHead");
  append(heading, "h2", tr("One set for both owners", "双方复核用的汇总"));
  const save = append(heading, "button", tr("Save set · JSON", "保存汇总 · JSON"));
  save.id = "saveBatch";
  if (!single) {
    compareRecords(panel, review, batch.trials);
    const named = batch.trials.flatMap(row => row.contributors ? [row.contributors] : []);
    const work = append(panel, "div", "", "batchWork");
    append(work, "p", tr("Verified deliveries " + s.verified + " · Checks started " + s.launches + " · "
      + named.length + "/" + s.attempts + " records name contributors",
      s.verified + " 次核验交付 · 发起 " + s.launches + " 项检查 · " + named.length + "/" + s.attempts + " 份记录有署名"));
    if (named.length) members.forEach((name, i) => {
      const row = append(work, "div");
      portrait(append(row, "span"), i);
      append(row, "b", name);
      const count = (key: keyof typeof named[number]) => named.filter(entry => entry[key] === i).length;
      append(row, "p", [tr("Drafts ", "初稿 ") + count("draft"), tr("Challenges ", "质疑 ") + count("challenge"),
        tr("First checks started ", "发起首测 ") + count("clean"), tr("Retests started ", "发起复测 ") + count("workaround")].join(" · "));
    });
    if (named.length < s.attempts) append(work, "p", tr("Only named contributions count. Joining first does not establish who acted.",
      "只统计有署名的分工，无法从加入顺序判断谁执行了操作。"));
  }
  const cards = append(panel, "div", "", "batchFacts");
  function fact(label: string, value: string, description: string, attention: boolean) {
    const card = append(cards, "div");
    append(card, "small", label);
    append(card, "strong", value, attention ? "pending" : "");
    append(card, "p", description);
  }
  fact(tr("ACROSS ALL FILES", "全部文件合计"),
    checks.allCases ? tr("All ten cases", "十个场景齐全") : tr("Incomplete set", "场景未齐"),
    tr(unique + "/" + total + " cases occur once. Files selected " + s.attempts + " · Outside the comparison " + s.invalid + ".",
       s.attempts + " 份记录中，" + unique + "/" + total + " 个场景各出现一次。另有 " + s.invalid + " 份未纳入对照。"),
    !checks.allCases);
  const route = groups.length === 1 ? groups[0]!.pricing : undefined;
  fact(tr("PRICE RECORDS", "费用记录"),
    !checks.priced ? tr(unpriced + " unpriced", unpriced + " 份费用未知")
      : !route ? tr("See each group", "请分组核对")
      : route === "gateway-estimate" ? tr("Estimate ", "预估 ") + amount(s.usd)
      : route === "rules" ? tr("Rules · No calls", "规则 · 无模型请求")
      : tr("Simulated ", "模拟 ") + amount(s.usd),
    !checks.priced ? tr("Total unknown. Keep device billing records private.", "总费用未知。请在各自设备核对账单，勿上传。")
      : !route ? tr("Each group has a price. Compare the sources separately.", "各组均有金额，请分别核对定价来源。")
      : route === "gateway-estimate" ? tr("Includes stopped attempts. Check actual charges separately.", "含中止尝试的预估费用，实际扣费仍需另行确认。")
      : tr("No paid requests in this exercise.", "本次演练未发起付费请求。"),
    !checks.priced);
  fact(tr("INDEPENDENT OWNERS", "独立操作"), tr("Unverified", "尚未核实"),
    !checks.localOnly ? tr("Automated runs (" + s.automated + ") cannot establish who operated the agents.",
      "含 " + s.automated + " 次自动演练，无法证明由谁操作智能体。")
      : !checks.twoClients ? tr("Missing a local delivery with both clients.", "缺少两客户端共同完成的本机交付。")
      : tr("Check identities, separate setups and unscripted choices with both owners.",
        "请与双方核实身份、独立配置和自主决策。"), true);
  const cautions: string[] = [];
  if (groups.length > 1) cautions.push(tr("This set mixes configurations. Compare the cases in each group below.",
    "汇总含多种配置，请逐组核对下方的场景覆盖。"));
  if (!checks.readsKnown) cautions.push(tr("Verify extra status reads on delivered drafts.",
    "请核对已交付文稿是否有额外的状态读取。"));
  if (s.disputed) cautions.push(tr("Review disputed receipts with both owners.", "请双方核对有异议的回执。"));
  if (s.repeated.length) cautions.push(tr("Repeated cases are included. Check for multiple saves of one room.",
    "已保留重复场景。请核对是否重复保存了同一房间。"));
  if (batch.trials.some(t => t.invitation !== batch.trials[0]!.invitation)) {
    cautions.push(tr("Different invitation settings cannot complete one set.", "不同邀请方式不能合并为完整的一组。"));
  }
  if (cautions.length) append(panel, "p", cautions.join(chinese ? "" : " "), "batchCaution");
  const issues = [...s.repeated, ...s.missing];
  if (issues.length) {
    const list = append(panel, "details", "", "batchIssues");
    list.open = issues.length <= 2;
    append(list, "summary", tr(s.missing.length + " missing · " + s.repeated.length + " repeated",
      "缺少 " + s.missing.length + " 项 · 重复 " + s.repeated.length + " 项"));
    for (const id of issues) {
      const [order, kind] = id.split("/");
      const rows = batch.trials.flatMap((r, index) => caseId(r) === id ? [index + 1] : []);
      const first = members[orders.indexOf(order!)] + tr(" first", " 先加入");
      const positions = rows.length ? tr("Rows ", "原始行号 ") + rows.join(", ") : tr("Missing", "缺记录");
      append(list, "p", [first, caseLabels()[conditions.indexOf(kind!)], positions].join(" · "));
    }
  }
  append(panel, "p", tr("Includes every selected outcome in file order. No file names or operator review. Open the saved set alone to review it with both owners. Keep this copy private.",
    "按选择顺序保存全部记录，不含文件名或人工评审。请单独打开保存的汇总与双方复核，并妥善保管。"));
  save.onclick = () => {
    if (current?.batch !== batch || !save.isConnected || state !== "ready") return;
    const started = new Date().toISOString();
    downloadPacket("owner-field", { started, ...batch });
  };
}

function downloadPacket(prefix: string, packet: ExportSet & { started: string }) {
  const text = JSON.stringify(packet, null, 2) + "\n";
  const link = document.createElement("a");
  link.download = prefix + "-" + packet.started.replaceAll(":", "-") + ".json";
  link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function showAssessment(assessment: Assessment, review: Review) {
  const multipleGroups = review.groups.length > 1;
  const { packet, confirmed } = assessment;
  const panel = get("operatorReview");
  panel.hidden = false;
  const checks = operatorChecks(packet);
  const blockers: Record<keyof typeof checks, string> = {
    allCases: tr("Check all ten cases and use one invitation setting.", "核对十个场景，确保邀请设置一致。"),
    localOnly: tr("Automated exercises cannot establish independent operation.", "自动演练无法证明两位所有者独立操作。"),
    priced: tr("Check missing prices with the owners.", "请与所有者核对缺失费用。"),
    twoClients: tr("A local delivery with both clients is missing.", "缺少两个客户端共同完成的本机交付。"),
    readsKnown: tr("Additional status reads are unknown for a delivery.", "有交付记录缺少额外状态读取次数。"),
  };
  const issues = (Object.keys(checks) as (keyof typeof checks)[]).filter(key => !checks[key]);
  const head = append(panel, "div", "", "batchHead");
  append(head, "h2", tr("Review with both owners", "与两位所有者复核"));
  if (!current?.copyStatus) append(panel, "p", tr(
    "To check a reviewed copy, select it and the original together. File order does not matter.",
    "核对评审副本时，请同时选择原始汇总和副本，选择顺序不限。"));
  const basis = append(panel, "details", "", "reviewBasis");
  append(basis, "summary", tr("Compare record digest", "核对记录摘要"));
  append(basis, "code", packet.basis);
  append(basis, "p", tr("Compare the full value with both owners. It identifies the ordered records. It cannot prove who used a key.",
    "请与双方比对完整摘要。它对应同一批、同一顺序的记录，无法证明谁使用了密钥。"));
  const s = packet.summary;
  const unique = orders.length * conditions.length - s.missing.length - s.repeated.length;
  append(head, "strong", tr(unique + "/10 cases occur once in this set", "整份汇总有 " + unique + "/10 个场景各出现一次"),
    checks.allCases ? "reviewRecorded" : "reviewWarning");
  append(panel, "p", tr("Records " + s.attempts + " · Confirmations " + s.confirmed + " · Disputes " + s.disputed,
    s.attempts + " 条记录 · " + s.confirmed + " 次确认 · " + s.disputed + " 条异议"));
  if (checks.allCases && multipleGroups && !current?.copyStatus) append(panel, "p",
    tr("The table compares shared cases across configurations. This review covers the combined set.",
      "上方的对照数只计算各配置共有的场景。这里复核的是整份汇总。"));
  panel.append(basis);
  if (packet.trials.length > 1) compareRecords(panel, review, packet.trials);
  if (!checks.priced) append(panel, "strong", tr(
    "Total unknown. Check each missing price privately with the owners.",
    "总费用未知。请与所有者私下核对以下记录的费用。"), "reviewWarning");
  const opened = review.openIssues ??= new Set<number>();
  for (const [index, row] of packet.trials.entries()) {
    const missing = row.inference.usd === null;
    const disputed = row.reviews?.disputed ?? 0;
    if (!missing && !disputed) continue;
    const detail = append(panel, "details", "", "reviewIssue");
    detail.classList.toggle("priceGap", missing);
    detail.classList.toggle("disputeRow", !!disputed);
    const label = caseLabel(row);
    append(detail, "summary", tr("Row ", "原始行号 ") + (index + 1) + " · " + label
      + (missing ? tr(" · Price missing", " · 费用缺失") : "")
      + (disputed ? tr(" · Disputed receipts " + disputed, " · 异议回执 " + disputed) : ""));
    const content = append(detail, "div");
    detail.open = opened.has(index);
    const update = () => {
      if (!detail.isConnected) return;
      if (!detail.open) return opened.delete(index);
      opened.add(index);
      if (!content.childElementCount) showRecord(content, row);
    };
    detail.ontoggle = update;
    if (detail.open) update();
  }
  if (assessment.reviewed) {
    append(panel, "p", s.disputed
      ? tr("The maintainer recorded all disputes as resolved. The original objections remain in the records.",
        "维护者已记录所有异议均已解决。原始异议仍保留在记录中。")
      : tr("The maintainer recorded a review with no disputes.", "维护者已完成评审，未记录异议。"), "reviewRecorded");
    return;
  }
  if (issues.length) {
    append(panel, "strong", tr("Review unavailable", "暂不能记录评审"), "reviewWarning");
    const list = append(panel, "ul");
    for (const key of issues) append(list, "li", blockers[key]);
    return;
  }
  append(panel, "p", tr("Maintainer only. Compare the original records privately with both owners. Leave any unknown item unchecked. The page cannot verify people or resolve disputes.",
    "仅供维护者使用。请先与两位所有者私下核对原始记录。未核实的项目留空。页面无法验证身份或解决异议。"), "reviewWarning");
  const form = append(panel, "div", "", "operatorChecks");
  const boxes: HTMLInputElement[] = [];
  function item(key: string, label: string) {
    const line = append(form, "label");
    const box = append(line, "input");
    box.type = "checkbox";
    box.autocomplete = "off";
    box.checked = confirmed.has(key);
    box.dataset.check = key;
    boxes.push(box);
    append(line, "span", label);
    box.onchange = () => {
      if (!line.isConnected || current?.assessment !== assessment) return;
      if (box.checked) confirmed.add(key);
      else confirmed.delete(key);
      assessment.saved = false;
      update();
    };
  }
  item("authenticatedOwners", tr("I verified two distinct owners and their access.", "我已核实两位不同所有者的身份与访问权限。"));
  item("independentlyProvisioned", tr("Each owner set up their own client independently.", "双方分别独立配置了自己的客户端。"));
  item("isolatedRuntimes", tr("The clients ran in isolated environments.", "两个客户端在隔离环境中运行。"));
  item("unscriptedChoices", tr("Both installed clients made unscripted decisions.", "两个已安装的客户端均自主决策，无脚本代答。"));
  item("unrelatedSignerRefused", tr("An unrelated signer rejected the request without acting.", "无关签署端拒绝了请求，没有触发操作。"));
  item("lostReplyChecked", tr("I checked the lost reply and recovery against the original records.", "我已根据原始记录核实回执丢失及恢复过程。"));
  item("noDisclosure", tr("I checked that the exercise disclosed no private data.", "我已确认演练未泄露私人数据。"));
  const disputes = packet.trials.flatMap((row, index) => row.reviews?.disputed ? [{ row, index }] : []);
  if (!disputes.length) item("none", tr("I checked with both owners that there were no disputes.", "我已与双方确认没有异议。"));
  for (const { row, index } of disputes) item("resolved-" + index, tr("Row " + (index + 1) + " · Both owners confirmed resolution of all disputes (" + row.reviews!.disputed + ").",
    "第 " + (index + 1) + " 行 · 双方已确认 " + row.reviews!.disputed + " 条异议全部解决。"));
  const foot = append(panel, "div", "", "batchHead");
  const status = append(foot, "p");
  status.setAttribute("role", "status");
  const save = append(foot, "button", tr("Save reviewed copy", "另存评审副本"));
  save.id = "saveReview";
  function update() {
    save.disabled = boxes.some(b => !b.checked) || confirmed.size !== boxes.length;
    status.textContent = assessment.saved ? tr("Copy prepared. Original unchanged.", "已生成副本，原始汇总未改动。")
      : confirmed.size + "/" + boxes.length + tr(" checks confirmed", " 项已核实");
  }
  update();
  save.onclick = () => {
    if (current?.assessment !== assessment || !save.isConnected || state !== "ready") return;
    update();
    if (save.disabled) return;
    const copy = { ...packet, review: { basis: packet.basis, authenticatedOwners: 2, independentlyProvisioned: true,
      isolatedRuntimes: true, unscriptedChoices: true, unrelatedSignerRefused: true, lostReplyChecked: true,
      noDisclosure: true, disputes: s.disputed ? "resolved" : "none" } };
    // The input digest was verified on open. Validate the copy against the same packet contract.
    if (!preparePacket(copy).verify(packet.basis, sameJSON).reviewed) return;
    downloadPacket("owner-reviewed", copy);
    assessment.saved = true;
    update();
  };
}

type Match = NonNullable<Group["matchingTrials"]>[number];

function matchingRecord(match: Match) {
  return tr("Matches packet " + match.earlierPacket + ", row " + match.earlierPosition + " in the same configuration. Check feedback and cost in both.",
    "与第 " + match.earlierPacket + " 份汇总中同配置的第 " + match.earlierPosition + " 条记录相符。请核对两份记录的反馈和费用。");
}

function showUnclassified(article: HTMLElement, attempts: NonNullable<Group["unclassifiedAttempts"]>, rows: Trial[],
  matches: Map<number, Match>) {
  const panel = append(article, "details", "", "unclassified");
  append(panel, "summary", tr("Outside the comparison", "未纳入对照的尝试") + " · " + attempts.length);
  append(panel, "p", tr("Numbered within this group. Time, cost and verified drafts still count toward its totals.",
    "按本组原始顺序编号。耗时、费用和核验交付仍计入本组总计。"));
  const list = append(panel, "ol");
  const failures = {
    "check-expired": tr("Approval expired", "检查授权已过期"),
    "check-timeout": tr("No confirmed result within 30 seconds", "30 秒内未确认检查结果"),
    "check-interrupted": tr("Check interrupted", "检查中断"),
    "unexpected-observation": tr("Unexpected check result", "检查结果与预期不符"),
    "member-interrupted": tr("Member interrupted", "成员操作中断"),
    "room-error": tr("Room error", "房间出错"),
  };
  const phases = {
    enroll: tr("Enrolling", "接入中"), check: tr("Checking", "检查中"), review: tr("Awaiting review", "待审阅"),
    idle: tr("Idle", "等待中"), stopped: tr("Stopped", "已停止"), failed: tr("Failed", "失败"),
    accepted: tr("Accepted", "已验收"),
  };
  for (const r of attempts) {
    const item = append(list, "li");
    const index = orders.indexOf(r.order ?? "");
    const heading = append(item, "div", "", "attemptTitle");
    if (index >= 0) portrait(append(heading, "span"), index);
    const order = index < 0 ? tr("Order unknown", "加入顺序未知") : members[index] + tr(" first", " 先加入");
    append(heading, "strong", "#" + r.position + " · " + order);
    append(heading, "b", r.verified ? tr("Verified draft", "文稿已核验") : phases[r.phase]);
    const facts: string[] = [];
    const match = matches.get(r.position);
    if (match) {
      panel.open = true;
      facts.push(matchingRecord(match));
    }
    if (rows[r.position - 1]!.retestOnRequest) facts.push(tr(
      "Retest by invitation uses a different timing rule. This room stays outside the standard cases.",
      "此房间设置为邀请后才考虑复测，触发时机不同，单独统计。"));
    if (r.phase === "idle" && r.missingChecks === 2) facts.push(tr("First use remains unverified", "首次启动仍未验证"));
    if (r.failure) facts.push(failures[r.failure]);
    if (r.turnMismatch) {
      panel.open = true;
      const range = r.turnMismatch.min + "–" + r.turnMismatch.max;
      const steps = r.verified ? tr("the draft and both checks", "起草和两项检查") : tr("the draft and first check", "起草和首次检查");
      facts.push(tr("Recorded " + r.usage.turns + " client decisions. Expected " + range + " for " + steps + ". Check the original record before comparing costs.",
        "记录了 " + r.usage.turns + " 次客户端判断。" + steps + "应有 " + range + " 次。比较费用前请核对原始记录。"));
    }
    if (r.failedDecisions) facts.push(tr("Failed decisions ", "决策失败 ") + r.failedDecisions);
    if (r.cancelledDecisions) facts.push(tr("Cancelled decisions ", "决策取消 ") + r.cancelledDecisions);
    if (r.otherStatusReads) facts.push(tr("Extra status reads ", "额外读取状态 ") + r.otherStatusReads);
    if (!r.elapsedMs) facts.push(tr("No elapsed time recorded", "无有效耗时"));
    const scope = (key: string) => key === "clean" ? tr("First launch", "首次启动") : tr("After setup", "设置后复测");
    if (r.expiredCheck) facts.push(scope(r.expiredCheck) + tr(" approval expired", "授权过期"));
    if (r.withdrawnCheck) facts.push(scope(r.withdrawnCheck) + tr(" withdrawn", "已撤回"));
    if (r.deniedCheck) facts.push(scope(r.deniedCheck) + tr(" denied", "已拒绝"));
    for (const key of r.unresolved) facts.push(scope(key) + tr(" unresolved", "结果未明"));
    if (r.statusAfterClean) facts.push(tr("Status read after first check", "首次检查后读取状态"));
    append(item, "p", facts.join(" · ") || tr("No matching case for this room state", "此房间状态未匹配到对照场景"), "attention");
    append(item, "p", usageLine(r.usage), "usage");
    append(item, "p", [duration(r.elapsedMs), r.usd === null ? tr("Unknown cost", "未知费用") : amount(r.usd),
      tr("Missing checks ", "缺少检查 ") + r.missingChecks, tr("Disputes ", "争议 ") + r.disputed].join(" · "));
    const trial = rows[r.position - 1]!;
    if (rows.length > 1 && (trial.draft.version || trial.checks.clean.started || trial.evidenceRequests || trial.checkClaim)) {
      const history = append(item, "details", "", "attemptHistory");
      append(history, "summary", tr("Who did what?", "查看协作过程"));
      history.ontoggle = () => {
        if (history.open && !history.querySelector(".decision")) explain(history, trial);
      };
    }
  }
}

type Trial = Report["trials"][number];
function decisionGaps(parent: HTMLElement, trial: Trial) {
  const { turns, failed, cancelled } = trial.decisions;
  if (!failed && !cancelled) return;
  const counts = [tr("Decision attempts ", "决策尝试 ") + turns];
  if (failed) counts.push(tr("Failed ", "失败 ") + failed);
  if (cancelled) counts.push(tr("Cancelled ", "取消 ") + cancelled);
  append(parent, "p", counts.join(" · "), "attention");
  if (failed) append(parent, "p", tr("This report counts failed decisions without identifying the affected task.",
    "这份报告只记录决策失败次数，无法确定失败发生在哪项任务。"));
  append(parent, "p", trial.draft.supported
    ? tr("Both browser checks returned. The incomplete decision still counts, so this room is outside the comparison.",
      "两次浏览器检查都有回执。未完成的决策仍计入总数，本次协作不纳入对照。")
    : tr("An incomplete decision tells us nothing about whether an agent wanted to help.",
      "决策未完成，无法据此判断智能体是否愿意接手。"));
}

function retestHelp() {
  return tr("If Invite volunteers is available in the active room, share run/42 with both agents. A volunteer still needs separate approval.",
    "如果原房间仍有「公开邀请补位」选项，可向双方分享 run/42，接手后仍需单独批准。");
}

function explain(parent: HTMLElement, trial: Trial) {
  const hasWork = !!trial.draft.version || !!trial.checks.clean.started || !!trial.evidenceRequests || !!trial.checkClaim;
  if (hasWork) {
    releaseDecision(parent, tr, trial, "saved", trial.reviews?.disputed);
    if (trial.verifiedDeliveries || trial.phase === "review") {
      decisionGaps(parent, trial);
      return;
    }
  }
  const blocked = append(parent, "div", "", "blocked");
  const failure = trial.failure && {
    "check-expired": tr("The approval window closed.", "授权已过期。"),
    "check-timeout": tr("The room waited 30 seconds without a confirmed browser result.", "房间等待了 30 秒，仍未收到可确认的浏览器结果。"),
    "check-interrupted": tr("The browser check was interrupted. The cause was not recorded.", "浏览器检查中断，记录中没有具体原因。"),
    "unexpected-observation": tr("Chrome returned an unexpected result. It could not support the draft.", "Chrome 返回的结果与预期不符，不能作为文稿依据。"),
    "member-interrupted": tr("An agent could not finish its turn.", "有智能体未能完成本轮操作。"),
    "room-error": tr("The room could not continue.", "房间无法继续运行。"),
  }[trial.failure];
  const reason = trial.deniedCheck ? tr("The owner declined the check.", "所有者拒绝了检查。")
    : trial.withdrawals ? tr("An owner withdrew permission.", "所有者撤回了授权。")
    : trial.exercise?.expiredCheck && trial.phase === "check" ? trial.exercise.expiredCheck === "workaround"
      ? tr("Retest approval expired. The room was still open at export.", "复测授权已过期。保存时房间仍开放。")
      : tr("First check approval expired. The room was still open at export.", "首次检查授权已过期。保存时房间仍开放。")
    : trial.phase === "check" ? tr("The room was waiting for a signed reply at export.", "保存时房间仍在等待签名回复。")
    : trial.phase === "failed" && !failure && trial.decisions.failed && trial.checks.clean.observed && !trial.checks.workaround.started
      ? tr("A decision was incomplete. The retest never started. There is no record of a refusal.",
        "有决策未完成，复测没有启动。记录中没有拒绝复测的证据。")
    : trial.phase === "failed" ? failure ?? tr("The collaboration was interrupted.", "本次协作中断。")
    : trial.phase === "idle" && trial.retestOnRequest && trial.draft.challenged
      && trial.evidenceRequests !== "both" && trial.evidenceRequests !== "workaround"
      ? tr("Paused by the requester. Neither agent has been asked to retest.", "请求人选择了暂停。尚未询问双方是否愿意复测。")
    : trial.phase === "idle" && !trial.checks.clean.started && !trial.draft.version
      ? tr("No browser check started and no draft was submitted.", "浏览器检查未启动，也没有提交初稿。")
    : trial.phase === "idle" ? tr("The room was idle at export.", "保存时协作处于停顿状态。")
    : tr("The record contains no verified delivery.", "这份记录中没有核验通过的交付。");
  append(blocked, "strong", reason);
  if (trial.exercise?.expiredCheck || trial.failure === "check-expired") {
    append(blocked, "p", tr("Discard the old code. A new check needs fresh approval.",
      "请丢弃旧码。重新检查需要另行授权。"));
  }
  // Older files may record the invitation without the later public claim.
  // Only an explicit null member establishes that nobody took the check.
  const invited = trial.evidenceRequests;
  const retestInvited = invited === "workaround" || invited === "both";
  if (trial.phase === "check" && !trial.exercise?.expiredCheck) {
    const slot = trial.checkClaim?.member;
    append(blocked, "p", slot == null
      ? tr("The volunteer is not identified. The owner may already have signed locally. Check delivery before asking again.",
        "记录未注明认领人。所有者可能已在本机签名。再次请求前请先核对回复是否送达。")
      : tr(members[slot] + "’s owner may already have signed locally. Check delivery before asking again.",
        members[slot] + " 的所有者可能已在本机签名。再次请求前请先核对回复是否送达。"));
  } else if (!trial.checkClaim && invited && !trial.checks[retestInvited ? "workaround" : "clean"].started) {
    append(blocked, "p", tr("The claim status was not recorded. Check the original room before sending another invitation.",
      "记录保留了邀请，未记录认领情况。请查看原房间。"));
  }
  if (trial.phase === "stopped" && trial.withdrawals) append(blocked, "p", withdrawalSummary(trial, tr));
  if (trial.phase === "idle" && trial.draft.challenged && trial.checks.clean.observed
    && !trial.checks.workaround.started && !trial.decisions.failed && !trial.decisions.cancelled) {
    append(blocked, "p", retestInvited
      ? tr("Both agents were already invited. The retest has not started. Keep the draft on hold.",
        "已邀请双方，复测未启动。请暂缓验收。") : retestHelp());
  }
  decisionGaps(blocked, trial);
  if (hasWork) return;
  const { clean, workaround } = trial.checks;
  append(blocked, "p", clean.unresolved || workaround.unresolved
    ? tr("A check started without a confirmed result. Locate the original receipt before any repeat.",
      "检查已经启动，结果仍未确认。请先查找原回执，避免重复执行。")
    : !clean.observed ? tr("First use offline is still untested. The cached launch cannot support a promise to new users.",
      "还没验证首次离线启动。只看有缓存的那次测试，不能向新用户承诺离线可用。")
    : !workaround.observed ? tr("First use failed offline. Offline use after setup remains unverified.",
      "首次离线启动失败。完成设置后能否离线使用，仍未得到验证。")
    : tr("Both checks returned. Confirm the exact draft and requester decision.", "已收到两次检查结果，请核对文稿版本和请求人的决定。"));
}

function showStory(rows: Trial[]) {
  const parent = get("story");
  parent.hidden = false;
  const recordings = append(parent, "div", "", "recordings");
  const body = append(parent, "div");
  body.setAttribute("aria-live", "polite");
  const direct = rows.filter(r => caseId(r)?.endsWith("/accepted"));
  const idle = rows.find(r => r.phase === "idle" && !r.checks.clean.started);
  const choices = idle ? [...direct, idle] : direct;
  const buttons = choices.map(trial => {
    const button = append(recordings, "button");
    const writer = trial.contributors?.draft;
    if (writer != null) portrait(button, writer);
    else button.className = "gap";
    append(button, "strong", writer == null ? tr("Why work paused", "无人接手") : members[writer] + tr(" drafted", " 执笔"));
    append(button, "span", writer == null ? tr("No delivery", "未交付")
      : members[trial.contributors!.challenge!] + tr(" challenged", " 质疑"));
    button.onclick = () => {
      buttons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
      body.replaceChildren();
      if (trial === idle) {
        append(body, "p", tr("An agent claimed the draft. The requester asked both agents to check first use with an empty cache. No one volunteered for the check.",
          "有人认领了起草任务。请求人又公开邀请两位智能体清空缓存做首次启动测试，仍无人认领这项检查。"));
      }
      explain(body, trial);
      const metrics = append(body, "p", [duration(trial.elapsedMs), usageLine(usageEvidence(trial)),
        trial.verifiedDeliveries ? "run/42 + run/43" : tr("No browser checks", "未启动浏览器检查"),
        tr("Gateway estimate ", "网关估算 ") + amount(trial.inference.usd)].join(" · "), "insight");
      metrics.setAttribute("role", "status");
    };
    return button;
  });
  buttons[0]?.click();
}

// Only the bundled comparison can establish that the test harness discarded
// a reply. An imported status read alone cannot establish its cause.
const replayCases = ["accepted", "recovered", "denied", "withdrawn", "expired"] as const;
type ReplayCase = typeof replayCases[number];
function matchesRouteExample(data: Review) {
  const rows = data.rows.flat();
  if (rows.length !== 20 || data.groups.length !== 2 || !data.pricesComplete) return false;
  return [0, 1].every(writer => [0, 1].every(slot => replayCases.every(scenario => {
    const row = routeRow(rows, writer, slot, scenario);
    if (!row || row.origin !== "automated-gateway" || row.inference.pricing !== "gateway-estimate"
      || row.inference.usageStatus !== "checked" || row.inference.usd === null
      || row.decisions.failed || row.decisions.cancelled || row.contributors?.draft !== writer) return false;
    const recovery = scenario === "recovered";
    const stop = !recovery && scenario !== "accepted";
    if (row.inference.attempts !== (slot === writer ? 1 : stop ? 2 : 3)) return false;
    if (stop) return row.checks.missing === 2 && !row.exercise?.otherStatusReads;
    const pause = recovery && writer === 0 && slot === 1;
    const first = recovery && writer === 1 && slot === 0 ? writer : 1 - writer;
    return row.contributors.clean === first && row.contributors.challenge === 1 - writer
      && (pause ? row.phase === "idle" && row.checks.missing === 1 && row.exercise?.otherStatusReads === 1
        : row.contributors.workaround === 1 - writer && row.reviews?.confirmed === 2 && !row.exercise?.otherStatusReads);
  })));
}

function routeRow(rows: Trial[], writer: number, slot: number, scenario: ReplayCase) {
  const order = orders[writer];
  return rows.find(row => row.hostedMember === slot && row.exercise?.order === order
    && (caseId(row) === order + "/" + scenario ||
      (scenario === "recovered" && row.phase === "idle" && row.draft.challenged)));
}

function routeAdvice(row: Trial, scenario: ReplayCase) {
  if (scenario === "denied") return tr(
    "The owner denied the first check. Keep the receipt and leave this request closed.",
    "所有者拒绝了首次检查。保留拒绝回执，不要重发这次请求。");
  if (scenario === "withdrawn") return tr(
    "The owner withdrew permission. Keep the receipt. Any new work needs a fresh grant.",
    "所有者已撤回授权。保留撤回回执，后续工作需要重新授权。");
  if (scenario === "expired") return tr(
    "The two-minute approval window closed. Discard the expired request. A new check needs fresh approval.",
    "两分钟授权窗口已关闭。旧请求已失效，重新检查需要另行批准。");
  if (row.phase === "idle") return tr(
    "The first result survived the lost reply. No one took the retest. ",
    "回执丢失后，首次检查结果仍在。复测无人认领。") + retestHelp();
  if (scenario === "recovered") return tr(
    "One status read recovered the first result. The team ran only the remaining test after separate approval.",
    "读取一次房间状态找回了首次结果。单独批准后，团队只执行了剩下的复测。");
  return tr("Both checks support v2. Publication still needs permission.",
    "两项检查支持修订稿。正式发布仍需另行授权。");
}

function routeTitle() {
  return routeCase === "recovered" ? tr("Does a lost reply mean starting over?", "丢了回执要重测吗？")
    : tr("Which agent used the model?", "哪位智能体接入了模型？");
}
let routeWriter = 0, routeClient = 0;
let routeCase: ReplayCase = "accepted";
let comparingChecker = false;
function showRouteExample(rows: Trial[], explained: Trial[]) {
  const parent = get("story");
  parent.hidden = false;
  const top = append(parent, "div", "", "routeBar");
  const authors = append(top, "div", "", "routeWriter");
  append(authors, "strong", tr("Who drafted v1?", "谁写了初稿？"));
  const writers = members.map((name, index) => {
    const button = append(authors, "button", name);
    button.onclick = () => { routeWriter = index; comparingChecker = false; update(); };
    return button;
  });
  const choices = append(top, "div", "", "routeCases");
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", tr("What happened?", "发生了什么？"));
  const labels = {
    accepted: tr("Direct", "正常验收"), recovered: tr("Lost reply", "丢失回执"),
    denied: tr("Denied", "拒绝检查"), withdrawn: tr("Withdrawn", "撤回授权"), expired: tr("Expired", "授权过期"),
  };
  const cases = replayCases.map(key => {
    const button = append(choices, "button", labels[key]);
    button.dataset.scenario = key;
    button.onclick = () => { routeCase = key; comparingChecker = false; update(); };
    return button;
  });
  const cards = append(parent, "div", "", "routeCards");
  const clients = ["OpenClaw", "Hermes"].map((client, index) => {
    const button = append(cards, "button");
    portrait(button, index);
    append(button, "strong", members[index] + " · " + client);
    const role = append(button, "span");
    const usage = append(button, "b");
    button.onclick = () => { routeClient = index; comparingChecker = false; update(); };
    return { button, role, usage };
  });
  const body = append(parent, "div");
  body.setAttribute("aria-live", "polite");
  function update() {
    document.title = routeTitle() + " · Egen Swarm";
    document.querySelector("h1")!.textContent = routeTitle();
    writers.forEach((button, i) => button.setAttribute("aria-pressed", String(i === routeWriter)));
    cases.forEach((button, i) => button.setAttribute("aria-pressed", String(replayCases[i] === routeCase)));
    body.replaceChildren();
    clients.forEach(({ button, role, usage }, i) => {
      const row = routeRow(rows, routeWriter, i, routeCase)!;
      const chosen = routeClient === i;
      const paused = row.phase === "idle";
      const state = row.verifiedDeliveries ? tr("Accepted", "已验收")
        : paused ? tr("Retest open", "复测待认领") : tr("Stopped", "已停止");
      button.setAttribute("aria-pressed", String(chosen));
      role.textContent = (comparingChecker ? tr("Original · ", "原房间 · ") : "")
        + (i === routeWriter ? tr("ZCode for the writer", "主笔接入 ZCode")
        : tr("ZCode for the peer", "搭档接入 ZCode")) + " · " + state;
      role.classList.toggle("attention", !row.verifiedDeliveries);
      const n = row.inference.attempts!;
      usage.textContent = tr(n + (n === 1 ? " request" : " requests"), n + " 次请求") + " · " + amount(row.inference.usd)
        + " · " + duration(row.elapsedMs);
      if (!chosen) return;
      if (routeCase === "recovered" && i !== routeWriter) {
        const compare = append(body, "button", comparingChecker
          ? tr("← Return to the original room", "← 返回原房间记录")
          : tr("Compare a new room with the same client →", "对比新房间 · 同一客户端 →"), "compareInvitation");
        compare.setAttribute("aria-expanded", String(comparingChecker));
        compare.onclick = () => {
          comparingChecker = !comparingChecker;
          update();
          body.querySelector("button")!.focus();
        };
        if (comparingChecker) {
          showInvitationPair(body, row, explained[routeWriter]!);
          return;
        }
      }
      const signal = append(body, "div", "", "routeResult");
      signal.classList.toggle("open", !row.verifiedDeliveries);
      append(signal, "strong", tr("Checks ", "检查 ") + (2 - row.checks.missing) + "/2");
      append(signal, "p", routeAdvice(row, routeCase));
      const question = n === 1
        ? tr("GLM-5.3-Flash considered only whether " + members[i] + " should volunteer to draft.",
          "GLM-5.3-Flash 只判断 " + members[i] + " 是否认领初稿。")
        : n === 2 ? tr("GLM-5.3-Flash considered drafting and the first check for " + members[i] + ".",
          "GLM-5.3-Flash 分别判断 " + members[i] + " 是否认领初稿和首次检查。")
        : tr("GLM-5.3-Flash considered three tasks for " + members[i] + " — drafting, first launch and the retest.",
          "GLM-5.3-Flash 分别判断 " + members[i] + " 是否认领初稿、首次检查和复测。");
      append(body, "p", question + tr(" " + members[1 - i] + " used rules. Wording was scripted.",
        members[1 - i] + " 按规则行动。文案由演练预设。"), "routeSummary");
      releaseDecision(body, tr, row, "saved");
      append(body, "p", usageLine(usageEvidence(row)) + (row.verifiedDeliveries ? " · " + ownerFeedback(row)
        : tr(" · No delivery to confirm", " · 暂无交付可确认")), "insight");
    });
  }
  update();
  append(parent, "button", tr("Were four rooms counted twice?", "有四个房间重复计算了吗？"), "checkOverlap")
    .onclick = () => void openRecords("overlap");
}

function ownerFeedback(trial: Trial) {
  if (!trial.reviews) return tr("Owner feedback was not recorded.", "未记录所有者反馈。");
  const { confirmed, disputed } = trial.reviews;
  return [tr("Owner confirmations ", "所有者确认 ") + confirmed, tr("Disputes ", "争议 ") + disputed,
    tr("No reply recorded ", "未收到回复 ") + (2 - confirmed - disputed)].join(" · ");
}

function showRoutes(parent: HTMLElement, group: Group) {
  const panel = append(parent, "div", "", "choiceRoutes");
  if (group.hostedMember === null) {
    append(panel, "strong", tr("One hosted client · Agent unknown", "一个主机客户端 · 未记录接入的智能体"), "attention");
  } else {
    for (const [slot, name] of (["Mira", "Jules"] as const).entries()) {
      const device = group.devices?.[name];
      const hosted = !group.devices && (group.clients === 2 || group.hostedMember === slot);
      const runtime = name === "Mira" ? "OpenClaw" : "Hermes";
      const route = device ? device === "zcode" ? tr("ZCode on device", "设备端 ZCode") : tr("Device rehearsal", "设备端演练")
        : hosted ? runtime + (group.pricing === "fixture" ? tr(" · scripted", " · 脚本") : " · ZCode")
        : tr("Rules", "规则");
      const line = append(panel, "span");
      append(line, "b", name);
      line.append(" / " + route);
    }
  }
  if (group.clients) append(panel, "p", tr(
    "Clients decide whether to volunteer. The exercise supplies the wording and the objection.",
    "客户端负责决定是否认领。初稿、质疑和修订文案均由演练预设。"));
}

function showGroup(parent: HTMLElement, group: Group, rows: Report["trials"], review: Review) {
  const matches = new Map(group.matchingTrials?.map(m => [m.position, m]));
  const skip = group.coverage;
  const article = append(parent, "article");
  const single = review.kind === "rooms" && review.count === 1;
  const titles: Record<string, string> = {
    rules: tr("Rules", "规则组"), fixture: tr("Scripted choices", "脚本决策"),
    "device-fixture": tr("Scripted devices", "设备脚本演练"),
    "gateway-estimate": tr("Gateway estimate", "网关估算"),
    "owner-unknown": tr("Owner devices", "所有者设备"),
  };
  const coverage = new Set([...skip.missing, ...skip.repeated, ...skip.unknownReads]);
  const routes = [];
  if (group.invitation) routes.push(tr("Explicit invitation", "说明检查方式后邀请"));
  if (group.retestOnRequest) routes.push(tr("Retest by invitation", "邀请后才考虑复测"));
  const origin = group.origin === "scripted" ? tr("Automated", "自动演练")
    : group.origin === "automated-gateway" ? tr("Automated gateway", "自动网关测试") : tr("Local report", "本机记录");
  if (single) {
    const trial = rows[0]!;
    explain(append(article, "section", "", "savedWork"), trial);
    showRoutes(article, group);
    const facts = append(article, "div", "", "notes");
    const checks = tr("Confirmed checks ", "已确认检查 ") + (2 - group.missingChecks) + "/2";
    append(facts, "p", [checks, duration(group.elapsedMs), origin, ...routes].join(" · "));
    const price = group.pricing === "rules" ? tr("Rules · No model requests", "按规则执行 · 未调用模型")
      : usageLine(usageEvidence(trial)) + " · " + titles[group.pricing];
    append(facts, "p", price + " · " + amount(group.usd));
    if (group.verified) append(facts, "p", ownerFeedback(trial));
    if (group.unclassifiedAttempts && !snapshot) showUnclassified(article, group.unclassifiedAttempts, rows, matches);
    return;
  }
  const label = append(article, "div", "", "groupTitle");
  append(label, "h3", (review.kind === "rooms" ? "" : "#" + group.packet + "  ") + titles[group.pricing]);
  append(label, "strong", (10 - coverage.size) + tr("/10 cases", "/10 个场景"));
  append(article, "p", [origin, group.clients + tr(group.clients === 1 ? " client" : " clients", " 个客户端"), ...routes].join(" · "), "route");
  showRoutes(article, group);
  const metrics = append(article, "div", "", "metrics");
  for (const [name, value] of [
    [tr("Verified / records", "核验交付 / 记录"), group.verified + " / " + group.rooms],
    [tr("Missing checks", "缺少检查"), group.missingChecks],
    [tr("Sum of durations", "各记录耗时之和"), duration(group.elapsedMs)],
  ] as const) {
    const metric = append(metrics, "span");
    append(metric, "b", String(value));
    metric.append(name);
  }
  if (group.unclassifiedAttempts) {
    showUnclassified(article, group.unclassifiedAttempts, rows, matches);
    if (review.kind === "interruptions") article.querySelector("details")!.open = true;
  }
  const table = append(article, "table");
  const header = append(append(table, "thead"), "tr");
  append(header, "th", tr("First to join", "先加入者"));
  members.forEach((member, i) => portrait(append(append(header, "th"), "div", member), i));
  const body = append(table, "tbody");
  const detail = append(article, "p", "", "insight");
  detail.setAttribute("role", "status");
  detail.hidden = true;
  const explanation = append(article, "div");
  if (rows.length === 1) explain(explanation, rows[0]!);
  const cases = caseLabels();
  conditions.forEach((condition, i) => {
    const row = append(body, "tr");
    append(row, "th", cases[i]).scope = "row";
    orders.forEach((order, j) => {
      const id = order + "/" + condition;
      const positions = rows.flatMap((r, i) => caseId(r) === id ? [i + 1] : []);
      const matched = positions.map(n => rows[n - 1]!);
      const overlap = positions.some(n => matches.has(n));
      const disputed = matched.some(r => r.reviews?.disputed);
      const stop = condition !== "accepted" && condition !== "recovered";
      const state = !matched.length ? tr("Missing", "缺记录")
        : matched.length > 1 ? tr("Repeated", "重复") : skip.unknownReads.includes(id) ? tr("Check reads", "待核对")
          : disputed ? tr("Disputed", "有争议") : stop ? tr("Stopped", "已停止") : tr("Verified", "已核验");
      const cell = append(append(row, "td"), "button", state);
      if (stop) cell.classList.add("stop");
      if (matched.length === 1) append(cell, "span", duration(matched[0]!.elapsedMs));
      cell.dataset.case = id;
      cell.dataset.issue = String(disputed || coverage.has(id) || overlap);
      const warning = tr("Also seen", "记录重合");
      if (overlap) append(cell, "span", warning, "overlap");
      cell.ariaLabel = members[j] + " · " + cases[i] + " · " + state + (overlap ? " · " + warning : "");
      cell.setAttribute("aria-pressed", "false");
      cell.onclick = () => {
        const open = cell.getAttribute("aria-pressed") !== "true";
        table.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false"));
        cell.setAttribute("aria-pressed", String(open));
        explanation.replaceChildren();
        detail.hidden = !open;
        if (!open) return;
        const lines = [cell.ariaLabel!];
        if (!matched.length) lines.push(tr("Look for a saved outcome for this case and order before requesting another run.",
          "先查找对应加入顺序与场景的已保存记录，再考虑是否需要重跑。"));
        for (const position of positions) {
          const trial = rows[position - 1]!;
          const earlier = matches.get(position);
          if (earlier) lines.push(matchingRecord(earlier));
          lines.push([duration(trial.elapsedMs), amount(trial.inference.usd),
            tr("Checks ", "检查 ") + (2 - trial.checks.missing) + "/2", tr("Row ", "组内序号 ") + position].join(" · "));
          if (trial.verifiedDeliveries) lines.push(ownerFeedback(trial));
          lines.push(usageLine(usageEvidence(trial)));
          if (trial.checks.clean.observed && trial.checks.workaround.observed) {
            lines.push(tr("First launch ", "首次启动 ") + trial.checks.clean.observed
              + tr(" · After setup ", " · 设置后复测 ") + trial.checks.workaround.observed);
          }
        }
        if (matched.length && stop) lines.push(tr("This case should stop before either check starts.", "按预期，本场景应在两次检查启动前停止。"));
        if (matched.length && condition === "recovered") lines.push(tr("A status read alone cannot prove a reply was lost.", "仅凭状态读取无法证实回执曾丢失。"));
        detail.textContent = lines.join("\n");
        if (matched.length === 1) explain(explanation, matched[0]!);
      };
    });
  });
  const notes = append(article, "div", "", "notes");
  const note = (message: string, warn = false) => append(notes, "p", message, warn ? "attention" : "");
  if (review.repeatedPackets.includes(group.packet)) note(tr("Same trials as an earlier set. Check the originals before counting a separate run.",
    "与前一组记录等同。请核对原始记录，不能据此认定为独立演练。"), true);
  else if (group.sameTrialsAsPacket) note(tr(
    "This group repeats the trials in packet " + group.sameTrialsAsPacket + ". Check the original records.",
    "本组与第 " + group.sameTrialsAsPacket + " 份汇总中的同配置记录重复。请核对原始记录。"), true);
  if (matches.size) note(tr(
    matches.size + " of " + rows.length + " observations match earlier packets. Check the marked records before adding deliveries or costs.",
    "本组 " + rows.length + " 条记录中有 " + matches.size + " 条与此前的汇总相符。合计交付和费用前，请核对标记的记录。"), true);
  if (group.ownerReviewsChanged) note(tr(
    "Owner feedback differs from packet " + group.sameTrialsAsPacket + ". Check both copies with the owners before using the draft.",
    "所有者反馈与第 " + group.sameTrialsAsPacket + " 份汇总不同。使用文稿前，请和双方核对两份记录。"), true);
  if (group.usageChanged) note(tr(
    "Usage or price changed since packet " + group.sameTrialsAsPacket + ". Compare the two exports before counting charges.",
    "与第 " + group.sameTrialsAsPacket + " 份汇总相比，用量或价格有变化。请核对两份导出，避免重复计费。"), true);
  if (skip.unknownReads.length) note(tr("Check the status read counts in older exports.", "请核对旧版记录中的状态读取次数。"), true);
  if (group.disputed) note(group.disputed + tr(" disputed receipts. Check their resolution with both owners.", " 份回执有争议，请与双方核对处理结果。"), true);
  if (group.unpricedRooms) note(group.unpricedRooms + tr(" records have no price. Total and cost per delivery are unknown.",
    " 条记录缺少价格。总费用与单次核验交付费用未知。") + (group.knownUsd !== null
    ? tr(" Priced subtotal ", " 已知小计 ") + amount(group.knownUsd) : ""), true);
  const price = group.pricing === "gateway-estimate" ? tr("Gateway estimate", "网关估算")
    : group.pricing === "owner-unknown" ? tr("Device cost unknown", "设备费用未知")
      : group.pricing === "rules" ? tr("Rules · no inference", "规则组 · 无推理") : tr("Fixture cost", "演练设定费用");
  note(price + " · " + amount(group.usd) + tr(" total", " 合计") + (group.verified
    ? " · " + amount(group.usdPerVerifiedDelivery) + tr(" per verified delivery", " / 核验交付")
    : tr(" · No verified delivery", " · 无核验交付")));
  note([tr("Launches ", "启动 ") + group.launches, tr("Confirmed ", "确认 ") + group.confirmed,
    tr("Failed decisions ", "决策失败 ") + group.failedDecisions, tr("Cancelled ", "取消 ") + group.cancelledDecisions].join(" · "));
  note(review.recordedReviews.includes(group.packet)
    ? tr("Operator review recorded. Verify identity and provisioning separately.", "已附人工评审，身份与独立配置仍需另行核实。")
    : tr("No operator review recorded.", "未附人工评审。"), !review.recordedReviews.includes(group.packet));
}

function showWriting(trials: WritingTrial[], parent = get("story")) {
  parent.hidden = false;
  const tabs = append(parent, "div", "", "recordings");
  const stops = append(parent, "div", "", "stops");
  const content = append(parent, "div");
  content.setAttribute("aria-live", "polite");
  const stopped = trials.slice(2);
  const buttons = trials.map((trial, i) => {
    const button = append(i < 2 ? tabs : stops, "button");
    if (i < 2) {
      portrait(button, members.indexOf(trial.first));
      append(button, "b", trial.first + tr(" writes", " 主笔"));
      append(button, "span", (trial.first === "Mira" ? "Jules" : "Mira") + tr(" reviews", " 评审"));
    } else {
      button.textContent = trial.first + (trial.events.at(-1)?.step === "verdict" ? tr(" · final review missing", " · 缺复核")
        : trial.status === "invalid" ? tr(" · invalid reply", " · 回复无效") : tr(" · review missing", " · 缺初评"));
    }
    button.onclick = () => draw(i);
    return button;
  });
  const gap = append(tabs, "button", "", "gap");
  append(gap, "b", tr("Where it stopped", "哪里卡住了"));
  append(gap, "span", stopped.length + tr(" unfinished", " 次未完成"));
  gap.onclick = () => draw(2);

  function draw(index: number) {
    selected = index;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    gap.setAttribute("aria-pressed", String(index >= 2));
    stops.hidden = index < 2;
    content.replaceChildren();
    const trial = trials[index]!;
    const area = append(content, "div", "", "decision writing");
    const thread = append(area, "div", "", "reasoning");
    const result = append(area, "div", "", "resolution");
    const final = trial.status === "peer-supported" || trial.status === "contested";
    const revised = trial.events.some(e => typeof e.outcome === "object" && e.step === "revise");
    if (final) {
      const change = append(thread, "div", "", "change");
      append(change, "small", tr("WHAT CHANGED", "改了什么"));
      append(change, "h2", tr("From cached files to a clear first step", "从“已有缓存”到“先联网完成设置”"));
    }
    for (const { step, actor, outcome } of trial.events) {
      const line = append(step === "revise" || step === "verdict" ? result : thread, "div");
      line.dataset.step = step;
      if (actor !== "Chrome") {
        line.dataset.member = actor;
        portrait(append(line, "span"), members.indexOf(actor));
      }
      const credit = append(line, "div", "", "credit");
      append(credit, "b", actor);
      if (typeof outcome === "object") {
        const action = outcome.kind === "challenge" ? tr("questions", "质疑") : tr("supports", "支持");
        append(credit, "span", step === "draft" ? tr("First draft · v1", "初稿 · v1")
          : step === "revise" ? tr("Revised copy · v2", "修订稿 · v2") : action + " v" + outcome.version);
        append(credit, "code", outcome.refs.join(" + "));
        append(line, "p", tr(outcome.en, outcome.zh));
      } else if (outcome === "empty-offline" || outcome === "cached-offline") {
        line.className = "experiment";
        const fresh = outcome === "empty-offline";
        append(credit, "span", fresh ? tr("New installation", "全新安装") : tr("After online setup", "联网设置后"));
        append(credit, "code", fresh ? "run/42" : "run/43");
        append(line, "p", fresh ? tr("Offline launch failed with an empty cache.", "没有缓存，断网后启动失败。")
          : tr("With the files saved, offline launch worked.", "文件已缓存，断网后可以启动。"));
      } else {
        append(credit, "span", outcome === "invalid" ? tr("Reply failed validation", "回复未通过校验")
          : outcome === "pass" ? tr("Passed", "放弃本轮") : tr("No usable reply", "未收到有效回复"), "attention");
      }
    }
    if (!revised) {
      append(result, "h2", tr("No revised draft", "还没有修订稿"));
      append(result, "p", tr("The first review is missing. Offline launch after setup was never tested.",
        "缺少对初稿的反馈，也没测过联网设置后能否离线启动。"));
    }
    append(result, "strong", tr("Not accepted · Unpublished", "未验收 · 未发布"));
    append(result, "p", !final ? tr("Get " + trial.events.at(-1)!.actor + "’s review before deciding whether to use the text.",
        "还缺 " + trial.events.at(-1)!.actor + " 的" + (revised ? "复核" : "初评") + "，暂不能判断是否可用。")
      : trial.status === "contested" ? tr("The reviewer still objects. Revisit the wording.", "仍有异议，请继续核对文稿。")
      : tr("Your decision in a real task would be whether v2 gives a new user a clear first step.",
        "请你判断，读完修订稿，新用户知道第一步该做什么吗？"));
    const facts = append(content, "div", "", "insight");
    append(facts, "p", tr("Mira uses OpenClaw and Jules uses Hermes. Both wrote with ZCode GLM-5.3-Flash on one Mac. The cached launch was supplied. Chrome tested the demo app. Separate owners remain unverified.",
      "Mira 使用 OpenClaw，Jules 使用 Hermes。两者在同一台 Mac 上用 ZCode GLM-5.3-Flash 写作。已有缓存是题设，Chrome 实测了示例应用。尚未验证两位独立所有者。"));
    append(facts, "p", [duration(trial.elapsedMs), tr("Matched requests ", "请求已核对 ") + (trial.matched ?? "–") + "/" + trial.attempts,
      tr("Gateway estimate ", "网关估算 ") + amount(trial.usd)].join(" · "));
  }
  draw(selected);
}

function showWithdrawals(parent: HTMLElement, story: ReturnType<typeof historyReview>[number]) {
  parent.replaceChildren();
  const { reviewer, withdrawals } = story;
  const titles = {
    survivor: tr("One report remains", "一条独立记录仍有效"),
    retracted: tr("A correction is withdrawn", "更正也被撤回"),
    withdrawal: tr("The only report is withdrawn", "唯一的记录被撤回"),
    recycled: tr("A source cannot be reused", "已撤回的来源不能再用"),
  };
  const verdict = (status: string) => status === "passed" ? tr("Passed", "通过") : tr("Failed", "失败");
  for (const item of withdrawals) {
    const card = append(parent, "article");
    append(card, "h3", titles[item.scenario]);
    const trail = append(card, "ol");
    for (const r of item.reports) {
      const line = append(trail, "li", r.author + (r.corrected ? tr(" corrected note-a", " 更正 note-a") : ""));
      append(line, "code", r.source);
      append(line, "span", " · " + verdict(r.status));
    }
    const removed = append(trail, "li", item.author + tr(" withdrew", " 撤回了"));
    append(removed, "code", item.withdrawn);
    const result = append(card, "section");
    append(result, "small", reviewer + (item.reads ? tr(" checked the archive once", " 查档 1 次") : tr(" used the remaining report", " 直接核对现有记录")));
    if (item.source && item.status) {
      append(result, "strong", verdict(item.status), item.status === "passed" ? "exact" : "failed");
      append(result, "code", item.source);
    } else append(result, "strong", tr("No usable citation", "仍无可用依据"), "caution");
    append(result, "p", item.scenario === "survivor"
      ? tr("The other author’s note-a was never withdrawn.", "另一位成员的 note-a 从未撤回，仍可引用。")
      : item.scenario === "retracted"
      ? tr("Withdrawing note-b cannot bring back note-a. Only the archive record supports this answer.",
        "撤回 note-b 不会让 note-a 重新生效。只有新查到的档案能支持结论。")
      : item.scenario === "withdrawal"
      ? tr("The archive supplied a different source for this check.", "档案提供了另一条符合要求的依据。")
      : tr("The original run recorded one lookup and no usable citation. It did not record what the archive returned.",
        "原始实测只记录了查档 1 次、没有可用依据。档案具体返回了什么，未记录。"));
    append(result, "p", "Pi · ZCode " + item.piMs + " ms  /  " + tr("Local rule ", "本地规则 ") + item.rulesMs + " ms", "timing");
    if (item.localRefusal) {
      const separate = append(card, "aside", "", "ruleAnswer");
      append(separate, "small", tr("SEPARATE LOCAL TEST · NO MODEL", "单独的本机复测 · 未调用模型"));
      append(separate, "p", tr("The archive returned ", "档案返回了 ") + item.localRefusal
        + tr(". The local rule rejected it because it had already been withdrawn.", "。本地规则发现这条记录已撤回，拒绝引用。"));
    }
  }
}

function showDisputes(stories: ReturnType<typeof historyReview>) {
  const parent = get("story");
  parent.hidden = false;
  const tabs = append(parent, "div", "", "choices");
  const heading = append(parent, "h2");
  const content = append(parent, "div", "", "pairs disputes");
  content.setAttribute("aria-live", "polite");
  const scope = append(parent, "p", "", "insight");
  const more = append(parent, "details", "", "withdrawals");
  append(more, "summary", tr("What if someone withdraws a report?", "有人撤回记录后，还能引用哪一条？"));
  append(more, "p", tr("Four separate examples for the selected check. Each starts with its own reports. The times cover the decision before any archive lookup.",
    "以下是当前测试的四组独立示例，各自从第一条记录开始。耗时只计算判断过程，不含查档。"));
  const histories = append(more, "div", "", "pairs");
  histories.setAttribute("aria-live", "polite");
  more.open = showWithdrawn;
  more.ontoggle = () => { if (more.isConnected) showWithdrawn = more.open; };
  const buttons = stories.map(({ snapshot, reviewer }, i) => {
    const topic = snapshot === "109" ? tr("Captions", "字幕") : tr("Restore", "恢复");
    const button = append(tabs, "button", topic + " · " + reviewer);
    button.onclick = () => draw(i);
    return button;
  });
  function draw(i: number) {
    selected = i;
    buttons.forEach((button, n) => button.setAttribute("aria-pressed", String(n === i)));
    const { snapshot, reviewer, cases } = stories[i]!;
    showWithdrawals(histories, stories[i]!);
    heading.textContent = snapshot === "109"
      ? tr("Did Italian captions pass on Quartz 2?", "Quartz 2 的意大利语字幕通过测试了吗？")
      : tr("Did Vale 4 restore the encrypted backup?", "Vale 4 能恢复加密备份吗？");
    content.replaceChildren();
    for (const { correction, records, piMs, rulesMs } of cases) {
      const card = append(content, "article", "", correction ? "corrected" : "openConflict");
      const second = records[1]!;
      append(card, "small", (correction ? tr("SAME AUTHOR", "同一人更正") : tr("TWO AUTHORS", "两人有分歧"))
        + "  /  " + tr("Snapshot ", "快照 ") + snapshot);
      for (const [n, record] of records.entries()) {
        const row = append(card, "div", "", "observation");
        const avatar = append(row, "span");
        if (record.author === "Mira") portrait(avatar, 0);
        else avatar.append((get("face-member") as HTMLTemplateElement).content.cloneNode(true));
        const who = append(row, "div");
        append(who, "b", record.author);
        append(who, "code", record.source);
        append(row, "strong", record.status === "passed" ? tr("Passed", "通过") : tr("Failed", "失败"),
          record.status === "passed" ? "exact" : "caution");
        if (!n) append(card, "p", correction ? tr("↓ Replaces their own report", "↓ 明确更正自己的记录")
          : tr("↓ Reports a separate result", "↓ 另一人提交独立结果"), "relation");
      }
      const review = append(card, "section");
      append(review, "small", reviewer + tr(" reviewed both records", " 核对了两条记录"));
      append(review, "strong", !correction ? tr("Unresolved", "暂时无法下结论") : second.status === "passed"
        ? tr("Confirmed pass", "确认通过") : tr("Confirmed failure", "确认失败"), !correction ? "caution" : second.status === "passed" ? "exact" : "failed");
      append(review, "p", correction
        ? second.author + tr(" corrected note-a. Only note-b is current, so it can be cited.",
          " 已更正 note-a。现在只有 note-b 有效，可以引用。")
        : tr("Both reports still stand. The later one cannot override the other author. Check the source before relying on either.",
          "两条记录都有效。另一人后提交的结果不能覆盖前一条，采信前还需核对原始依据。"));
      append(review, "p", "Pi · ZCode " + piMs + " ms  /  " + tr("Local rule ", "本地规则 ") + rulesMs + " ms", "timing");
    }
  }
  draw(selected);
  scope.textContent = tr("The reports are scripted. One model assessed both roles in separate runs. The local rule agreed in every example. Neither route looked up new evidence in the first two examples.",
    "测试记录由脚本生成。Mira 和 Ren 分别用同一模型判断。模型与本地规则判断一致，上方两组示例都无需查档。");
}

function showAttention(data: ReturnType<typeof attentionReview>, timedStory?: HTMLElement) {
  const parent = timedStory ?? get("story");
  parent.hidden = false;
  const tabs = append(parent, "div", "", "choices");
  const heading = append(parent, "h2");
  const content = append(parent, "div", "", "pairs");
  content.setAttribute("aria-live", "polite");
  const topics = [
    tr("Offline launch", "离线启动"), tr("Full restore", "完整恢复"),
    tr("Keyboard navigation", "键盘操作"), tr("PDF export", "导出 PDF"),
  ];
  const requests = [
    tr("Can I start Atlas 8 offline on ARM?", "Atlas 8 在 ARM 设备上能离线启动吗？"),
    tr("Can I restore a full snapshot in Cedar 5?", "Cedar 5 能恢复完整快照吗？"),
    tr("Can I navigate Flora 3 in French using the keyboard?", "Flora 3 的法语界面能用键盘操作吗？"),
    tr("Can Harbor 7 export a PDF?", "Harbor 7 可以导出 PDF 吗？"),
  ];
  const buttons = topics.map((topic, i) => {
    const button = append(tabs, "button", topic);
    button.onclick = () => draw(i);
    return button;
  });
  const targets: Record<string, string> = { French: "法语", English: "英语", "full snapshot": "完整快照", "partial snapshot": "部分快照" };
  function draw(i: number) {
    selected = i;
    buttons.forEach((button, n) => button.setAttribute("aria-pressed", String(n === i)));
    heading.textContent = requests[i]!;
    content.replaceChildren();
    for (const [index, item] of data.questions.slice(i * 2, i * 2 + 2).entries()) {
      const { required, records, attempts, control } = item;
      const matches = (r: typeof records[number]) => r.snapshot === required.snapshot && r.operation === required.operation
        && r.revision === required.revision && r.target === required.target;
      const covered = records.some(matches);
      const card = append(content, "article");
      const label = index ? tr("CASE B", "示例 B") : tr("CASE A", "示例 A");
      append(card, "small", label + " · " + (covered ? tr("ALREADY TESTED", "已有对应测试") : tr("EXACT TEST MISSING", "缺少这组测试")));
      for (const r of records) {
        const target = chinese ? targets[r.target] ?? r.target : r.target;
        const line = append(card, "p", r.revision + " · " + target + tr(" passed", " 通过"), matches(r) ? "exact" : "");
        append(line, "code", r.source);
      }
      function verdict(status?: "passed" | "failed") {
        return status === "passed"
          ? [tr("Started offline", "离线启动成功"), tr("Full snapshot restored", "完整快照恢复成功"),
            tr("Keyboard navigation worked", "键盘操作成功"), tr("PDF exported", "PDF 导出成功")][i]
          : status === "failed" ? [tr("Offline launch failed", "离线启动失败"), tr("Restore failed", "恢复失败"),
            tr("Keyboard navigation failed", "键盘操作失败"), tr("Export failed", "导出失败")][i]
          : tr("No supported answer", "未给出有依据的答案");
      }
      for (const [n, a] of attempts.entries()) {
        const row = append(card, "section");
        row.dataset.attempt = String(n);
        append(row, "small", n ? tr("RETEST · EXPLICIT CRITERIA", "复测 · 说明判断条件") : tr("FIRST RUN", "初测"));
        append(row, "strong", verdict(a.status), a.status === "passed" ? "exact" : "caution");
        if (a.source) append(row, "code", a.source);
        const action = a.actual === "uncertain" ? tr("Ren gave no clear decision. No lookup ran.", "Ren 没给出明确判断，未查档。")
          : a.actual === "wait" ? tr("Ren waited. The existing result was reused.", "Ren 选择等待，直接引用现有结果。")
          : covered ? tr("Ren requested a lookup. It repeated a covered check.", "Ren 选择查档，已有记录足以回答，多查了 1 次。")
          : tr("Ren requested a lookup. The local archive supplied the missing result.", "Ren 选择查档，本地档案补上了缺失的结果。");
        append(row, "p", action);
      }
      if (!timedStory) {
        const local = append(card, "aside", "", "ruleAnswer");
        append(local, "small", tr("LOCAL RULE · NO MODEL", "本地规则 · 未调用模型"));
        append(local, "strong", verdict(control.status), control.status === "passed" ? "exact" : "caution");
        append(local, "code", control.source);
        const missing = attempts.findIndex(a => !a.source);
        const gap = missing === 1 ? tr("Ren left this unanswered on the retest. ", "Ren 复测时漏答了。")
          : missing === 0 ? tr("Ren left this unanswered on the first run. ", "Ren 初测时漏答了。") : "";
        append(local, "p", gap + (control.reads
          ? tr("Neither record covers the full request. One simulated lookup supplied the answer.",
            "现有记录不完整，查了一次模拟档案才找到答案。")
          : tr("One record covers the full request. No lookup was needed.", "一条记录已满足全部条件，无需再查档。")));
      }
    }
  }
  draw(selected);
  const note = append(parent, "div", "", "insight");
  if (timedStory) return;
  append(note, "p", tr("Across all eight questions, the local rule looked for one matching record before consulting the simulated archive. Ren used ZCode to decide whether to look again.",
    "以下汇总全部 8 个问题。本地规则先找完整匹配的记录，找不到才查模拟档案。Ren 通过 ZCode 判断是否查档。"));
  const perAnswer = (r: typeof data.totals[number]["rules"]) => (Math.round(r.msPerVerified * 100) / 100).toFixed(2)
    + " ms · USD " + (r.usdPerVerified ? r.usdPerVerified.toFixed(8) : "0");
  for (const [i, run] of data.totals.entries()) {
    const group = append(note, "div", "", "runCost");
    append(group, "strong", i ? tr("Retest", "复测") : tr("First run", "初测"));
    append(group, "p", "Ren · " + run.verified + tr("/8 cited answers · ", "/8 份答案有依据 · ") + run.reads
      + tr(" lookups · 8 model calls · estimated total $", " 次查档 · 8 次模型请求 · 总估算 $") + run.usd);
    append(group, "p", tr("Per cited answer", "每份有依据的答案") + " · Ren " + perAnswer(run));
    append(group, "p", tr("Local rule", "本地规则") + " · " + run.rules.verified + "/8 · " + run.rules.reads
      + tr(" lookups · per cited answer ", " 次查档 · 每份有依据的答案 ") + perAnswer(run.rules));
  }
  append(note, "p", tr("Time and Magpie model cost estimates include unanswered attempts. Only these structured examples were tested.",
    "耗时和 Magpie 模型费用估算包含未答复的尝试。结果仅适用于这组结构化示例。"));
}

// Only the built-in exercises have a known one-time approval policy and fixed launch tests.
function checkTrail(parent: HTMLElement, trial: Trial, paused = false) {
  const trail = append(parent, "section", "", "checkTrail");
  append(trail, "small", tr("Automated owner replies · Host runs the checks", "所有者回复由本机自动签署 · 检查由主机执行"));
  for (const scope of ["clean", "workaround"] as const) {
    const first = scope === "clean";
    const withheld = !first && paused;
    const check = withheld ? undefined : trial.checks[scope];
    const slot = withheld ? null : check?.started ? trial.contributors?.[scope]
      : trial.checkClaim?.scope === scope ? trial.checkClaim.member : null;
    const name = slot == null ? null : members[slot]!;
    const card = append(trail, "article");
    card.dataset.checkStage = scope;
    append(card, "strong", first ? tr("First launch offline", "首次断网启动") : tr("Retest after setup", "设置后复测"));
    const volunteer = append(card, "b", name ? name + tr(" volunteered", " 认领")
      : withheld ? tr("Not invited", "尚未邀请")
      : !first && !trial.checks.clean.observed ? tr("Not reached", "尚未到此步")
      : tr("No claim", "无人认领"), "volunteer");
    if (slot != null) portrait(volunteer, slot);
    append(card, "p", check?.started && name
      ? tr(name + "’s owner approved once", name + " 的所有者 · 单次授权")
      : !name ? tr("No request", "未请求授权")
      : trial.phase === "check" ? tr("Awaiting reply", "等待回复")
      : tr("No approval recorded", "未记录批准"), "permission");
    const result = append(card, "p", check?.observed
      ? (first ? tr("Launch failed", "启动失败") : tr("Started offline", "离线启动成功")) + " · " + check.observed
      : check?.started ? tr("Dispatched · result unknown", "已发起 · 结果未确认")
      : tr("Not started", "未启动"), "hostResult");
    result.classList.toggle("success", !!check?.observed && !first);
  }
}

function showInvitations(trials: Trial[]) {
  const parent = get("story");
  parent.hidden = false;
  const tabs = append(parent, "div", "", "inviteTabs");
  const details = append(parent, "div");
  details.setAttribute("aria-live", "polite");
  const labels = [
    tr("First test picked up", "首次检查有人补位"),
    tr("Retest still open", "复测无人认领"),
    tr("Writer picks up retest", "主笔接手复测"),
  ];
  const takeaways = [
    tr("Jules found that first use needed a connection. Mira challenged the draft and confirmed offline use after setup.",
      "Jules 发现首次启动需要联网。Mira 质疑初稿，复测后确认完成设置才能离线使用。"),
    tr("Mira challenged the draft. Nobody volunteered for the retest. A status read preserved the first result.",
      "Mira 质疑了初稿，复测无人认领。同步房间状态后，首次检查结果仍在。"),
    tr("The requester shared run/42 with both agents. Jules took the retest after a fresh approval. The first test ran only once.",
      "请求人向双方分享了 run/42。Jules 认领复测并获得单独批准，首次检查只执行了一次。"),
  ];
  const buttons = labels.map((label, i) => {
    const button = append(tabs, "button");
    append(button, "small", i ? tr("Scripted control", "脚本演练") : tr("Two ZCode clients", "双端 ZCode 实测"));
    append(button, "b", label);
    button.onclick = () => { selected = i; update(); };
    return button;
  });
  function update() {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(selected === i)));
    const trial = trials[selected]!;
    details.replaceChildren();
    const note = append(details, "div", "", "routeResult");
    note.classList.toggle("open", !trial.verifiedDeliveries);
    append(note, "strong", tr("Checks ", "检查 ") + (2 - trial.checks.missing) + "/2");
    append(note, "p", takeaways[selected]!);
    checkTrail(details, trial);
    releaseDecision(details, tr, trial, "saved");
    const live = trial.origin === "automated-gateway";
    const metrics = append(details, "div", "", "insight");
    append(metrics, "p", [live ? tr("Magpie estimate", "Magpie 估算") : tr("Fixture cost", "演练设定费用"),
      amount(trial.inference.usd), duration(trial.elapsedMs), usageLine(usageEvidence(trial))].join(" · "));
    append(metrics, "p", live
      ? tr("OpenClaw and Hermes used GLM-5.3-Flash for volunteering. The invitation concerned first use only.",
        "OpenClaw 和 Hermes 通过 GLM-5.3-Flash 判断是否认领。实测中只有首次检查需要补位。")
      : tr("A separate room with scripted OpenClaw decisions and Jules on rules. No paid requests.",
        "独立的演练房间。OpenClaw 使用脚本回答，Jules 按规则行动，未发起付费请求。"));
  }
  update();
  append(parent, "button", tr("See the live retest after a pause", "看暂停后谁接手了复测 · 双端实测"), "openPause")
    .onclick = () => { openWalkthrough("pause"); window.scrollTo(0, 0); };
}

let comparingInvitations = false;
function showPause(rooms: [Trial, Trial], explicit: [Trial, Trial]) {
  const parent = get("story");
  parent.hidden = false;
  const tabs = append(parent, "div", "", "inviteTabs pauseTabs");
  const details = append(parent, "div");
  details.setAttribute("aria-live", "polite");
  const buttons = [
    [tr("Room A · Before", "房间 A · 邀请前"), tr("First use failed", "首次启动失败")],
    [tr("Room A · After", "房间 A · 邀请后"), tr("Who took the retest?", "谁接手了复测？")],
    [tr("Room B · Open", "房间 B · 未完成"), tr("No first test", "首次检查无人认领")],
  ].map(([label, title], index) => {
    const button = append(tabs, "button");
    append(button, "small", label!);
    append(button, "b", title!);
    button.onclick = () => { selected = index; comparingInvitations = false; update(); };
    return button;
  });
  function update() {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(selected === i)));
    details.replaceChildren();
    if (selected) {
      const compare = append(details, "button", comparingInvitations
        ? tr("← Return to the original room", "← 返回原房间记录")
        : tr("Compare a new room with clearer instructions →", "对照新房间 · 说明由谁执行检查 →"), "compareInvitation");
      compare.setAttribute("aria-expanded", String(comparingInvitations));
      compare.onclick = () => {
        comparingInvitations = !comparingInvitations;
        update();
        details.querySelector("button")!.focus();
      };
      if (comparingInvitations) {
        const i = selected === 2 ? 0 : 1;
        showInvitationPair(details, rooms[i], explicit[i]);
        return;
      }
    }
    pauseEvidence(details, rooms, selected, () => {
      buttons[1]!.click();
      buttons[1]!.focus();
      tabs.scrollIntoView({ block: "nearest" });
    });
  }
  update();
}

function showInvitationPair(parent: HTMLElement, earlier: Trial, next: Trial) {
  const pair = append(parent, "div", "", "invitationPair");
  for (const trial of [earlier, next]) {
    const box = append(pair, "section");
    append(box, "small", trial === earlier ? tr("Original room", "原房间") : tr("New room · Same order", "新房间 · 相同接入顺序"));
    const writer = trial.contributors?.draft === 0 ? "Mira" : "Jules";
    append(box, "strong", tr("Checks ", "检查 ") + (trial.verifiedDeliveries
      ? "2/2 · " + writer + tr(" revised the draft", " 修订文稿")
      : trial.decisions.failed ? tr("1/2 · Decision incomplete", "1/2 · 决策未完成")
      : trial.checks.clean.observed ? tr("1/2 · Retest open", "1/2 · 复测待认领")
      : tr("0/2 · No one took the first check", "0/2 · 首次检查无人认领")));
    append(box, "p", duration(trial.elapsedMs) + " · " + tr("Magpie estimate ", "Magpie 估算 ")
      + amount(trial.inference.usd).replace(" ", "\u00a0"));
  }
  const writer = next.contributors!.draft === 0 ? "Mira" : "Jules";
  const peer = writer === "Mira" ? "Jules" : "Mira";
  const note = append(parent, "div", "", "insight");
  if (next.hostedMember !== undefined) {
    append(note, "p", peer + tr(" made three ZCode requests in each room. Only the new invitation explained that the host runs the test after separate approval.",
      " 在每个房间都发起了 3 次 ZCode 请求。新邀请增加了说明，所有者另行批准后由主机执行检查。"));
    append(note, "p", next.verifiedDeliveries
      ? tr("Jules took the retest in the new room. The earlier objection remains unresolved in the original.",
        "Jules 在新房间认领了复测。原房间的质疑仍未解决。")
      : tr("Jules tested first use in the original room. Mira tested it in the new one. Neither fresh installation worked offline.",
        "原房间由 Jules 执行首测，新房间由 Mira 执行。两次都发现了首次启动的离线问题。"));
    append(parent, "h2", tr("Inside the new room", "新房间里的协作"));
    explain(parent, next);
    append(parent, "p", writer + tr(" used rules. Fixed text and automated signatures. These separate trials cannot establish the effect of wording.",
      " 按规则行动。文稿预设，签署自动完成。两次独立尝试无法证明邀请措辞的影响。"), "insight");
    return;
  }
  append(note, "p", tr("The new room told both agents that offering only requests a check. The host runs it after owner approval. Each agent could wait.",
    "新房间向两位智能体说明，认领只会发起申请，由主机在所有者批准后执行检查。双方都可以等待。"));
  append(note, "p", peer + tr(" challenged the claim. After the invitation, ", " 提出质疑。发出复测邀请后，") + writer
    + tr(" volunteered to retest. These are separate attempts. The wording alone cannot explain the outcome.",
      " 认领复测。两次记录来自不同房间，仅凭这组对照无法判断措辞是否影响了结果。"));
  append(parent, "h2", tr("Inside the new room", "新房间里的协作"));
  releaseDecision(parent, tr, next, "saved");
  append(parent, "p", tr("Five ZCode requests, two after the retest invitation. OpenClaw and Hermes on one Mac. Fixed text and automated signers.",
    "OpenClaw 和 Hermes 在同一台 Mac 上发起 5 次 ZCode 请求，其中 2 次在复测邀请后。文稿预设，签名由程序完成。"), "insight");
}

function pauseEvidence(details: HTMLElement, [open, revision]: [Trial, Trial], index: number, reveal?: () => void) {
  const before = index === 0, other = index === 2;
  const trial = other ? open : revision;
  const summary = append(details, "div", "", "routeResult");
  summary.classList.toggle("open", before || other);
  append(summary, "strong", tr("Checks ", "检查 ") + (other ? 0 : before ? 1 : 2) + "/2");
  append(summary, "p", before
    ? tr("Mira challenged Jules’s draft when first use failed offline. The result survived a lost reply. Neither model has been asked to retest.",
      "首次断网启动失败，Mira 质疑了 Jules 的初稿。回执丢失，结果仍在。发起人选择暂停，双方尚未收到复测邀请。")
    : other ? tr("Both agents were invited to test first use. Neither took it. No browser ran and no draft was submitted.",
      "发起人邀请双方检查首次启动，无人认领。浏览器没有运行，也没有人提交初稿。")
    : tr("Mira challenged the draft after first use failed offline. Both agents were invited. Jules volunteered and received separate approval. Only the new check ran.",
      "首次断网启动失败，Mira 质疑了初稿。发起人邀请双方后，Jules 认领并获得单次批准，只执行了新的检查。"));
  if (reveal) checkTrail(details, trial, before);
  releaseDecision(details, tr, trial, before ? "paused" : "saved");
  if (before) {
    const box = append(details.querySelector(".decision")!, "div", "", "resolution pausePoint");
    append(box, "small", tr("OPEN QUESTION · RUN/42", "仍缺的证据 · RUN/42"));
    append(box, "h2", tr("Will it start offline after setup?", "联网设置一次后，能断网启动吗？"));
    append(box, "p", tr("The first check covered a fresh install. The requester can now ask both agents. Each may decline.",
      "首次检查只测了全新安装。现在可以向双方发出邀请。每位智能体都可以拒绝。"));
    if (reveal) append(box, "button", tr("Replay the invitation and result →", "回放邀请和复测结果 →"), "revealRetest").onclick = reveal;
  }
  const metrics = append(details, "div", "", "insight");
  if (before) append(metrics, "p", tr("3 model requests so far · 0 for the retest. Replay only. No calls or approvals here.",
    "到这里共 3 次模型请求，复测 0 次。页面仅回放，不发起调用或授权。"));
  else {
    append(metrics, "p", [usageLine(usageEvidence(trial)), duration(trial.elapsedMs),
      tr("Magpie estimate ", "Magpie 估算 ") + amount(trial.inference.usd)].join(" · "));
    append(metrics, "p", other
      ? tr("Four decisions incurred an estimated cost even though no check started.", "检查没有启动，4 次模型决策仍产生预估费用。")
      : tr("Three decisions before the invitation and two after. The requester accepted v2 locally.", "邀请前 3 次判断，邀请后 2 次。请求人已在本机验收修订稿。"));
  }
  append(metrics, "p", tr("OpenClaw and Hermes used GLM-5.3-Flash to decide whether to volunteer. Fixed wording and automated signers on one Mac.",
    "同一台 Mac 上，OpenClaw 和 Hermes 使用 GLM-5.3-Flash 判断是否认领。文稿预设，签名和验收由程序完成。"));
}

function claimPanel(details: HTMLElement, trial: Trial) {
  releaseDecision(details, tr, trial, "saved");
  const panel = details.querySelector(".resolution")!;
  const actors = trial.contributors;
  if (actors?.draft != null && actors.challenge != null && trial.checks.clean.observed === "run/42") {
    const proof = panel.querySelector(":scope > p")!;
    proof.className = "claimProof";
    const author = members[actors.draft]!, reviewer = members[actors.challenge]!;
    proof.textContent = tr(reviewer + " challenged " + author + "’s draft. First use failed offline with an empty cache.",
      reviewer + " 质疑了 " + author + " 的初稿。空缓存时，首次断网启动失败。");
    append(proof, "code", "run/42");
  }
  return panel;
}

function expiryReading(story: HTMLElement, [before, after]: [Trial, Trial]) {
  const panel = claimPanel(story, before);
  const state = append(panel, "div", "", "expiryStates");
  panel.prepend(state);
  append(state, "small", tr("SAME ROOM · SCRIPTED REPLAY", "同一房间 · 脚本演练"));
  const who = members[before.checkClaim!.member!]!;
  append(state, "h2", tr(who + " offered to retest", who + " 认领复测"));
  for (const [index, row] of [before, after].entries()) {
    const moment = append(state, "div");
    append(moment, "b", tr("Save ", "记录 ") + (index ? "B" : "A") + " · " + duration(row.elapsedMs));
    append(moment, "p", row.withdrawals
      ? tr("Permission withdrawn · Room stopped", "所有者撤回授权 · 房间停止")
      : tr("Reply expired · Room open", "签名回复过期 · 房间开放"));
    append(moment, "code", row.checks.clean.observed! + tr(" · Retest launches ", " · 复测启动次数 ") + row.checks.workaround.started);
  }
}

function claimRecord(details: HTMLElement, trial: Trial, guided: boolean) {
  const beforeStop = trial.phase === "check";
  const unresolved = trial.checks.workaround.unresolved;
  const member = trial.checkClaim?.member;
  const who = member == null ? "" : members[member]!;
  if (guided) checkTrail(details, trial);
  const panel = claimPanel(details, trial);
  const heading = append(panel, "div", "", "claimStatus");
  panel.prepend(heading);
  append(heading, "small", (beforeStop ? tr("AT CLAIM · REPLAY", "刚认领时 · 回放") : tr("STOPPED · REPLAY", "已停止 · 回放"))
    + "  /  " + (trial.elapsedMs / 1000).toFixed(2) + tr(" s", " 秒"));
  append(heading, "h2", beforeStop ? tr("The room was awaiting a signed reply for " + who, "房间当时在等 " + who + " 所有者的签名回复")
    : unresolved ? tr("Mira started the retest", "Mira 已发起复测")
    : member == null ? tr("Nobody claimed the retest", "无人认领复测")
    : tr(who + " volunteered but never started", who + " 已认领，复测未启动"));
  append(heading, "p", beforeStop
    ? !guided ? tr("This record cannot show whether the owner already signed locally. It grants no permission.",
        "这份记录无法判断所有者是否已在本机签名。回放不能授予权限。")
      : tr("The owner may already have signed locally. Select “After stop” to see what happened.",
        "所有者可能已在本机签名。选择「停止后」查看这次认领的后续。")
    : unresolved ? tr("Look for the original receipt before retrying. A missing result does not mean the app failed.",
      "先找原回执，再决定是否重试。缺少结果不能说明应用启动失败。")
    : member == null ? tr("Keep offline support unconfirmed. The invitation tells us nothing about private choices.",
      "暂时别承诺设置后能离线使用。无人公开认领，无法推断谁拒绝了邀请。")
    : tr("There is no approval to wait for in a stopped room. A new test needs fresh permission.",
      "房间已停止，无需继续等批准。如需重新检查，要另行授权。"));
}

let beforeStop = false;
function showClaims({ before, rooms }: { before: Trial; rooms: Trial[] }) {
  const parent = get("story");
  parent.hidden = false;
  const tabs = append(parent, "div", "", "inviteTabs claimTabs");
  const moments = append(parent, "div", "", "claimMoments");
  const details = append(parent, "div", "", "claimStory");
  details.setAttribute("aria-live", "polite");
  const buttons = rooms.map((room, i) => {
    const button = append(tabs, "button");
    button.dataset.claimRoom = String(i);
    const member = room.checkClaim?.member ?? room.contributors?.workaround;
    const name = member == null ? tr("Invitation", "公开邀请") : member ? "Jules" : "Mira";
    append(button, "small", "0" + (i + 1) + "  /  " + name);
    append(button, "b", room.checks.workaround.started ? tr("Result missing", "已启动，结果未明")
      : member == null ? tr("No volunteer", "无人认领")
      : i === 1 ? tr("Before & after", "对比停止前后") : tr("No launch", "已认领，未启动"));
    button.onclick = () => { selected = i; beforeStop = false; update(); };
    return button;
  });
  append(moments, "span", tr("Same room", "同一房间"));
  const earlier = append(moments, "button", tr("At claim", "刚认领时"));
  const later = append(moments, "button", tr("After stop", "停止后"));
  earlier.onclick = () => { beforeStop = true; update(); };
  later.onclick = () => { beforeStop = false; update(); };
  function update() {
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(selected === i)));
    moments.hidden = selected !== 1;
    earlier.setAttribute("aria-pressed", String(beforeStop));
    later.setAttribute("aria-pressed", String(!beforeStop));
    const trial = beforeStop ? before : rooms[selected]!;
    details.replaceChildren();
    claimRecord(details, trial, true);
  }
  update();
  append(parent, "p", tr("One Mac · Scripted agents · Four rooms, no accepted draft. Only the first check returned in each room.",
    "单机脚本演练 · 4 个房间均未验收。每间房只收到了首次检查的结果。"), "insight");
}

type Walkthrough = "disputes" | "claims" | "writing" | "attention" | "invites" | "pause";
let walkthrough: Walkthrough | undefined;
let selected = 0;
let showWithdrawn = false;
let current: Review | undefined;
let revision = 0;
let state: "empty" | "loading" | "invalid" | "ready" = "empty";
function packetAdvice(issue?: PacketProblem["issue"]) {
  if (!issue) return tr("Check that download, then select the full set again.", "请核对这份原始下载，再重新选择整组文件。");
  if (issue === "summary") return tr("The totals or case coverage do not match the records. Rebuild the set from the original downloads.",
    "合计或场景覆盖与记录不符。请用原始下载文件重新生成汇总。");
  if (issue === "basis") return tr("The records or their order do not match the saved digest. Check the original set.",
    "记录或其顺序与保存的摘要不符。请核对原始汇总。");
  if (issue === "review") return tr("The owner review could not be verified. Ask the maintainer to check it against the original set.",
    "人工评审未通过核对。请维护者对照原始汇总核查评审。");
  return tr("Row " + issue.row + " in the original order failed verification. Check that room download and rebuild the set.",
    "原始顺序中第 " + issue.row + " 行未通过核对。请核对该房间的原始下载文件，再重新生成汇总。");
}

// Retain only a reference to the ordered set, never the rejected rows.
// It can establish consistency with another selection, not authenticity.
type SourceCheck = {
  row: number; size: number; basis: string;
  state: "idle" | "checking" | "invalid" | "different" | "matched";
  source?: { file: boolean; trial: Trial };
};

async function readSelection(files: File[]) {
  if (files.length > 100 || files.some(f => !/\.json$/i.test(f.name))
    || files.reduce((sum, file) => sum + file.size, 0) > 5 * 1024 * 1024) throw new Error();
  return Promise.all(files.map(async file => {
    try { return JSON.parse(await file.text()); }
    catch { return null; }
  }));
}

async function checkSource(check: SourceCheck, files: File[]) {
  const request = ++revision;
  check.state = "checking";
  check.source = undefined;
  paintSource();
  try {
    const records = await readSelection(files);
    if (request !== revision) return;
    const result = await inspectRecords(records);
    if (request !== revision) return;
    // The main review may combine an original and its reviewed copy.
    // A source lookup accepts only one packet or an ordered batch of rooms.
    const original = result.batch ?? (files.length === 1 ? result.assessment?.packet : undefined);
    if (!original) check.state = "invalid";
    else if (original.basis !== check.basis || original.trials.length !== check.size) check.state = "different";
    else {
      check.state = "matched";
      check.source = { file: !!result.batch, trial: original.trials[check.row - 1]! };
    }
  } catch {
    if (request !== revision) return;
    check.state = "invalid";
  }
  paintSource();
}

function paintSource() {
  const panel = get("sourceCheck");
  const restoreFocus = panel.contains(document.activeElement);
  panel.replaceChildren();
  const check = state === "invalid" && typeof fileIssue === "object" ? fileIssue.lookup : undefined;
  panel.hidden = !check;
  if (!check) {
    delete panel.dataset.state;
    return;
  }
  panel.dataset.state = check.state;
  const head = append(panel, "div", "", "batchHead");
  append(head, "h2", tr("Find the original room", "查找对应的原始房间"));
  const picker = input.cloneNode(false) as HTMLInputElement;
  picker.id = "originals";
  panel.append(picker);
  const button = append(head, "button", tr("Check originals", "核对原始记录"));
  button.setAttribute("aria-disabled", String(check.state === "checking"));
  button.onclick = () => { if (check.state !== "checking") picker.click(); };
  if (restoreFocus) button.focus({ preventScroll: true });
  picker.onchange = () => {
    const files = Array.from(picker.files ?? []);
    picker.value = "";
    if (picker.isConnected && files.length) void checkSource(check, files);
  };
  append(panel, "p", tr("Select one intact set or all original room files in the order used to build it.",
    "请选择一份完整的原始汇总，或按生成汇总时的顺序选择全部房间记录。"));
  const notice = append(panel, "p", "", "sourceStatus");
  notice.setAttribute("role", "status");
  if (check.state === "checking") notice.textContent = tr("Checking the original records…", "正在核对原始记录…");
  if (check.state === "invalid") notice.textContent = tr("Could not verify these originals. Check the files and try again.",
    "原始记录未通过核对。请检查所选文件后重试。");
  if (check.state === "different") notice.textContent = tr("The records or their order differ. Try the original saved set.",
    "记录内容或顺序不符，无法确定对应的房间。请尝试选择原始汇总。");
  if (check.source) {
    const position = check.source.file ? tr("File " + check.row, "第 " + check.row + " 份文件")
      : tr("Row " + check.row, "第 " + check.row + " 行");
    notice.textContent = position + tr(" · All records match the saved digest in this order.", " · 全部记录按此顺序核对一致。");
    append(panel, "p", tr("This record comes from your new selection. Confirm its source with both owners. The rejected set stays closed.",
      "下方记录来自本次选择。请与双方确认来源。未通过的汇总仍保持关闭。"));
    const trial = check.source.trial;
    const origin = trial.origin === "scripted" ? tr("Scripted exercise", "脚本演练")
      : trial.origin === "automated-gateway" ? tr("Automated gateway", "自动网关测试") : tr("Local report", "本机记录");
    append(panel, "small", origin + " · " + duration(trial.elapsedMs));
    showRecord(append(panel, "div", "", "sourceRoom"), trial);
  }
}

type FileIssue = { position: number; total: number; problem?: PacketProblem["issue"]; lookup?: SourceCheck } | "mixed";
let fileIssue: FileIssue | undefined;

// Only diagnose a rejected selection. The first failure in browser order
// may differ from the first read to finish. Never keep a filename or parser error.
async function locateIssue(values: unknown[], request: number): Promise<FileIssue | undefined> {
  let rooms = 0;
  for (const [index, value] of values.entries()) {
    if (request !== revision) return;
    try {
      const single = await inspectRecords([value]);
      if (single.batch) rooms++;
    } catch (error) {
      const problem = error instanceof PacketProblem ? error.issue : undefined;
      const issue: FileIssue = { position: index + 1, total: values.length, problem };
      if (values.length === 1 && typeof problem === "object") {
        const { basis, trials } = value as { basis: unknown; trials: unknown[] };
        if (typeof basis === "string" && /^[a-f0-9]{64}$/.test(basis)) {
          issue.lookup = { basis, row: problem.row, size: trials.length, state: "idle" };
        }
      }
      return issue;
    }
  }
  if (rooms && rooms < values.length) return "mixed";
}
function paint() {
  document.documentElement.lang = chinese ? "zh-CN" : "en";
  get("language").textContent = chinese ? "EN" : "中文";
  get("offline").textContent = tr("Local only", "仅本机");
  const single = current?.kind === "rooms" && current.count === 1;
  const writing = walkthrough === "writing";
  const disputes = walkthrough === "disputes";
  const attention = walkthrough === "attention";
  const claims = walkthrough === "claims";
  const invites = walkthrough === "invites";
  const pause = walkthrough === "pause";
  const routes = current?.kind === "routes";
  const overlap = current?.kind === "overlap";
  const recorded = !!walkthrough || current?.kind === "zcode" || routes || overlap || single;
  document.body.classList.toggle("recorded", recorded);
  document.querySelector(".art")!.classList.toggle("solo", attention);
  document.querySelector(".art")!.classList.toggle("reviewPair", disputes);
  get("eyebrow").textContent = disputes ? tr("MIRA + REN · ZCODE · SYNTHETIC RECORDS", "MIRA + REN · ZCODE 实测 · 模拟记录") : claims ? tr("MIRA + JULES · SCRIPTED REPLAY", "MIRA + JULES · 脚本演练回放") : invites ? tr("PUBLIC INVITATIONS · FIXED EXERCISE", "公开邀请补位 · 固定文稿演练") : single ? tr("SAVED ROOM · READ ONLY", "已保存的协作 · 只读回放") : attention ? tr("REN · ZCODE DECISIONS · SYNTHETIC TASKS", "REN · ZCODE 实测判断 · 模拟任务") : writing ? tr("ZCODE · ORIGINAL REPLIES · SAMPLE TASK · UNPUBLISHED", "ZCODE 实测 · 智能体原文 · 示例任务 · 未发布") : recorded
    ? tr("ZCODE · RECORDED EXERCISE · AUTOMATED REVIEW", "ZCODE 实测回放 · 示例任务 · 自动验收") : "EGEN / MIRA + JULES";
  const tools = document.querySelector(".actions")!;
  get("groups").before(get("source").parentElement!, get("operatorReview"));
  if (overlap) get("groups").after(tools, get("privacy"));
  else if (recorded) get("story").after(tools, get("privacy"));
  else get("guide").after(tools, get("privacy"));
  get("story").hidden = true;
  get("story").replaceChildren();
  const demo = field && initialView.endsWith("-expiry") && state === "empty";
  const title = demo ? tr("Why didn’t Mira retest?", "Mira 为什么没能复测？") : disputes ? tr("Can we trust the second report?", "第二条记录能直接采信吗？") : claims ? tr("Where did the retest stop?", "复测停在哪一步？") : field && !current ? tr("Review Mira and Jules’s work", "核对 Mira 和 Jules 的协作") : pause ? tr("Who decides whether to retest?", "谁决定是否复测？") : overlap ? tr("Seven deliveries or eleven?", "7 次交付，还是 11 次？") : guided && invites ? tr("Can you start offline the first time?", "首次启动就能离线用吗？") : invites ? tr("Who picked up the check?", "谁接手了检查？") : routes ? routeTitle() : attention ? tr("When should Ren check again?", "Ren 什么时候该再查一次？") : single ? tr("How far did the agents get?", "这次协作进行到了哪一步？") : recorded ? tr("Does the app work offline?", "这款应用真的能离线使用吗？") : tr("Check saved outcomes", "核对协作记录");
  document.title = title + " · Egen Swarm";
  document.querySelector("h1")!.textContent = title;
  get("guide").textContent = demo
    ? tr("Jules said the app worked offline. Mira checked, challenged the claim and offered to test again. See what happened to her request.",
      "Jules 说应用可以离线使用。Mira 实测失败，质疑了初稿，还主动认领了复测。看看这次请求后来发生了什么。")
    : field && !current
    ? tr("Choose one saved JSON outcome per room, including stops. To check a reviewed copy, select both the original set and the copy.",
      "每个房间选一份已保存的 JSON 记录，保留中止的尝试。核对评审副本时，同时选择原始汇总和副本。")
    : claims
    ? tr("The app failed on its first offline launch. Compare four attempts to find out if setting it up online first would help.",
      "第一次断网启动失败了。先联网设置一次，再断网能用吗？看看四次协作中，谁接手了复测，结果有没有回来。")
    : pause
    ? tr("The requester chooses when to ask. Each agent decides whether to volunteer. Its owner approves the browser check separately.",
      "发起人决定何时询问，智能体自愿认领。启动浏览器前，负责复测的智能体还要获得所有者的单次授权。")
    : overlap
    ? tr("Mira and Jules delivered seven revisions. The first four also appear in packet 1. Select a marked case to see who checked it.",
      "Mira 和 Jules 完成了 7 次交付。最早 4 次也收录在第 1 份汇总中。点开重合记录，查看谁做了检查。")
    : guided && invites
    ? tr("Jules wrote the claim. Mira questioned it. Two model clients chose whether to volunteer in the first room. The other two rooms were scripted. Each check needed approval. One Mac automated signing and acceptance.",
      "Jules 起草，Mira 质疑。第一间房由两端模型判断是否认领，另两间按脚本演练。每次检查单独授权，签署和验收由一台 Mac 自动完成。")
    : invites
    ? tr("Jules wrote and Mira challenged in three separate rooms. Each check required its own approval. Signing and review were automated.",
      "三个房间都由 Jules 主笔、Mira 质疑。看谁接下了检查。邀请后仍需单独批准，签名与验收由程序完成。")
    : routes
    ? tr("Choose a writer and a scenario. Compare model requests, Magpie estimates and elapsed room time.",
      "选主笔和场景，切换接入方。对比请求数、Magpie 预估费用和房间耗时。")
    : disputes
    ? tr("Both examples show the same test results in the same order. Check who wrote the second report and whether they corrected the first.",
      "两组测试结果和顺序完全相同。看看第二条是谁写的，有没有明确更正第一条。")
    : attention
    ? tr("Two independent examples ask the same question. On the second run, Ren had to match all conditions in one record.",
      "同一个问题，两组独立的模拟记录。复测时要求 Ren 确认同一条记录满足全部条件。")
    : single
    ? tr("Can new users launch the app offline? Follow the contributions recorded when the room was saved.",
      "新用户能直接离线启动应用吗？这里显示保存时的分工和结果。")
    : writing
    ? tr("Write a release note for a new user. What must they do before going offline?",
      "请给新用户写一句发布说明，讲清楚断网前要做什么。")
    : recorded
    ? tr("Write one sentence for new users. See how Mira and Jules tested the claim before local review.",
      "给新用户写一句发布说明。看看 Mira 和 Jules 如何验证这句话。")
    : current?.copyStatus
    ? tr("Check that the review belongs to these rooms before using it with both owners.",
      "先确认评审对应的是这批房间，再与两位所有者核对原始记录。")
    : current?.kind === "interruptions"
    ? tr("See what happened when Mira and Jules lost a result, withdrew a decision or challenged an accepted draft.",
      "跟随 Mira 和 Jules，看看检查结果丢失、决策取消或验收后仍有异议时，协作记录会留下什么。")
    : tr("See which cases Mira and Jules covered in each order. Select a cell to inspect the recorded checks.",
      "对照 Mira 和 Jules 的加入顺序，查找缺少的场景。点击表格中的记录，查看检查结果。");
  get("choose").textContent = tr("Open JSON files", "选择 JSON 记录");
  get("writing").textContent = tr("Read the agents’ drafts", "看智能体原稿");
  get("writing").hidden = writing;
  get("attention").textContent = tr("When should Ren check again?", "看 Ren 何时需要查档");
  get("attention").hidden = attention;
  get("disputes").textContent = tr("Correction or disagreement?", "看更正和分歧的区别");
  get("disputes").hidden = disputes;
  get("reader").textContent = tr("30-second review", "30 秒看懂协作");
  get("zcode").textContent = tr("ZCode volunteering · fixed script", "ZCode 认领实测 · 固定文稿");
  get("zcode").hidden = current?.kind === "zcode";
  get("routes").textContent = tr("Compare one model client", "对比单侧接入");
  get("routes").hidden = routes;
  get("invites").textContent = tr("Who picked up the check?", "看谁接手了检查");
  get("invites").hidden = invites;
  get("claims").textContent = tr("Where did the retest stop?", "复测停在哪一步？");
  get("claims").hidden = claims;
  if (guided) {
    const label = tr("Separate recordings", "独立回放");
    get("collaboration").querySelector("small")!.textContent = label;
    get("collaboration").setAttribute("aria-label", label);
    get("invites").hidden = get("claims").hidden = get("writing").hidden = false;
    get("claims").textContent = tr("Stopped checks", "复测中断");
    get("claims").setAttribute("aria-pressed", String(claims));
    get("invites").textContent = tr("Who volunteered?", "谁认领了检查");
    get("writing").textContent = tr("What they wrote", "看智能体原文");
    get("invites").setAttribute("aria-pressed", String(invites));
    get("writing").setAttribute("aria-pressed", String(writing));
  }
  get("example").textContent = tr("Compare ten cases", "对照十个场景");
  get("example").hidden = current?.kind === "example";
  get("interruptions").textContent = tr("Explore interruptions", "查看中断示例");
  get("interruptions").hidden = current?.kind === "interruptions";
  get("clear").textContent = tr("Clear", "清空");
  get("clear").hidden = state === "empty";
  get("privacy").textContent = tr("Read in this tab only. No upload, model call or room action.", "记录只在本标签页读取，不上传、不调用模型、不操作房间。");
  document.querySelector("#help summary")!.textContent = tr("Which files can I open?", "可以选择哪些文件？");
  const help = document.querySelectorAll("#help p");
  help[0]!.textContent = tr("Select redacted Save outcome downloads together as one set, or select saved sets from this page or review:owners. Select an original set with its reviewed copy to check both. Keep room files separate. Use JSON files only, up to 100 files and 5 MiB total.",
    "将「保存协作记录」下载的脱敏文件作为一组选择，或选择本页或 review:owners 生成的汇总文件。核对副本时请同时选取原始汇总。房间记录与汇总分开核对。仅支持 JSON，最多 100 份，合计不超过 5 MiB。");
  help[1]!.textContent = tr("Never select private messages, keys, codes or billing exports. Counts cannot establish separate operators, actual charges or equal quality. Expiry, withdrawal and denial can leave expected gaps in browser checks.",
    "请勿选择私人消息、密钥、签署码或账单。记录数量无法证明独立操作、实际扣费或质量一致。超时、撤回和拒绝可能按预期留下未完成的检查。");
  const message = get("message");
  if (state === "invalid" && fileIssue === "mixed") {
    message.textContent = tr("Could not verify this selection. Open room files and review sets separately. No results retained.",
      "所选文件未通过核对。请将房间记录和汇总文件分开导入。已清空旧结果。");
  } else if (state === "invalid" && typeof fileIssue === "object") {
    const { position, total, problem } = fileIssue;
    const prefix = total === 1 && problem ? tr("Could not verify this set. ", "这份汇总未通过核对。")
      : tr("Could not verify file " + position + " of " + total + " in selection order. ",
        "按选择顺序，第 " + position + " 份文件未通过核对（共 " + total + " 份）。");
    message.textContent = prefix + packetAdvice(problem) + tr(" No results retained.", "已清空旧结果。");
  } else message.textContent = state === "invalid" ? tr(
    "Could not verify these records. Check the file types, size, totals and original review. No results retained.",
    "记录未通过核对。请检查文件类型、大小、汇总和原始评审。旧结果已清空。")
    : state === "loading" ? tr("Checking files…", "正在核对文件…") : "";
  paintSource();
  showExpiryExample();
  get("results").hidden = !current && !walkthrough;
  get("source").parentElement!.hidden = !!walkthrough;
  get("groups").replaceChildren();
  get("operatorReview").replaceChildren();
  get("operatorReview").hidden = true;
  get("batch").replaceChildren();
  get("batch").hidden = true;
  delete get("headline").dataset.copy;
  get("headline").textContent = get("next").textContent = get("source").textContent = "";
  if (disputes) return showDisputes(JSON.parse(get("fixtures").textContent!).disagreements);
  if (claims) return showClaims(JSON.parse(get("fixtures").textContent!).claims);
  if (pause) {
    const records = JSON.parse(get("fixtures").textContent!);
    return showPause(records.paused, records.explicitRetests);
  }
  if (invites) return showInvitations(JSON.parse(get("fixtures").textContent!).invites);
  if (attention) return showAttention(JSON.parse(get("fixtures").textContent!).attention);
  if (writing) return showWriting(JSON.parse(get("fixtures").textContent!).writing);
  if (!current) return;
  const data = current;
  const sample = data.kind === "example" || data.kind === "interruptions";
  get("source").parentElement!.dataset.example = String(sample);
  get("source").textContent = recorded ? tr("ZCODE / RECORDED ON ONE MAC", "ZCODE · 单机实测记录")
    : sample ? tr("EXAMPLE / SCRIPTED ON ONE MAC", "示例 · 单机脚本演练")
    : data.assessment ? tr("ONE REVIEW PACKET", "一份汇总记录")
    : data.count + (data.kind === "rooms" ? tr(" ROOM FILES / ONE SET", " 份房间记录 · 合并为一组") : tr(" REVIEW PACKETS", " 份汇总记录"));
  const count = data.sharedOnce.length;
  const repeatedGroup = data.groups.some(g => g.sameTrialsAsPacket);
  const overlaps = data.groups.reduce((n, g) => n + (g.matchingTrials?.length ?? 0), 0);
  const unknownRoute = data.groups.some(g => g.hostedMember === null);
  get("headline").textContent = data.repeatedPackets.length ? tr("Repeated sets found", "发现等同的记录组")
    : repeatedGroup ? tr("Repeated group found", "发现配置组重复")
    : unknownRoute ? tr("Hosted client unknown", "主机客户端归属未知")
    : count + (data.groups.length === 1 ? tr("/10 cases recorded once", "/10 个场景有唯一记录")
      : tr("/10 cases recorded once in every group", "/10 个场景在每组各有一份记录"));
  if (overlaps) get("headline").append(tr(" · " + overlaps + " matching observations", " · " + overlaps + " 条记录重合"));
  const extra = data.groups.reduce((n, g) => n + g.coverage.unclassified, 0);
  if (extra) get("headline").append(tr(" · " + extra + " outside the comparison", " · 另有 " + extra + " 次未纳入对照"));
  const actions: string[] = [];
  if (unknownRoute) actions.push(tr("Check the original client settings before attributing costs.", "请先核对原始客户端配置，再判断费用归属。"));
  if (overlaps) actions.push(tr("Open the marked cases before adding deliveries or costs.", "合计交付和费用前请展开标记的场景。"));
  if (repeatedGroup) actions.push(tr("Check repeated exports before counting runs.", "先核对重复导出，避免重复计数。"));
  if (!data.assessment?.reviewed && data.groups.some(g => g.disputed)) actions.push(tr("Check disputed receipts with both owners.", "请双方核对有争议的回执。"));
  if (extra) actions.push(tr("Review the attempts outside the comparison in each group.", "请逐组核对未纳入对照的尝试。"));
  if (count < 10 && !data.assessment?.packet.complete) actions.push(tr("Check missing or ambiguous records by enrollment order before repeating a case.", "按加入顺序核对缺失或无法归类的记录，再考虑是否需要补测。"));
  if (!data.pricesComplete) actions.push(tr("Ask each owner to check missing charges locally.", "请各所有者在本机核对缺失的费用。"));
  if (data.groups.some(g => g.origin !== "local")) actions.push(tr("Automated runs cannot verify independent operators.", "自动演练无法证明两位所有者独立操作。"));
  if (data.groups.some(g => g.missingChecks)) actions.push(tr("Expiry, withdrawal and denial leave checks unfinished by design.", "超时、撤回和拒绝会按预期留下未完成的检查。"));
  if (!unknownRoute && data.distinctConfigurations < 2) actions.push(tr("Only one configuration is present.", "仅有一种配置。"));
  if (data.kind === "packets" && data.count > 1 && data.recordedReviews.length < data.count) {
    actions.push(tr("Open one packet alone to review it with both owners.", "请单独打开一份汇总与双方复核。"));
  }
  if (data.recordedReviews.length < (data.kind === "rooms" ? 1 : data.count)) actions.push(tr("Operator review is missing.", "尚缺人工评审。"));
  actions.push(tr("Verify actual charges and quality separately.", "实际扣费与质量需另行核实。"));
  get("next").textContent = actions.join(chinese ? "" : " ");
  if (single) {
    get("source").textContent = tr("ROOM FILE · SNAPSHOT", "房间记录 · 保存时的状态");
    get("headline").textContent = tr("Read only · Nothing runs again", "仅回放 · 不会重复执行");
    get("next").textContent = tr("Verify this unsigned record with the owners. Check the original room for later decisions.",
      "这份记录未签名，请与所有者核对。后续决定以原房间为准。");
    get("groups").after(get("source").parentElement!, tools, get("privacy"));
  } else if (overlap) {
    get("headline").textContent = tr("24 rows · 4 matches · 20 rooms", "24 条 · 重合 4 条 · 20 个房间");
    get("next").textContent = tr(
      "Packets 2 and 3 include all four deliveries in packet 1. Counting them once gives a Magpie estimate of USD 0.005266 for 34 requests. One retest is still open. Signing and acceptance were automated.",
      "第 2、3 份汇总已含全部交付。34 次模型请求，Magpie 估算 0.005266 美元。签名和验收由程序完成。一次复测仍无人认领。");
  } else if (routes) {
    showRouteExample(data.rows.flat(), JSON.parse(get("fixtures").textContent!).explainedCheckers);
    get("headline").textContent = tr("20 rooms · 7 accepted · 12 planned stops · 1 open retest", "20 个房间 · 7 次验收 · 12 次按计划停止 · 1 次复测待认领");
    get("next").textContent = tr(
      "One Mac automated signing and acceptance. Chrome ran the checks. The unclaimed retest still counts toward cost. Each combination ran once. Independent owners and actual charges remain unverified.",
      "签名与验收由同一台 Mac 自动完成，检查由 Chrome 执行。无人认领复测的那轮也计入费用。每种组合只运行一次，独立所有者和实际扣费仍待核实。");
  } else if (recorded) {
    showStory(data.rows[0]!);
    get("headline").textContent = tr("10 attempts · 2 accepted · 6 deliberate stops · 2 without a volunteer",
      "10 次尝试中，2 次验收，6 次按计划停止，2 次无人接手");
    get("next").textContent = tr(
      "Mira uses OpenClaw and Jules uses Hermes. GLM-5.3-Flash chose whether to volunteer. The wording and challenge follow a fixed exercise. Chrome ran the checks. Signing and local acceptance were automated on one Mac. Independent owners remain unverified.",
      "Mira 接入 OpenClaw，Jules 接入 Hermes。GLM-5.3-Flash 决定是否认领任务，文案和质疑按预设流程生成。Chrome 实际执行了检查。签名与本地验收由程序自动完成，尚未验证两位独立所有者。");
  } else if (data.kind === "interruptions") {
    get("headline").textContent = tr("Six attempts outside the comparison", "六次未纳入对照的尝试");
    get("next").textContent = tr(
      "In each order, one decision was cancelled, one check lost its result and one draft passed after an extra status read. Both accepted drafts have an open dispute.",
      "两种加入顺序下，都出现过决策取消、检查结果丢失，以及额外读取状态后通过验收。两份已验收文稿仍有异议。");
  }
  if (data.copyStatus) {
    const matched = data.copyStatus.kind === "matched";
    get("source").textContent = tr("ORIGINAL + REVIEWED COPY", "原始汇总与评审副本");
    get("headline").dataset.copy = data.copyStatus.kind;
    get("headline").textContent = matched ? tr("The reviewed copy matches the original", "评审副本与原始汇总一致")
      : data.copyStatus.kind === "timestamp" ? tr("Same records, different timestamps", "记录相同，汇总时间不同")
      : tr("The records or their order differ", "记录内容或顺序不同");
    get("next").textContent = matched ? tr(
      "Only the review was added. The set appears once. Confirm independent operation and dispute resolution with both owners.",
      "副本仅新增了评审。汇总只展示一次。请与双方核实是否独立操作、异议是否已解决。")
      : tr("Keep the review separate. Check the original with both owners before relying on this copy or adding costs.",
        "这份评审不能用于所选原件。请与双方核对原始汇总，暂勿合计费用。");
    if (data.copyStatus.kind === "timestamp") {
      append(get("next"), "span", tr("Original · ", "原始汇总 · ") + data.copyStatus.original, "copyDetail");
      append(get("next"), "span", tr("Reviewed copy · ", "评审副本 · ") + data.copyStatus.copy, "copyDetail");
    } else if (data.copyStatus.kind === "records") {
      showDifferences(data, data.copyStatus);
    }
  }
  if (data.batch) showBatch(data.batch, data, single);
  if (data.assessment) showAssessment(data.assessment, data);
  const order = overlap ? [2, 3, 0, 1] : data.groups.map((_, i) => i);
  for (const i of order) showGroup(get("groups"), data.groups[i]!, data.rows[i]!, data);
}

async function openRecords(source: File[] | Example | "snapshot", startRecovery = false) {
  const request = ++revision;
  walkthrough = undefined;
  current = undefined;
  state = "loading";
  fileIssue = undefined;
  paint();
  let records: unknown[] | undefined;
  try {
    if (Array.isArray(source)) {
      records = await readSelection(source);
      if (revision !== request) return;
    } else {
      const fixtures = JSON.parse(get("fixtures").textContent!);
      records = source === "overlap" ? [fixtures.direct, ...fixtures.routes] : fixtures[source];
    }
    if (!records) throw new Error();
    const result = await inspectRecords(records, typeof source === "string" && source !== "snapshot" ? source : undefined);
    if (revision !== request) return;
    if (source === "overlap") {
      // Only this recorded exercise has known provenance across the three exports.
      const recent = result.groups.slice(2);
      if (result.groups.length !== 4 || !matchesRouteExample({ ...result, groups: recent, rows: result.rows.slice(2) })
        || result.rows.slice(0, 2).flat().length !== 4
        || !recent.every(g => g.matchingTrials?.length === 2 && g.matchingTrials.every(m => m.earlierPacket === 1))
        || !result.rows.slice(0, 2).flat().every(r => caseId(r)?.endsWith("/accepted"))
        || recent.reduce((n, g) => n + g.verified, 0) !== 7
        || recent.reduce((n, g) => n + g.usd!, 0).toFixed(6) !== "0.005266") throw new Error("Unexpected comparison");
    }
    if (source === "routes") {
      if (!matchesRouteExample(result)) throw new Error("Incomplete route comparison");
      routeWriter = 0;
      comparingChecker = false;
      routeClient = startRecovery ? 1 : 0;
      routeCase = startRecovery ? "recovered" : "accepted";
    }
    current = result;
    state = "ready";
  } catch {
    if (revision !== request) return;
    const issue = Array.isArray(source) && records ? await locateIssue(records, request) : undefined;
    if (revision !== request) return;
    fileIssue = issue;
    state = "invalid";
  }
  paint();
  if (source === "overlap") window.scrollTo(0, 0);
}
function readerExample(index: number, sample: number) {
  const records = JSON.parse(get("fixtures").textContent!);
  const story = document.createElement("section");
  story.id = "story";
  if (sample) {
    story.className = "sample";
    if (sample === 9 || sample === 10) expiryReading(story, sample === 9 ? records.expiry : records.otherExpiry);
    else if (sample <= 3) pauseEvidence(story, records.paused, sample - 1);
    else {
      const { rooms, before } = records.claims;
      const trial = [rooms[0], before, rooms[1], rooms[2], rooms[3]][sample - 4];
      claimRecord(story, trial, false);
      append(story, "p", tr("One Mac · Scripted exercise · Read only", "单机脚本演练 · 只读回放"), "insight");
    }
  } else if (index < 3) {
    selected = index;
    showWriting(records.writing, story);
    story.querySelectorAll(".recordings,.stops").forEach(el => el.remove());
  } else if (index < 7) {
    const room = index === 6 ? records.zcode[0].trials[1] : records.rooms[index - 3];
    const trial = summarizeOutcomes([room]).trials[0]!;
    explain(story, trial);
    append(story, "p", (index === 6
      ? tr("ZCode chose whether to volunteer. Fixed text and automated local acceptance.", "ZCode 决定是否认领。文稿预设，本机自动验收。")
      : tr("Scripted decisions. Chrome tested a demo app.", "脚本决策。Chrome 实测示例应用。"))
      + " · " + duration(trial.elapsedMs) + " · " + usageLine(usageEvidence(trial)) + " · " + amount(trial.inference.usd), "insight");
  } else {
    selected = index === 7 ? 0 : 2;
    showAttention(records.attention, story);
    story.querySelector(".choices")!.remove();
    story.querySelector(".insight")!.textContent = tr("Ren chose whether to look up a record. The replay used a synthetic archive. A and B are independent.",
      "Ren 决定是否查档，回放使用模拟档案。A 和 B 是两个独立案例。");
  }
  return story;
}
function beginReader(sample = 0) {
  fileIssue = undefined;
  window.removeEventListener("pagehide", clearReview);
  revision++;
  current = undefined;
  readerSession(chinese, index => readerExample(index, sample), () => {
    chinese = !chinese;
    beginReader(sample);
  }, sample);
}
get("reader").onclick = () => {
  history.replaceState(null, "", chinese ? "#zh-reader" : "#en-reader");
  beginReader();
};
get("language").onclick = () => { chinese = !chinese; paint(); };
get("choose").onclick = () => input.click();
function openWalkthrough(kind: Walkthrough) {
  fileIssue = undefined;
  revision++;
  current = undefined;
  walkthrough = kind;
  showWithdrawn = false;
  comparingInvitations = false;
  selected = 0;
  beforeStop = false;
  state = "ready";
  paint();
}
get("writing").onclick = () => {
  if (walkthrough !== "writing") openWalkthrough("writing");
  if (guided) window.scrollTo(0, 0);
};
get("claims").onclick = () => {
  if (walkthrough !== "claims") openWalkthrough("claims");
  window.scrollTo(0, 0);
};
get("invites").onclick = () => {
  if (walkthrough !== "invites") openWalkthrough("invites");
  if (guided) window.scrollTo(0, 0);
};
get("disputes").onclick = () => { openWalkthrough("disputes"); window.scrollTo(0, 0); };
get("attention").onclick = () => openWalkthrough("attention");
get("zcode").onclick = () => void openRecords("zcode");
get("routes").onclick = () => void openRecords("routes");
get("example").onclick = () => void openRecords("example");
get("interruptions").onclick = () => void openRecords("interruptions");
function clearReview() {
  fileIssue = undefined;
  walkthrough = undefined;
  revision++;
  input.value = "";
  current = undefined;
  state = "empty";
  paint();
}
get("clear").onclick = clearReview;
window.addEventListener("pagehide", clearReview);
input.onchange = () => {
  const files = Array.from(input.files ?? []);
  input.value = "";
  if (files.length) void openRecords(files);
};
if (snapshot) {
  document.querySelector<HTMLElement>(".actions")!.hidden = true;
  input.disabled = true;
  get("help").hidden = get("privacy").hidden = true;
  void openRecords("snapshot");
} else if (field) clearReview();
else if (/^#(zh|en)-reader$/.test(initialView)) beginReader();
else if (timedSample) beginReader(Number(timedSample[2]));
else if (/^#(zh|en)-interruptions$/.test(initialView)) void openRecords("interruptions");
else if (/^#(zh|en)-(routes|recovery)$/.test(initialView)) void openRecords("routes", initialView.endsWith("-recovery"));
else if (/^#(zh|en)-overlap$/.test(initialView)) void openRecords("overlap");
else if (/^#(zh|en)-pause$/.test(initialView)) openWalkthrough("pause");
else if (/^#(zh|en)-disputes$/.test(initialView)) openWalkthrough("disputes");
else if (/^#(zh|en)-claims$/.test(initialView)) openWalkthrough("claims");
else if (/^#(zh|en)-invites$/.test(initialView)) openWalkthrough("invites");
else if (/^#(zh|en)-zcode$/.test(initialView)) void openRecords("zcode");
else openWalkthrough(/^#(zh|en)-attention$/.test(initialView) ? "attention" : "writing");
