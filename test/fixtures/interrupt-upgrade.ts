import { writeSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { upgradeRoom } from "../../scripts/upgrade-room.ts";

const [, , file, dir] = process.argv;
if (!file || !dir) throw new Error("Missing upgrade fixture");
const execute = DatabaseSync.prototype.exec;
DatabaseSync.prototype.exec = function (sql) {
  if (sql === "COMMIT") {
    writeSync(1, "before-commit");
    process.kill(process.pid, "SIGKILL");
  }
  return execute.call(this, sql);
};
await upgradeRoom(file, dir);
throw new Error("Upgrade unexpectedly survived interruption");
