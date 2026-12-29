import type { Narrower } from "bivium";

const HEADER = /^\[\[?([\w-]+)/;
const TOOL_SECTIONS = new Set(["fmt", "lint", "svelte-lint"]);

/**
 * bunfig.toml without the linters' and formatter's sections. Read as text:
 * CI plans on Node, which has no TOML parser.
 */
function testConfig(toml: string): string {
  let kept = true;
  return toml
    .split("\n")
    .filter((line) => {
      const section = HEADER.exec(line)?.[1];
      if (section !== undefined) kept = !TOOL_SECTIONS.has(section);
      return kept && line.trim() !== "" && !line.startsWith("#");
    })
    .join("\n");
}

/** A change to a lint rule or a format option reaches no test. */
export const bunfigNarrower: Narrower<"unit" | "e2e"> = {
  name: "bunfig.toml",
  match: "bunfig.toml",
  opaque: "bunfig.toml",
  suites: ["unit"],
  async narrow({ base, head }) {
    const [before, after] = await Promise.all([
      base.read("bunfig.toml"),
      head.read("bunfig.toml"),
    ]);
    if (before === undefined || after === undefined) {
      return { all: "added or removed" };
    }
    return testConfig(before) === testConfig(after)
      ? { seeds: [], note: "only lint or format options changed" }
      : { all: "the test config changed" };
  },
};
