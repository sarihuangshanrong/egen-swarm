import { createPublicKey, generateKeyPairSync, randomBytes, randomUUID, sign, type KeyObject } from "node:crypto";
import { DurableRoom } from "../src/durable-room.ts";
import { memberAdmission } from "../src/local-adapter.ts";
import type { Grant } from "../src/security.ts";

type Admission = NonNullable<ReturnType<ReturnType<typeof memberAdmission>["approve"]>>;
type Session = NonNullable<ReturnType<Admission["connect"]>>;
type Peer = {
  id: string; name: string; key: KeyObject; code: string; demo: boolean;
  mode?: "read" | "volunteer"; admission?: Admission; session?: Session;
  emit: (data: object) => void; end: () => void; expiry?: NodeJS.Timeout;
};

const principal = "Desk";
const publicCode = () => randomBytes(4).toString("hex").toUpperCase();
const normalized = (s: string) => s.normalize("NFKC").toLowerCase();
const signText = (key: KeyObject, text: string) => sign(null, Buffer.from(text), key).toString("hex");

// A single trusted local owner. A display name is never a reconnect credential.
export function deskRoom() {
  const owner = generateKeyPairSync("ed25519");
  const room = new DurableRoom(":memory:", { space: "local", thread: "release", requester: "Ada",
    ownerKeys: new Map([[principal, owner.publicKey]]) });
  const peers = new Map<string, Peer>();
  const used = new Set<string>();
  function remove(id: string) {
    const p = peers.get(id);
    if (!p) return false;
    peers.delete(id);
    clearTimeout(p.expiry);
    if (p.mode) room.owner(p.name, principal).revoke();
    p.session?.close();
    p.end();
    return true;
  }
  function expire(p: Peer, ms: number) {
    clearTimeout(p.expiry);
    p.expiry = setTimeout(() => remove(p.id), ms);
    p.expiry.unref();
  }
  function register(name: string, key: KeyObject, emit: Peer["emit"], end: Peer["end"], demo = false) {
    if (peers.size >= 24 || used.size >= 256 || key.asymmetricKeyType !== "ed25519" || key.type !== "public"
      || typeof name !== "string" || !/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,29}$/u.test(name)
      || ["ada", "sandbox", "journal", "timer"].includes(normalized(name))) throw new Error("Invalid request");
    let label = name, n = 1;
    while (used.has(normalized(label)) || [...peers.values()].some(p => normalized(p.name) === normalized(label))) {
      label = name + "-" + ++n;
    }
    const p: Peer = { id: randomUUID(), name: label, key, code: publicCode(), emit, end, demo };
    peers.set(p.id, p);
    expire(p, 300_000);
    emit({ type: "pending", name: p.name, code: p.code });
    return p;
  }
  function approve(id: string, mode: "read" | "volunteer") {
    const p = peers.get(id);
    if (!p || p.mode || !["read", "volunteer"].includes(mode)) return false;
    const grant: Grant = { actions: mode === "read" ? [] : ["claim", "release"], runs: 0, modelCalls: 0, backends: [] };
    room.join(p.name, principal, grant);
    used.add(normalized(p.name));
    p.mode = mode;
    const entry = memberAdmission(room, p.name, principal, owner.publicKey, p.key, Date.now() + 3_600_000);
    p.admission = entry.approve(signText(owner.privateKey, entry.statement))!;
    expire(p, 10_000);
    p.emit({ type: "challenge", ticket: p.admission.ticket });
    return true;
  }
  function authenticate(p: Peer, proof: unknown) {
    if (!p.admission || p.session || !peers.has(p.id)) return false;
    p.session = p.admission.connect(p.admission.ticket, proof);
    if (!p.session) return false;
    expire(p, 3_599_000);
    p.emit({ type: "connected", name: p.name, mode: p.mode });
    return true;
  }
  function tool(p: Peer, action: string, args: Record<string, unknown>) {
    if (!peers.has(p.id) || !p.session) return { type: "refused" } as const;
    if (action === "read" && !Object.keys(args).length) return p.session.request({ type: "read" });
    if ((action !== "claim" && action !== "release") || p.mode !== "volunteer"
      || Object.keys(args).length !== 2 || !Object.hasOwn(args, "scope") || !Object.hasOwn(args, "generation")) {
      return { type: "refused" } as const;
    }
    return p.session.request({ type: "send", id: randomUUID(),
      command: { type: action, scope: args.scope, generation: args.generation } });
  }
  return {
    state() {
      return { peers: [...peers.values()].map(p => ({ id: p.id, name: p.name, demo: p.demo,
        code: p.mode ? undefined : p.code, status: p.session ? p.mode : p.mode ? "connecting" : "pending" })),
        view: room.view() };
    },
    attach(name: string, pin: string, emit: Peer["emit"], end: Peer["end"]) {
      const key = createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
      const p = register(name, key, emit, end);
      return {
        id: p.id,
        close: () => remove(p.id),
        proof: (value: unknown) => authenticate(p, value),
        request: (action: string, args: Record<string, unknown>) => tool(p, action, args),
      };
    },
    example() {
      const key = generateKeyPairSync("ed25519");
      const p = register("Pip", key.publicKey, () => {}, () => {}, true);
      approve(p.id, "volunteer");
      authenticate(p, signText(key.privateKey, "Egen Swarm local member v1/" + p.admission!.ticket));
      const result = tool(p, "read", {});
      if (result.type === "view") {
        for (const scope of ["clean", "workaround", "draft"] as const) {
          const item = result.view.work[scope];
          if (item.phase === "open") {
            tool(p, "claim", { scope, generation: item.generation });
            break;
          }
        }
      }
    },
    approve, remove,
    close() {
      for (const id of peers.keys()) remove(id);
      room.close();
    },
  };
}
