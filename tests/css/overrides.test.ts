// @vitest-environment node
import { deadDeclarations } from "crassus";
import { compileEntry } from "./compile";

describe("css overrides", () => {
  it("emits no declaration that can never win", async () => {
    const css = await compileEntry("all.scss");
    const dead = deadDeclarations(css).map(
      (d) => `${d.selector} { ${d.property}: ${d.value} }`,
    );
    // `bun run check:css:overrides` lists each with its scss source.
    expect(dead).toEqual([]);
  }, 60_000);
});
