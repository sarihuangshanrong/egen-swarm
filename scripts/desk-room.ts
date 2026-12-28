import { mkdirSync, readFileSync, writeFileSync, existsSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { nativeListener, turnLimit, type NativeOptions, type Observation } from "./native-listener.ts";
import { deskChecks, recoverChecks } from "./desk-checks.ts";
import type { BrowserCheck } from "./desk-browser.ts";
import type { Runtime } from "./local-runtime.ts";
import { createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, randomUUID, sign, type KeyObject } from "node:crypto";
import { qualified, type Scope } from "../src/space.ts";
import { DurableRoom } from "../src/durable-room.ts";
import { memberAdmission } from "../src/local-adapter.ts";
import type { Grant } from "../src/security.ts";

type Admission = NonNullable<ReturnType<ReturnType<typeof memberAdmission>["approve"]>>;
type Session = NonNullable<ReturnType<Admission["connect"]>>;
type Peer = {
  id: string; name: string; key: KeyObject; code: string; demo: boolean;
  native?: ReturnType<typeof nativeListener>; watch?: boolean; lastEvent?: string;
  mode?: "read" | "volunteer"; admission?: Admission; session?: Session;
  emit: (data: object) => void; end: () => void; expiry?: NodeJS.Timeout;
};

const principal = "Desk";
const publicCode = () => randomBytes(4).toString("hex").toUpperCase();
const normalized = (s: string) => s.normalize("NFKC").toLowerCase();
const signText = (key: KeyObject, text: string) => sign(null, Buffer.from(text), key).toString("hex");

// A single trusted local owner. A display name is never a reconnect credential.
function deskIdentity(dir?: string) {
  if (!dir) return generateKeyPairSync("ed25519");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!lstatSync(dir).isDirectory() || (lstatSync(dir).mode & 0o077)) throw new Error("Use a private desk directory");
  const file = join(dir, "owner.der");
  if (!existsSync(file) && !existsSync(join(dir, "room.sqlite"))) {
    const key = generateKeyPairSync("ed25519").privateKey;
    writeFileSync(file, key.export({ type: "pkcs8", format: "der" }), { mode: 0o600, flag: "wx" });
  }
  if (!lstatSync(file).isFile() || (lstatSync(file).mode & 0o077)) throw new Error("Invalid desk key storage");
  const privateKey = createPrivateKey({ key: readFileSync(file), type: "pkcs8", format: "der" });
  return { privateKey, publicKey: createPublicKey(privateKey) };
}

