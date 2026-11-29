// @vitest-environment node
import { failedFiles } from "../../scripts/lib/junit-failures";

// Made-up paths: bivium reads a real one spelled here as a file this test
// runs.
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="bun test" tests="4" assertions="1" failures="2" skipped="0" time="0.1">
  <testsuite name="tests/a.test.ts" file="tests/a.test.ts" tests="1" assertions="0" failures="0" skipped="0" time="0.01">
    <testcase name="a" classname="" time="0.001" file="tests/a.test.ts" line="1" assertions="0" />
  </testsuite>
  <testsuite name="tests/b.test.ts" file="tests/b.test.ts" tests="2" assertions="1" failures="1" skipped="0" time="0.01">
    <testsuite name="group" file="tests/b.test.ts" line="1" tests="2" assertions="1" failures="1" skipped="0" time="0.01">
      <testcase name="fails" classname="group" time="0.002" file="tests/b.test.ts" line="1" assertions="1">
        <failure type="AssertionError" message="expected">AssertionError</failure>
      </testcase>
    </testsuite>
  </testsuite>
  <testsuite name="tests/c.test.ts" file="tests/c.test.ts" tests="1" assertions="0" failures="1" skipped="0" time="0">
    <testcase name="(unhandled error)" classname="" time="0" file="tests/c.test.ts" assertions="0">
      <failure type="Error" message="load error">Error: load error</failure>
    </testcase>
  </testsuite>
</testsuites>
`;

describe("failedFiles", () => {
  it("lists each file with a failing test, or that failed to load, once", () => {
    expect(failedFiles(xml)).toEqual(["tests/b.test.ts", "tests/c.test.ts"]);
  });

  it("lists none when every test passed", () => {
    expect(
      failedFiles(xml.replaceAll(/failures="\d+"/g, 'failures="0"')),
    ).toEqual([]);
  });
});
