import { readerCases, readerCriteria } from "./reader-criteria.ts";

// The observer codes only what the reader already said. The page never
// receives a transcript, identifies the reader or certifies comprehension.
export function readerSession(zh: boolean, show: (index: number) => HTMLElement, switchLanguage: () => void, sample = 0) {
  const tr = (en: string, cn: string) => zh ? cn : en;
  const { names, criteria, standard, samples, exclusions, explainExclusions } = readerCriteria(tr);
  const cases = sample ? [samples[sample - 1]!] : standard;
  const main = document.querySelector("main")!;
  const language = document.getElementById("language") as HTMLButtonElement;
  const slot = crypto.randomUUID();
  const rows: { case: typeof readerCases[number]; width: number; height: number; elapsedMs: number; end: string;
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
    history.replaceState(null, "", (zh ? "#en-" : "#zh-") + (sample ? "sample-" + sample : "reader"));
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
    const data = { format: sample ? "egen.reader-sample.v1" : "egen.reader-observations.v1", slot, language: zh ? "zh" : "en", observations: rows };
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
      for (const [index, row] of rows.entries()) {
        const i = readerCases.indexOf(row.case);
        const card = element(main, "details");
        const facts = criteria(i);
        const issues = facts.filter(([key]) => row.observations[key] !== "correct");
        const line = [names[i], (row.elapsedMs / 1000).toFixed(3) + tr(" s", " 秒"),
          issues.length + tr(" to revisit", " 项待复盘")];
        if (row.end === "timeout") line.push(tr("Timer ended", "倒计时结束"));
        const reasons = exclusions(row);
        if (index === 0) line.push(reasons.length ? tr("Excluded from first reading", "未计入无提示初读")
          : tr("Included in first reading", "已计入无提示初读"));
        if (reasons.length) line.push(explainExclusions(reasons));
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
    const id = cases[rows.length]!;
    const i = readerCases.indexOf(id);
    const width = innerWidth, height = innerHeight;
    screen(id === "expiry-pair" || id === "reverse-expiry-pair" ? tr("What changed?", "发生了什么变化？")
      : sample >= 4 ? tr("What did the agents establish?", "智能体确认了什么？")
      : sample ? tr("Can new users start offline?", "新用户能断网启动吗？")
      : i < 7 ? tr("Write one accurate sentence for new users about offline use.", "给新用户写一句离线使用说明。")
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
          rows.push({ case: id, width, height, elapsedMs, end, prompted, observations, firstError });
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
  ready();
}
