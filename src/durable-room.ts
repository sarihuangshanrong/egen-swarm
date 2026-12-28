import { createPublicKey, randomUUID, type KeyObject } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { sharedAccount } from "./shared-account.ts";
import { openStore } from "./database.ts";
import { Sandbox, type ReceiverState } from "./sandbox.ts";
import { SecurityError, validCommand, validatePolicy, type Grant, type SpacePolicy } from "./security.ts";
import { Space, type Command, type PublicEvent, type RoomState } from "./space.ts";

interface Identity {
  space: string;
  thread: string;
  requester: string;
  policy?: SpacePolicy;
  /** Trusted provisioning at room creation. Existing rooms retain their original mode. */
  ownerKeys?: ReadonlyMap<string, KeyObject>;
  purpose?: string;
}

export class ObserverReplaced extends Error {}

interface Checkpoint {
  format: 1 | 2 | 4;
  ownerKeys?: [string, string][];
  purpose?: string;
  goalRevision: 1;
  requester: string;
  policy: SpacePolicy;
  eventCount: number;
  state: RoomState;
  receiver: ReceiverState;
  owners: [string, string][];
}

interface Session {
  room: Space;
  receiver: Sandbox;
  owners: Map<string, string>;
}

function identifier(value: string) {
  if (typeof value !== "string" || !/^[\p{L}\p{N}_.-]{1,96}$/u.test(value)) throw new Error("Invalid identifier");
  return value;
}

function encodeOwner(key: KeyObject) {
  if (key.type !== "public" || key.asymmetricKeyType !== "ed25519") throw new Error("Invalid owner key");
  return key.export({ type: "spki", format: "der" }).toString("base64");
}

function roster(keys: ReadonlyMap<string, KeyObject>) {
  const pins = [...keys].map(([name, key]) => [identifier(name), encodeOwner(key)] as [string, string]);
  if (!pins.length || new Set(pins.map(([, pin]) => pin)).size !== pins.length) throw new Error("Invalid owner roster");
  return pins.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
}

function readRoster(saved: Checkpoint) {
  if (saved.format === 1 && saved.ownerKeys === undefined) return;
  if (saved.format === 1 || !Array.isArray(saved.ownerKeys)) throw new Error("Invalid owner roster");
  const keys = new Map(saved.ownerKeys.map(([name, pin]) =>
    [name, createPublicKey({ key: Buffer.from(pin, "base64"), type: "spki", format: "der" })]));
  const pins = roster(keys);
  if (JSON.stringify(pins) !== JSON.stringify(saved.ownerKeys)
    || saved.owners.some(([, principal]) => !keys.has(principal))) throw new Error("Invalid owner roster");
  return pins;
}

/**
 * The trusted host owns this object and distributes only scoped handles.
 * Each transaction restores a fresh session so a failed commit cannot leave live handles
 * pointing at uncommitted state. No provider or external operation runs in a transaction.
 */
export class DurableRoom {
  readonly #db: DatabaseSync;
  readonly #key: string;
  readonly #requester: string;
  #pins?: [string, string][];
  #account?: ReturnType<typeof sharedAccount>;
  #purpose?: string;
  get #format() { return this.#account ? 4 : this.#pins ? 2 : 1; }
  readonly #bindings = new Map<string, { version: number; controller: AbortController; client?: AbortController }>();

