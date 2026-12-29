import { deviceProtocol } from "../src/owner-device.ts";
import { ownerAgent, type Device } from "./device-runtime.ts";
import { summarizeOutcomes } from "./owner-observations.ts";
import { reviewedField, type ownerField } from "./owner-field.ts";
import { historyReview } from "./history-review.ts";
import { attentionReview } from "./attention-review.ts";
import { reviewWriting } from "./writing.ts";
import { portraits } from "../web/portraits.ts";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { desktopOptions, type InstallOptions } from "./desk-install.ts";
import { clientsAvailable } from "./desk-mlx.ts";
import { zcodeEngine } from "./desk-model.ts";
import { runtimes, type Member } from "./owner-choices.ts";
import type { Origin } from "./owner-report.ts";
import { ownerRoom, type RehearsalStatus } from "./owner-room.ts";
import { checkBrowser, type BrowserCheck } from "./desk-browser.ts";

const read = (path: string) => readFileSync(resolve(import.meta.dirname, "../" + path));
const digest = (text: string) => "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
// Only these recorded exercises have known provenance across saves.
function expiryPair(path: string, writer: 0 | 1) {
  const checker = 1 - writer;
  const rows = summarizeOutcomes(JSON.parse(read(path).toString())).trials;
  const [before, after] = rows;
  if (rows.length !== 2 || !before || !after || before.elapsedMs >= after.elapsedMs
    || before.phase !== "check" || before.exercise?.expiredCheck !== "workaround"
    || after.phase !== "stopped" || after.withdrawals !== 1 || rows.some(r =>
      r.origin !== "scripted" || r.decisions.turns !== 4 || r.decisions.failed || r.decisions.cancelled
      || r.inference.attempts || r.verifiedDeliveries || r.contributors?.draft !== writer
      || r.contributors.challenge !== checker || r.contributors.clean !== checker || r.checkClaim?.member !== checker
      || r.checkClaim.scope !== "workaround" || r.checks.clean.observed !== "run/42"
      || r.checks.clean.started !== 1 || r.checks.workaround.started || r.checks.missing !== 1)) throw new Error("Unexpected expiry recording");
  return rows;
}

