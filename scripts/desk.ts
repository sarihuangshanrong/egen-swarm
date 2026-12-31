import { personalWorkspace, type PersonalOptions } from "./personal.ts";
import { nightMarket } from "../web/evening-art.ts";
import { eveningPage } from "./evening.ts";
import { reviewPage } from "./owners.ts";
import { simulate } from "../src/simulation.ts";
import { portraits } from "../web/portraits.ts";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { WebSocketServer } from "ws";
import ts from "typescript";
import { deskModel, jevConfig } from "../src/jev-config.ts";
import { inspectInstallation } from "./client-installation.ts";
import { deskInstaller, desktopOptions, type InstallOptions } from "./desk-install.ts";
import { deskEngine } from "./desk-model.ts";
import { jevClassifier } from "../src/inner-world.ts";
import { checkBrowser } from "./desk-browser.ts";
import type { RehearsalStatus } from "./owner-room.ts";
import { deskRoom } from "./desk-room.ts";

const root = resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(resolve(root, file));
export async function startDesk(port = 4317, configured = !!jevConfig().key, settings?: InstallOptions,
  options: Parameters<typeof deskRoom>[0] = {}, rehearsal?: {
    requester: string; Mira: string; Jules: string; status: () => RehearsalStatus;
  }, personalOptions?: PersonalOptions) {
  let personal: ReturnType<typeof personalWorkspace> | undefined;
  let page = portraits(read("web/desk.html").toString())
    .replace("<!-- evening preview -->", () => nightMarket().replace('id="show">', 'id="show">19:10'));
  // Isolated rules fixtures only. Publish a small projection of the
  // public thread, never a member view or the operator's room.
  async function story(scenario: "open" | "unknown") {
    const report = await simulate({ scenario, mode: "rules" });
    return report.events.map(({ actor, message, type, scope }) => ({ actor, message, type, scope }));
  }
  const stories = { open: await story("open"), unknown: await story("unknown") };
  page = page.replace("{{stories}}", () => JSON.stringify(stories).replaceAll("<", "\\u003c"));
  if (rehearsal) {
    const { requester, Mira, Jules } = rehearsal;
    const origins = [requester, Mira, Jules];
    if (new Set(origins).size !== 3 || origins.some(url => !/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(url)
      || new URL(url).origin !== url)) throw new Error("Expected distinct local rehearsal services");
    page = page.replace('id="dual"', 'id="dual" data-requester="' + requester
      + '" data-mira="' + Mira + '" data-jules="' + Jules + '"');
  }
  let room: ReturnType<typeof deskRoom>;
  let review: ReturnType<typeof reviewPage> | undefined;
  let evening: ReturnType<typeof eveningPage> | undefined;
  let confirming = false;
  const assets = new Map<string, [string, string | Buffer]>([
    ["/", ["text/html", page]],
    ["/personal", ["text/html", portraits(read("web/personal.html").toString())]],
    ["/personal.css", ["text/css", read("web/personal.css")]],
    ["/personal.js", ["text/javascript", ts.transpileModule(read("web/personal.ts").toString(), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    }).outputText]],
    ["/brand.png", ["image/png", read("docs/assets/egen-swarm.png")]],
    ["/desk.css", ["text/css", read("web/desk.css")]],
    ["/constellation.ts", ["text/javascript", ts.transpileModule(read("web/constellation.ts").toString(), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    }).outputText]],
    ["/story.ts", ["text/javascript", ts.transpileModule(read("web/story.ts").toString(), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    }).outputText]],
    ["/desk.js", ["text/javascript", ts.transpileModule(read("web/desk.ts").toString(), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    }).outputText]],
  ]);
  const members = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
  let host = "";
  const bridge = { command: process.execPath, strip: /^22\.(?:\d|1[0-7])\./.test(process.versions.node), entry: resolve(root, "adapters/mcp/stdio.ts"), port: String(port) };
  let installer: ReturnType<typeof deskInstaller> | undefined;
  const app = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
    const fail = (code = 403) => res.writeHead(code).end();
    if (req.headers.host !== host) return fail();
    if (req.method === "GET" && req.url === "/evening") {
      try { evening ??= eveningPage(); } catch { return fail(500); }
      res.setHeader("Content-Security-Policy", evening.policy);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(evening.body);
      return;
    }
    if (req.method === "GET" && req.url === "/review") {
      try { review ??= reviewPage(); } catch { return fail(500); }
      res.setHeader("Content-Security-Policy", review.policy);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(review.body);
      return;
    }
    const asset = assets.get(req.url!);
    if (req.method === "GET" && asset) {
      res.writeHead(200, { "content-type": asset[0] + "; charset=utf-8" }).end(asset[1]);
      return;
    }
    // The owner surface is for this browser on a trusted local machine only.
    if (req.method !== "POST" || (req.url !== "/desk" && req.url !== "/personal") || req.headers.origin !== "http://" + host
      || req.headers["content-type"] !== "application/json" || req.headers["sec-fetch-site"] !== "same-origin") return fail();
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 512) return fail(413);
      }
      const payload = JSON.parse(body);
      if (req.url === "/personal") {
        if (rehearsal) return fail();
        personal ??= personalWorkspace(personalOptions);
        if (!personal.apply(payload)) return fail(409);
        res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(personal.state()));
        return;
      }
      const { action, id, mode } = payload;
      let result;
      if (action === "install" || action === "undo") {
        const allowed = action === "install" ? ["action", "client", "name", "mode", "zh"] : ["action", "id", "zh"];
        if (!installer || Object.keys(payload).some(key => !allowed.includes(key))) return fail(400);
        result = await installer.apply(payload);
      } else if (action === "native") {
        if (typeof payload.jev !== "boolean" || typeof payload.zh !== "boolean"
          || payload.remoteModel !== options.native?.remoteModel
          || (payload.remaining !== undefined && typeof payload.remaining !== "string")
          || Object.keys(payload).some(k => !["action", "jev", "zh", "remoteModel", "remaining"].includes(k))) return fail(400);
        if (confirming || !room.canStartPair(payload.jev, payload.remaining)) return fail(409);
        if (payload.jev) {
          if (!settings) return fail();
          confirming = true;
          try {
            const max = payload.remaining === undefined ? 8 : 4;
            if (!await settings.confirm(payload.zh
              ? "允许新连接向 Jev 发送公开任务类型？每位新成员最多 4 次，合计最多 " + max + " 次，可能产生费用。"
              : "Send public task labels to Jev? Up to 4 paid requests per new member, " + max + " in total.")) result = "cancelled";
          } finally { confirming = false; }
        }
        if (!result) {
          if (!room.canStartPair(payload.jev, payload.remaining)) return fail(409);
          for (const runtime of ["openclaw", "hermes"] as const) room.startNative(runtime, payload.jev);
        }
      } else if (action === "usage") {
        if (Object.keys(payload).length !== 1 || !options.native?.usage) return fail(400);
        if (!await options.native.usage.refresh()) result = "unavailable";
      } else if (action === "reviewCheck") {
        if (typeof id !== "string" || Object.keys(payload).length !== 2) return fail(400);
        if (!room.reviewCheck(id)) return fail(409);
      } else if (action === "decideCheck") {
        if (typeof id !== "string" || !["allow-once", "deny"].includes(mode) || Object.keys(payload).length !== 3) return fail(400);
        if (!room.decideCheck(id, mode)) return fail(409);
      } else if (action === "acceptDraft") {
        if (Object.keys(payload).length !== 2 || !Number.isSafeInteger(payload.version)) return fail(400);
        if (!room.acceptDraft(payload.version)) return fail(409);
      } else if (action === "ask") {
        if (Object.keys(payload).length !== 2 || !["clean", "workaround", "draft"].includes(payload.scope)) return fail(400);
        if (!room.ask(payload.scope)) return fail(409);
      } else if (action === "example") room.example();
      else if (action === "approve") {
        if (!room.approve(id, mode)) return fail(409);
      } else if (action === "remove") {
        if (!room.remove(id)) return fail(409);
      } else if (action !== "state") return fail(400);

      // Inspect only on the local owner's discovery view. No paths or
      // launcher output enter the public room or the MCP transport.
      const state = room.state();
      const installations = !state.peers.length && ((action === "state" && payload.inspectClients === true) || action === "remove")
        ? { openclaw: inspectInstallation("openclaw"), hermes: inspectInstallation("hermes") } : undefined;
      res.writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify({ ...state, installations, rehearsal: rehearsal?.status(),
          usage: options.native?.usage?.state(), configured, bridge, setup: installer?.status(), result }));
    } catch { fail(400); }
  });
  app.on("upgrade", (req, socket, head) => {
    if (req.url !== "/member" || req.headers.host !== host || req.headers.origin !== undefined
      || members.clients.size >= 24) return socket.destroy();
    members.handleUpgrade(req, socket, head, ws => {
      let peer: ReturnType<typeof room.attach> | undefined;
      const limit = setTimeout(() => ws.terminate(), 5000);
      const emit = (message: object) => ws.send(JSON.stringify(message));
      ws.on("error", () => ws.terminate());
      ws.on("close", () => { clearTimeout(limit); peer?.close(); });
      ws.on("message", (raw, binary) => {
        try {
          if (binary || ws.bufferedAmount > 2_000_000) throw new Error();
          const msg = JSON.parse(raw.toString());
          if (!peer) {
            peer = room.attach(msg.name, msg.pin, emit, () => ws.close(1000, "Ended"), msg.watch === true);
            clearTimeout(limit);
            const mode = installer?.consume(msg.name, msg.first, peer.id);
            if (mode && !room.approve(peer.id, mode)) peer.close();
          } else if ("proof" in msg) {
            if (!peer.proof(msg.proof)) throw new Error();
          } else if (Number.isSafeInteger(msg.id) && msg.args && Object.getPrototypeOf(msg.args) === Object.prototype) {
            emit({ type: "result", id: msg.id, reply: peer.request(msg.action, msg.args) });
          } else throw new Error();
        } catch { ws.terminate(); }
      });
    });
  });
  app.listen(port, "127.0.0.1");
  await once(app, "listening");
  const address = app.address();
  if (!address || typeof address === "string") throw new Error("Cannot open local desk");
  port = address.port;
  host = "127.0.0.1:" + port;
  bridge.port = String(port);
  // Never recover a live host's grants when a second start loses the port race.
  try { room = deskRoom(options); }
  catch (error) { app.close(); throw error; }
  if (settings) installer = deskInstaller(settings, bridge, room.remove);
  return { url: "http://" + host, close() {
    personal?.close();
    room.close();
    for (const client of members.clients) client.terminate();
    members.close();
    app.close();
    app.closeAllConnections();
  } };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { key } = jevConfig();
  const engine = deskEngine(deskModel());
  const desk = await startDesk(4317, !!key, desktopOptions(), {
    storage: resolve(root, ".local/desk"), check: checkBrowser,
    native: engine ? { ...engine,
      jev: key && process.env.EGEN_ENABLE_JEV === "1" ? jevClassifier(key) : undefined } : undefined,
  });
  console.log("Egen Swarm · Open " + desk.url + " · Ctrl+C to end all memberships");
  process.once("SIGINT", () => desk.close());
  process.once("SIGTERM", () => desk.close());
}
