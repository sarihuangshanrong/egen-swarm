import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deviceInterruptions, signerInterruptions, stopInterruptions } from "../test/e2e/fixtures/device-exchanges.ts";
import { replayInterruptions } from "../test/e2e/fixtures/replay-checkpoints.ts";
import { folderInterruptions } from "../test/e2e/fixtures/folder-exchanges.ts";

const required = ["README.md", "LICENSE", "ROADMAP.md", "SECURITY.md", "docs/release-readiness.md",
  "docs/acceptance.md", "scripts/verify-archive.ts", "test/release-archive.test.ts", "package.json", "package-lock.json", "scripts/upgrade-room.ts", "test/upgrade-room.test.ts"];

export function checkSourcePath(path: string, mode: string) {
  const parts = path.split("/");
  if (mode !== "100644" || /[\\:\p{Cc}]/u.test(path)
    || parts.some(p => !p || p === "." || p === ".." || /^\.(?!github$|gitignore$)/i.test(p)
      || /^(node_modules|coverage|sessions?|credentials?|private|profiles?)$/i.test(p))
    || (!["LICENSE", ".gitignore"].includes(path)
      && !/\.(ts|md|feature|json|svg|png|css|html|yml|tsv)$/.test(path))) {
    throw new Error("Unexpected source path or file mode");
  }
}

export function checkSourceText(text: string) {
  if (/-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|(?:github_pat_|ghp_|sk-)[a-zA-Z0-9_-]{20,}/.test(text)
    || /(?:API_KEY|SECRET|GITHUB_TOKEN)=[\w-]{12,}|\/(?:Users|home)\/[\w.-]+\//.test(text)) {
    throw new Error("Inspect possible private material before packaging");
  }
}

