import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { evidence } from "./evidence.ts";

interface Stage {
  number: number;
  name: string;
  status: string;
  expectation: string;
  exit: string;
  question: string;
  next: string;
  gap: string;
}

// ROADMAP owns sequencing. A review records the observations behind each decision.
export function progress(roadmap: string, reviews: string) {
  const sections = new Map<number, string>();
  for (const part of reviews.split(/^## Stage /m).slice(1)) {
    const id = Number(part.split(" ")[0]);
    if (!Number.isInteger(id) || sections.has(id)) throw new Error("Invalid or duplicate stage review");
    sections.set(id, part);
  }
  const stages: Stage[] = [];
  for (const line of roadmap.split("\n").filter(line => /^\| \d+ · /.test(line))) {
    const [, heading, status, expectation, exit] = line.split("|").map(cell => cell.trim());
    const [raw, ...title] = heading!.split(" · ");
    const number = Number(raw);
    const review = sections.get(number);
    if (number !== stages.length + 1 || !review || !title.length || !exit || !expectation
      || !status || !["Verified", "Active", "Blocked", "Queued"].includes(status)) {
      throw new Error("Invalid roadmap or missing review at stage " + raw);
    }
    const field = (name: string) => review.split("\n").find(row => row.startsWith(name + " "))?.slice(name.length + 1).trim();
    const question = field("Question");
    const next = field("Next");
    // Keep the initial question, but show the latest gap after a retest.
    const gap = review.split("\n").findLast(line => line.startsWith("Gap "))?.slice(4).trim() ?? "";
    if (!question || !next) throw new Error("Missing reflection question or next step at stage " + raw);
    if (status !== "Queued" && (!gap || !field("Observed") || !field("Decision"))) {
      throw new Error("Missing observation, gap or decision at stage " + raw);
    }
    if (status === "Verified" && (!field("Retest") || !field("Observed")?.includes("]("))) {
      throw new Error("Missing evidence link or retest at stage " + raw);
    }
    stages.push({ number, name: title.join(" · "), status, expectation, exit, question, next, gap });
  }
  if (!stages.length || sections.size !== stages.length) throw new Error("Roadmap and review coverage differ");
  // The roadmap permits parallel preparation. Its release decision depends
  // on the two live milestones even when both have a documented blocker.
  const statusOf = (number: number) => stages.find(stage => stage.number === number)?.status;
  if (statusOf(8) === "Verified" && (statusOf(6) !== "Verified" || statusOf(7) !== "Verified")) {
    throw new Error("Release requires verified live collaboration and continuity reviews");
  }
  const open = stages.filter(s => s.status === "Active" || s.status === "Queued");
  if (open.length && (open[0]!.status !== "Active" || open.slice(1).some(s => s.status !== "Queued"))) {
    throw new Error("Activate the earliest actionable stage and queue the rest");
  }
  return { current: open[0], blocked: stages.filter(s => s.status === "Blocked"), total: stages.length };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const read = (file: string) => readFileSync(resolve(import.meta.dirname, "..", file), "utf8");
  const { current, blocked, total } = progress(read("ROADMAP.md"), read("docs/progress.md"));
  evidence(resolve(import.meta.dirname, "../docs/evidence"), read("ROADMAP.md"));
  for (const item of blocked) console.log("Blocked stage", item.number, item.gap, item.next);
  if (current) {
    console.log("Stage", current.number, "of", total, "·", current.name);
    for (const key of ["expectation", "exit", "question", "gap", "next"] as const) console.log(key, "·", current[key]);
  } else console.log(blocked.length ? "No active stage is recorded. Review blockers and independent work before stopping." : "All stage reviews recorded.");
}
