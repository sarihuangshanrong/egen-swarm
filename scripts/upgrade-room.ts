import { mkdirSync, renameSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { backup, DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { checkAccountSchema, initializeDiscussions } from "../src/shared-account.ts";
import { DurableRoom } from "../src/durable-room.ts";

// The source is offline and opened read-only. Never publish a partial
// destination. The caller chooses when to start the new installation.
export async function upgradeRoom(source: string, destination: string) {
  const dir = resolve(destination);
  const scratch = join(dir, "incomplete.sqlite");
  const ready = join(dir, "room.sqlite");
  mkdirSync(dir, { mode: 0o700 });
  try {
    const old = new DatabaseSync(resolve(source), { readOnly: true });
    try { await backup(old, scratch); } finally { old.close(); }
    const db = new DatabaseSync(scratch);
    const identities: { space: string; thread: string; requester: string }[] = [];
    let changed = 0;
    try {
      if (db.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok") throw new Error("Damaged store");
      db.exec("BEGIN IMMEDIATE");
      const rooms = db.prepare("SELECT room, checkpoint FROM rooms").all();
      if (!rooms.length) throw new Error("Missing rooms");
      const organizations = new Map<string, string>();
      let current = false;
      for (const row of rooms) {
        const [space, thread] = JSON.parse(String(row.room));
        const saved = JSON.parse(String(row.checkpoint));
        if (JSON.stringify([space, thread]) !== row.room || ![1, 2, 3, 4].includes(saved.format)) {
          throw new Error("Incompatible room");
        }
        identities.push({ space, thread, requester: saved.requester });
        if (saved.format === 4) current = true;
        if (saved.format !== 3) continue;
        const roster = JSON.stringify(saved.ownerKeys);
        if (!Array.isArray(saved.ownerKeys) || !saved.purpose
          || (organizations.has(space) && organizations.get(space) !== roster)) throw new Error("Invalid roster");
        organizations.set(space, roster);
        db.prepare("UPDATE rooms SET checkpoint=json_set(checkpoint,'$.format',4) WHERE room=?").run(String(row.room));
        changed++;
      }
      for (const [space, roster] of organizations) {
        const result = db.prepare("UPDATE organizations SET roster=? WHERE space=? AND roster=?")
          .run("v4/" + roster, space, roster);
        if (result.changes !== 1) throw new Error("Different organization");
      }
      // Reject a damaged store before opening the normal constructor, which
      // can initialize absent tables for a brand-new room.
      const tables = ["events", "replies", "client_connections", "clean_observers"];
      if (current) checkAccountSchema(db);
      if (organizations.size) {
        initializeDiscussions(db);
        tables.push("organizations", "organization_goals", "contributions");
      }
      const exists = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?");
      if (tables.some(name => !exists.get(name))) throw new Error("Missing room data");
      db.exec("COMMIT");
    } finally { db.close(); }
    for (const identity of identities) {
      const room = new DurableRoom(scratch, identity);
      try { room.view(); } finally { room.close(); }
    }
    renameSync(scratch, ready);
    return { rooms: identities.length, changed };
  } catch (error) {
    // The new private directory belongs to this attempt alone.
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , source, directory] = process.argv;
  if (!source || !directory || process.argv.length !== 4) {
    console.error("Usage: npm run upgrade:room -- STOPPED_ROOM_DB NEW_DIRECTORY");
    process.exitCode = 1;
  } else {
    try {
      const { rooms, changed } = await upgradeRoom(source, directory);
      console.log("Verified", rooms, "rooms. Upgraded", changed, "shared checkpoints. New copy ready as room.sqlite.");
    } catch {
      console.error("Upgrade failed. Keep the old installation. Check the stopped source and use a new directory.");
      process.exitCode = 1;
    }
  }
}
