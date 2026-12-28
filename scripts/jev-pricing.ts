import type { Receipt } from "../src/inner-world.ts";

// Version the public estimate so later rate changes cannot reprice old trials.
export const typesafe = "typesafe-global-2026-12-28";
export const priceSource = "https://typesafe.ai/pricing";
export type JevRate = number | typeof typesafe;
type Input = NonNullable<Receipt["jevInput"]>;

export function validRate(rate: unknown): rate is JevRate {
  return rate === typesafe || (typeof rate === "number" && Number.isFinite(rate) && rate > 0);
}

export function classifierCost(count: number, rate?: JevRate | null, inputs?: (Input | null)[]) {
  if (count === 0) return inputs?.length ? null : 0;
  if (!validRate(rate)) return null;
  if (typeof rate === "number") return inputs === undefined ? count * rate : null;
  if (!Array.isArray(inputs) || inputs.length !== count) return null;
  let total = 0;
  for (const item of inputs) {
    if (!item || !Number.isSafeInteger(item.tokens) || item.tokens <= 0
      || !["jev-1.13.0", "jev-1.14.0", "jev-1.16.0"].includes(item.model)
      || !/^\d{4}-\d{2}-\d{2}$/.test(item.day)) return null;
    const stamp = Date.parse(item.day);
    if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== item.day) return null;
    const introductory = item.model === "jev-1.16.0" && item.day <= "2026-12-31";
    if (introductory && item.day < "2026-12-16") return null;
    total += item.tokens * (introductory ? 0.021 : 0.042) / 1_000_000;
  }
  return total;
}
