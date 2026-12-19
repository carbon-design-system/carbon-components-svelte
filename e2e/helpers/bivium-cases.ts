import { readFileSync } from "node:fs";

/**
 * The case paths bivium picked for the sweep `testFile`, or `undefined` to
 * run every case. A shard that splits sweeps maps each file to its own
 * cases in the JSON file `BIVIUM_SHARD_CASES` names; any other sweep reads
 * the change's cases from `BIVIUM_CASES`.
 */
export function biviumCases(testFile: string): Set<string> | undefined {
  const shard = process.env.BIVIUM_SHARD_CASES;
  if (shard) {
    const own: string | undefined = JSON.parse(readFileSync(shard, "utf8"))[
      testFile
    ];
    if (own !== undefined) return new Set(own.split(" ").filter(Boolean));
  }
  const list = process.env.BIVIUM_CASES;
  return list ? new Set(readFileSync(list, "utf8").split("\n")) : undefined;
}
