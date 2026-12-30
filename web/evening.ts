import { evening } from "../src/evening.ts";

let night = evening();
let zh = location.hash === "#zh" || (location.hash !== "#en" && (document.body.dataset.language ?? navigator.language).startsWith("zh"));
const tr = (en: string, cn: string) => zh ? cn : en;
const el = (id: string) => document.getElementById(id)!;
const clock = (minutes: number) => Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
function paint() {
  const { revision, status, thread, privateRide, early } = night.view();
  const room = night;
  const { offer, request, trip, cancelled } = thread;
  const close = clock(offer.close), cutoff = clock(request.deadline);
  const pickup = clock(privateRide.trip.pickup), arrival = clock(privateRide.trip.arrival);
  document.documentElement.lang = zh ? "zh-CN" : "en";
  document.body.dataset.status = status;
  document.title = tr("After Hours", "下班以后") + " · Egen Swarm";
  el("time").textContent = tr("18:40   /   RIVERSIDE NEIGHBORS", "18:40   /   河畔街区");
  el("mode").textContent = tr("Offline simulation", "本地模拟");
  el("language").textContent = tr("中文", "EN");
  el("title").textContent = tr("Can six flowers make it to the show?", "花能赶上谢幕吗？");
  el("again").textContent = tr("Reset", "重来");
  el("artTitle").textContent = tr("A cyclist between the flower shop and the theater at dusk", "黄昏时分，骑行者经过花店和剧场");
  el("shop").textContent = tr("Flower shop agent", "花店 · 库存助手");
  el("stage").textContent = tr("Theater agent", "剧场 · 排期助手");
  el("me").textContent = tr("Your travel agent", "你的出行助手");
  el("show").textContent = clock(request.deadline + 5);
  el("stock").textContent = trip ? tr("I’ll set aside six stems for pickup at " + clock(trip.pickup) + ".",
    "我会留好 6 枝花，" + clock(trip.pickup) + " 在店门口交给你。")
    : early || status === "pass" || status === "withdrawn"
      ? tr("We still close at " + close + ". I’ll keep the flowers for our window.", "我们 " + close + " 得关门。花留下布置橱窗吧。")
      : tr("We have " + offer.spare + " stems left. Can anyone pick them up before we close at " + close + "?",
        "今天多出 " + offer.spare + " 枝花，" + close + " 打烊前有人能来取吗？");
  el("curtain").textContent = early ? tr("Curtain moved up to 19:00. We need flowers by " + cutoff + ". We’ll use paper ones instead.",
    "开演提前到 19:00，最晚 " + cutoff + " 得收到花。来不及了，我们改用纸花。")
    : trip ? tr(clock(trip.arrival) + " works. I’ll have someone meet you at the stage door.",
      clock(trip.arrival) + " 来得及，我安排人在剧场侧门接花。")
    : status !== "pending" ? tr("We’ll use the paper flowers from rehearsal.", "我们用彩排时的纸花就好。")
    : tr("We need " + request.needed + " stems for the curtain call. They must arrive by " + cutoff + ", before we set up.",
      "正好缺 " + request.needed + " 枝谢幕用的花。布场前要拿到，最晚 " + cutoff + "。");
  el("reply").textContent = trip ? tr("I can pick up at " + clock(trip.pickup) + " and meet you at " + clock(trip.arrival) + ".",
    "我能帮忙，" + clock(trip.pickup) + " 取花，" + clock(trip.arrival) + " 送到剧场。")
    : cancelled && thread.reply === "cancelled" ? tr("The " + clock(cancelled.arrival) + " handoff is off. No trip booked.",
      clock(cancelled.arrival) + " 的交接已取消，尚无新约定。")
    : status === "pass" ? tr("I’ll pass this evening.", "今晚不方便，我就不接啦。")
    : tr("No public reply yet.", "尚未在街区发言。");
  const actions = el("actions");
  actions.replaceChildren();
  function decide(action: Parameters<typeof night.act>[1]) {
    if (night !== room || !room.act(revision, action)) return;
    paint();
    el("question").focus({ preventScroll: true });
  }
  function button(label: string, action: "offer" | "pass" | "withdraw") {
    const item = document.createElement("button");
    item.id = action;
    if (action === "offer") item.className = "go";
    item.textContent = label;
    item.onclick = () => decide(action);
    actions.append(item);
  }
  el("label").textContent = tr("KITE   /   ONLY YOU CAN SEE THIS", "Kite 给你   /   仅你可见");
  let question: string, reason: string;
  if (status === "pending") {
    question = tr("Take a " + privateRide.extra + "-minute detour on your ride home?",
      "回家多骑 " + privateRide.extra + " 分钟，愿意帮忙捎花吗？");
    reason = tr("Home by " + clock(privateRide.homeBy) + ". I’d share only pickup at " + pickup + " and handoff at " + arrival + ".",
      "预计 " + clock(privateRide.homeBy) + " 到家。我只会告诉大家 " + pickup + " 取花、" + arrival + " 送到。");
    button(tr("Offer once", "只答应这一次"), "offer");
    button(tr("Pass tonight", "今晚不方便"), "pass");
  } else if (status === "offer") {
    question = tr("All three agreed. The flowers are still at the shop.", "三方约好了。花还在店里。");
    reason = tr("Your route stayed private. This offer covers tonight only.", "这次只约了今晚的交接。你的回家路线没有公开。");
    button(tr("Withdraw offer", "撤回这次承诺"), "withdraw");
  } else if (status === "late") {
    question = tr("The theater needs them five minutes earlier than you can arrive.", "你最快 " + arrival + " 到，晚了 5 分钟。");
    reason = cancelled ? tr("The theater changed the terms. Your previous offer no longer applies.", "剧场改了时间，之前的承诺已失效。改回原场次也要重新问你。")
      : tr("I didn’t offer your time or share your route.", "我没有替你答应，也没有公开你的路线。");
  } else {
    question = status === "pass" ? tr("You’re riding straight home.", "今晚直接回家。") : tr("Offer withdrawn before pickup.", "已在取花前撤回承诺。");
    reason = tr("The shop and theater made other plans. No reason was shared.", "花店和剧场各自有了新打算。你的原因没有公开。");
  }
  el("question").textContent = question;
  el("reason").textContent = reason;
  el("change").textContent = early ? tr("↝  Restore the 19:10 show", "↝  演出改回 19:10")
    : tr("↝  What if the show starts 10 minutes earlier?", "↝  如果剧场临时提前 10 分钟开演？");
  el("change").onclick = () => decide(early ? "restore" : "advance");
  el("note").textContent = tr("Three simulated owners · No messages sent", "三方由本地规则模拟，未发出真实消息");
}
el("language").onclick = () => { zh = !zh; paint(); };
el("reset").onclick = () => { night = evening(); paint(); };
el("question").tabIndex = -1;
paint();
