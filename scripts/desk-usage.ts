import { execFile } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import { parse } from "csv-parse/sync";
import { zcodeModel } from "../src/magpie.ts";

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
  let attempts = 0, matched = 0, usd: number | null = null;
  let refreshing = false;
  const invalidate = () => { matched = 0; usd = null; };
  let revision = 0;
  return {
    begin() {
      attempts++;
      revision++;
      invalidate();
      let received = false;
      return (id: string) => {
        if (received || !id) return;
        received = true;
        const hash = digest(id);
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
        const rows: Record<string, string>[] = parse(csv, { columns: true, bom: true, skip_empty_lines: true });
        const prices = new Map<string, number>();
        const seen = new Set<string>();
        for (const row of rows) {
          if (!row.response_id) continue;
          const hash = digest(row.response_id);
          if (ids.get(hash) !== 1) continue;
          if (seen.has(hash)) { prices.delete(hash); continue; }
          seen.add(hash);
          const cost = Number(row.cost_usd);
          if (row.provider === "zcode" && row.requested_model === zcodeModel && row.served_model === "GLM-5.3-Flash"
            && row.swapped === "false" && row.status === "200" && cost > 0 && Number.isFinite(cost)) prices.set(hash, cost);
        }
        matched = prices.size;
        const total = [...prices.values()].reduce((a, b) => a + b, 0);
        if (matched === attempts && Number.isFinite(total)) usd = Number(total.toPrecision(12));
        return true;
      } catch { return false; }
      finally { refreshing = false; }
    },
    state: () => ({ attempts, matched, usd, refreshing }),
  };
}
