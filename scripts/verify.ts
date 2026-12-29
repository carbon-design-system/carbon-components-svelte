import { mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { $ } from "bun";
import { testWorkers } from "./lib/test-workers.ts";

/**
 * `bun run verify`: what the static-checks job runs, then the unit tests the
 * branch can reach. One line per step, and the output of the ones that fail.
 *
 * `--e2e` adds the e2e tests the branch can reach, `--no-tests` leaves the
 * tests out, and `--base <ref>` compares with another branch, as in a stack.
 *
 * Not `check`: a script of that name runs in place of `bun check`, the type
 * checker.
 */
const { values } = parseArgs({
  options: {
    base: { type: "string", default: "origin/master" },
    e2e: { type: "boolean", default: false },
    tests: { type: "boolean", default: true },
  },
  allowNegative: true,
});

const LOGS = "node_modules/.cache/verify";
const FAILURE_LINES = 60;

const root = path.join(import.meta.dir, "..");
process.chdir(root);
await mkdir(LOGS, { recursive: true });

const mergeBase = (await $`git merge-base HEAD ${values.base}`.text()).trim();
const changed = [
  await $`git diff --name-only ${mergeBase}`.text(),
  await $`git ls-files --others --exclude-standard`.text(),
]
  .join("\n")
  .split("\n");
const touches = (dir: string) => changed.some((file) => file.startsWith(dir));

type Step = [name: string, command: string[], cwd?: string];
const script = (name: string): Step => [name, ["bun", "run", name]];
const failed: string[] = [];

async function run([name, command, cwd = "."]: Step) {
  const started = performance.now();
  const log = path.join(LOGS, `${name.replaceAll(/\W+/g, "-")}.log`);
  // A child process reads the exit code; a file keeps the order of the two
  // streams.
  const file = Bun.file(log);
  await Bun.write(file, "");
  const { exited } = Bun.spawn(command, { cwd, stdout: file, stderr: file });
  const ok = (await exited) === 0;
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${seconds}s`);
  if (ok) return;
  failed.push(name);
  const lines = (await file.text()).trimEnd().split("\n");
  console.log(lines.slice(-FAILURE_LINES).join("\n"));
  if (lines.length > FAILURE_LINES) console.log(`The rest is in ${log}`);
}

/** Runs the steps, as many at once as the machine has room for. */
async function runAll(steps: Step[]) {
  const queue = steps.values();
  const workers = testWorkers(os.availableParallelism(), os.totalmem());
  await Promise.all(
    Array.from({ length: workers }, async () => {
      // eslint-disable-next-line no-await-in-loop -- a worker takes one at a time
      for (const step of queue) await run(step);
    }),
  );
}

const started = performance.now();

await runAll([
  // Writes the declarations the type checks read.
  script("build:docs"),
  ["fmt", ["bun", "fmt", "--check"]],
  ["lint", ["bun", "lint"]],
  ["bivium check", ["bunx", "--bun", "bivium", "check", "--max-unknown", "0"]],
  ...(touches("css/") ? [script("build:css")] : []),
]);
await runAll([
  script("lint:svelte"),
  script("test:src-svelte"),
  script("test:src-types"),
  script("test:types"),
  script("check:fixtures"),
  script("test:package-exports"),
  script("check:package"),
  ["thumbnails catalog", ["bun", "run", "thumbnails", "catalog"]],
  // They read what `build:docs` writes. Git ignores it, so bivium would skip
  // a test that passed on the output of an older build.
  [
    "generated files",
    [
      "bun",
      "test",
      "tests/scripts/strings.test.ts",
      "tests/dts-value-exports.test.ts",
    ],
  ],
  ...(touches("docs/")
    ? [
        script("test:docs-types"),
        [
          "typecheck:examples",
          ["bun", "run", "typecheck:examples"],
          "docs",
        ] satisfies Step,
      ]
    : []),
]);

const affected = (suite: string): Step => [
  `${suite} tests`,
  ["bunx", "--bun", "bivium", "run", values.base, "--suite", suite],
];
if (values.tests) await run(affected("unit"));
if (values.e2e) await run(affected("e2e"));

const seconds = ((performance.now() - started) / 1000).toFixed(1);
console.log(
  failed.length > 0
    ? `Failed in ${seconds}s: ${failed.join(", ")}`
    : `Passed in ${seconds}s`,
);
process.exitCode = failed.length > 0 ? 1 : 0;
