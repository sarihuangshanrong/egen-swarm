import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { nightMarket } from "../web/evening-art.ts";

const read = (path: string) => readFileSync(resolve(import.meta.dirname, "..", path), "utf8");
const digest = (text: string) => "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
export function eveningPage() {
  const source = read("web/evening.ts").replace('import { evening } from "../src/evening.ts";', () => read("src/evening.ts"));
  const code = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const css = read("web/evening.css");
  const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; style-src "
    + digest(css) + "; script-src " + digest(code);
  const body = read("web/evening.html")
    .replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
    .replace("/* style */", () => css).replace("<!-- city -->", nightMarket).replace("/* script */", () => code);
  return { body, policy: policy + "; frame-ancestors 'none'" };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  mkdirSync(".local", { recursive: true });
  const dir = mkdtempSync(".local/evening-");
  const { body } = eveningPage();
  for (const lang of ["zh", "en"]) {
    const page = body.replace("<body>", '<body data-language="' + lang + '">');
    writeFileSync(join(dir, lang + ".html"), page, { flag: "wx", mode: 0o600 });
  }
  console.log(dir);
}
