import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Both stores create tables and write transactions. Check the host's explicit Node grants
// before native I/O. The host still has to isolate the filesystem and choose trusted paths.
export function openStore(file: string) {
  if (file === ":memory:" || !process.permission) return new DatabaseSync(file);
  const path = resolve(file);
  if (!file || !process.permission.has("fs.read", path) || !process.permission.has("fs.write", path)) {
    throw new Error("Database access denied");
  }
  return new DatabaseSync(path);
}
