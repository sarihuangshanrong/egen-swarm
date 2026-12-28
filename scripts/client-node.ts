import { chmodSync, constants, copyFileSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";

// The CLI cannot read HOME or the general temp tree. A Node installed
// there can fail during exec, before OpenClaw receives the public turn.
// Stage only this process's executable, in a new directory for this client.
export function clientNode(dir: string, executable: string, protectedRoots: string[]) {
  const source = realpathSync(executable);
  if (!protectedRoots.some(root => {
    const path = relative(root, source);
    return path !== ".." && !path.startsWith(".." + sep);
  })) return { path: source, close() {} };
  const folder = mkdtempSync(join(dir, "engine-"));
  const path = join(folder, "node");
  const close = () => rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  try {
    copyFileSync(source, path, constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE);
    chmodSync(path, 0o500);
    return { path, close };
  } catch (error) {
    close();
    throw error;
  }
}
