import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { failedFiles } from "./lib/junit-failures.ts";

/**
 * `bun run test:failed`: reruns the unit test files that failed in the last
 * `bun run test`, which writes its results to `REPORT` with `bun test`'s
 * junit reporter. Arguments go on to `bun run test`.
 */
const REPORT = "node_modules/.cache/bun-test/unit.xml";

const root = join(import.meta.dir, "..");
const report = join(root, REPORT);
// A file deleted since has nothing to rerun.
const files = existsSync(report)
  ? failedFiles(readFileSync(report, "utf8")).filter((file) =>
      existsSync(join(root, file)),
    )
  : [];
if (files.length === 0) {
  console.log("No unit test failed in the last `bun run test`.");
  process.exit(0);
}
const proc = Bun.spawn(
  [process.execPath, "run", "test", ...files, ...process.argv.slice(2)],
  { cwd: root, stdio: ["inherit", "inherit", "inherit"] },
);
process.exit(await proc.exited);
