import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  addCounts,
  type Counts,
  type Group,
  groupOf,
  mergeTimings,
  NO_COUNTS,
  parseSummary,
  parseVitestSummary,
  selectFiles,
  type Timings,
} from "./lib/test-unit";

/**
 * Runs the Svelte 5 unit tests in `tests/`, in up to four runs, one after
 * another. svelte-bun compiles every component in a process for one side
 * and with one set of compiler options, so each `bun test` run has its own
 * preload (`tests/bun/`):
 *
 * - dom: the jsdom tests, compiled for the client.
 * - async: those that render a `*.async.svelte5.test.svelte` fixture,
 *   compiled with `experimental.async`.
 * - server: the server-render and hydration tests, compiled for the server.
 * - vitest: the few files `bun test` can't run yet (`VITEST_FILES`), on
 *   Vitest with vite.config.ts.
 *
 *   bun run test [filters...] [--shard i/n] [--timings file]...
 *                [--update-timings] [--parallel n] [--async]
 *                [--pass-with-no-tests] [-- <bun test flags>]
 *
 * Filters pick files as Vitest's do (scripts/lib/test-unit.ts). `--async`
 * (`test:async`) compiles every jsdom test with `experimental.async` and
 * skips the server tests, as `SVELTE_ASYNC=1` did. `--shard` reaches every
 * run. `--timings` reaches each `bun test`, and `--update-timings` writes
 * what they measured to the first `--timings` file. Flags after `--` go to
 * every `bun test`.
 */
const { values, tokens } = parseArgs({
  allowPositionals: true,
  tokens: true,
  options: {
    shard: { type: "string" },
    timings: { type: "string", multiple: true, default: [] },
    "update-timings": { type: "boolean", default: false },
    parallel: { type: "string" },
    async: { type: "boolean", default: false },
    "pass-with-no-tests": { type: "boolean", default: false },
  },
});

const ROOT = join(import.meta.dir, "..");
// Positionals before `--` are filters; those after it, `bun test` flags.
const terminator = tokens.find((token) => token.kind === "option-terminator");
const filters: string[] = [];
const passThrough: string[] = [];
for (const token of tokens) {
  if (token.kind !== "positional") continue;
  (terminator && token.index > terminator.index ? passThrough : filters).push(
    token.value,
  );
}

const all = [
  ...new Bun.Glob(
    "tests/**/*.{test,spec}.{js,jsx,ts,tsx,mjs,mts,cjs,cts}",
  ).scanSync({ cwd: ROOT }),
]
  .filter((file) => !file.includes("/node_modules/"))
  .sort();
const selected = selectFiles(all, filters);

if (selected.length === 0) {
  console.error(`No unit test files match ${filters.join(" ") || "tests/"}.`);
  process.exit(values["pass-with-no-tests"] ? 0 : 1);
}

const groups: Record<Group, string[]> = {
  dom: [],
  async: [],
  server: [],
  vitest: [],
};
for (const file of selected) {
  groups[groupOf(file, readFileSync(join(ROOT, file), "utf8"))].push(file);
}
if (values.async) {
  // `test:async` compiles every jsdom test with `experimental.async`.
  groups.async = [...groups.dom, ...groups.async].sort();
  groups.dom = [];
  groups.server = [];
}

const PRELOADS: Record<Exclude<Group, "vitest">, string[]> = {
  dom: ["./tests/bun/client.ts", "./tests/setup-tests.ts"],
  async: [
    "./tests/bun/async.ts",
    "./tests/setup-tests.ts",
    ...(values.async ? ["./tests/setup-async.ts"] : []),
  ],
  server: ["./tests/bun/server.ts", "./tests/setup-tests.ts"],
};

const scratch = mkdtempSync(join(tmpdir(), "ccs-test-unit-"));

