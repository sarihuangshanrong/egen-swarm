import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { openStore } from "./database.ts";
import { Sandbox, type ReceiverState } from "./sandbox.ts";
import { SecurityError, validCommand, validatePolicy, type Grant, type SpacePolicy } from "./security.ts";
import { Space, type Command, type PublicEvent, type RoomState } from "./space.ts";

interface Identity {
  space: string;
  thread: string;
  requester: string;
  policy?: SpacePolicy;
}

export class ObserverReplaced extends Error {}

interface Checkpoint {
  format: 1;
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

/**
 * The trusted host owns this object and distributes only scoped handles.
 * Each transaction restores a fresh session so a failed commit cannot leave live handles
 * pointing at uncommitted state. No provider or external operation runs in a transaction.
 */
export class DurableRoom {
  readonly #db: DatabaseSync;
  readonly #key: string;
  readonly #requester: string;
  readonly #bindings = new Map<string, { version: number; controller: AbortController }>();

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
      `);
      this.#transaction(() => {}, true, identity);
    } catch (error) {
      this.close();
      throw error;
    }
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
      if (saved && (saved.format !== 1 || saved.goalRevision !== 1 || saved.requester !== this.#requester)) {
        throw new Error("Incompatible room");
      }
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
          format: 1, goalRevision: 1, requester: this.#requester, policy, eventCount: all.length,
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

  join(name: string, owner: string, grant: Grant) {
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
    return {
      version, invalidated: binding.controller.signal,
      read: () => this.#transaction(({ room }) => bound(room).read(), false),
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
      send: (id: string, command: Command) => this.#transaction(({ room }) => {
        identifier(id);
        const member = bound(room);
        const view = member.read();
        if (!validCommand(command)) return member.send(command); // Use the same rejection and private audit.
        const body = JSON.stringify(command, Object.keys(command).sort());
        const cached = this.#db.prepare(`SELECT command, seq FROM replies
          WHERE room=? AND member=? AND version=? AND id=?`).get(this.#key, name, version, id);
        if (cached) {
          if (cached.command !== body) throw new Error("Command ID reused with different input");
          return view.events[Number(cached.seq) - 1]!;
        }
        const event = member.send(command);
        this.#db.prepare("INSERT INTO replies(room, member, version, id, command, seq) VALUES (?,?,?,?,?,?)")
          .run(this.#key, name, version, id, body, Number(event.id.slice(1)));
        return event;
      }),
      pause: () => this.#changeBinding(name, ({ room }) => bound(room).pause()),
      resume: () => this.#changeBinding(name, ({ room }) => bound(room).resume()),
      leave: () => this.#changeBinding(name, ({ room }) => bound(room).leave()),
    };
  }

  // A private approval client only sees one live membership and grant generation.
  // The trusted host retains grant changes, usage and audit access.
  approvals(name: string, principal: string) {
    const current = ({ room, owners }: Session) => {
      if (owners.get(name) !== principal) throw new Error("Wrong owner");
      const handles = room.handles(name);
      handles.member.read();
      return handles;
    };
    const version = this.#transaction(s => current(s).version, false);
    const bound = (session: Session) => {
      const handles = current(session);
      if (handles.version !== version) throw new Error("Stale approval connection");
      return handles.owner;
    };
    return {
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
