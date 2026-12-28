import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { WebSocketServer } from "ws";
import ts from "typescript";
import { jevConfig } from "../src/jev-config.ts";
import { deskRoom } from "./desk-room.ts";

const root = resolve(import.meta.dirname, "..");
const read = (file: string) => readFileSync(resolve(root, file));
export async function startDesk(port = 4317, configured = !!jevConfig().key) {
  const room = deskRoom();
  const assets = new Map<string, [string, string | Buffer]>([
    ["/", ["text/html", read("web/desk.html")]],
    ["/brand.png", ["image/png", read("docs/assets/egen-swarm.png")]],
    ["/desk.css", ["text/css", read("web/desk.css")]],
    ["/desk.js", ["text/javascript", ts.transpileModule(read("web/desk.ts").toString(), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    }).outputText]],
  ]);
  const members = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false });
  let host = "";
  const app = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
    const fail = (code = 403) => res.writeHead(code).end();
    if (req.headers.host !== host) return fail();
    const asset = assets.get(req.url!);
    if (req.method === "GET" && asset) {
      res.writeHead(200, { "content-type": asset[0] + "; charset=utf-8" }).end(asset[1]);
      return;
    }
    // The owner surface is for this browser on a trusted local machine only.
    if (req.method !== "POST" || req.url !== "/desk" || req.headers.origin !== "http://" + host
      || req.headers["content-type"] !== "application/json" || req.headers["sec-fetch-site"] !== "same-origin") return fail();
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 512) return fail(413);
      }
      const { action, id, mode } = JSON.parse(body);
      if (action === "example") room.example();
      else if (action === "approve") {
        if (!room.approve(id, mode)) return fail(409);
      } else if (action === "remove") {
        if (!room.remove(id)) return fail(409);
      } else if (action !== "state") return fail(400);
      const bridge = { command: process.execPath, strip: /^22\.(?:\d|1[0-7])\./.test(process.versions.node), entry: resolve(root, "adapters/mcp/stdio.ts"), port: String(port) };
      res.writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify({ ...room.state(), configured, bridge }));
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
            peer = room.attach(msg.name, msg.pin, emit, () => ws.terminate());
            clearTimeout(limit);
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
  return { url: "http://" + host, close() {
    room.close();
    for (const client of members.clients) client.terminate();
    members.close();
    app.close();
    app.closeAllConnections();
  } };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const desk = await startDesk();
  console.log("Egen Swarm · Open " + desk.url + " · Ctrl+C to end all memberships");
  process.once("SIGINT", () => desk.close());
  process.once("SIGTERM", () => desk.close());
}