/** The command for one group's run, and where it writes its timings. */
function commandFor(group: Group, files: string[]) {
  if (group === "vitest") {
    return {
      cmd: [
        process.execPath,
        "--bun",
        "vitest",
        "run",
        "--project=dom",
        "--passWithNoTests",
        ...(values.shard ? [`--shard=${values.shard}`] : []),
        ...files,
      ],
      env: values.async ? { SVELTE_ASYNC: "1" } : {},
    };
  }
  const list = join(scratch, `${group}.txt`);
  writeFileSync(list, files.map((file) => `./${file}\n`).join(""));
  const timingsOut = join(scratch, `${group}.timings.json`);
  return {
    cmd: [
      process.execPath,
      "test",
      "--isolate",
      "--environment=jsdom",
      // The client build of `svelte`, as Vitest's `resolve.conditions` gives.
      ...(group === "server" ? [] : ["--conditions=browser"]),
      ...PRELOADS[group].flatMap((preload) => ["--preload", preload]),
      `--files-from=${list}`,
      // A shard can get none of a group's files.
      "--pass-with-no-tests",
      values.parallel === undefined
        ? "--parallel"
        : `--parallel=${values.parallel}`,
      ...(values.shard ? [`--shard=${values.shard}`] : []),
      ...(values["update-timings"]
        ? [`--timings=${timingsOut}`, "--update-timings"]
        : []),
      ...values.timings
        .filter((file) => existsSync(file))
        .map((file) => `--timings=${file}`),
      ...passThrough,
    ],
    env: {},
    timingsOut,
  };
}

/** Shows a stream as it comes, and keeps it. */
async function tee(stream: ReadableStream<Uint8Array>, to: NodeJS.WriteStream) {
  let text = "";
  const decoder = new TextDecoder();
  for await (const chunk of stream) {
    to.write(chunk);
    text += decoder.decode(chunk, { stream: true });
  }
  return text;
}

async function run(cmd: string[], env: Record<string, string>) {
  const proc = Bun.spawn(cmd, {
    cwd: ROOT,
    stdio: ["inherit", "pipe", "pipe"],
    env: {
      ...process.env,
      ...(process.stderr.isTTY ? { FORCE_COLOR: "1" } : {}),
      ...env,
    },
  });
  const [stdout, stderr] = await Promise.all([
    tee(proc.stdout, process.stdout),
    tee(proc.stderr, process.stderr),
  ]);
  return { code: await proc.exited, output: stdout + stderr };
}

const measured: Timings[] = [];
let total: Counts = NO_COUNTS;
const failed: Group[] = [];

for (const group of ["dom", "async", "server", "vitest"] as const) {
  const files = groups[group];
  if (files.length === 0) continue;

  console.error(
    `\n# ${group}: ${files.length} file${files.length === 1 ? "" : "s"}`,
  );
  const { cmd, env, timingsOut } = commandFor(group, files);
  // eslint-disable-next-line no-await-in-loop -- one run at a time, so the runs don't compete for the cores
  const { code, output } = await run(cmd, env);
  const parse = group === "vitest" ? parseVitestSummary : parseSummary;
  total = addCounts(total, parse(output));
  if (code !== 0) failed.push(group);
  if (timingsOut && existsSync(timingsOut)) {
    measured.push(JSON.parse(readFileSync(timingsOut, "utf8")));
  }
}

const [timingsFile] = values.timings;
if (values["update-timings"] && timingsFile) {
  const read = values.timings
    .filter((file) => existsSync(file))
    .map((file) => JSON.parse(readFileSync(file, "utf8")) as Timings);
  writeFileSync(
    timingsFile,
    `${JSON.stringify(mergeTimings(read, measured, !!values.shard), null, 2)}\n`,
  );
}
rmSync(scratch, { recursive: true, force: true });

const { files, pass, fail, skip, todo } = total;
const todos = todo ? `, ${todo} todo` : "";
const failedRuns = failed.length ? ` (failed: ${failed.join(", ")})` : "";
console.error(
  `\nUnit tests: ${files} files, ${pass} passed, ${fail} failed, ${skip} skipped${todos}${failedRuns}`,
);
process.exit(failed.length ? 1 : 0);
