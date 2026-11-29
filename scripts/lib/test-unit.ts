// The parts of `scripts/test-unit.ts` that read no files and start no
// processes: which run each unit test file goes to, how its output counts,
// and how per-group timings merge.

/**
 * A `bun test` run with its own preload (see `tests/bun/`), or `vitest`
 * for the files `bun test` can't run yet.
 */
export type Group = "dom" | "async" | "server" | "vitest";

/**
 * Tests that a consumer's handler can throw without wedging a component.
 * The throw escapes Svelte's flush, and the test absorbs it with a
 * `process` `uncaughtException` or `unhandledRejection` listener
 * (tests/utils/absorb-unhandled-rejection.ts). `bun test` fails the test on
 * the error without calling either listener, so they stay on Vitest.
 */
export const VITEST_FILES: readonly string[] = [
  "tests/ComposedModal/ComposedModal.test.ts",
  "tests/FileUploader/FileUploaderThrow.test.ts",
  "tests/Modal/Modal.test.ts",
  "tests/Storage/StorageErrors.test.ts",
  "tests/Tooltip/TooltipDispatchGuard.test.ts",
  "tests/TreeView/TreeView.events.test.ts",
];

/**
 * Run with the server preload (vite.config.ts's `SSR_TESTS`): svelte-bun
 * compiles every component in one process for one side.
 */
const SERVER_TESTS = [
  /\.ssr\.test\.ts$/,
  /\.hydrate\.test\.ts$/,
  /^tests\/utils\/ssr\.test\.ts$/,
];

/**
 * A test that renders an `experimental.async` fixture needs the async
 * compile: svelte-bun takes one `compilerOptions` for every file.
 */
const ASYNC_FIXTURE = ".async.svelte5.test.svelte";

/** `file` relative to the repo root, with `/` separators. */
export function groupOf(file: string, source: string): Group {
  if (VITEST_FILES.includes(file)) return "vitest";
  if (SERVER_TESTS.some((pattern) => pattern.test(file))) return "server";
  if (source.includes(ASYNC_FIXTURE)) return "async";
  return "dom";
}

const LEADING_DOT_SLASH = /^\.\//;

/**
 * The test files `filters` pick, as Vitest's CLI filters do: every file
 * whose path contains one, so a file, a directory or part of a name. No
 * filters pick every file.
 */
export function selectFiles(
  all: readonly string[],
  filters: readonly string[],
): string[] {
  if (filters.length === 0) return [...all];
  const wanted = filters.map((filter) => filter.replace(LEADING_DOT_SLASH, ""));
  return all.filter((file) => wanted.some((filter) => file.includes(filter)));
}

export type Counts = {
  files: number;
  pass: number;
  fail: number;
  skip: number;
  todo: number;
};

export const NO_COUNTS: Counts = {
  files: 0,
  pass: 0,
  fail: 0,
  skip: 0,
  todo: 0,
};

const COUNT_LINE = /^\s*(\d+) (pass|fail|skip|todo)$/gm;
const RAN_LINE = /^Ran \d+ tests? across (\d+) files?/m;

const VITEST_FILES_LINE = /^\s*Test Files\s.*\((\d+)\)$/m;
const VITEST_TESTS_LINE = /^\s*Tests\s+(.*)\(\d+\)$/m;
const VITEST_COUNT = /(\d+) (passed|failed|skipped|todo)/g;
const VITEST_KIND = {
  passed: "pass",
  failed: "fail",
  skipped: "skip",
  todo: "todo",
} as const;

/** The counts in the summary Vitest prints last. */
export function parseVitestSummary(output: string): Counts {
  const text = Bun.stripANSI(output);
  const counts = { ...NO_COUNTS };
  counts.files = Number(VITEST_FILES_LINE.exec(text)?.[1] ?? 0);
  const tests = VITEST_TESTS_LINE.exec(text)?.[1] ?? "";
  for (const [, n, kind] of tests.matchAll(VITEST_COUNT)) {
    counts[VITEST_KIND[kind as keyof typeof VITEST_KIND]] = Number(n);
  }
  return counts;
}

/** The counts in the summary `bun test` prints last. */
export function parseSummary(output: string): Counts {
  const text = Bun.stripANSI(output);
  const counts = { ...NO_COUNTS };
  for (const [, n, kind] of text.matchAll(COUNT_LINE)) {
    counts[kind as Exclude<keyof Counts, "files">] = Number(n);
  }
  counts.files = Number(RAN_LINE.exec(text)?.[1] ?? 0);
  return counts;
}

export function addCounts(a: Counts, b: Counts): Counts {
  return {
    files: a.files + b.files,
    pass: a.pass + b.pass,
    fail: a.fail + b.fail,
    skip: a.skip + b.skip,
    todo: a.todo + b.todo,
  };
}

/** `bun test --timings`' file: each test file's duration in ms. */
export type Timings = { version: 1; files: Record<string, number> };

/**
 * What `--update-timings` writes after every group ran, as one `bun test`
 * would: under `--shard` only the files this shard measured, otherwise those
 * merged over what was read.
 */
export function mergeTimings(
  read: readonly Timings[],
  measured: readonly Timings[],
  sharded: boolean,
): Timings {
  const files: Record<string, number> = {};
  if (!sharded) for (const t of read) Object.assign(files, t.files);
  for (const t of measured) Object.assign(files, t.files);
  return { version: 1, files };
}
