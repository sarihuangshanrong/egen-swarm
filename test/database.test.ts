import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { openStore } from "../src/database.ts";

test("ES-19: file-backed stores require read and write grants under Node permissions", t => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "egen-permissions-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db = join(dir, "synthetic.db");
  for (const flags of [[], ["--allow-fs-read=" + dir], ["--allow-fs-write=" + dir],
    ["--allow-fs-read=" + dir, "--allow-fs-write=" + dir]]) {
    const result = spawnSync(process.execPath, [
      "--permission", "--allow-fs-read=" + resolve("src/database.ts"),
      "--allow-fs-read=" + resolve("package.json"), ...flags, "--input-type=module",
      "-e", 'import {openStore} from "./src/database.ts"; openStore(":memory:").close(); openStore(process.argv[1]).close();',
      db,
    ], { env: { SYSTEMROOT: process.env.SYSTEMROOT }, encoding: "utf8" });
    if (flags.length === 2) assert.equal(result.status, 0, result.stderr);
    else {
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Error: Database access denied/);
    }
    assert.equal(existsSync(db), flags.length === 2);
  }
  openStore(db).close();
});
