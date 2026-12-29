import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { reviewPage } from "./owners.ts";

const read = (path: string) => readFileSync(resolve(import.meta.dirname, "..", path), "utf8");
const digest = (text: string) => "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
const meta = (policy: string) => '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + policy + '">';

export function readerKit() {
  const { body, policy } = reviewPage();
  const session = (language: "en" | "zh", view: "field" | "reader" | "disputes" | "expiry" | "invites" = "reader") => body
    .replace('<meta charset="utf-8">', meta(policy.split("; frame-ancestors")[0]!))
    .replace("<body>", '<body data-start="' + language + "-" + view + '">');
  const source = read("web/observer.ts")
    .replace('import { summarizeReaders } from "../scripts/reader-observations.ts";', () =>
      read("scripts/reader-observations.ts").replace('import { readerCases, readerCriteria } from "../web/reader-criteria.ts";', ""))
    .replace('import { readerCases, readerCriteria } from "./reader-criteria.ts";', () => read("web/reader-criteria.ts"));
  const script = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const style = read("web/review.css") + read("web/observer.css");
  const csp = "default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; img-src data:; style-src "
    + digest(style) + "; script-src " + digest(script);
  const observer = read("web/observer.html").replace('<meta charset="utf-8">', meta(csp))
    .replace("/* style */", () => style).replace("/* script */", () => script);
  return { "reader-zh.html": session("zh"), "reader-en.html": session("en"), "observer.html": observer,
    "collaboration-zh.html": session("zh", "invites"), "collaboration-en.html": session("en", "invites"),
    "expiry-zh.html": session("zh", "expiry"), "expiry-en.html": session("en", "expiry"),
    "disputes-zh.html": session("zh", "disputes"), "disputes-en.html": session("en", "disputes"),
    "owner-review-zh.html": session("zh", "field"), "owner-review-en.html": session("en", "field") };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const pages = readerKit();
  mkdirSync(".local", { recursive: true });
  const dir = mkdtempSync(".local/reader-kit-");
  for (const [file, body] of Object.entries(pages)) writeFileSync(join(dir, file), body, { flag: "wx", mode: 0o600 });
  console.log(dir);
}
