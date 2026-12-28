// @vitest-environment node
import { measureCss, type Size } from "../../scripts/lib/css-size";
import { compileEntry } from "./compile";

// Shipped size of each entry, measured the way `bun run check:css:size`
// does, on the expanded sheet the other css tests share.
//
// `all.css` and `white.css` have no ceiling here. A fixed ceiling fills up
// with legitimate features and then fails the next one. `check:css:size`
// limits how much one PR may grow them instead, against its merge base,
// which catches a bulk regression (a re-synced vendored file, unpruned
// selectors) in the PR that makes it. See contributing/styles.md, Guards.
//
// Each floor sits about 20% under the size measured below, so a compile
// that silently drops a module or emits nothing fails.
const SHEETS: Record<string, { floor: number; ceiling?: Size }> = {
  // min 791,899 measured 2026-10-24
  "all.scss": { floor: 630_000 },
  // min 684,352 measured 2026-10-24
  "white.scss": { floor: 545_000 },
  // Prose's opt-in sheet keeps a ceiling about 10% above its size. The
  // per-PR limit is sized for all.css and would let it grow by half.
  // min 58,762 and gzip 4,890 measured 2026-11-26, after the baseline
  // moved to Chrome 105 and the `:where()` guards stopped emitting twins
  "prose.scss": { floor: 47_000, ceiling: { min: 64_600, gzip: 5_400 } },
  // The data visualization sheet is opt-in too: palettes, the small
  // graphics and the cells of a table.
  // min 149,456 and gzip 19,191 measured 2026-12-28, with StageCompare,
  // RunPlan and MessageSequence
  "viz.scss": { floor: 42_000, ceiling: { min: 164_000, gzip: 21_000 } },
};

describe("css size", () => {
  for (const [entry, { floor, ceiling }] of Object.entries(SHEETS)) {
    it(`${entry} compiles to a plausible size`, async () => {
      const css = await compileEntry(entry);
      const size = measureCss(css, entry.replace(".scss", ".css"));
      expect(size.min).toBeGreaterThan(floor);
      if (ceiling) {
        expect(size.min).toBeLessThanOrEqual(ceiling.min);
        expect(size.gzip).toBeLessThanOrEqual(ceiling.gzip);
      }
    }, 60_000);
  }
});
