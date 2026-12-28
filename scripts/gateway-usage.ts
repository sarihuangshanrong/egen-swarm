import { parse } from "csv-parse/sync";
import { matchesRoute, type MagpieProvider } from "../src/magpie-routes.ts";

const required = ["response_id", "provider", "requested_model", "served_model", "status", "swapped", "cost_usd"];

// Both ledgers must interpret the same export identically. A duplicate
// column can otherwise replace the original amount or provider silently.
export function gatewayRows(csv: string): Record<string, string>[] | undefined {
  // An empty export never invokes the header callback. A header alone
  // is a valid snapshot with no charges.
  let validHeader = false;
  const rows: Record<string, string>[] = parse(csv, {
    bom: true, skip_empty_lines: true,
    columns(header: string[]) {
      validHeader = required.every(key => header.filter(name => name === key).length === 1);
      return header;
    },
  });
  return validHeader ? rows : undefined;
}

export function gatewayPrice(row: Record<string, string>, provider: MagpieProvider) {
  const amount = row.cost_usd;
  if (!amount || !/^[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/.test(amount) || !matchesRoute(row, provider)) return;
  const usd = Number(amount);
  if (usd > 0 && Number.isFinite(usd)) return usd;
}
