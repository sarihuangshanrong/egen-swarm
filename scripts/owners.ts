import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { ownerRoom } from "./owner-room.ts";
import { checkBrowser, type BrowserCheck } from "./desk-browser.ts";

export async function startOwners(port = 4318, check: BrowserCheck = checkBrowser) {
  const read = (path: string) => readFileSync(resolve(import.meta.dirname, "../" + path));
  const html = read("web/owners.html");
  const logo = read("docs/assets/egen-swarm.png");
  const style = read("web/desk.css").toString();
  const script = ts.transpileModule(read("web/owners.ts").toString(), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const digest = (text: string) => "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
  const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; img-src data:; style-src "
    + digest(style) + "; script-src " + digest(script);
  const portable = html.toString()
    .replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
    .replace('<link rel="icon" href="/brand.png">', "")
    .replace("/brand.png", () => "data:image/png;base64," + logo.toString("base64"))
    .replace('<link rel="stylesheet" href="/desk.css">', () => "<style>" + style + "</style>")
    .replace('<script type="module" src="/owners.js"></script>', () => '<script type="module">' + script + "</script>");
  const assets = new Map<string, [string, Buffer | string]>([
    ["/", ["text/html", html]], ["/sign", ["text/html", html]],
    ["/owner.html", ["text/html", portable]], ["/brand.png", ["image/png", logo]],
    ["/desk.css", ["text/css", style]], ["/owners.js", ["text/javascript", script]],
  ]);
  let host = "";
  let active: { token: string; ready: ReturnType<typeof ownerRoom> } | undefined;
  const app = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; connect-src "
      + (req.url === "/sign" ? "'none'" : "'self'"));
    const fail = (code = 403) => res.writeHead(code).end();
    if (req.headers.host !== host) return fail();
    const asset = assets.get(req.url!);
    if (req.method === "GET" && asset) {
      if (req.url === "/owner.html") res.setHeader("Content-Disposition", 'attachment; filename="egen-owner.html"');
      res.writeHead(200, { "content-type": asset[0] + "; charset=utf-8" }).end(asset[1]);
      return;
    }
    if (req.method !== "POST" || req.url !== "/room" || req.headers.origin !== "http://" + host
      || req.headers["sec-fetch-site"] !== "same-origin" || req.headers["content-type"] !== "application/json") return fail();
    const send = (data: object) => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(data));
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) return fail(413);
      }
      const command = JSON.parse(body);
      if (!Array.isArray(command) || command.length !== 2) return fail(400);
      const [action, value] = command;
      if (action === "start" && Array.isArray(value)) {
        const previous = active;
        if (previous) {
          const live = await previous.ready.then(room => {
            try { room.state(); return true; } catch { return false; }
          }, () => false);
          if (live || active !== previous) return fail(409);
        }
        const session = { token: randomBytes(32).toString("hex"), ready: ownerRoom(value, check) };
        active = session;
        const room = await session.ready;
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
      const result = action === "reply" ? await room.respond(value)
        : action === "accept" ? room.accept(value) : action === "state" && value === null ? room.state() : undefined;
      return result ? send(result) : fail(409);
    } catch { fail(400); }
  });
  app.listen(port, "127.0.0.1");
  await once(app, "listening");
  const address = app.address();
  if (!address || typeof address === "string") throw new Error("No loopback address");
  host = "127.0.0.1:" + address.port;
  return { url: "http://" + host, async close() {
    app.close();
    app.closeAllConnections();
    await active?.ready.then(room => room.close(), () => {});
  } };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const app = await startOwners();
  console.log("Egen Swarm · Requester " + app.url + " · Owner " + app.url + "/sign");
  process.once("SIGINT", () => void app.close());
  process.once("SIGTERM", () => void app.close());
}
