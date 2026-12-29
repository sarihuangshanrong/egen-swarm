export const readerCases = ["mira", "jules", "missing-opinion", "pending", "withdrawn", "missing-receipt", "accepted", "atlas", "flora",
  "paused", "retested", "unclaimed", "no-retest-claim", "awaiting-approval", "claim-stopped", "reverse-stopped", "launch-unresolved",
  "expiry-pair", "reverse-expiry-pair"] as const;

export function readerCriteria(tr: (en: string, zh: string) => string) {
  const split = readerCases.indexOf("paused");
  const standard = readerCases.slice(0, split), samples = readerCases.slice(split);
  const names = [tr("Mira writes", "Mira 主笔"), tr("Jules writes", "Jules 主笔"), tr("Missing final review", "缺少复核"),
    tr("Awaiting acceptance", "等待验收"), tr("Withdrawal", "授权撤回"), tr("Missing receipt", "复测回执缺失"),
    tr("Local acceptance", "本机验收"), "Atlas", "Flora", tr("Before the invitation", "邀请复测前"),
    tr("Approved retest", "已批准复测"), tr("Unclaimed first check", "首次检查无人认领"),
    tr("Unclaimed retest", "复测无人认领"), tr("Awaiting a signed reply", "等待签名回复"),
    tr("Stop after Mira’s claim", "Mira 认领后停止"), tr("Stop after Jules’s claim", "Jules 认领后停止"), tr("Result unresolved", "结果未明"),
    tr("Two saves · Mira tests", "两份记录 · Mira 检查"), tr("Two saves · Jules tests", "两份记录 · Jules 检查")];
  function criteria(i: number): [string, string][] {
    const id = readerCases[i];
    if (id === "expiry-pair" || id === "reverse-expiry-pair") {
      const [writer, checker] = id === "expiry-pair" ? ["Jules", "Mira"] : ["Mira", "Jules"];
      return [
        ["review", tr(checker + " challenged " + writer + "’s draft after first use failed offline.",
          checker + " 发现首次断网启动失败，质疑了 " + writer + " 的初稿。")],
        ["evidence", tr("Both saves and the objection refer to one check, run/42.",
          "两份记录和质疑引用的是同一次检查 run/42。")],
        ["claim", tr(checker + " volunteered for the retest. It never started.", checker + " 认领了复测，复测始终没有启动。")],
        ["expiry", tr("The reply window expired while the room remained open.", "签名回复过期时，房间仍然开放。")],
        ["withdrawal", tr("A later withdrawal stopped the room.", "后来所有者撤回授权，房间才停止。")],
        ["decision", tr("Offline use after setup remains unverified. Keep the draft on hold.",
          "设置后能否离线使用仍未证实，应暂缓验收。")],
      ];
    }
    if (id === "no-retest-claim" || id === "awaiting-approval" || id === "claim-stopped"
      || id === "reverse-stopped" || id === "launch-unresolved") {
      const writer = id === "reverse-stopped" ? "Jules" : "Mira";
      const peer = writer === "Jules" ? "Mira" : "Jules";
      const points: [string, string][] = [
        ["review", tr(peer + " challenged " + writer + "'s draft after first use failed offline.",
          peer + " 发现首次断网启动失败，质疑了 " + writer + " 的初稿。")],
        ["invitation", tr("The requester invited both agents to retest after online setup.", "请求人邀请双方复测联网设置后的离线启动。")],
      ];
      if (id === "no-retest-claim") points.push(
        ["offer", tr("No public claim. Private reasons are unknown.", "没有公开认领，私下原因未知。")],
        ["stop", tr("The room stopped without a retest launch.", "房间已停止，未启动复测。")]);
      else if (id === "launch-unresolved") points.push(
        ["launch", tr("Mira started the retest. Its result is unknown.", "Mira 发起了复测，结果未明。")],
        ["receipt", tr("Find the original receipt before retrying.", "重试前应先核对原回执。")]);
      else {
        points.push(["claim", tr(writer + " volunteered. The retest had not started.", writer + " 已认领，复测未启动。")]);
        points.push(id === "awaiting-approval"
          ? ["reply", tr("The room had no signed reply yet. The owner may already have signed locally.",
            "房间当时尚未收到签名回复。所有者可能已在本机签名。")]
          : ["stop", tr("The room stopped. A new check requires fresh permission.", "房间已停止，再次检查要重新授权。")]);
      }
      points.push(["decision", tr("Offline use after setup remains unverified. The draft was not accepted.",
        "设置后离线使用仍未证实，初稿未验收。")]);
      return points;
    }
    if (id === "unclaimed") return [
      ["invitation", tr("The requester asked both agents to test first use.", "请求人已邀请双方检查首次启动。")],
      ["offer", tr("Neither agent took the check. Their reasons are unknown.", "无人认领，无法得知各自原因。")],
      ["evidence", tr("No browser ran. First use is untested.", "浏览器未启动，首次使用情况未知。")],
      ["decision", tr("There is no draft to accept. First use still needs checking.", "没有可验收的草稿，仍需检查首次启动。")],
      ["cost", tr("Four model decisions still incurred an estimated cost.", "四次模型决策仍产生预估费用。")],
    ];
    if (id === "paused" || id === "retested") {
      const points: [string, string][] = [
        ["author", tr("Jules proposed offline use based on a cached launch.", "Jules 用有缓存的启动记录提出离线可用。")],
        ["review", tr("Mira challenged it after first use failed offline.", "Mira 在首次断网启动失败后质疑了初稿。")],
      ];
      if (id === "paused") points.push(
        ["receipt", tr("The first result survived the lost reply.", "回执丢失后首次结果仍在。")],
        ["pause", tr("The requester paused. Neither agent has been asked to retest.", "请求人选择暂停。尚未询问双方是否愿意复测。")],
        ["decision", tr("The requester can invite both to test offline use after setup.", "请求人可以邀请双方复测联网设置后的离线启动。")],
        ["cost", tr("No model requests have been spent on the retest.", "复测尚未消耗模型请求。")]);
      else points.push(
        ["invitation", tr("The requester invited both agents to retest.", "请求人向双方发出了复测邀请。")],
        ["offer", tr("Jules volunteered for the retest.", "Jules 主动认领复测。")],
        ["approval", tr("The retest needed separate approval.", "执行复测需要另行批准。")],
        ["setup", tr("Only the new check ran. Offline launch worked after online setup.", "只执行了新检查。联网设置后可以断网启动。")],
        ["decision", tr("Only v2 was accepted locally.", "仅修订稿在本机通过验收。")],
        ["publication", tr("Nothing was published.", "没有对外发布。")]);
      return points;
    }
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
  function exclusions(row: { end: string; prompted: boolean; elapsedMs: number }) {
    const reasons: ("interrupted" | "prompted" | "over30s")[] = [];
    if (row.end === "hidden") reasons.push("interrupted");
    if (row.prompted) reasons.push("prompted");
    if (row.elapsedMs > 30_000) reasons.push("over30s");
    return reasons;
  }
  const labels = {
    interrupted: tr("Interrupted", "已中断"), prompted: tr("Hint given", "有提示"), over30s: tr("Over 30 s", "超过 30 秒"),
  };
  function explainExclusions(reasons: ReturnType<typeof exclusions>) {
    return reasons.map(key => labels[key]).join(" + ");
  }
  return { names, criteria, standard, samples, exclusions, explainExclusions };
}
