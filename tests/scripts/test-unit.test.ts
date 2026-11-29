// @vitest-environment node
import {
  groupOf,
  mergeTimings,
  parseSummary,
  parseVitestSummary,
  selectFiles,
  VITEST_FILES,
} from "../../scripts/lib/test-unit";

// Made-up paths: bivium reads a real one spelled here as a file this test
// runs.

describe("groupOf", () => {
  it("runs the server-render and hydration tests on the server", () => {
    expect(groupOf("tests/Foo/Foo.ssr.test.ts", "")).toBe("server");
    expect(groupOf("tests/foo.hydrate.test.ts", "")).toBe("server");
  });

  it("compiles a test that renders an async fixture with the async runtime", () => {
    const source = 'import Host from "./Grid.async.svelte5.test.svelte";';
    expect(groupOf("tests/DataTable/Grid.test.ts", source)).toBe("async");
  });

  it("leaves a file that absorbs an uncaught error on Vitest", () => {
    for (const file of VITEST_FILES) expect(groupOf(file, "")).toBe("vitest");
  });

  it("runs the rest in jsdom", () => {
    expect(groupOf("tests/utils/ssr-helpers.test.ts", "")).toBe("dom");
  });
});

describe("selectFiles", () => {
  const all = [
    "tests/DatePicker/calendar.test.ts",
    "tests/DatePicker/DatePicker.test.ts",
    "tests/utils/zoned-time.test.ts",
  ];

  it("picks every file whose path contains a filter, as Vitest's do", () => {
    expect(
      selectFiles(all, ["tests/DatePicker/calendar", "./tests/utils/"]),
    ).toEqual([
      "tests/DatePicker/calendar.test.ts",
      "tests/utils/zoned-time.test.ts",
    ]);
  });

  it("picks every file without filters", () => {
    expect(selectFiles(all, [])).toEqual(all);
  });
});

describe("parseSummary", () => {
  it("reads the counts bun test prints last", () => {
    const output = [
      "(pass) a 2 pass",
      "\u001b[32m 210 pass\u001b[0m",
      " 3 skip",
      " 1 fail",
      " 648 expect() calls",
      "Ran 214 tests across 4 files. [11.26s]",
    ].join("\n");
    expect(parseSummary(output)).toEqual({
      files: 4,
      pass: 210,
      fail: 1,
      skip: 3,
      todo: 0,
    });
  });
});

describe("parseVitestSummary", () => {
  it("reads the counts Vitest prints last", () => {
    const output = [
      " Test Files  1 failed | 6 passed (7)",
      "      Tests  2 failed | 421 passed | 30 skipped (453)",
    ].join("\n");
    expect(parseVitestSummary(output)).toEqual({
      files: 7,
      pass: 421,
      fail: 2,
      skip: 30,
      todo: 0,
    });
  });
});

describe("mergeTimings", () => {
  const read = [
    { version: 1 as const, files: { "a.test.ts": 10, "b.test.ts": 20 } },
  ];
  const measured = [{ version: 1 as const, files: { "b.test.ts": 25 } }];

  it("writes only this shard's files under --shard, as bun test does", () => {
    expect(mergeTimings(read, measured, true).files).toEqual({
      "b.test.ts": 25,
    });
  });

  it("merges what it measured over what it read otherwise", () => {
    expect(mergeTimings(read, measured, false).files).toEqual({
      "a.test.ts": 10,
      "b.test.ts": 25,
    });
  });
});
