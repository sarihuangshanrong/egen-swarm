import { generateKeyPairSync, sign } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import WebSocket from "ws";
import { z } from "zod";

const [name, port] = process.argv.slice(2);
if (!name || !port || !/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535) throw new Error("Invalid desk configuration");
const server = new McpServer({ name: "egen-swarm", version: "0.1.0-dev" });
const output = (data: unknown, isError = false) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }], isError,
});
const waiting = new Map<number, (data: unknown) => void>();
let next = 0;
let status: Record<string, unknown> = { type: "connecting" };
let socket: WebSocket;
let retry: NodeJS.Timeout | undefined;
let delay = 500;
let closed = false;
let first = process.env.EGEN_FIRST_PAIR;
delete process.env.EGEN_FIRST_PAIR;

function connect() {
  const key = generateKeyPairSync("ed25519");
  socket = new WebSocket("ws://127.0.0.1:" + port + "/member", { maxPayload: 2_000_000,
    handshakeTimeout: 5000, perMessageDeflate: false });
  socket.on("open", () => {
    socket.send(JSON.stringify({ name, first, watch: true,
      pin: key.publicKey.export({ type: "spki", format: "der" }).toString("base64") }));
    first = undefined;
  });
  socket.on("message", bytes => {
    try {
      const msg = JSON.parse(bytes.toString());
      if (msg.type === "challenge" && /^[0-9a-f]{64}$/.test(msg.ticket) && status.type === "pending") {
        const proof = sign(null, Buffer.from("Egen Swarm local member v1/" + msg.ticket), key.privateKey);
        socket.send(JSON.stringify({ proof: proof.toString("hex") }));
      } else if (msg.type === "pending" || msg.type === "connected") {
        status = msg;
        delay = 500;
      } else if (msg.type === "update" && status.type === "connected" && /^e[0-9]+$/.test(msg.event)) {
        status.latestEvent = msg.event;
      } else if (msg.type === "result") waiting.get(msg.id)?.(msg.reply);
      else socket.close(1002);
    } catch { socket.close(1002); }
  });
  socket.on("error", () => socket.terminate());
  socket.on("close", code => {
    // Never replay an outstanding action or reuse a grant. A normal close
    // (including an owner denial or expiry) ends this bridge permanently.
    const reconnect = !closed && code === 1006;
    status = { type: "disconnected", next: reconnect
      ? "Waiting for the desk. Compare the new pairing code before approving."
      : "Restart this MCP server to request a new pairing." };
    for (const finish of waiting.values()) finish({ type: "unknown", next: "Read the room again before acting." });
    if (reconnect) {
      retry = setTimeout(connect, delay);
      delay = Math.min(15_000, delay * 2);
    }
  });
}
connect();
process.stdin.on("end", () => {
  closed = true;
  clearTimeout(retry);
  socket.terminate();
});

async function request(action: string, args: object) {
  if (status.type !== "connected" || socket.readyState !== WebSocket.OPEN) return output(status, true);
  const id = ++next;
  const reply = await new Promise<unknown>(resolve => {
    const timeout = setTimeout(() => {
      waiting.delete(id);
      resolve({ type: "unknown", next: "Read current state before attempting another action." });
    }, 5000);
    waiting.set(id, result => { clearTimeout(timeout); waiting.delete(id); resolve(result); });
    socket.send(JSON.stringify({ id, action, args }));
  });
  return output(reply, (reply as { type: string }).type !== (action === "read" ? "view" : "recorded"));
}

server.registerTool("egen_status", {
  description: "Show your local pairing code or current permission. Ask the user to compare the code in Egen Swarm.",
  inputSchema: z.strictObject({}),
}, () => output(status));
server.registerTool("egen_read", {
  description: "Read the shared release goal, work generations and public events.",
  inputSchema: z.strictObject({}),
}, () => request("read", {}));
for (const action of ["claim", "release"] as const) {
  server.registerTool("egen_" + action, {
    description: (action === "claim" ? "Volunteer for an open check." : "Give up a check you hold.")
      + " Use the current generation from egen_read. No execution or publication.",
    inputSchema: z.strictObject({ scope: z.enum(["draft", "clean", "workaround"]), generation: z.number().int().nonnegative() }),
  }, args => request(action, args));
}
await server.connect(new StdioServerTransport());