  constructor(file: string, identity: Identity) {
    this.#key = JSON.stringify([identifier(identity.space), identifier(identity.thread)]);
    this.#requester = identifier(identity.requester);
    this.#db = openStore(file);
    try {
      this.#db.exec(`
        PRAGMA busy_timeout = 5000;
        PRAGMA synchronous = FULL;
        CREATE TABLE IF NOT EXISTS rooms (
          room TEXT PRIMARY KEY, checkpoint TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS events (
          room TEXT NOT NULL, seq INTEGER NOT NULL, event TEXT NOT NULL, PRIMARY KEY(room, seq)
        );
        CREATE TABLE IF NOT EXISTS replies (
          room TEXT NOT NULL, member TEXT NOT NULL, version INTEGER NOT NULL, id TEXT NOT NULL,
          command TEXT NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY(room, member, version, id)
        );
        CREATE TABLE IF NOT EXISTS clean_observers (
          room TEXT NOT NULL, member TEXT NOT NULL, connection TEXT NOT NULL,
          PRIMARY KEY(room, member)
        );
        CREATE TABLE IF NOT EXISTS client_connections (
          room TEXT NOT NULL, member TEXT NOT NULL, channel TEXT NOT NULL, connection TEXT NOT NULL,
          PRIMARY KEY(room, member, channel)
        );
      `);
      this.#transaction(() => {}, true, identity);
    } catch (error) {
      this.close();
      throw error;
    }
  }

  // Keep the full audience inside the host transaction. Only members who
  // explicitly assent are named in the public review.
  #participants(space: string) {
    const goals = this.#db.prepare("SELECT thread FROM organization_goals WHERE space=? ORDER BY seq").all(space);
    const lookup = this.#db.prepare("SELECT checkpoint FROM rooms WHERE room=?");
    return goals.flatMap(row => {
      const thread = String(row.thread);
      const saved: Checkpoint = JSON.parse(String(lookup.get(JSON.stringify([space, thread]))?.checkpoint));
      if (saved.format !== 4 || saved.purpose !== this.#purpose
        || JSON.stringify(saved.ownerKeys) !== JSON.stringify(this.#pins)) throw new Error("Different organization");
      const owners = new Map(saved.owners);
      return saved.state.members.map(({ name, active, version }) => {
        const principal = owners.get(name);
        if (!principal) throw new Error("Unknown owner");
        return { thread, actor: name, principal, active, version };
      });
    });
  }

  #transaction<T>(run: (session: Session) => T, write = true, initial?: Identity): T {
    const db = this.#db;
    db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
    let result!: T;
    let denial: SecurityError | undefined;
    try {
      const row = db.prepare("SELECT checkpoint FROM rooms WHERE room=?").get(this.#key);
      const saved: Checkpoint | undefined = row ? JSON.parse(String(row.checkpoint)) : undefined;
      if (!saved && !initial) throw new Error("Missing room");
      if (saved && Number(saved.format) === 3) throw new Error("Shared room requires an offline upgrade");
      if (saved && (![1, 2, 4].includes(saved.format) || (saved.format === 4) !== (saved.purpose !== undefined)
        || saved.goalRevision !== 1 || saved.requester !== this.#requester)) {
        throw new Error("Incompatible room");
      }
      if (initial) {
        const requested = initial.ownerKeys && roster(initial.ownerKeys);
        this.#pins = saved ? readRoster(saved) : requested;
        if (requested && JSON.stringify(requested) !== JSON.stringify(this.#pins)) throw new Error("Owner roster differs");
        this.#purpose = saved ? saved.purpose : initial.purpose;
        if (initial.purpose !== undefined && initial.purpose !== this.#purpose) throw new Error("Different purpose");
        if (this.#purpose !== undefined) {
          if (!this.#pins) throw new Error("Owner roster required");
          const { space, thread } = initial;
          this.#account = sharedAccount(db, space, thread, this.#purpose, "v4/" + JSON.stringify(this.#pins), !saved,
            () => this.#participants(space));
        }
      } else if (saved?.format !== this.#format
        || saved.purpose !== this.#purpose || JSON.stringify(saved.ownerKeys) !== JSON.stringify(this.#pins)) throw new Error("Owner roster changed");
      const policy = validatePolicy(saved?.policy ?? initial?.policy ?? {});
      if (initial?.policy && JSON.stringify(policy) !== JSON.stringify(initial.policy)) {
        throw new Error("Existing policy differs");
      }
      const events = db.prepare("SELECT event FROM events WHERE room=? ORDER BY seq").all(this.#key)
        .map(row => JSON.parse(String(row.event)) as PublicEvent);
      if (events.length !== (saved?.eventCount ?? 0) || events.some((e, i) => e.id !== "e" + (i + 1))) {
        throw new Error("Inconsistent event sequence");
      }
      const receiver = new Sandbox(saved?.receiver);
      const room = saved ? Space.recover(this.#requester, receiver, policy, saved.state, events)
        : new Space(this.#requester, receiver, policy);
      const owners = new Map(saved?.owners);
      try {
        result = run({ room, receiver, owners });
      } catch (error) {
        // A refused dispatch can create a pending approval. Commit this and its private audit
        // before returning the refusal. Other exceptions roll the whole transition back.
        if (!(error instanceof SecurityError) || !write) throw error;
        denial = error;
      }
      if (write && (!initial || !saved)) {
        const all = room.view().events;
        const append = db.prepare("INSERT INTO events(room, seq, event) VALUES (?, ?, ?)");
        for (let i = events.length; i < all.length; i++) append.run(this.#key, i + 1, JSON.stringify(all[i]));
        const checkpoint: Checkpoint = {
          format: this.#format, ownerKeys: this.#pins, purpose: this.#purpose,
          goalRevision: 1, requester: this.#requester, policy, eventCount: all.length,
          state: room.checkpoint(), receiver: receiver.checkpoint(), owners: [...owners],
        };
        db.prepare(`INSERT INTO rooms(room, checkpoint) VALUES (?, ?)
          ON CONFLICT(room) DO UPDATE SET checkpoint=excluded.checkpoint`).run(this.#key, JSON.stringify(checkpoint));
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    if (denial) throw denial;
    return result;
  }

  // The host retains its administrative handles. Transport adapters must
  // match an independently provisioned public key before issuing a challenge.
  #checkOwner(principal: string | undefined, key?: KeyObject) {
    if (!this.#pins) return;
    const pin = this.#pins.find(([name]) => name === principal)?.[1];
    if (!pin || !key || pin !== encodeOwner(key)) throw new Error("Owner key required");
  }

  join(name: string, owner: string, grant: Grant) {
    if (this.#pins && !this.#pins.some(([name]) => name === owner)) throw new Error("Unknown room owner");
    this.#transaction(({ room, owners }) => {
      room.join(name, grant);
      owners.set(name, identifier(owner));
    });
  }

  // Close local observers only after the change commits. Handles still check the
  // persisted version on each read because another host may also change the grant.
  #changeBinding(name: string, change: (session: Session) => void) {
    this.#transaction(change);
    const old = this.#bindings.get(name);
    this.#bindings.delete(name);
    old?.controller.abort();
  }

  // Capture the current connection at admission. A valid ticket may replace only
  // that connection. Check the persisted ID inside each read or write transaction.
  #client(name: string, channel: "member" | "approval", validate: (session: Session) => void) {
    const active = () => this.#db.prepare("SELECT connection FROM client_connections WHERE room=? AND member=? AND channel=?")
      .get(this.#key, name, channel)?.connection;
    const previous = this.#transaction(session => {
      validate(session);
      return active();
    }, false);
    let connection: string | undefined;
    return {
      connect: () => {
        const next = randomUUID();
        this.#transaction(session => {
          validate(session);
          if (active() !== (connection ?? previous)) throw new Error("Stale client connection");
          this.#db.prepare(`INSERT INTO client_connections(room,member,channel,connection) VALUES (?,?,?,?)
            ON CONFLICT(room,member,channel) DO UPDATE SET connection=excluded.connection`).run(this.#key, name, channel, next);
        });
        connection = next;
      },
      check: () => {
        if (!connection || active() !== connection) throw new Error("Stale client connection");
      },
    };
  }

  // Host only. Use the persisted ownership and grant version when asking for
  // enrollment. Never take a room identity from the connecting client.
  memberScope(name: string, principal: string) {
    return this.#transaction(({ room, owners }) => {
      if (owners.get(name) !== principal) throw new Error("Wrong owner");
      const { version, member, owner } = room.handles(name);
      member.read();
      const [space, thread] = JSON.parse(this.#key) as [string, string];
      return { space, thread, name, principal, version, grant: owner.grant() };
    }, false);
  }

  // Only the exclusive desk host calls this on startup, after binding its
  // listening port. Never inherit a previous process's live memberships.
  recoverDesk(principal: string) {
    return this.#transaction(({ room, owners }) => {
      if (Array.from(owners.values()).some(id => id !== principal)) throw new Error("Different desk owner");
      const members = room.checkpoint().members;
      for (const member of members) {
        if (member.active !== "left" && member.name !== "Desk") room.handles(member.name).owner.revoke();
      }
      return members.map(member => member.name);
    });
  }

  member(name: string, expectedVersion?: number) {
    const version = this.#transaction(({ room }) => room.handles(name).version, false);
    if (expectedVersion !== undefined && version !== expectedVersion) throw new Error("Stale membership");
    const previous = this.#bindings.get(name);
    const binding = previous?.version === version ? previous : { version, controller: new AbortController() };
    if (previous !== binding) {
      this.#bindings.set(name, binding);
      previous?.controller.abort();
    }
    const bound = (room: Space) => {
      const value = room.handles(name);
      if (value.version !== version) throw new Error("Stale membership");
      return value.member;
    };
    const coverage = (check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      bound(room).read();
      return room.handles(name).coverage();
    }, false);
    const disclose = (revision: number, clean: number, check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      bound(room).read();
      return room.handles(name).disclose(revision, clean);
    });
    const account = (check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      bound(room).read();
      if (!this.#account) throw new Error("No shared account");
      return this.#account.read();
    }, false);
    const share = (id: string, input: unknown, check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      const view = bound(room).read();
      if (!this.#account) throw new Error("No shared account");
      return this.#account.share(name, version, identifier(id), input, view.events, room.handles(name).authorizeShare);
    });
    const interpret = (id: string, input: unknown, check?: () => void) => this.#transaction(({ room, receiver }) => {
      check?.();
      const view = bound(room).read();
      if (!this.#account) throw new Error("No shared account");
      return this.#account.interpret(name, version, identifier(id), input, view.events, receiver, room.handles(name).authorizeShare);
    });
    const consider = (input: unknown, check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      bound(room).read();
      if (!this.#account) throw new Error("No shared account");
      return this.#account.consider(name, version, input, room.handles(name).authorizeShare);
    });
    const discuss = (input: unknown, check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      bound(room).read();
      const account = this.#account;
      if (!account) throw new Error("No shared account");
      const [space] = JSON.parse(this.#key) as [string, string];
      const authorize = room.handles(name).authorizeShare;
      return account.discuss({
        actor: name, version, authorize,
        active: (origin, actor, generation) => {
          // Read the author's grant in the same transaction as publication.
          const row = this.#db.prepare("SELECT checkpoint FROM rooms WHERE room=?")
            .get(JSON.stringify([space, origin]));
          if (!row) return false;
          const saved: Checkpoint = JSON.parse(String(row.checkpoint));
          const author = saved.state.members.find(m => m.name === actor);
          return saved.format === 4 && saved.purpose === this.#purpose
            && JSON.stringify(saved.ownerKeys) === JSON.stringify(this.#pins)
            && author?.active === "joined" && author.version === generation
            && author.grant.actions.includes("share") && !saved.policy.deny?.includes("share");
        },
        publish: (proposal, practice) => account.publish(name, version, proposal, practice, authorize),
      }, input);
    });
    const reply = (id: string) => this.#db.prepare(`SELECT command, seq FROM replies
      WHERE room=? AND member=? AND version=? AND id=?`).get(this.#key, name, version, identifier(id));
    // A missing reply must never fall through to dispatch, even with an unused approval.
    type Dispatch = Extract<Command, { type: "dispatch" }>;
    const receipt = (id: string, command: Dispatch, check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      const view = bound(room).read();
      const saved = reply(id);
      if (!saved || command?.type !== "dispatch" || !validCommand(command)
        || saved.command !== JSON.stringify(command, Object.keys(command).sort())) throw new Error("Missing dispatch");
      const event = view.events[Number(saved.seq) - 1];
      if (!event || event.type !== "sandbox.dispatched" || event.actor !== name) throw new Error("Missing dispatch");
      return event;
    }, false);
    const send = (id: string, command: Command, check?: () => void) => this.#transaction(({ room }) => {
      check?.();
      identifier(id);
      const member = bound(room);
      const view = member.read();
      if (!validCommand(command)) return member.send(command); // Use the same rejection and private audit.
      const body = JSON.stringify(command, Object.keys(command).sort());
      const cached = reply(id);
      if (cached) {
        if (cached.command !== body) throw new Error("Command ID reused with different input");
        return view.events[Number(cached.seq) - 1]!;
      }
      const event = member.send(command);
      this.#db.prepare("INSERT INTO replies(room, member, version, id, command, seq) VALUES (?,?,?,?,?,?)")
        .run(this.#key, name, version, id, body, Number(event.id.slice(1)));
      return event;
    });
    return {
      version, invalidated: binding.controller.signal,
      reserveAttention: (backend: "local" | "remote" | "jev") => this.#transaction(({ room }) =>
        bound(room).permit().reserve(backend)),
      read: () => this.#transaction(({ room }) => bound(room).read(), false),
      coverage: () => coverage(),
      disclose: (revision: number, clean: number) => disclose(revision, clean),
      interpret: (id: string, input: unknown) => interpret(id, input),
      consider: (input: unknown) => consider(input),
      discuss: (input: unknown) => discuss(input),
      account: () => account(),
      share: (id: string, input: unknown) => share(id, input),
      send: (id: string, command: Command) => send(id, command),
      receipt: (id: string, command: Dispatch) => receipt(id, command),
      client: (checkAdmission?: () => void, ownerKey?: KeyObject) => {
        const session = this.#client(name, "member", ({ room, owners }) => {
          this.#checkOwner(owners.get(name), ownerKey);
          checkAdmission?.();
          bound(room).read();
        });
        const check = () => {
          checkAdmission?.();
          session.check();
        };
        let invalidated: AbortSignal | undefined;
        return {
          connect: () => {
            // A failed connection must leave the current turn intact.
            session.connect();
            const previous = binding.client;
            binding.client = new AbortController();
            invalidated = AbortSignal.any([binding.controller.signal, binding.client.signal]);
            previous?.abort();
          },
          get invalidated() { return invalidated; },
          read: () => this.#transaction(({ room }) => {
            check();
            return bound(room).read();
          }, false),
          receipt: (id: string, command: Dispatch) => receipt(id, command, check),
          coverage: () => coverage(check),
          disclose: (revision: number, clean: number) => disclose(revision, clean, check),
          interpret: (id: string, input: unknown) => interpret(id, input, check),
          consider: (input: unknown) => consider(input, check),
          discuss: (input: unknown) => discuss(input, check),
          account: () => account(check),
          share: (id: string, input: unknown) => share(id, input, check),
          send: (id: string, command: Command) => send(id, command, check),
        };
      },
      // The host replaces only this member's clean-check observer. No decision,
      // private note or pending work is stored, and a crash leaves no lock to expire.
      connectObserver: () => {
        const connection = randomUUID();
        this.#transaction(({ room }) => {
          bound(room).read();
          this.#db.prepare(`INSERT INTO clean_observers(room,member,connection) VALUES (?,?,?)
            ON CONFLICT(room,member) DO UPDATE SET connection=excluded.connection`).run(this.#key, name, connection);
        });
        return {
          version, invalidated: binding.controller.signal,
          read: () => this.#transaction(({ room }) => {
            const view = bound(room).read();
            const row = this.#db.prepare("SELECT connection FROM clean_observers WHERE room=? AND member=?")
              .get(this.#key, name);
            if (!row) throw new Error("Missing observer connection");
            if (row.connection !== connection) throw new ObserverReplaced();
            return view;
          }, false),
        };
      },
      pause: () => this.#changeBinding(name, ({ room }) => bound(room).pause()),
      resume: () => this.#changeBinding(name, ({ room }) => bound(room).resume()),
      leave: () => this.#changeBinding(name, ({ room }) => bound(room).leave()),
    };
  }

  // A private approval client only sees one live membership and grant generation.
  // The trusted host retains grant changes, usage and audit access.
  approvals(name: string, principal: string, ownerKey?: KeyObject) {
    this.#checkOwner(principal, ownerKey);
    const current = ({ room, owners }: Session) => {
      if (owners.get(name) !== principal) throw new Error("Wrong owner");
      const handles = room.handles(name);
      handles.member.read();
      return handles;
    };
    const version = this.#transaction(s => current(s).version, false);
    const authorized = (session: Session) => {
      const handles = current(session);
      if (handles.version !== version) throw new Error("Stale approval connection");
      return handles.owner;
    };
    const client = this.#client(name, "approval", authorized);
    const bound = (session: Session) => {
      client.check();
      return authorized(session);
    };
    return {
      connect: client.connect,
      pending: () => this.#transaction(s => bound(s).pending(), false),
      decide: (id: string, answer: "allow-once" | "deny") => this.#transaction(s => bound(s).decide(id, answer)),
    };
  }

  owner(name: string, principal: string) {
    const bound = ({ room, owners }: Session) => {
      if (owners.get(name) !== principal) throw new Error("Wrong owner");
      return room.handles(name).owner;
    };
    return {
      pending: () => this.#transaction(s => bound(s).pending(), false),
      usage: () => this.#transaction(s => bound(s).usage(), false),
      audit: () => this.#transaction(s => bound(s).audit(), false),
      decide: (id: string, answer: "allow-once" | "deny") => this.#transaction(s => bound(s).decide(id, answer)),
      revise: (grant: Grant) => this.#changeBinding(name, s => bound(s).revise(grant)),
      revoke: () => this.#changeBinding(name, s => bound(s).revoke()),
    };
  }

  view() { return this.#transaction(({ room }) => room.view(), false); }
  requestEvidence(requester: string, after: string) {
    this.#transaction(({ room }) => room.requestEvidence(requester, after));
  }
  review(minute: number) { this.#transaction(({ room }) => room.review(minute)); }
  accept(requester: string, version: number) {
    this.#transaction(({ room }) => room.accept(requester, version));
  }
  resolve(id: string, outcome: "completed" | "cancelled") {
    this.#transaction(({ receiver }) => receiver.resolve(id, outcome));
  }
  reconcile(id: string) { this.#transaction(({ room }) => room.reconcile(id)); }
  get executions() { return this.#transaction(({ receiver }) => receiver.executions, false); }
  close() {
    this.#db.close();
    for (const { controller } of this.#bindings.values()) controller.abort();
    this.#bindings.clear();
  }
}
