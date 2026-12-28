import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import { DurableRoom } from "../../src/durable-room.ts";
import { memberAdmission } from "../../src/local-adapter.ts";

export const keys = () => generateKeyPairSync("ed25519");
const signText = (key: KeyObject, text: string) => sign(null, Buffer.from(text), key).toString("hex");

export function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "egen-account-"));
  const file = join(root, "store.db");
  const owners = { Ada: keys(), Bo: keys() };
  const ownerKeys = new Map(Object.entries(owners).map(([id, key]) => [id, key.publicKey]));
  const first = { space: "release", thread: "first", requester: "Editor" };
  const rooms = new Set<DurableRoom>();
  t.after(() => {
    for (const room of rooms) room.close();
    rmSync(root, { recursive: true, force: true });
  });
  function open(identity: ConstructorParameters<typeof DurableRoom>[1]) {
    const room = new DurableRoom(file, identity);
    rooms.add(room);
    return room;
  }
  function connect(room: DurableRoom, name: string, id: keyof typeof owners) {
    const member = keys();
    const entry = memberAdmission(room, name, id, owners[id].publicKey, member.publicKey, Date.now() + 10_000);
    const adapter = entry.approve(signText(owners[id].privateKey, entry.statement))!;
    return adapter.connect(adapter.ticket, signText(member.privateKey, "Egen Swarm local member v1/" + adapter.ticket))!;
  }
  function close(room: DurableRoom) { rooms.delete(room); room.close(); }
  return { open, close, connect, first, ownerKeys, file };
}