export function deskRoom(options: { storage?: string; native?: NativeOptions; check?: BrowserCheck } = {}) {
  const owner = deskIdentity(options.storage);
  const room = new DurableRoom(options.storage ? join(options.storage, "room.sqlite") : ":memory:", { space: "local", thread: "release", requester: "Ada",
    ownerKeys: new Map([[principal, owner.publicKey]]) });
  const peers = new Map<string, Peer>();
  const used = new Set(room.recoverDesk(principal).map(normalized));
  recoverChecks(room);
  const checks = options.check && deskChecks(room, principal, options.check, name => {
    const p = [...peers.values()].find(peer => peer.native && peer.name === name);
    if (!p?.session) return;
    return { dispatch: (id, command) => p.session!.request({ type: "send", id, command }).type === "recorded" };
  }, notify);
  if (!used.has("desk")) {
    room.join("Desk", principal, { actions: ["request"], runs: 0, modelCalls: 0, backends: [] });
    used.add("desk");
  }
  const observations: Observation[] = [];
  let closing = false;
  function notify() {
    if (closing) return;
    for (const p of peers.values()) {
      if (!p.session || (!p.native && !p.watch)) continue;
      const result = tool(p, "read", {});
      if (result.type !== "view") continue;
      p.native?.notify(result.view);
      const event = result.view.events.at(-1)!.id;
      if (p.watch && event !== p.lastEvent) {
        p.lastEvent = event;
        p.emit({ type: "update", event });
      }
    }
  }
  function remove(id: string) {
    const p = peers.get(id);
    if (!p) return false;
    peers.delete(id);
    clearTimeout(p.expiry);
    p.native?.stop();
    if (p.mode) room.owner(p.name, principal).revoke();
    p.session?.close();
    p.end();
    if (p.mode) notify();
    return true;
  }
  function expire(p: Peer, ms: number) {
    clearTimeout(p.expiry);
    p.expiry = setTimeout(() => remove(p.id), ms);
    p.expiry.unref();
  }
  function register(name: string, key: KeyObject, emit: Peer["emit"], end: Peer["end"], demo = false) {
    if (peers.size >= 24 || key.asymmetricKeyType !== "ed25519" || key.type !== "public"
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
  function approve(id: string, mode: "read" | "volunteer", engine?: NativeOptions) {
    const p = peers.get(id);
    if (!p || p.mode || !["read", "volunteer"].includes(mode)) return false;
    const backend = engine?.remoteModel ? "remote" : "local";
    const canRequest = !!engine && !!checks;
    const grant: Grant = { actions: mode === "read" ? [] : canRequest ? ["claim", "release", "dispatch", "draft"] : ["claim", "release"],
      runs: canRequest ? 2 : 0, execution: "ask",
      modelCalls: engine ? turnLimit * (engine.jev ? 2 : 1) : 0,
      backends: engine ? engine.jev ? [backend, "jev"] : [backend] : [] };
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
    if (p.watch) notify();
    return true;
  }
  function tool(p: Peer, action: string, args: Record<string, unknown>) {
    if (!peers.has(p.id) || !p.session) return { type: "refused" } as const;
    if (action === "read" && !Object.keys(args).length) return p.session.request({ type: "read" });
    if ((action !== "claim" && action !== "release") || p.mode !== "volunteer"
      || Object.keys(args).length !== 2 || !Object.hasOwn(args, "scope") || !Object.hasOwn(args, "generation")) {
      return { type: "refused" } as const;
    }
    const result = p.session.request({ type: "send", id: randomUUID(),
      command: { type: action, scope: args.scope, generation: args.generation } });
    if (result.type === "recorded") notify();
    return result;
  }
  return {
    canStartPair(withJev: boolean, remaining?: string) {
      const current = [...peers.values()].filter(p => p.native);
      // A request to reconnect one client must not restart a departed peer.
      if (current[0]?.id !== remaining) return false;
      const missing = 2 - current.length;
      return !!options.native && (!withJev || !!options.native.jev) && missing > 0 && peers.size + missing <= 24;
    },
    startNative(runtime: Runtime, withJev = false) {
      if (!options.native || (withJev && !options.native.jev) || !["openclaw", "hermes"].includes(runtime)
        || [...peers.values()].some(p => p.native?.state().runtime === runtime)) return false;
      const engine = { ...options.native, drafts: !!checks, jev: withJev ? options.native.jev : undefined };
      const key = generateKeyPairSync("ed25519");
      const p = register(runtime === "openclaw" ? "OpenClaw" : "Hermes", key.publicKey, () => {}, () => {});
      approve(p.id, "volunteer", engine);
      if (!authenticate(p, signText(key.privateKey, "Egen Swarm local member v1/" + p.admission!.ticket))) {
        remove(p.id);
        return false;
      }
      const binding = room.member(p.name);
      p.native = nativeListener(runtime, engine, {
        read() {
          const result = tool(p, "read", {});
          return result.type === "view" ? result.view : undefined;
        },
        reserve: backend => peers.has(p.id) && binding.reserveAttention(backend),
        claim(scope, generation) {
          if (tool(p, "claim", { scope, generation }).type !== "recorded") return false;
          if (scope === "draft") {
            const posted = p.session!.request({ type: "send", id: randomUUID(),
              command: { type: "draft", text: qualified, sources: ["run/42", "run/43"] } });
            if (posted.type !== "recorded") throw new Error("Draft could not be submitted");
            notify();
          }
          return true;
        },
        record(row) {
          if (observations.length === 48) observations.shift();
          observations.push(row);
        },
      });
      notify();
      return true;
    },
    acceptDraft(version: number) {
      const view = room.view();
      if (!view.draft || view.accepted || view.draft.version !== version || view.draft.disputed
        || view.draft.text !== qualified) return false;
      room.accept("Ada", version);
      notify();
      return true;
    },
    ask(scope: Scope) {
      const view = room.view();
      if (!["clean", "workaround", "draft"].includes(scope) || view.work[scope].phase !== "open") return false;
      if (scope === "draft" && (!checks || view.draft
        || view.work.clean.phase !== "verified" || view.work.workaround.phase !== "verified")) return false;
      room.member("Desk").send(randomUUID(), { type: "request", scope });
      notify();
      return true;
    },
    reviewCheck: (claim: string) => checks?.review(claim) ?? false,
    decideCheck: (id: string, answer: "allow-once" | "deny") => checks?.decide(id, answer) ?? false,
    async idle() {
      await checks?.idle();
      await Promise.all([...peers.values()].map(p => p.native?.idle()));
    },
    state() {
      const view = room.view();
      return { checks: checks?.state(view), persistent: !!options.storage, nativeReady: !!options.native, remoteModel: options.native?.remoteModel,
        jevEnabled: !!options.native?.jev,
        observations: observations.slice(), peers: [...peers.values()].map(p => ({ id: p.id, name: p.name, demo: p.demo, native: p.native?.state(),
        code: p.mode ? undefined : p.code, status: p.session ? p.mode : p.mode ? "connecting" : "pending" })),
        view };
    },
    attach(name: string, pin: string, emit: Peer["emit"], end: Peer["end"], watch = false) {
      const key = createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" });
      const p = register(name, key, emit, end);
      p.watch = watch;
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
      closing = true;
      checks?.close();
      for (const id of peers.keys()) remove(id);
      room.close();
    },
  };
}