// The requester can inspect downloads in a separate, network-free tab.
// The authenticated download embeds one validated projection in place of
// the public examples. Neither form includes the live room or signer state.
export function reviewPage(snapshot?: { report: unknown; zh: boolean }) {
  const decision = read("web/decision.ts").toString();
  const decisionStyle = read("web/decision.css").toString();
  const examples = snapshot ? { snapshot: summarizeOutcomes([snapshot.report]).trials } : {
    rooms: summarizeOutcomes(JSON.parse(read("web/reader-rooms.json").toString())).trials,
    attention: attentionReview(read),
    disagreements: historyReview(read),
    expiry: expiryPair("web/expiry-boundary.json", 1),
    otherExpiry: expiryPair("web/expiry-mira-draft.json", 0),
    claims: (() => {
      const packet = JSON.parse(read("docs/evidence/2026-12-29-check-claims.json").toString());
      reviewedField(packet);
      const trials = packet.trials as ReturnType<typeof ownerField>["trials"];
      // Replace the forward claim with a fresh capture of both moments in one room.
      const pair = JSON.parse(read("web/claim-boundary.json").toString());
      const [before, after] = summarizeOutcomes(pair).trials;
      if (trials.length !== 4 || pair.length !== 2 || !before || !after || before.elapsedMs >= after.elapsedMs
        || before.withdrawals || after.withdrawals !== 1
        || [...trials, before, after].some((t, i) => {
          const writer = i === 2 ? 1 : 0;
          const launched = i === 3;
          return t.origin !== "scripted" || t.phase !== (i === 4 ? "check" : "stopped")
            || t.decisions.turns !== 5 || t.decisions.failed || t.decisions.cancelled || t.inference.attempts
            || t.verifiedDeliveries || t.evidenceRequests !== "workaround" || t.checks.missing !== 1
            || t.checks.clean.observed !== "run/42" || t.contributors?.draft !== writer
            || t.contributors.challenge !== 1 - writer || t.contributors.clean !== 1 - writer
            || t.contributors.workaround !== (launched ? writer : null)
            || t.checks.workaround.started !== Number(launched) || t.checks.workaround.unresolved !== launched
            || (launched ? !!t.checkClaim : t.checkClaim?.scope !== "workaround" || t.checkClaim.member !== (i ? writer : null));
        })) throw new Error("Unexpected claim recording");
      return { before, rooms: [trials[0], after, trials[2], trials[3]] };
    })(),
    paused: (() => {
      const packet = JSON.parse(read("docs/evidence/2026-12-29-retest-live.json").toString());
      reviewedField(packet);
      const trials = packet.trials as ReturnType<typeof ownerField>["trials"];
      const [open, revision] = trials;
      if (trials.length !== 2 || !open || !revision || trials.some(t => t.invitation || !t.retestOnRequest
        || t.origin !== "automated-gateway" || t.decisions.failed || t.decisions.cancelled
        || t.inference.matched !== t.decisions.turns || t.inference.usd === null)
        || open.exercise?.order !== "forward" || open.phase !== "idle" || open.draft.version !== null
        || open.evidenceRequests !== "clean" || open.checks.missing !== 2 || open.checks.clean.started
        || open.decisions.turns !== 4 || revision.exercise?.order !== "reverse"
        || revision.evidenceRequests !== "workaround" || revision.decisions.turns !== 5
        || revision.exercise.statusAfterClean || revision.exercise.otherStatusReads !== 1 || !revision.verifiedDeliveries
        || revision.contributors?.draft !== 1 || revision.contributors.clean !== 0
        || revision.contributors.challenge !== 0 || revision.contributors.workaround !== 1) {
        throw new Error("Unexpected retest recording");
      }
      return trials;
    })(),
    explainedCheckers: (() => {
      const packet = JSON.parse(read("docs/evidence/2026-12-29-single-explained-live.json").toString());
      reviewedField(packet);
      const trials = packet.trials as ReturnType<typeof ownerField>["trials"];
      if (trials.length !== 2 || trials.some((t, i) => t.origin !== "automated-gateway" || !t.invitation
        || t.hostedMember !== 1 - i || t.exercise?.order !== (i ? "reverse" : "forward")
        || t.retestOnRequest || t.evidenceRequests || t.decisions.failed !== i || t.decisions.cancelled
        || t.decisions.turns !== 3 || t.inference.matched !== 3 || t.inference.usd === null
        || t.contributors?.draft !== i || t.contributors.challenge !== 1 - i || t.contributors.clean !== 1 - i
        || t.checks.clean.observed !== "run/42" || t.checks.missing !== i
        || t.phase !== (i ? "failed" : "accepted") || t.exercise.statusAfterClean !== !i
        || t.contributors.workaround !== (i ? null : 1))) throw new Error("Unexpected single-client recording");
      return trials;
    })(),
    explicitRetests: (() => {
      const packet = JSON.parse(read("docs/evidence/2026-12-29-explicit-retest-live.json").toString());
      reviewedField(packet);
      const trials = packet.trials as ReturnType<typeof ownerField>["trials"];
      if (trials.length !== 2 || trials.some((t, i) => t.origin !== "automated-gateway" || !t.verifiedDeliveries
        || !t.retestOnRequest || !t.invitation || t.evidenceRequests !== "workaround"
        || t.exercise?.order !== (i ? "reverse" : "forward") || t.exercise.statusAfterClean || t.exercise.otherStatusReads !== 1
        || t.decisions.failed || t.decisions.cancelled || t.decisions.turns !== 5 || t.inference.matched !== 5
        || t.inference.usd === null || t.contributors?.draft !== i || t.contributors.workaround !== i
        || t.contributors.clean !== 1 - i || t.contributors.challenge !== 1 - i)) {
        throw new Error("Unexpected explicit retest recording");
      }
      return trials;
    })(),
    invites: ["pair", "before", "after"].map((name, i) => {
      const packet = JSON.parse(read("docs/evidence/2026-12-29-invites-" + name + ".json").toString());
      reviewedField(packet);
      const trial = (packet.trials as ReturnType<typeof ownerField>["trials"]).find(r => r.exercise?.order === "reverse");
      const credits = trial?.contributors;
      if (!trial || credits?.draft !== 1 || credits.challenge !== 0 || credits.clean !== (i ? 0 : 1)
        || credits.workaround !== [0, null, 1][i] || trial.evidenceRequests !== ["clean", undefined, "workaround"][i]
        || trial.origin !== (i ? "scripted" : "automated-gateway") || trial.phase !== (i === 1 ? "idle" : "accepted")
        || trial.decisions.configuredClients !== (i ? 1 : 2) || trial.hostedMember !== (i ? 0 : undefined)
        || trial.inference.usd === null || trial.inference.attempts !== (i ? 3 : 5)
        || trial.inference.matched !== trial.inference.attempts || trial.decisions.failed || trial.decisions.cancelled) {
        throw new Error("Recording no longer matches the invitation example");
      }
      return trial;
    }),
    writing: ["forward", "reverse", "verdict-stop", "review-stop", "initial"].map((name, i) => {
      const record = reviewWriting(JSON.parse(read("docs/evidence/2026-12-29-writing-" + name + ".json").toString()));
      if (record.inference !== "live" || record.trials.length !== 1) throw new Error("Expected one live exercise");
      const trial = record.trials[0]!;
      const complete = i < 2;
      const last = trial.events.at(-1)!;
      if (trial.first !== (i % 2 ? "Jules" : "Mira") || trial.events.some(e => e.outcome === "pass")
        || last.step !== (i < 3 ? "verdict" : "review")
        || trial.status !== (complete ? "peer-supported" : i === 4 ? "invalid" : "interrupted")) {
        throw new Error("Recording no longer matches the reviewed story");
      }
      return trial;
    }),
    example: ["rules", "devices"].map(name =>
      JSON.parse(read("docs/evidence/2026-12-28-coverage-" + name + ".json").toString())),
    interruptions: [JSON.parse(read("docs/evidence/2026-12-29-device-interruptions.json").toString())],
    direct: JSON.parse(read("docs/evidence/2026-12-29-single-client.json").toString()),
    routes: ["openclaw", "hermes"].map(name =>
      JSON.parse(read("docs/evidence/2026-12-29-single-" + name + "-live.json").toString())),
    zcode: [JSON.parse(read("docs/evidence/2026-12-29-zcode-rooms.json").toString())],
  };
  const review = read("web/review.ts").toString()
    .replace('import { readerSession } from "./reader.ts";', () => snapshot ? "" : read("web/reader.ts").toString()
      .replace('import { readerCases, readerCriteria } from "./reader-criteria.ts";', () => read("web/reader-criteria.ts").toString()))
    .replace('import { releaseDecision, withdrawalSummary } from "./decision.ts";', () => decision)
    .replace('import { caseId, compareObservations, conditions, groupOutcomes, operatorChecks, PacketProblem, preparePacket, summarizeOutcomes, usageEvidence } from "../scripts/owner-observations.ts";',
      () => read("scripts/owner-observations.ts").toString());
  const code = ts.transpileModule(review, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const css = decisionStyle + read("web/review.css").toString();
  const body = portraits(read("web/review.html").toString())
    .replace("/* styles */", () => css)
    .replace("<!-- examples -->", () => JSON.stringify(examples).replaceAll("<", "\\u003c"))
    .replace("/* script */", () => code);
  const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; "
    + "img-src data:; style-src " + digest(css) + "; script-src " + digest(code);
  if (snapshot) {
    const offline = body.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
      .replace("<body>", '<body data-snapshot="' + (snapshot.zh ? "zh" : "en") + '">');
    return { body: offline, policy };
  }
  return { body, policy: policy + "; frame-ancestors 'none'" };
}

type Host = { confirm: InstallOptions["confirm"]; engine: (invitation: "opening" | "specific") => ReturnType<typeof zcodeEngine> };

// The requester and both local owner services ship the same public
// script. Only reuse it for identical input. Role markup, sessions,
// runtime bindings and server capabilities are always per service.
let previousScript: { source: string; code: string } | undefined;
function ownerScript(source: string) {
  if (previousScript?.source === source) return previousScript.code;
  const code = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  previousScript = { source, code };
  return code;
}

export async function startOwners(port = 4318, check: BrowserCheck = checkBrowser, native?: Host,
  origin: Origin = "scripted", device?: Device) {
  const agent = device && ownerAgent(device);
  const html = portraits(read("web/owners.html").toString());
  const decision = read("web/decision.ts").toString();
  const decisionStyle = read("web/decision.css").toString();
  const style = read("web/desk.css").toString() + decisionStyle;
  // Keep the downloadable signing page self-contained under its script hash.
  const source = read("web/owners.ts").toString()
    .replace('import { releaseDecision, withdrawalSummary } from "./decision.ts";', () => decision).replace(
    'import { chooseFolder, folderPicker } from "./owner-folder.ts";',
    () => read("web/owner-folder.ts").toString().replace(
      'import { deviceProtocol, DeviceVersionError } from "../src/owner-device.ts";', "")).replace(
    'import { acceptedStatement, reviewStatement, stoppedReviewStatement, type Verdict } from "../src/owner-outcome.ts";',
    () => read("src/owner-outcome.ts").toString()).replace(
    'import { answerStatement, deviceProtocol, DeviceVersionError, parseInvitation, stoppedStatement, type DeviceMode } from "../src/owner-device.ts";',
    () => read("src/owner-device.ts").toString());
  const script = ownerScript(source);
  let review: ReturnType<typeof reviewPage> | undefined;
  const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; img-src data:; style-src "
    + digest(style) + "; script-src " + digest(script);
  const portable = html
    .replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
    .replace('<link rel="stylesheet" href="/desk.css">', () => "<style>" + style + "</style>")
    .replace('<script type="module" src="/owners.js"></script>', () => '<script type="module">' + script + "</script>");
  const assets = new Map<string, [string, Buffer | string]>([
    ["/", ["text/html", device ? html.replace("<body ", '<body data-owner="' + device.name + '" data-mode="' + device.mode + '" '
      + (device.installation ? "data-check-client " : ""))
      : native ? html.toString().replace("<body ", "<body data-zcode ") : html]], ["/sign", ["text/html", html]],
    ["/owner.html", ["text/html", portable]],
    ["/desk.css", ["text/css", style]], ["/owners.js", ["text/javascript", script]],
  ]);
  let host = "";
  type Session = {
    token: string;
    ready: ReturnType<typeof ownerRoom>;
    status?: () => RehearsalStatus;
    bind?: Device["bindRehearsal"];
  };
  let active: Session | undefined;
  function rehearsalStatus(): RehearsalStatus {
    return active ? active.status?.() ?? { phase: "working" } : { phase: "ready" };
  }
  const app = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; connect-src "
      + (req.url === "/sign" ? "'none'" : "'self'"));
    const fail = (code = 403) => res.writeHead(code).end();
    if (req.headers.host !== host) return fail();
    if (!agent && req.method === "GET" && req.url === "/review") {
      try { review ??= reviewPage(); } catch { return fail(500); }
      res.setHeader("Content-Security-Policy", review.policy);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(review.body);
      return;
    }
    const asset = assets.get(req.url!);
    if (req.method === "GET" && asset) {
      if (req.url === "/owner.html") res.setHeader("Content-Disposition", 'attachment; filename="egen-owner.html"');
      res.writeHead(200, { "content-type": asset[0] + "; charset=utf-8" }).end(asset[1]);
      return;
    }
    if (req.method !== "POST" || req.url !== (agent ? "/agent" : "/room") || req.headers.origin !== "http://" + host
      || req.headers["sec-fetch-site"] !== "same-origin" || req.headers["content-type"] !== "application/json") return fail();
    const send = (data: object, status = 200) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) return fail(413);
      }
      const command = JSON.parse(body);
      if (!Array.isArray(command) || command.length !== 2) return fail(400);
      const [action, value] = command;
      if (agent) {
        const result = await agent.handle(action, value, req.headers.authorization);
        return result ? send(result) : fail(409);
      }
      if (action === "start" || action === "zcode" || action === "devices") {
        const paid = action === "zcode";
        const pins = action === "start" ? value : value.pins;
        const routes = action === "devices" ? value.routes : undefined;
        if (action === "devices" && (!routes || value.protocol !== deviceProtocol || Object.keys(value).length !== 3
          || Object.getPrototypeOf(routes) !== Object.prototype)) return fail(400);
        if (!Array.isArray(pins) || pins.length !== 2 || pins.some(pin => typeof pin !== "string" || pin.length !== 60)
          || pins[0] === pins[1]) return fail(400);
        const members: Member[] = paid ? value.members : [];
        const pause = paid && value.retestOnRequest === true;
        const specific = paid && value.invitation === "specific";
        if (paid && (!native || Object.keys(value).length !== 3 + Number(pause) + Number(specific) || typeof value.zh !== "boolean"
          || (pause && members?.length !== 2)
          || !Array.isArray(members) || !members.length || members.length > 2 || new Set(members).size !== members.length
          || members.some(name => typeof name !== "string" || !Object.hasOwn(runtimes, name)))) return fail(400);
        const previous = active;
        if (previous) {
          const live = await previous.ready.then(room => {
            if (room.failure()) return true;
            try { room.state(); return true; } catch { return false; }
          }, () => false);
          if (live || active !== previous) return fail(409);
        }
        async function prepare() {
          if (!paid) return ownerRoom(pins, check, Date.now, undefined, origin, undefined, routes);
          const labels = members.map(name => name + " / " + runtimes[name]).join(", ");
          const prompt = value.zh
            ? "允许 " + labels + " 在双方签署后将公开任务类型和轮次发给 Magpie 的 zcode/GLM-5.3-Flash？每位最多 3 次，可能收费。"
            : "Allow " + labels + " to send public task scope and generation to Magpie zcode/GLM-5.3-Flash after both sign? Up to 3 paid calls each.";
          const timing = !pause ? "" : value.zh
            ? " 复测将等到你公开邀请双方后再询问模型，最多使用其中 2 次。"
            : " Both retest decisions wait for your public invitation and may use two of these calls.";
          const detail = !specific ? "" : value.zh
            ? " 将告知双方，认领仅发起申请，所有者单独批准后由主机运行浏览器检查。"
            : " Tell both agents that volunteering requests a browser check on this Mac after separate owner approval.";
          if (!native || !await native.confirm(prompt + detail + timing)) throw new Error("Cancelled");
          const engine = native.engine(specific ? "specific" : "opening");
          if (engine.invitation !== (specific ? "specific" : undefined)) throw new Error("Unexpected invitation");
          return ownerRoom(pins, check, Date.now, { members, engine,
            ...(pause && { retestOnRequest: true as const }) }, origin);
        }
        const session: Session = { token: randomBytes(32).toString("hex"), ready: prepare() };
        active = session;
        const room = await session.ready.catch(error => {
          if (active === session) active = undefined;
          throw error;
        });
        session.status = room.rehearsalStatus;
        session.bind = room.bindRehearsal;
        room.expired.addEventListener("abort", () => {
          if (active === session) active = undefined;
        }, { once: true });
        return send({ token: session.token, ...room.state() });
      }
      const session = active;
      if (!session || req.headers.authorization !== "Bearer " + session.token) return fail();
      const room = await session.ready;
      if (action === "close" && value === null) {
        await room.close();
        if (active === session) active = undefined;
        return send({});
      }
      // A requester without a device relay can observe dispatch while
      // its signed reply is outstanding. Never count this as a status
      // request or return a room snapshot, signature or pending question.
      if (action === "activity" && value === null) return send({ progress: room.progress() });
      if (action === "questions" || action === "choice") {
        const data = action === "choice" ? room.answer(value) : value === null && room.questions();
        return data ? send(data) : fail(409);
      }
      if (action === "playback" && typeof value === "boolean") {
        const report = room.report();
        if (!report) return fail(409);
        return send({ html: reviewPage({ report, zh: value }).body });
      }
      if (action === "state" && value === null) {
        const state = room.failure() ?? room.snapshot();
        return state ? send(state) : send({ progress: room.progress() }, 409);
      }
      const interrupted = () => room.failure();
      const result = action === "reply" ? await room.respond(value).catch(interrupted)
        : action === "withdraw" ? await room.respond(value, true)
        : action === "evidence" ? await room.requestEvidence(value).catch(interrupted)
        : action === "report" && value === null ? room.report()
        : action === "usage" && value === null ? await room.usage()
        : action === "review" ? room.review(value)
        : action === "accept" ? room.accept(value) : undefined;
      return result ? send(result) : fail(409);
    } catch { fail(400); }
  });
  app.listen(port, "127.0.0.1");
  await once(app, "listening");
  const address = app.address();
  if (!address || typeof address === "string") throw new Error("No loopback address");
  host = "127.0.0.1:" + address.port;
  function bindRehearsal(name: Member, invite: string) {
    return active?.bind?.(name, invite);
  }
  return { url: "http://" + host, rehearsalStatus, bindRehearsal, async close() {
    agent?.stop();
    app.close();
    app.closeAllConnections();
    await active?.ready.then(room => room.close(), () => {});
  } };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const host = desktopOptions();
  const app = await startOwners(4318, checkBrowser, host && clientsAvailable()
    ? { confirm: host.confirm, engine: invitation => zcodeEngine(invitation) } : undefined, "local");
  console.log("Egen Swarm · Requester " + app.url + " · Owner " + app.url + "/sign");
  process.once("SIGINT", () => void app.close());
  process.once("SIGTERM", () => void app.close());
}
