import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

// Only expose the two relevant settings. Never populate the parent or child
// environment from the project file.
export function jevConfig(env = process.env, file = new URL("../.env", import.meta.url)) {
  let local: NodeJS.ProcessEnv = {};
  if (env.EGEN_IGNORE_DOTENV !== "1") {
    try { local = parseEnv(readFileSync(file, "utf8")); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("Cannot read project dotenv file");
    }
  }
  const key = (source: NodeJS.ProcessEnv) =>
    source.TYPESAFE_API_KEY ?? source.JEV_API_KEY ?? source.jev_api_key;
  return { key: (key(env) ?? key(local))?.trim(),
    rate: (env.JEV_USD_PER_REQUEST ?? local.JEV_USD_PER_REQUEST)?.trim() };
}
