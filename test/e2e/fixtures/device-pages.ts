import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import type { Page } from "playwright-core";
import type { Member } from "../../../scripts/owner-choices.ts";

// Three origins, three separate Chrome profiles. Only copy committed
// envelopes between the two private directories for a given owner.
type Delivery = {
  directory?: string;
  beforeClean?: (request: string) => Promise<void>;
  holdAnswer?: (resume: () => Promise<void>) => void;
};
export async function select(page: Page, member: Member, target: Page, options: Delivery = {}) {
  const { directory = member, beforeClean, holdAnswer } = options;
  const binding = "mirror" + member;
  await page.exposeFunction(binding, async (key: string, text: string) => {
    const envelope = JSON.parse(text);
    assert.equal(envelope[1], member);
    if (envelope[3] === "clean") await beforeClean?.(envelope[4]);
    const copy = () => target.evaluate(async ({ id, key, text }) => {
      const folder = await (await navigator.storage.getDirectory()).getDirectoryHandle(id, { create: true });
      const dest = await folder.getFileHandle(key, { create: true });
      if ((await dest.getFile()).size) throw new Error("Duplicate delivery");
      const writable = await dest.createWritable();
      await writable.write(text);
      await writable.close();
    }, { id: directory, key, text });
    // A committed local file may still be absent at the other end.
    if (holdAnswer && envelope[3] === "workaround-answer") return holdAnswer(copy);
    await copy();
  });
  await page.evaluate(({ id, binding }) => {
    const picker = async () => {
      const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(id, { create: true });
      // Mirror only files that the application commits through its
      // picker handle. Incoming writes use an independent native handle.
      const get = dir.getFileHandle.bind(dir);
      dir.getFileHandle = async (key, options) => {
        const file = await get(key, options);
        if (options?.create) {
          const create = file.createWritable.bind(file);
          file.createWritable = async () => {
            const stream = await create();
            const close = stream.close.bind(stream);
            stream.close = async () => {
              await close();
              const mirror = Reflect.get(window, binding);
              await mirror(key, await (await file.getFile()).text());
            };
            return stream;
          };
        }
        return file;
      };
      return dir;
    };
    Object.defineProperty(window, "showDirectoryPicker", { configurable: true, value: picker });
  }, { id: directory, binding });
  await page.click("#folder" + member);
}

export async function outcome(page: Page) {
  const download = page.waitForEvent("download");
  await page.click("#report");
  return JSON.parse(readFileSync(await (await download).path(), "utf8"));
}
