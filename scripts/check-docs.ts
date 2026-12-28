import { existsSync, globSync, readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { generateMessages } from "@cucumber/gherkin";
import { IdGenerator, SourceMediaType } from "@cucumber/messages";
import { checkSourceText } from "./verify-archive.ts";
import MarkdownIt from "markdown-it";

const root = resolve(import.meta.dirname, "..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");
const md = new MarkdownIt();
const errors: string[] = [];
const steps = new Map<string, { actor: string; view: string }>();

function checkStep(row: string[]) {
  const [id, actor, inputs, authority, view, result] = row;
  if (!id || !/^[AB]\d{2}$/.test(id) || steps.has(id)) {
    errors.push(`Invalid or duplicate review step: ${id}`);
    return;
  }
  if (!actor || !inputs || !authority || !result || !view || !["room", "private", "control"].includes(view)) {
    errors.push(`Incomplete review step or unknown view: ${id}`);
    return;
  }
  for (const ref of inputs === "-" ? [] : inputs.split(",").map(s => s.trim())) {
    const source = steps.get(ref);
    if (!source || ref[0] !== id[0]) errors.push(`${id} requires an earlier step in the same trace: ${ref}`);
    else if (source.view === "private" && source.actor !== actor) errors.push(`${id} reads another member's private step: ${ref}`);
    else if (source.view === "control" && actor !== "Journal") errors.push(`${id} reads restricted control data: ${ref}`);
  }
  steps.set(id, { actor, view });
}

function outsideRoot(target: string): boolean {
  const path = relative(root, target);
  return isAbsolute(path) || path === ".." || path.startsWith(".." + sep);
}

for (const path of globSync(["*.md", "docs/**/*.md", ".github/**/*.md"], { cwd: root }).sort()) {
  let trace = false;
  let row: string[] | undefined;
  const content = read(path);
  try { checkSourceText(content); }
  catch { errors.push(path + " requires review under the archive privacy check."); }
  for (const token of md.parse(content, {})) {
    if (path.split(sep).join("/") === "docs/architecture/traces.md") {
      if (token.type === "table_open") trace = false;
      if (token.type === "tr_open") row = [];
      if (token.type === "inline") row?.push(token.content.trim());
      if (token.type === "tr_close" && row) {
        if (row.join("|") === "ID|Actor|Inputs|Authority|View|Observed outcome") trace = true;
        else if (trace) checkStep(row);
        row = undefined;
      }
    }
    if (token.type === "fence" && token.info.trim() === "json") {
      try { JSON.parse(token.content); }
      catch { errors.push(`${path}:${(token.map?.[0] ?? 0) + 2} invalid JSON`); }
    }
    for (const child of token.children ?? []) {
      if (!["link_open", "image"].includes(child.type)) continue;
      const url = child.attrGet(child.type === "image" ? "src" : "href");
      const local = url?.toString().split(/[?#]/)[0];
      if (!local || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(local)) continue;
      const target = resolve(root, dirname(path), decodeURIComponent(local));
      if (outsideRoot(target) || !existsSync(target) || outsideRoot(realpathSync(target))) {
        errors.push(`${path} references a missing or external path: ${local}`);
      }
    }
  }
}
if (new Set([...steps.keys()].map(id => id[0])).size !== 2) errors.push("Expected both A and B review tables.");

const rows = [...read("docs/product/requirements.md").matchAll(/^\|\s*(ES-\d+)\s*\|/gm)].map(m => m[1]!);
const required = new Set(rows);
if (!rows.length || required.size !== rows.length) errors.push("Expected a nonempty set of unique requirement IDs.");
const covered = new Set<string>();
const continuity = new Set<string>();
let total = 0;
for (const path of globSync("docs/scenarios/*.feature", { cwd: root }).sort()) {
  const messages = generateMessages(read(path), path, SourceMediaType.TEXT_X_CUCUMBER_GHERKIN_PLAIN, {
    includePickles: true, newId: IdGenerator.incrementing(),
  });
  if (!messages.some(m => m.pickle)) errors.push(`${path} has no examples`);
  for (const { pickle, parseError } of messages) {
    if (parseError) errors.push(`${path}: ${parseError.message}`);
    if (!pickle) continue;
    total++;
    if (path.endsWith("continuity.feature")) continuity.add(pickle.name);
    const ids = pickle.tags.map(tag => tag.name.slice(1)).filter(id => /^ES-\d{2,}$/.test(id));
    if (!ids.length) errors.push(`Missing requirement tag on ${pickle.name}`);
    for (const id of ids) {
      if (!required.has(id)) errors.push(`Unknown requirement ${id} on ${pickle.name}`);
      covered.add(id);
    }
  }
}
// This guards the index against drift. Runtime and live evidence are
// checked separately and cannot be inferred from a Markdown link.
const reviews = read("docs/continuity-review.md").matchAll(/^\| ([^|]+) \| \[.+?\]\(\.\.\/test\/[^)]+\.test\.ts\)/gm);
for (const [, title] of reviews) {
  if (!continuity.delete(title!)) errors.push("Duplicate or unknown continuity review: " + title);
}
for (const title of continuity) errors.push("Missing continuity review: " + title);
for (const id of required) if (!covered.has(id)) errors.push(`Missing scenarios for ${id}`);
console.log(`Found ${steps.size} review steps, ${required.size} requirements and ${total} scenario examples.`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Local paths, JSON, trace references, Gherkin syntax, and requirement references passed.");
}
