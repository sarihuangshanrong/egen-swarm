import { once } from "node:events";

// A separate synthetic owner. This process only receives its own private requests.
// Its fixture policy is fixed at launch and cannot be changed over the member channel.
const policy = process.argv[2];
if (!process.send || !process.permission || !["deny", "allow-once"].includes(policy ?? "")) {
  throw new Error("Missing private approval policy");
}
let ticket: string | undefined;
let pending: string | undefined;
process.send({ type: "ready" });
while (process.connected) {
  const [request] = await once(process, "message");
  if (request.type === "close") break;
  if (request.type === "connect") {
    process.send(ticket ?? request.ticket);
  } else if (request.type === "bound") {
    ticket = request.ticket;
    process.send({ type: "pending" });
  } else if (request.type === "pending" && request.requests.length === 1) {
    const [item] = request.requests;
    if (item.state !== "pending" || !["clean", "workaround"].includes(item.check)
      || item.generation !== 1 || typeof item.id !== "string" || (pending && item.id !== pending)) {
      throw new Error("Unexpected private request");
    }
    if (!pending) {
      pending = item.id;
      process.send({ type: "reconnect" });
    } else {
      process.send({ type: "decide", id: pending, answer: policy });
      pending = undefined;
    }
  } else throw new Error("Unexpected message");
}
process.disconnect();
