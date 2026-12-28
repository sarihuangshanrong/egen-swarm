import test from "node:test";
import assert from "node:assert/strict";
import { checkSourcePath, checkSourceText, passedSuites } from "../scripts/verify-archive.ts";

test("Source rehearsals refuse local state, symlinks, user paths and credential-shaped text", () => {
  for (const path of [".local/receipt.json", ".env", "test/../room.db", "owner.sqlite", "profiles/test.json",
    "private/key.ts", "/tmp/out.ts", "nested/.config/data.json", "node_modules/lib/README.md"]) {
    assert.throws(() => checkSourcePath(path, "100644"));
  }
  assert.throws(() => checkSourcePath("test/review.ts", "120000"));
  assert.doesNotThrow(() => checkSourcePath("test/review.ts", "100644"));
  assert.throws(() => checkSourceText("-----BEGIN " + "PRIVATE KEY-----"));
  assert.throws(() => checkSourceText("ghp_" + "x".repeat(25)));
  assert.throws(() => checkSourceText("/Users/" + "fixture/notes"));
  assert.doesNotThrow(() => checkSourceText("A private local notebook."));
});

test("A successful shell exit cannot replace skipped, cancelled or missing suites", () => {
  const tap = "# tests 4\n# pass 4\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n";
  const spec = tap.replaceAll("#", "ℹ");
  assert.deepEqual(passedSuites(tap + spec, 2), [4, 4]);
  assert.throws(() => passedSuites(spec, 2));
  for (const field of ["cancelled", "skipped", "todo", "fail"]) {
    assert.throws(() => passedSuites(tap.replace(field + " 0", field + " 1"), 1));
  }
  assert.throws(() => passedSuites(spec.replace("pass 4", "pass 3"), 1));
});
