import { readerCases, readerCriteria } from "../web/reader-criteria.ts";

type Mark = "correct" | "incorrect" | "missing";
type Row = {
  case: typeof readerCases[number]; width: number; height: number; elapsedMs: number;
  end: "hidden" | "timeout" | "done"; prompted: boolean; observations: Record<string, Mark>; firstError: string | null;
};
type Packet = { format: "egen.reader-observations.v1" | "egen.reader-sample.v1"; slot: string; language: "zh" | "en"; observations: Row[] };

const { criteria, standard, samples, exclusions } = readerCriteria(en => en);
const fields = readerCases.map((_, i) => criteria(i).map(([id]) => id));
const exact = (value: unknown, keys: string[]) => !!value && typeof value === "object"
  && Object.getPrototypeOf(value) === Object.prototype && Object.keys(value).length === keys.length
  && keys.every(key => Object.hasOwn(value, key));
const pixels = (n: number) => Number.isSafeInteger(n) && n > 0 && n <= 65536;

function valid(input: unknown): input is Packet {
  const p = input as Packet;
  if (!exact(p, ["format", "slot", "language", "observations"])) return false;
  const single = p.format === "egen.reader-sample.v1";
  if ((!single && p.format !== "egen.reader-observations.v1")
    || typeof p.slot !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(p.slot)
    || !["en", "zh"].includes(p.language) || !Array.isArray(p.observations)
    || !p.observations.length || p.observations.length > (single ? 1 : standard.length)) return false;
  return p.observations.every((r, i) => {
    if (!exact(r, ["case", "width", "height", "elapsedMs", "end", "prompted", "observations", "firstError"])
      || (single ? !samples.includes(r.case) : r.case !== standard[i]) || !pixels(r.width) || !pixels(r.height) || typeof r.prompted !== "boolean"
      || !Number.isSafeInteger(r.elapsedMs) || r.elapsedMs < 0 || !["hidden", "done", "timeout"].includes(r.end)
      || (r.end === "timeout" && r.elapsedMs < 30000)) return false;
    const points = fields[readerCases.indexOf(r.case)]!;
    if (!exact(r.observations, points)
      || points.some(k => !["missing", "correct", "incorrect"].includes(r.observations[k]!))) return false;
    const wrong = points.filter(k => r.observations[k] === "incorrect");
    return wrong.length ? typeof r.firstError === "string" && wrong.includes(r.firstError) : r.firstError === null;
  });
}

// The form exports cumulative rows. An observer can mark facts in any
// order. Compare field values even when the JSON key order is different.
function sameRow(a: Row, b: Row) {
  return a.case === b.case && a.width === b.width && a.height === b.height && a.elapsedMs === b.elapsedMs
    && a.end === b.end && a.prompted === b.prompted && a.firstError === b.firstError
    && Object.keys(a.observations).every(key => a.observations[key] === b.observations[key]);
}

function emptyGroup(p: Packet, r: Row, first: boolean) {
  const index = readerCases.indexOf(r.case);
  return { language: p.language, width: r.width, height: r.height, case: r.case,
    attempts: 0, elapsedMs: 0, timeouts: 0, over30s: 0, interrupted: 0, prompted: 0,
    allOmitted: 0, earlierHint: 0,
    firstReading: first ? { attempts: 0,
      excluded: [] as { reasons: ReturnType<typeof exclusions>; attempts: number }[],
      points: fields[index]!.map(id => ({ id, correct: 0, missing: 0, incorrect: 0 })) } : undefined,
    points: fields[index]!.map(id => ({ id, correct: 0, missing: 0, incorrect: 0, firstInExample: 0, firstInSession: 0 })) };
}

export function summarizeReaders(inputs: unknown[]) {
  if (!inputs.length) throw new Error("No observer files");
  const slots = new Map<string, Packet>();
  for (const input of inputs) {
    if (!valid(input)) throw new Error("Invalid observer file");
    const prev = slots.get(input.slot);
    if (prev) {
      if (prev.format !== input.format || prev.language !== input.language || input.observations.some((row, i) =>
        i < prev.observations.length && !sameRow(row, prev.observations[i]!))) throw new Error("Conflicting observer files");
      if (input.observations.length <= prev.observations.length) continue;
    }
    slots.set(input.slot, input);
  }
  const groups = new Map<string, ReturnType<typeof emptyGroup>>();
  let attempts = 0, partial = 0, unrecorded = 0, incorrect = 0, missing = 0, prompted = 0, interrupted = 0;
  for (const packet of slots.values()) {
    if (packet.format === "egen.reader-observations.v1" && packet.observations.length < standard.length) {
      partial++;
      unrecorded += standard.length - packet.observations.length;
    }
    let earlierMistake = false, earlierHint = false;
    for (const [index, row] of packet.observations.entries()) {
      const key = [packet.language, row.width, row.height, row.case].join("/");
      const group = groups.get(key) ?? emptyGroup(packet, row, index === 0);
      groups.set(key, group);
      attempts++;
      group.attempts++;
      group.elapsedMs += row.elapsedMs;
      if (!Number.isSafeInteger(group.elapsedMs)) throw new Error("Invalid elapsed time");
      if (row.end === "timeout") group.timeouts++;
      if (row.elapsedMs > 30000) group.over30s++;
      if (row.end === "hidden") { group.interrupted++; interrupted++; }
      // Keep the full counts, including late, interrupted and prompted answers.
      const first = group.firstReading;
      if (first) {
        const reasons = exclusions(row);
        if (!reasons.length) {
          first.attempts++;
          for (const point of first.points) point[row.observations[point.id]!]++;
        } else {
          // One reading contributes to one combination, even when several conditions apply.
          const match = first.excluded.find(group => group.reasons.join() === reasons.join());
          if (match) match.attempts++;
          else {
            first.excluded.push({ reasons, attempts: 1 });
            first.excluded.sort((a, b) => a.reasons.join().localeCompare(b.reasons.join(), "en"));
          }
        }
      }
      if (earlierHint) group.earlierHint++;
      if (row.prompted) { group.prompted++; prompted++; earlierHint = true; }
      if (group.points.every(point => row.observations[point.id] === "missing")) group.allOmitted++;
      for (const point of group.points) {
        const mark = row.observations[point.id]!;
        point[mark]++;
        if (mark === "missing") missing++;
        if (mark === "incorrect") incorrect++;
        if (row.firstError === point.id) {
          point.firstInExample++;
          if (!earlierMistake) point.firstInSession++;
        }
      }
      if (row.firstError !== null) earlierMistake = true;
    }
  }
  return { files: inputs.length, slots: slots.size, partial, attempts, unrecorded,
    incorrect, missing, prompted, interrupted, groups: [...groups.values()].sort((a, b) =>
      a.language.localeCompare(b.language) || a.width - b.width || a.height - b.height
      || readerCases.indexOf(a.case) - readerCases.indexOf(b.case)) };
}
