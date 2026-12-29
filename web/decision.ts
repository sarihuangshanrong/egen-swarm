import type { releaseHistory } from "../scripts/owner-report.ts";

// Only confirmed public observations survive as evidence. A withdrawal
// does not tell us whether a pending operation reached the browser.
export function withdrawalSummary(record: Pick<ReturnType<typeof releaseHistory>, "checks" | "contributors">,
  tr: (en: string, zh: string) => string) {
  const { clean, workaround } = record.checks;
  const slot = record.contributors?.clean;
  const checker = slot == null ? undefined : ["Mira", "Jules"][slot];
  const first = checker
    ? tr(checker + " confirmed that first launch failed offline (run/42).", checker + " 已确认首次离线启动失败，见 run/42。")
    : tr("First launch failed offline (run/42).", "首次离线启动失败，见 run/42。");
  const evidence = workaround.observed
    ? tr("Both results stand (run/42 and run/43). The draft was never accepted.", "两次检查结果仍有效（run/42、run/43），草稿未验收。")
    : clean.unresolved ? tr("First launch started. Its result is unknown.", "首次启动检查已开始，结果未确认。")
    : !clean.observed ? tr("No browser check started.", "浏览器检查尚未启动。")
    : first + (workaround.unresolved ? tr(" The retest started without a confirmed result.", "复测已开始，结果未确认。")
      : tr(" The retest never started.", "复测没有启动。"));
  return evidence + (clean.unresolved || workaround.unresolved
    ? tr(" Find the original receipt before repeating a check.", "再次检查前，请先核对原回执。") : "")
    + tr(" To continue, open a new room and get fresh consent from both owners.",
      "如需继续，请新建房间，由两位所有者重新授权。");
}

