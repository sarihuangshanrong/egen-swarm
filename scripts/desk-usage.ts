import { execFile } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import type { DeviceScope } from "../src/owner-device.ts";
import { gatewayPrice, gatewayRows } from "./gateway-usage.ts";

type Submission = { hash?: string; repeated: boolean };
type Estimate = { status: "matched"; usd: number } | { status: "missing-id" | "unmatched" | "duplicate" | "invalid" };
export type DevicePrices = Partial<Record<DeviceScope, Estimate>>;

async function readUsage() {
  const cli = process.env.MAGPIE_CLI ?? "/Applications/magpie.app/Contents/MacOS/magpie";
  const { stdout } = await promisify(execFile)(cli, ["usage", "--csv", "--provider", "zcode", "--last", "60m"], {
    env: { HOME: process.env.HOME, PATH: process.env.PATH }, timeout: 10_000, maxBuffer: 4 * 1024 * 1024,
  });
  return stdout;
}

// Keep only a per-process digest. An incomplete decision can still be
// billed. Even an exact match in the gateway is only a price estimate.
export function deskUsage(read = readUsage) {
  const key = randomBytes(32);
  const digest = (id: string) => createHmac("sha256", key).update(id).digest("hex");
  const ids = new Map<string, number>();
  // A signed owner device can submit at most once per opening. Never
  // infer an opening from CSV order or from the order receipts arrive.
  const submitted = new Map<DeviceScope, Submission>();
  let pricesByScope: DevicePrices | undefined;
  let attempts = 0, matched: number | null = null, usd: number | null = null;
  let unavailable = false;
  let refreshing = false;
  const invalidate = () => { pricesByScope = undefined; matched = null; usd = null; unavailable = false; };
  let revision = 0;
  return {
    begin(scope?: DeviceScope) {
      const request: Submission = { repeated: !!scope && submitted.has(scope) };
      if (scope) submitted.set(scope, request);
      attempts++;
      revision++;
      invalidate();
      let received = false;
      return (id: string) => {
        if (received || !id) return;
        received = true;
        const hash = digest(id);
        request.hash = hash;
        ids.set(hash, (ids.get(hash) ?? 0) + 1);
        revision++;
        invalidate();
      };
    },
    async refresh() {
      if (refreshing || !attempts) return false;
      refreshing = true;
      const version = revision;
      invalidate();
      try {
        const csv = await read();
        if (revision !== version) return false;
        const rows = gatewayRows(csv);
        if (!rows) return false;
        const prices = new Map<string, number>();
        const seen = new Set<string>(), duplicates = new Set<string>();
        for (const row of rows) {
          if (!row.response_id) continue;
          const hash = digest(row.response_id);
          if (ids.get(hash) !== 1) continue;
          if (seen.has(hash)) { duplicates.add(hash); prices.delete(hash); continue; }
          seen.add(hash);
          const cost = gatewayPrice(row, "zcode");
          if (cost !== undefined) prices.set(hash, cost);
        }
        if (submitted.size) {
          pricesByScope = {};
          for (const [scope, { hash, repeated }] of submitted) {
            const price = hash ? prices.get(hash) : undefined;
            pricesByScope[scope] = repeated ? { status: "duplicate" }
              : !hash ? { status: "missing-id" }
              : ids.get(hash) !== 1 || duplicates.has(hash) ? { status: "duplicate" }
              : !seen.has(hash) ? { status: "unmatched" }
              : !price ? { status: "invalid" }
              : { status: "matched", usd: price };
          }
        }
        matched = prices.size;
        const total = [...prices.values()].reduce((a, b) => a + b, 0);
        if (matched === attempts && Number.isFinite(total)) usd = Number(total.toPrecision(12));
        return true;
      } catch { return false; }
      finally {
        refreshing = false;
        unavailable = version === revision && matched === null;
      }
    },
    // Keep the shared desk and host snapshots aggregate-only.
    breakdown: () => pricesByScope && structuredClone(pricesByScope),
    state: () => ({ attempts, matched, usd, refreshing, unavailable }),
  };
}
