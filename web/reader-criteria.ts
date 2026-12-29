export const readerCases = ["mira", "jules", "missing-opinion", "pending", "withdrawn", "missing-receipt", "accepted", "atlas", "flora"] as const;

export function readerCriteria(tr: (en: string, zh: string) => string) {
  const names = [tr("Mira writes", "Mira 主笔"), tr("Jules writes", "Jules 主笔"), tr("Missing final review", "缺少复核"),
    tr("Awaiting acceptance", "等待验收"), tr("Withdrawal", "授权撤回"), tr("Missing receipt", "复测回执缺失"),
    tr("Local acceptance", "本机验收"), "Atlas", "Flora"];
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
  return { names, criteria };
}
