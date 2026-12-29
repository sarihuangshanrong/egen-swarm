import { lstatSync, readFileSync } from "node:fs";
import { compareOwners } from "./owner-field.ts";

// Read only explicitly supplied, redacted packets. Do not inspect the
// neighboring source folders, signer state or usage records.
try {
  const comparison = compareOwners(process.argv.slice(2).map(path => {
    if (!path.endsWith(".json") || !lstatSync(path).isFile()) throw new Error();
    return JSON.parse(readFileSync(path, "utf8"));
  }));
  console.log(JSON.stringify(comparison, null, 2));
  console.error("Case coverage only. Verify owner independence, problem quality and pricing separately.");
  if (comparison.distinctConfigurations < 2) console.error("Supply at least two distinct configurations.");
  if (comparison.repeatedPackets.length) console.error("Repeated trial sets found. Check the original records before counting separate runs.");
  for (const group of comparison.groups) {
    if (group.matchingTrials) console.error("Packet " + group.packet + " has " + group.matchingTrials.length
      + " matching observations in earlier packets. Check matchingTrials before adding deliveries or charges.");
  }
  if (comparison.groups.some(g => g.ownerReviewsChanged)) {
    console.error("Owner feedback differs for the same observations. Check both exports with the owners before relying on the result.");
  }
  if (comparison.groups.some(g => g.usageChanged)) {
    console.error("Usage or price changed for the same observations. Check both exports before counting charges.");
  }
  if (comparison.groups.some(g => g.sameTrialsAsPacket && !comparison.repeatedPackets.includes(g.packet))) {
    console.error("A configuration group repeats an earlier packet's trials. Check sameTrialsAsPacket before counting runs.");
  }
  if (comparison.groups.some(g => g.hostedMember === null)) {
    console.error("The single hosted client is unidentified. Compare the original route settings before attributing costs.");
  }
  if (!comparison.completeCoverage) console.error("Check repeated packets and the coverage fields for each group.");
  if (!comparison.pricesComplete) console.error("Some prices are missing. The known subtotal excludes unpriced rooms.");
  if (!comparison.completeCoverage || comparison.distinctConfigurations < 2) process.exitCode = 1;
} catch {
  console.error("Use npm run compare:owners -- <packet.json> <packet.json> ... with valid owner review packets.");
  process.exitCode = 1;
}