// Node 22 emits TAP by default while newer Node versions use the spec reporter.
export function passedSuites(output: string, expected: number) {
  const rows = [...output.matchAll(/^(?:ℹ|#) (tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$/gm)];
  const fields = ["tests", "pass", "fail", "cancelled", "skipped", "todo"];
  if (rows.length !== expected * fields.length) throw new Error("Incomplete test summary");
  const counts: number[] = [];
  for (const [i, match] of rows.entries()) {
    const index = i % fields.length, count = Number(match[2]);
    if (match[1] !== fields[index] || !Number.isSafeInteger(count)
      || (index === 0 ? count < 1 : index === 1 ? count !== counts.at(-1) : count !== 0)) {
      throw new Error("Missing, failed or skipped release checks");
    }
    if (index === 0) counts.push(count);
  }
  return counts;
}

type Stage = "Offline install" | "Acceptance" | "Prior-version rollback";
class ReleaseFailure extends Error {}
const commands = new Map([
  ["accept", "acceptance"], ["check", "checks"], ["progress", "progress"],
  ["typecheck", "types"], ["test", "unit"], ["docs:check", "documentation"],
  ["test:e2e", "CLI"], ["test:browser", "browser"], ["replay", "browser replay"],
]);

// Only release static labels and manifest-backed source coordinates.
// Test titles, stacks, errors, child stderr and temporary roots stay local.
function identifyFailure(stage: Stage, output: string, tree: string, files: ReadonlySet<string>) {
  if (stage === "Offline install") return "";
  let suite = stage === "Acceptance" ? "acceptance" : "rollback";
  let failedSuite: string | undefined;
  let tapFailure = false, specFailures = false;
  const places = new Set<string>();
  const folders: string[] = [];
  const devices: string[] = [];
  const stops: string[] = [];
  const signers: string[] = [];
  const replays: string[] = [];
  for (const line of output.split(/\r?\n/)) {
    const command = /^> egen-swarm@\S+ (\S+)$/.exec(line);
    if (command && stage === "Acceptance") {
      suite = commands.get(command[1]!) ?? "acceptance";
      tapFailure = specFailures = false;
      continue;
    }
    if (suite === "browser replay" && /^(TAP version 13|[✔✖﹣] )/.test(line)) suite = "browser";
    if (suite === "browser" && /^(?:ℹ|#) public replay /.test(line) && replayInterruptions.has(line.slice(2))) {
      replays.push(line.slice(2));
    }
    if (suite === "browser" && /^(?:ℹ|#) device exercise /.test(line) && deviceInterruptions.has(line.slice(2))) {
      devices.push(line.slice(2));
    }
    if (suite === "browser" && /^(?:ℹ|#) stop exercise /.test(line) && stopInterruptions.has(line.slice(2))) {
      stops.push(line.slice(2));
    }
    if (suite === "browser" && /^(?:ℹ|#) signer exercise /.test(line) && signerInterruptions.has(line.slice(2))) {
      signers.push(line.slice(2));
    }
    if (suite === "browser" && /^(?:ℹ|#) folder exchange /.test(line)) {
      const known = folderInterruptions.find(label => label === line.slice(2));
      if (known) folders.push(known);
    }
    if (/^(?:ℹ|#) (fail|cancelled|skipped|todo) [1-9]\d*$/.test(line)) failedSuite ??= suite;
    if (/^not ok \d+ - /.test(line)) tapFailure = true;
    if (line === "✖ failing tests:") specFailures = true;
    if (tapFailure && line === "  ...") tapFailure = false;
    const location = tapFailure ? /^  location: '(.+)'$/.exec(line)
      : specFailures ? /^test at (.+)$/.exec(line) : null;
    if (!location) continue;
    tapFailure = false;
    const raw = location[1]!;
    const relative = raw.startsWith(tree + "/") ? raw.slice(tree.length + 1) : raw;
    const match = /^(test\/(?:e2e\/)?[A-Za-z0-9_-]+\.test\.ts):([1-9]\d{0,5}):([1-9]\d{0,4})$/.exec(relative);
    if (places.size < 5 && match && files.has(match[1]!)) {
      places.add(match[1] + ":" + match[2] + ":" + match[3]);
    }
  }
  const hints = [failedSuite ?? suite, ...places];
  if (hints[0] === "browser" && folders.length === 1
    && [...places].some(place => place.startsWith("test/e2e/owner-folder.test.ts:"))) hints.push(folders[0]!);
  if (hints[0] === "browser" && devices.length === 1
    && [...places].some(place => place.startsWith("test/e2e/owner-device.test.ts:"))) hints.push(devices[0]!);
  if (hints[0] === "browser" && stops.length === 1
    && [...places].some(place => place.startsWith("test/e2e/owner-stopped.test.ts:"))) hints.push(stops[0]!);
  if (hints[0] === "browser" && signers.length === 1
    && [...places].some(place => place.startsWith("test/e2e/owners-web.test.ts:"))) hints.push(signers[0]!);
  if (hints[0] === "browser" && replays.length === 1
    && [...places].some(place => place.startsWith("test/e2e/replay.test.ts:"))) hints.push(replays[0]!);
  return " · " + hints.join(" · ");
}

export function checkReleaseStep(stage: Stage, result: Pick<SpawnSyncReturns<string>, "stdout" | "status" | "error">,
  tree: string, files: ReadonlySet<string>) {
  const output = result.stdout ?? "";
  const code = (result.error as NodeJS.ErrnoException | undefined)?.code;
  let reason = code === "ETIMEDOUT" ? "timeout" : code === "ENOBUFS" ? "output limit"
    : result.error || result.status === null ? "interrupted" : "nonzero exit";
  if (!result.error && result.status === 0) {
    if (stage === "Offline install") return [];
    try { return passedSuites(output, stage === "Acceptance" ? 3 : 1); }
    catch { reason = "incomplete or unsuccessful test summary"; }
  }
  throw new ReleaseFailure(stage + " failed · " + reason + identifyFailure(stage, output, tree, files));
}

function verify() {
  const root = resolve(import.meta.dirname, "..");
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, maxBuffer: 64 * 1024 * 1024 });
  const revision = git("rev-parse", "HEAD").toString().trim();
  const objects = new Map<string, string>();
  const algorithm = git("rev-parse", "--show-object-format").toString().trim();
  const files = git("ls-tree", "-r", "-z", revision).toString().split("\0").filter(Boolean).map(entry => {
    const [meta, path] = entry.split("\t");
    if (!meta || !path || !meta.includes(" blob ") || entry.split("\t").length !== 2) throw new Error("Invalid tree entry");
    checkSourcePath(path, meta.split(" ")[0]!);
    objects.set(path, meta.split(" ")[2]!);
    return path;
  });
  if (!required.every(name => files.includes(name))) throw new Error("Incomplete source tree");
  const archive = git("archive", "--format=tar.gz", "--prefix=egen-swarm/", revision);
  const digest = createHash("sha256").update(archive).digest("hex");
  // TAP resolves the launch directory, including the macOS temporary
  // directory alias. Match its exact root without accepting suffixes.
  const temp = realpathSync(mkdtempSync(join(tmpdir(), "egen-source-")));
  try {
    const tree = join(temp, "egen-swarm"), home = join(temp, "home");
    mkdirSync(home, { mode: 0o700 });
    execFileSync("tar", ["-xzf", "-", "-C", temp], { input: archive, env: { PATH: process.env.PATH, LC_ALL: "C" } });
    const extracted = readdirSync(tree, { recursive: true, encoding: "utf8" }).filter(name => !lstatSync(join(tree, name)).isDirectory());
    const expected = new Set(files);
    if (extracted.length !== files.length || extracted.some(path => !expected.has(path))) throw new Error("Archive differs from tree");
    for (const path of files) {
      if (!lstatSync(join(tree, path)).isFile()) throw new Error("Non-file in archive");
      const data = readFileSync(join(tree, path));
      const blob = createHash(algorithm).update("blob " + data.length + "\0").update(data).digest("hex");
      if (objects.get(path) !== blob) throw new Error("Exported content differs from Git");
      if (!path.endsWith(".png")) checkSourceText(data.toString("utf8"));
    }
    const manifest = JSON.parse(readFileSync(join(tree, "package.json"), "utf8"));
    const lock = JSON.parse(readFileSync(join(tree, "package-lock.json"), "utf8"));
    if (manifest.name !== "egen-swarm" || manifest.private !== true || manifest.version !== lock.version
      || Object.entries(lock.packages).some(([path, value]) => {
        const item = value as { resolved?: string; integrity?: string };
        return path && (!item.resolved?.startsWith("https://registry.npmjs.org/") || !item.integrity?.startsWith("sha512-"));
      })) throw new Error("Unexpected package or dependency source");

    const cli = process.env.npm_execpath;
    if (!cli) throw new Error("Use npm run verify:archive");
    const env = { HOME: home, PATH: dirname(process.execPath) + ":/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin",
      LC_ALL: "C", npm_config_cache: process.env.npm_config_cache ?? join(homedir(), ".npm"),
      EGEN_CHROME_PATH: process.env.EGEN_CHROME_PATH };
    function run(label: Stage, args: string[], extra: Record<string, string> = {}) {
      const start = performance.now();
      const result = spawnSync(process.execPath, args, {
        cwd: tree, env: { ...env, ...extra }, encoding: "utf8", timeout: 300_000, maxBuffer: 16 * 1024 * 1024,
      });
      const elapsedMs = Math.ceil(performance.now() - start);
      return { counts: checkReleaseStep(label, result, tree, expected), elapsedMs };
    }
    const install = run("Offline install", [cli, "ci", "--offline", "--no-audit", "--no-fund", "--ignore-scripts"]);
    const tests = run("Acceptance", [cli, "run", "accept"]);
    const upgrade = run("Prior-version rollback", ["--test", "test/upgrade-room.test.ts"], {
      EGEN_TEST_PRIOR_ROOM: "1", GIT_DIR: git("rev-parse", "--absolute-git-dir").toString().trim(),
    });
    const report = { revision, digest, version: manifest.version, files: files.length, node: process.version,
      platform: process.platform, architecture: process.arch, installMs: install.elapsedMs,
      acceptanceMs: tests.elapsedMs, counts: tests.counts, upgradeMs: upgrade.elapsedMs, prior: upgrade.counts };
    mkdirSync(join(root, ".local"), { recursive: true });
    const dir = mkdtempSync(join(root, ".local", "rehearsal-"));
    writeFileSync(join(dir, "source.tar.gz"), archive, { flag: "wx" });
    writeFileSync(join(dir, "checks.json"), JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
    console.log(report, dir);
  } finally { rmSync(temp, { recursive: true, force: true }); }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try { verify(); }
  catch (error) {
    if (!(error instanceof ReleaseFailure)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
