// Only for the two-member synthetic release exercise, once both observations
// support v2. The captions explain the fixture. They are not agent messages.
type Participants = { draft?: string; clean?: string; challenge?: string; workaround?: string };

export function releaseDecision(parent: HTMLElement, tr: (en: string, zh: string) => string,
  people: Participants, accepted: boolean, disputes = 0) {
  const root = document.createElement("section");
  root.className = "decision";
  root.setAttribute("aria-label", tr("Why the wording changed", "为什么要改这句话"));
  parent.append(root);
  const path = document.createElement("div");
  path.className = "reasoning";
  root.append(path);
  function step(target: HTMLElement, id: keyof Participants | "revision", label: string, ref = "") {
    const member = people[id === "revision" ? "draft" : id];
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
  const draft = step(path, "draft", tr("First draft · v1", "提出初稿 · v1"), "run/41");
  draft.textContent = tr("“The app works offline.” The earlier test used cached files.",
    "“这款应用可以离线使用。” 之前的测试用过缓存。");
  step(path, "clean", tr("Tested first use", "验证首次启动"), "run/42").textContent =
    tr("With an empty cache and no network, the app failed to start.", "空缓存、断网时，应用第一次启动就失败了。");
  step(path, "challenge", tr("Challenged v1", "质疑初稿")).textContent =
    tr("The first draft could lead new users to expect it to work before setup.",
      "初稿会让新用户以为，第一次打开应用也能断网使用。");
  step(path, "workaround", tr("Tested after setup", "换条件复测"), "run/43").textContent =
    tr("After one online setup, the app started offline.", "先联网完成一次设置，再断网启动，成功了。");
  const result = document.createElement("div");
  result.className = "resolution";
  root.append(result);
  const sentence = step(result, "revision", tr("Revised release note · v2", "修订发布说明 · v2"));
  const condition = document.createElement("mark");
  condition.textContent = tr("After the initial online setup", "首次联网设置后");
  sentence.append(condition, tr(", you can use the app offline.", "，就可以离线使用这款应用。"));
  const why = document.createElement("p");
  why.textContent = tr("The new condition accounts for both tests. A first launch still needs a connection.",
    "新用户第一次打开应用时仍要联网。完成设置后，断网也能启动。");
  const status = document.createElement("strong");
  status.textContent = accepted ? tr("Accepted locally · Unpublished", "已在本机验收 · 未发布")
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
