// @vitest-environment node
import { compileChunks } from "../../scripts/lib/css-cache";
import { compileEntry, CSS_DIR } from "./compile";

const flat = (css: string) => css.replace(/\s+/g, " ").trim();

// Only CI compiles the sheet whole, so only there is there something to
// compare. A partial that reads a variable another partial sets, without
// importing it, is what would break this.
it.skipIf(!process.env.CI)(
  "carbon.css is the same from its chunks as compiled whole",
  async () => {
    const [chunked, whole] = await Promise.all([
      compileChunks(CSS_DIR, { quiet: true }),
      compileEntry("carbon.scss"),
    ]);
    expect(flat(chunked) === flat(whole)).toBe(true);
  },
  120_000,
);
