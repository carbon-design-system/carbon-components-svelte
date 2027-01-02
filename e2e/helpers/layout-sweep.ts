// The layout sweep, which e2e/layout-sweep-{1..4}.test.ts register a
// quarter each of, so the e2e runner can spread it over workers.
// @reads e2e/__plautus__/layout-sweep/**
import { join } from "node:path";
import {
  type RuleName,
  sweep,
  type SweepIgnore,
  type SweepVariant,
} from "plautus";
import "./parity";
import { biviumCases } from "./bivium-cases";
import { badCuts } from "./cut-text";
import { FIXTURE_PAGES, openFixture } from "./fixture-pages";
import { expect, test } from "./host";

/**
 * Runs the page-wide layout, focus and touch checks on every fixture page
 * with plautus's `sweep`, and holds each page's findings to its baseline in
 * `e2e/__plautus__/layout-sweep/`. A finding the baseline does not list
 * fails, and so does a baseline entry that no longer occurs. Set
 * PLAUTUS_UPDATE=1 to rewrite the baselines of the fixtures that run.
 * See "Layout sweep" in contributing/testing.md.
 */

const E2E = join(import.meta.dirname, "..");

const WIDTH_CHECKS: RuleName[] = ["overflow", "borders", "fits"];

/**
 * Every rule but the stepped ones runs first whatever the order here,
 * and `focus` and `touch` check every Tab stop and hidden control.
 */
const SWEEP_RULES: RuleName[] = [...WIDTH_CHECKS, "ring", "focus", "touch"];

/**
 * Each fixture is mounted again for each variant, so a component that
 * measures itself on mount sees the width it is checked at. A variant's
 * name is its axes': `1280`, `672`, `320` and `1280-forced`.
 */
const VARIANTS: SweepVariant[] = [
  // Focus rings and hover-only controls rarely change with width, and
  // tabbing through a page is the sweep's slowest check, so they run at
  // 1280 only.
  { axes: 1280, rules: [...WIDTH_CHECKS, "focus", "touch"] },
  { axes: 672, rules: WIDTH_CHECKS },
  { axes: 320, rules: WIDTH_CHECKS },
  // Forced colors repaint transparent outlines and borders, which can nest
  // edges or add rings. Text and page width do not change. `ring` counts
  // each composite widget (listbox, grid, tablist, menu…) on its own.
  {
    axes: "1280 forced",
    rules: ["borders", "ring"],
  },
];

const HEIGHT = 720;

const MACOS_FOCUS =
  "found on macOS, not on Linux in CI; the cause is not known yet";

/**
 * Findings that come and go between runs of the same code, or between
 * Linux (CI) and macOS, by fixture. Each is left out of the comparison
 * and the baseline, with its reason.
 */
const UNSTABLE: Record<string, SweepIgnore[]> = {
  "activity-feed.html": [
    {
      variant: "1280",
      rule: "fits",
      kind: "overflows box",
      path: /comment__text/,
      reason:
        "the space a wrapped line breaks at hangs past it, on another line on Linux",
    },
  ],
  "code-snippet-lines.html": [
    {
      variant: "320",
      rule: "fits",
      kind: "overflows box",
      path: /code-line/,
      reason:
        "the space a wrapped line breaks at hangs past it, on another line on Linux",
    },
  ],
  "date-picker.html": [
    {
      rule: "fits",
      kind: "cuts a number",
      reason: "the 'multiple' value stops inside a date on Linux only",
    },
  ],
  "forced-colors.html": [
    {
      rule: "focus",
      kind: "faint focus",
      path: /edit-in-place__text-input/,
      reason: MACOS_FOCUS,
    },
    {
      rule: "focus",
      kind: "focus covered",
      path: "div#app > main > button:nth-of-type(12)",
      reason: MACOS_FOCUS,
    },
  ],
  "form-reset.html": [
    {
      variant: "320",
      rule: "overflow",
      kind: "scrolls sideways",
      reason: "a 320px line of text measures 323px on Linux, 320px on macOS",
    },
    {
      variant: "320",
      rule: "fits",
      path: 'p[data-testid="bound"]',
      reason: "a 320px line of text measures 323px on Linux, 320px on macOS",
    },
  ],
  "inline-edit.html": [
    {
      rule: "focus",
      kind: "faint focus",
      path: /edit-in-place__text-input/,
      reason: MACOS_FOCUS,
    },
  ],
  "log-viewer-selection.html": [
    {
      variant: "672",
      rule: "fits",
      path: /log-viewer__(?:text|source)/,
      reason:
        "characters are a whole pixel wide on Linux, so a line is cut elsewhere",
    },
  ],
  "log-viewer.html": [
    {
      variant: "672",
      rule: "fits",
      path: /log-viewer__(?:text|source)/,
      reason:
        "characters are a whole pixel wide on Linux, so a line is cut elsewhere",
    },
  ],
  "wrapped-code.html": [
    {
      rule: "fits",
      path: /code-line/,
      reason:
        "an inline `code` cuts nothing, and e2e/wrapped-code.test.ts reads every letter's place",
    },
  ],
};

/**
 * Each part's pages by first letter, as its layout-sweep-N.test.ts names
 * them in `@depends-on-each`, so bivium knows which pages each file opens.
 */
const PARTS = ["a-d", "e-m", "n-s", "t-z"];
const SWEPT_NAME = /^[a-z]/;

const unswept = FIXTURE_PAGES.filter((file) => !SWEPT_NAME.test(file));
if (unswept.length > 0) {
  throw new Error(
    `No layout sweep part opens ${unswept.join(", ")}: start the name with a-z.`,
  );
}

/** The pages part `part` (1-based) opens: its letters, of bivium's cases. */
function pagesOf(part: number) {
  const letters = new RegExp(`^[${PARTS[part - 1]}]`);
  const cases = biviumCases(`e2e/layout-sweep-${part}.test.ts`);
  return FIXTURE_PAGES.filter(
    (file) =>
      letters.test(file) && (!cases || cases.has(`e2e/fixtures/${file}`)),
  );
}

/** Registers the sweep for part `part` of the four. */
export function layoutSweep(part: number) {
  test.describe("layout sweep", () => {
    test.beforeAll(({ browserName }) => {
      test.skip(browserName !== "chromium", "the baseline is Chromium's");
    });

    for (const fixture of pagesOf(part)) {
      test(fixture, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: HEIGHT });
        const cuts = new Set<string>();
        const readCuts = async (width: number) => {
          for (const cut of await badCuts(page)) cuts.add(`${width} | ${cut}`);
        };
        await sweep(page, {
          name: fixture.slice(0, -".html".length),
          rules: SWEEP_RULES,
          variants: VARIANTS,
          open: async (opened) => {
            await openFixture(opened, fixture);
            if (opened.viewportSize()?.width === 320) await readCuts(320);
          },
          ignore: UNSTABLE[fixture],
          // One folder for every part's baselines, named for the sweep.
          testFile: join(E2E, "layout-sweep"),
        });
        // The last variant leaves the page mounted at 1280.
        await readCuts(1280);
        expect([...cuts], "cut text").toEqual([]);
      });
    }
  });
}