// Only a public claim can name a volunteer. Only a dispatch can credit
// a launch. Neither enrollment order nor a signed grant proves either.
type HistoryStep = "draft" | "clean" | "challenge" | "workaround";
export function releaseDecision(parent: HTMLElement, tr: (en: string, zh: string) => string,
  record: ReturnType<typeof releaseHistory>, mode: "live" | "pending" | "saved" | "paused", disputes = 0) {
  const { phase, checks, draft: proposal, contributors } = record;
  const revised = proposal.version === 2 && proposal.supported && proposal.challenged
    && !!checks.clean.observed && !!checks.workaround.observed;
  const accepted = phase === "accepted" && proposal.accepted && revised;
  const root = document.createElement("section");
  root.className = "decision";
  root.setAttribute("aria-label", tr("Who did what", "谁做了什么"));
  root.classList.toggle("unfinished", !accepted && phase !== "review");
  parent.append(root);
  const path = document.createElement("div");
  path.className = "reasoning";
  root.append(path);
  function step(target: HTMLElement, id: HistoryStep | "revision" | "claim", label: string, ref = "") {
    const slot = id === "claim" ? record.checkClaim?.member : contributors?.[id === "revision" ? "draft" : id];
    const member = slot == null ? undefined : ["Mira", "Jules"][slot];
    const row = document.createElement("div");
    row.dataset.step = id;
    const line = document.createElement("div");
    line.className = "credit";
    const actor = document.createElement("b");
    actor.textContent = member ?? tr("Unrecorded agent", "未记录执行者");
    if (member) {
      row.dataset.member = member;
      const template = document.getElementById(member === "Mira" ? "face-openclaw" : "face-hermes") as HTMLTemplateElement;
      const face = document.createElement("span");
      face.setAttribute("aria-hidden", "true");
      face.append(template.content.cloneNode(true));
      row.append(face);
    }
    line.append(actor, label);
    if (ref) {
      const source = document.createElement("code");
      source.textContent = ref;
      line.append(source);
    }
    const body = document.createElement("p");
    row.append(line, body);
    target.append(row);
    return body;
  }
  const heading = document.createElement("small");
  heading.textContent = tr("OFFLINE RELEASE NOTE · FIXED EXERCISE", "离线使用说明 · 固定文稿演练");
  path.append(heading);
  function request(scope: "clean" | "workaround") {
    if (record.evidenceRequests !== scope && record.evidenceRequests !== "both") return;
    const item = document.createElement("div");
    item.dataset.invitation = scope;
    const label = document.createElement("strong");
    const ref = scope === "clean" ? "run/41" : "run/42";
    label.textContent = tr("Requester invited both agents", "请求人向双方公开邀请补位") + " · " + ref;
    const question = document.createElement("p");
    question.textContent = scope === "clean"
      ? tr("The earlier launch used cached files. Can anyone test first use with an empty cache?",
        "之前启动时已有缓存。谁愿意清空缓存，验证首次启动？")
      : tr("Only first use was tested. Can anyone check offline use after online setup?",
        "目前只验证了首次启动。谁愿意先联网设置，再断网复测？");
    item.append(label, question);
    path.append(item);
  }
  request("clean");
  if (proposal.version) {
    const draft = step(path, "draft", tr("First draft · v1", "提出初稿 · v1"), "run/41");
    draft.textContent = tr("“The app works offline.” The earlier test used cached files.",
      "“这款应用可以离线使用。” 之前的测试用过缓存。");
  }
  if (checks.clean.observed) step(path, "clean", tr("Tested first use", "验证首次启动"), "run/42").textContent =
    tr("With an empty cache and no network, the app failed to start.", "空缓存、断网时，应用第一次启动就失败了。");
  if (proposal.challenged && checks.clean.observed) step(path, "challenge", tr("Challenged v1", "质疑初稿"), "run/42").textContent =
    tr("The first draft could lead new users to expect it to work before setup.",
      "初稿会让新用户以为，第一次打开应用也能断网使用。");
  if (record.retestOnRequest && proposal.challenged) {
    const pause = document.createElement("p");
    pause.className = "retestPause";
    pause.textContent = tr("The requester paused before asking either agent to consider the retest.",
      "请求人设置了暂停。复测需先公开邀请双方，才会调用模型判断是否认领。");
    path.append(pause);
  }
  if (mode === "paused") return;
  request("workaround");
  const claim = record.checkClaim;
  if (claim && mode !== "pending" && !checks[claim.scope].started) {
    const first = claim.scope === "clean";
    if (claim.member === null) {
      const gap = document.createElement("p");
      gap.dataset.unclaimed = claim.scope;
      gap.textContent = first ? tr("No one claimed the first check.", "无人认领首次检查。")
        : tr("No one claimed the retest.", "无人认领复测。");
      path.append(gap);
    } else {
      const label = first ? tr("Claimed the first check", "认领首次检查") : tr("Claimed the retest", "认领复测");
      const body = step(path, "claim", label);
      body.textContent = phase === "stopped" ? tr("The room stopped before this check started.", "房间已停止，这次检查没有启动。")
        : phase === "check" && mode === "live" ? tr(
          "Waiting for a signed reply. The check has not started. If the owner already signed, check delivery before asking again.",
          "等待签名回复，检查尚未启动。如果所有者已经签名，请先核对回复是否送达，避免重复请求。")
        : tr("No launch was recorded for this check.", "没有记录到这次检查启动。");
    }
  }
  if (checks.workaround.observed) step(path, "workaround", tr("Tested after setup", "换条件复测"), "run/43").textContent =
    tr("After one online setup, the app started offline.", "先联网完成一次设置，再断网启动，成功了。");
  // The snapshot predates dispatch. Keep earlier evidence visible,
  // but let the live relay describe the current test and any delay.
  if (mode === "pending") return;
  const result = document.createElement("div");
  result.className = "resolution";
  root.append(result);
  if (!revised) {
    const missing = checks.clean.unresolved ? "clean" : checks.workaround.unresolved ? "workaround" : undefined;
    if (missing) {
      step(path, missing, missing === "clean" ? tr("Started first launch", "发起首次启动检查")
        : tr("Started the retest", "发起设置后复测")).textContent =
        tr("No confirmed result. Find the original receipt before repeating the check.",
          "尚未确认结果。请先核对原回执，避免重复检查。");
    }
    const title = document.createElement("b");
    title.textContent = missing === "clean" ? tr("First launch result unknown", "首次启动结果未确认")
      : missing === "workaround" ? tr("Retest result unknown", "设置后复测结果未确认")
      : !checks.clean.observed ? tr("First use is untested", "还没验证首次使用")
      : !checks.workaround.observed ? tr("After setup is still untested", "还没验证设置后能否启动")
      : tr("Revision unverified", "修订稿尚未核实");
    const gap = document.createElement("p");
    gap.textContent = !checks.clean.observed
      ? tr("A cached launch cannot tell a new user whether the first launch needs a connection.",
        "之前启动时已有缓存，还不能据此判断新用户第一次打开时是否需要联网。")
      : !checks.workaround.observed
      ? tr("The first launch failed offline. We still lack a confirmed result after online setup.",
        "第一次断网启动失败。联网设置后能否离线启动，仍缺少确认结果。")
      : tr("Both checks returned. Verify the submitted revision against both results.",
        "两次检查已有结果，还需核对修订稿是否符合两项结果。");
    const status = document.createElement("strong");
    status.textContent = tr("Not accepted · Unpublished", "未验收 · 未发布");
    result.append(title, gap, status);
    return;
  }
  const sentence = step(result, "revision", tr("Revised release note · v2", "修订发布说明 · v2"));
  const condition = document.createElement("mark");
  condition.textContent = tr("After the initial online setup", "首次联网设置后");
  sentence.append(condition, tr(", you can use the app offline.", "，就可以离线使用这款应用。"));
  const why = document.createElement("p");
  why.textContent = tr("The new condition accounts for both tests. A first launch still needs a connection.",
    "新用户第一次打开应用时仍要联网。完成设置后，断网也能启动。");
  const status = document.createElement("strong");
  status.textContent = accepted ? tr("Accepted locally · Unpublished", "已在本机验收 · 未发布")
    : phase === "stopped" ? tr("Stopped before acceptance · Unpublished", "验收前已停止 · 未发布")
    : phase !== "review" ? tr("Not accepted · Unpublished", "未验收 · 未发布")
    : mode === "saved" ? tr("Awaiting requester review at export · Unpublished", "保存时待请求人验收 · 未发布")
    : tr("Review v2 · Accepting won’t publish it", "请核对 v2 · 验收后仍未发布");
  result.append(why, status);
  if (disputes) {
    const warning = document.createElement("p");
    warning.className = "contested";
    warning.textContent = tr("Owner dispute recorded. Check it with both owners before using this wording.",
      "已有所有者提出异议。使用这句话前，请先与双方核对。");
    result.append(warning);
  }
}
