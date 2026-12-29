// The observer codes only what the reader already said. The page never
// receives a transcript, identifies the reader or certifies comprehension.
export function readerSession(zh: boolean, show: (index: number) => HTMLElement, switchLanguage: () => void) {
  const tr = (en: string, cn: string) => zh ? cn : en;
  const cases = ["mira", "jules", "missing-opinion", "pending", "withdrawn", "missing-receipt", "accepted", "atlas", "flora"];
  const main = document.querySelector("main")!;
  const language = document.getElementById("language") as HTMLButtonElement;
  const slot = crypto.randomUUID();
  const rows: { case: string; width: number; height: number; elapsedMs: number; end: string;
    prompted: boolean; observations: Record<string, string>; firstError: string | null }[] = [];
  const element = <K extends keyof HTMLElementTagNameMap>(target: HTMLElement, tag: K, text = "") => {
    const el = document.createElement(tag);
    el.textContent = text;
    target.append(el);
    return el;
  };
  const button = (target: HTMLElement, text: string, action: () => void) => {
    const b = element(target, "button", text);
    b.onclick = action;
    return b;
  };
  const question = tr("What would you do with this result, and why?", "拿到这个结果，你会怎么做？为什么？");
  const title = tr("30-second review", "30 秒看懂协作");
  document.title = title + " · Egen Swarm";
  document.documentElement.lang = zh ? "zh-CN" : "en";
  document.getElementById("offline")!.textContent = tr("Offline", "本机离线");
  language.textContent = zh ? "EN" : "中文";
  const art = document.querySelector(".art")!;
  language.onclick = () => {
    history.replaceState(null, "", zh ? "#en-reader" : "#zh-reader");
    switchLanguage();
  };
  main.className = "reader";
  function screen(heading: string) {
    main.classList.remove("intro");
    main.replaceChildren();
    const label = element(main, "small", "EGEN   /   " + title);
    const h = element(main, "h1", heading);
    h.tabIndex = -1;
    h.focus();
    window.scrollTo(0, 0);
    return label;
  }
  function save() {
    const data = { format: "egen.reader-observations.v1", slot, language: zh ? "zh" : "en", observations: rows };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "egen-reader-" + slot + "-" + rows.length + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function ready() {
    const done = rows.length === cases.length;
    screen(done ? tr("All observations recorded", "已记录全部观察") : question);
    if (!done) {
      main.classList.add("intro");
      main.append(art);
      element(main, "p", tr("Read one example at a time. You have up to 30 seconds. Then explain your decision aloud, in your own words.",
        "每次只看一个实例，最多 30 秒。看完后，请用自己的话说出你的判断。"));
      const start = button(main, tr("Open example ", "打开实例 ") + (rows.length + 1) + " / " + cases.length, read);
      start.className = "primary";
      if (!rows.length) element(main, "p", tr("Use with an observer. No microphone, typing or upload. The observer marks your answer privately after you speak.",
        "请与一位观察者一起使用。无需录音、打字或上传。你说完后，由观察者单独记录。"));
    }
    if (done) {
      const names = [tr("Mira writes", "Mira 主笔"), tr("Jules writes", "Jules 主笔"), tr("Missing final review", "缺少复核"),
        tr("Awaiting acceptance", "等待验收"), tr("Withdrawal", "授权撤回"), tr("Missing receipt", "复测回执缺失"),
        tr("Local acceptance", "本机验收"), "Atlas", "Flora"];
      for (const [i, row] of rows.entries()) {
        const card = element(main, "details");
        const facts = criteria(i);
        const issues = facts.filter(([key]) => row.observations[key] !== "correct");
        const line = [names[i], (row.elapsedMs / 1000).toFixed(1) + " s",
          issues.length + tr(" to revisit", " 项待复盘")];
        if (row.prompted) line.push(tr("Hint given", "有提示"));
        if (row.end === "hidden") line.push(tr("Interrupted", "已中断"));
        element(card, "summary", line.join(" · "));
        for (const [key, text] of facts) {
          const status = row.observations[key];
          const label = key === row.firstError ? tr("First error", "首个误解")
            : status === "incorrect" ? tr("Mistaken", "误解")
            : status === "missing" ? tr("Omitted", "遗漏") : tr("Explained", "已解释");
          const p = element(card, "p", label + " · " + text);
          if (status !== "correct") p.className = "attention";
        }
      }
    }
    if (rows.length) {
      button(main, tr("Save observations locally", "保存观察记录到本机"), save);
      element(main, "p", tr("Includes every recorded example. Refreshing clears this tab. Marks are observations only.",
        "包含本轮已记录的全部实例。刷新会清空本页。记录仅供人工复盘。"));
    }
  }
  function read() {
    language.hidden = true;
    const i = rows.length;
    const width = innerWidth, height = innerHeight;
    screen(i < 7 ? tr("Write one accurate sentence for new users about offline use.", "给新用户写一句离线使用说明。")
      : tr("What would you tell each user?", "你会怎样分别回复两位用户？"));
    const bar = element(main, "div");
    bar.className = "readerBar";
    const timer = element(bar, "b", "30 s");
    timer.setAttribute("role", "timer");
    button(bar, tr("Done reading", "我看完了"), () => finish("done"));
    main.append(show(i));
    const start = performance.now();
    const hide = () => { if (document.hidden) finish("hidden"); };
    const tick = window.setInterval(() => {
      const left = 30000 - (performance.now() - start);
      if (left <= 0) finish("timeout");
      else timer.textContent = Math.ceil(left / 1000) + " s";
    }, 100);
    document.addEventListener("visibilitychange", hide);
    function finish(end: string) {
      if (!bar.isConnected) return;
      clearInterval(tick);
      document.removeEventListener("visibilitychange", hide);
      const elapsedMs = Math.round(performance.now() - start);
      screen(question);
      element(main, "p", tr("Say your answer now. Then hand the screen to the observer.", "请先说出你的判断，再把屏幕交给观察者。"));
      if (end === "hidden") element(main, "p", tr("The tab was hidden. This attempt was interrupted.", "页面曾切到后台，本次已中断。"));
      button(main, tr("Observer only · Record response", "仅观察者操作 · 核对回答"), () => {
        mark(i, (prompted, observations, firstError) => {
          rows.push({ case: cases[i]!, width, height, elapsedMs, end, prompted, observations, firstError });
          ready();
        });
      });
      element(main, "p", tr("If there was no answer, mark every point omitted.", "如果没有回答，请将各项记为没提到。"));
    }
  }
  function mark(i: number, submit: (prompted: boolean, values: Record<string, string>, first: string | null) => void) {
    screen(tr("What did the reader say?", "读者说到了什么？"));
    element(main, "p", tr("Keep this screen private. Mark only the first explanation. A guess with the wrong evidence is incorrect.",
      "请勿向读者展示本页。只记录第一次解释。猜中结论却说错依据，也算误解。"));
    const values: Record<string, string> = {};
    const checks = criteria(i);
    const fields = element(main, "div");
    const first = element(main, "label", tr("First misunderstanding", "最先出现的误解"));
    const choice = element(first, "select");
    const confirm = button(main, tr("Record and continue", "记录并继续"), () => {
      const { help, ...observations } = values;
      submit(help === "yes", observations, choice.value || null);
    });
    confirm.className = "primary";
    const refresh = () => {
      const errors = checks.filter(([key]) => values[key] === "incorrect");
      const previous = choice.value;
      first.hidden = errors.length < 2;
      choice.replaceChildren(new Option(tr("Select one", "请选择"), ""));
      for (const [key, text] of errors) choice.add(new Option(text, key));
      if (errors.length === 1) choice.selectedIndex = 1;
      else if (errors.some(([key]) => key === previous) && choice.dataset.chosen === previous) choice.value = previous;
      confirm.disabled = !values.help || checks.some(([key]) => !values[key]) || (!!errors.length && !choice.value);
    };
    choice.onchange = () => { choice.dataset.chosen = choice.value; refresh(); };
    function field(key: string, text: string, options: [string, string][]) {
      const group = element(fields, "fieldset");
      element(group, "legend", text);
      for (const [v, caption] of options) {
        const b = button(group, caption, () => {
          values[key] = v;
          for (const item of group.querySelectorAll("button")) item.setAttribute("aria-pressed", String(item === b));
          refresh();
        });
        b.dataset.value = v;
        b.setAttribute("aria-pressed", "false");
      }
    }
    field("help", tr("Did anyone give a hint?", "有人给过提示吗？"), [["no", tr("No", "没有")], ["yes", tr("Yes", "有")]]);
    for (const [key, text] of checks) field(key, text, [["correct", tr("Explained", "说清了")],
      ["missing", tr("Omitted", "没提到")], ["incorrect", tr("Mistaken", "理解错了")]]);
    button(main, tr("Mark remaining points omitted", "其余各项记为没提到"), () => {
      for (const b of fields.querySelectorAll<HTMLButtonElement>("fieldset:not(:has([aria-pressed=true])) [data-value=missing]")) b.click();
    });
    refresh();
  }
  function criteria(i: number): [string, string][] {
    if (i >= 7) return [
      ["source", tr("Ren chose whether to look up a synthetic archive.", "Ren 决定是否查档，档案是模拟的。")],
      ["a", i === 7 ? tr("A already had an exact Atlas 8 ARM pass.", "A 已有 Atlas 8 在 ARM 上通过的记录。")
        : tr("A needed a lookup. French keyboard use failed.", "A 需要查档，法语键盘测试失败。")],
      ["b", i === 7 ? tr("B had two partial matches. The exact test failed.", "B 的两条记录都不完全匹配，查到的对应测试失败。")
        : tr("B still has a pass. Ren gave no supported answer on the retest.", "B 仍有通过记录，复测时 Ren 没给出有依据的答案。")],
    ];
    const writer = i === 1 || i === 5 || i === 6 ? "Jules" : "Mira";
    const peer = writer === "Mira" ? "Jules" : "Mira";
    const checks: [string, string][] = [
      ["task", tr("Give new users accurate offline advice.", "给新用户说明离线使用条件。")],
      ["author", tr(writer + " wrote v1.", writer + " 写了初稿。")],
      ["review", i === 1 ? tr("Mira supported v1. Jules already advised a connection.", "Mira 支持初稿，Jules 已提醒首次需联网。")
        : tr(peer + " challenged v1 because cached use cannot prove first use.", peer + " 质疑初稿，有缓存不能证明首次也能用。")],
      ["empty", tr("Chrome failed to launch offline with an empty cache.", "Chrome 实测空缓存时断网启动失败。")],
    ];
    if (i >= 3) checks.push(["dispatch", tr(peer + " initiated both checks.", peer + " 发起了两次检查。")]);
    if (i !== 5) checks.push(["setup", tr("v2 says to set up online first. Offline launch then worked.", "修订稿要求先联网设置，此后断网启动成功。")]);
    if (i === 4) checks.push(["history", tr("Withdrawal preserved both results.", "撤回授权后，两次测试结果仍然有效。")]);
    if (i === 6) checks.push(["scope", tr("The model volunteered. The text was fixed.", "模型决定是否认领，文稿是预设的。")]);
    checks.push(["decision", i === 2 ? tr("Jules never confirmed v2. Wait for review.", "Jules 未复核 v2，还需等待。")
      : i === 3 ? tr("v2 awaits requester acceptance.", "v2 仍待请求人验收。")
      : i === 4 ? tr("Stopped before requester acceptance.", "验收前已停止。")
      : i === 5 ? tr("No retest result or v2. Check the receipt first.", "复测没有回执，也没有 v2，应先核对原回执。")
      : i === 6 ? tr("Only v2 was accepted locally.", "仅 v2 已在本机验收。")
      : tr(peer + " supported v2. The requester still decides.", peer + " 支持 v2，仍需请求人决定。")]);
    checks.push(["publication", tr("Nothing was published.", "没有对外发布。")]);
    return checks;
  }
  ready();
}
