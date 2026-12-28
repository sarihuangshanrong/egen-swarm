// Each directory is private to one signer and the trusted requester.
// No paths, directory handles or filesystem access go to the server.
type Opening = "draft" | "clean" | "workaround";
type Topic = `ask-${Opening}` | `vote-${Opening}` | "invitation" | "join" | "clean" | "workaround" | "clean-answer" | "workaround-answer" | "stop" | "halt" | "receipt" | "denial" | "outcome" | "review";
type Picker = (options: { mode: "readwrite" }) => Promise<FileSystemDirectoryHandle>;
export function folderPicker() {
  return (window as Window & { showDirectoryPicker?: Picker }).showDirectoryPicker;
}

export async function chooseFolder(member: string, ownerPin?: string, device?: "rehearsal" | "zcode") {
  const pick = folderPicker();
  if (!pick) throw new Error("No picker");
  const dir = await pick.call(window, { mode: "readwrite" });
  const keyFile = "egen-owner.json";
  for await (const path of dir.keys()) {
    if (path !== ".DS_Store" && (ownerPin || path !== keyFile)) throw new Error("Directory in use");
  }
  async function read(path: string) {
    try {
      const file = await (await dir.getFileHandle(path)).getFile();
      if (file.size > 4096) throw new Error("Unexpected size");
      return await file.text();
    } catch (e) {
      if (e instanceof DOMException && e.name === "NotFoundError") return;
      throw e;
    }
  }
  async function create(path: string, text: string, current: () => boolean) {
    try {
      await dir.getFileHandle(path);
      throw new Error("Occupied");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "NotFoundError")) throw e;
    }
    if (!current()) throw new Error("Cancelled");
    const handle = await dir.getFileHandle(path, { create: true });
    if ((await handle.getFile()).size || !current()) throw new Error("Occupied");
    const stream = await handle.createWritable();
    try {
      await stream.write(text);
      if (!current()) throw new Error("Cancelled");
      await stream.close();
    } catch (e) {
      await stream.abort().catch(() => {});
      throw e;
    }
  }
  const manifest = (pin: string, mode?: string) => mode ? JSON.stringify(["egen.owner.device.v1", member, pin, mode])
    : JSON.stringify(["egen.owner.v1", member, pin]);
  if (ownerPin) await create(keyFile, manifest(ownerPin, device), () => true);
  const data = await read(keyFile);
  const parsed = data && JSON.parse(data);
  const pin = parsed?.[2];
  const mode: "rehearsal" | "zcode" | undefined = parsed?.[3];
  if ((mode !== undefined && mode !== "rehearsal" && mode !== "zcode") || (ownerPin && mode !== device)) throw new Error();
  if (typeof pin !== "string" || !/^MCowBQYDK2VwAyEA[A-Za-z0-9+/]{43}=$/.test(pin)
    || data !== manifest(pin, mode) || (ownerPin && pin !== ownerPin)) throw new Error("Wrong owner");
  const used = new Set<Topic>();
  const path = (topic: Topic) => "egen-" + topic + ".json";
  const wrap = (topic: Topic, text: string) => JSON.stringify(["egen.relay.v1", member, pin, topic, text]);
  let open = true;
  let lastCheck = performance.now();
  const linkedAt = lastCheck;
  return {
    member, pin, mode,
    async check() {
      // Bound polling even if an owner never receives an invitation.
      if (performance.now() - linkedAt >= 1_200_000) throw new Error("Disconnected");
      if (performance.now() - lastCheck < 2000) return;
      if (await read(keyFile) !== data) throw new Error("Folder changed");
      lastCheck = performance.now();
    },
    close() { open = false; },
    async send(topic: Topic, text: string, current: () => boolean) {
      if (!open || used.has(topic)) return;
      if (await read(keyFile) !== data) throw new Error("Folder changed");
      await create(path(topic), wrap(topic, text), () => open && current());
      used.add(topic);
    },
    async take(topic: Topic, current: () => boolean) {
      if (!open || used.has(topic)) return;
      const raw = await read(path(topic));
      // A newly created file can be empty until its first write commits.
      if (!raw || !open || !current()) return;
      const value = JSON.parse(raw)?.[4];
      if (typeof value !== "string" || !value || raw !== wrap(topic, value)
        || await read(keyFile) !== data) throw new Error("Unrelated reply");
      if (!open || !current()) return;
      used.add(topic);
      return value;
    },
  };
}
