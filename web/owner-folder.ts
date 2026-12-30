import { deviceProtocol, DeviceVersionError } from "../src/owner-device.ts";

// Each directory is private to one signer and the trusted requester.
// No paths, directory handles or filesystem access go to the server.
type Opening = "draft" | "clean" | "workaround";
type Topic = `ask-${Opening}` | `vote-${Opening}` | "invitation" | "join" | "clean" | "workaround" | "clean-answer" | "workaround-answer" | "stop" | "halt" | "stopped-review" | "receipt" | "denial" | "outcome" | "review";
type Picker = (options: { mode: "readwrite" }) => Promise<FileSystemDirectoryHandle>;
export function folderPicker() {
  return (window as Window & { showDirectoryPicker?: Picker }).showDirectoryPicker;
}

// A change is only a hint. The reader still opens the expected file and
// checks the envelope, owner and current room before using its contents.
type FolderNotice = { relativePathComponents: string[] };
type FolderObserver = {
  observe(folder: FileSystemDirectoryHandle): Promise<void>;
  disconnect(): void;
};
type ObserveFolder = new (dispatch: (notices: FolderNotice[]) => void) => FolderObserver;

function watchFolder(dir: FileSystemDirectoryHandle, waiting: ReadonlySet<string>, wake: () => void) {
  let observer: FolderObserver | undefined, timer: number | undefined;
  const stop = () => {
    clearTimeout(timer);
    observer?.disconnect();
    observer = undefined;
  };
  try {
    const Observer = (window as Window & { FileSystemObserver?: ObserveFolder }).FileSystemObserver;
    if (Observer) {
      observer = new Observer(changes => {
        if (!observer || timer !== undefined || !changes.some(({ relativePathComponents: parts }) =>
          parts.length === 1 && waiting.has(parts[0]!))) return;
        // A placeholder and the committed write may arrive as separate events.
        timer = window.setTimeout(() => { timer = undefined; wake(); }, 25);
      });
      void observer.observe(dir).catch(stop);
    }
  } catch { stop(); }
  return stop;
}

export async function chooseFolder(member: string, ownerPin: string | undefined, device: "rehearsal" | "zcode" | undefined,
  signal: AbortSignal, progress: (stage: "check" | "write" | "read") => void) {
  const pick = folderPicker();
  if (!pick) throw new Error("No picker");
  const dir = await pick.call(window, { mode: "readwrite" });
  signal.throwIfAborted();
  progress("check");
  const keyFile = "egen-owner.json";
  for await (const path of dir.keys()) {
    signal.throwIfAborted();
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
  async function create(path: string, text: string, current: () => boolean, expectedOwner?: string) {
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
      if (!current()) throw new Error("Cancelled");
      await stream.write(text);
      // Another writer may have filled or replaced the placeholder
      // while this stream was staging its bytes. Never replace a
      // detected conflict. The last check and close are not atomic.
      const destination = await dir.getFileHandle(path);
      if (!await handle.isSameEntry(destination) || (await destination.getFile()).size) throw new Error("Occupied");
      // The owner file can change while Chrome stages a write. Check again
      // just before close, then recheck cancellation after the async read.
      if (expectedOwner !== undefined && await read(keyFile) !== expectedOwner) throw new Error("Folder changed");
      if (!current()) throw new Error("Cancelled");
      await stream.close();
    } catch (e) {
      await stream.abort().catch(() => {});
      throw e;
    }
  }
  const manifest = (pin: string, mode?: string) => mode ? JSON.stringify([deviceProtocol, member, pin, mode])
    : JSON.stringify(["egen.owner.v1", member, pin]);
  signal.throwIfAborted();
  if (ownerPin) {
    progress("write");
    await create(keyFile, manifest(ownerPin, device), () => !signal.aborted);
    signal.throwIfAborted();
  }
  progress("read");
  const data = await read(keyFile);
  signal.throwIfAborted();
  function parseManifest(text?: string) {
    const parsed = text && JSON.parse(text);
    if (Array.isArray(parsed) && parsed[1] === member && typeof parsed[0] === "string"
      && parsed[0].startsWith("egen.owner.device.") && parsed[0] !== deviceProtocol) throw new DeviceVersionError();
    return parsed;
  }
  const parsed = parseManifest(data);
  const pin = parsed?.[2];
  const mode: "rehearsal" | "zcode" | undefined = parsed?.[3];
  if ((mode !== undefined && mode !== "rehearsal" && mode !== "zcode") || (ownerPin && mode !== device)) throw new Error();
  if (typeof pin !== "string" || !/^MCowBQYDK2VwAyEA[A-Za-z0-9+/]{43}=$/.test(pin)
    || data !== manifest(pin, mode) || (ownerPin && pin !== ownerPin)) throw new Error("Wrong owner");
  const used = new Set<Topic>();
  const waiting = new Set<string>();
  let unwatch: (() => void) | undefined;
  const path = (topic: Topic) => "egen-" + topic + ".json";
  const wrap = (topic: Topic, text: string) => JSON.stringify(["egen.relay.v1", member, pin, topic, text]);
  let open = true;
  let lastCheck = performance.now();
  const linkedAt = lastCheck;
  return {
    member, pin, mode,
    async check(fresh = false) {
      // Bound polling even if an owner never receives an invitation.
      if (performance.now() - linkedAt >= 1_200_000) throw new Error("Disconnected");
      if (!fresh && performance.now() - lastCheck < 2000) return;
      const current = await read(keyFile);
      if (current !== data) {
        parseManifest(current);
        throw new Error("Folder changed");
      }
      lastCheck = performance.now();
    },
    watch(wake: () => void) {
      if (open) unwatch ??= watchFolder(dir, waiting, wake);
    },
    close() { open = false; unwatch?.(); },
    async send(topic: Topic, text: string, current: () => boolean) {
      if (!open || used.has(topic)) return;
      if (await read(keyFile) !== data) throw new Error("Folder changed");
      await create(path(topic), wrap(topic, text), () => open && current(), data);
      used.add(topic);
    },
    async take(topic: Topic, current: () => boolean) {
      if (!open || used.has(topic)) return;
      waiting.add(path(topic));
      const raw = await read(path(topic));
      // A newly created file can be empty until its first write commits.
      if (!raw || !open || !current()) return;
      const value = JSON.parse(raw)?.[4];
      if (typeof value !== "string" || !value || raw !== wrap(topic, value)
        || await read(keyFile) !== data) throw new Error("Unrelated reply");
      if (!open || !current()) return;
      waiting.delete(path(topic));
      used.add(topic);
      return value;
    },
  };
}
