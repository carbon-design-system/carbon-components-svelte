// The layout sweep, which e2e/layout-sweep-{1..4}.test.ts register a
// quarter each of, so the e2e runner can spread it over workers.
// @reads e2e/__plautus__/layout-sweep/**
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type RuleName,
  sweep,
  type SweepIgnore,
  type SweepVariant,
} from "plautus";
import "./parity";
import type { Page } from "statius/test";
import { biviumCases } from "./bivium-cases";
import { test } from "./host";

/**
 * Runs the page-wide layout, focus and touch checks on every fixture page
 * with plautus's `sweep`, and holds each page's findings to its baseline in
 * `e2e/__plautus__/layout-sweep/`. A finding the baseline does not list
 * fails, and so does a baseline entry that no longer occurs. Set
 * PLAUTUS_UPDATE=1 to rewrite the baselines of the fixtures that run.
 * See "Layout sweep" in contributing/testing.md.
 */

const E2E = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Pages that are not fixtures to sweep. */
const SKIP_PAGES: Record<string, string> = {
  "host.html": "the shared host page, with no fixture of its own",
  "index.html": "a list of links to the fixtures",
};

const WIDTH_CHECKS: RuleName[] = ["overflow", "borders", "fits"];

/**
 * Every rule but the stepped ones runs first whatever the order here,
 * and `focus` and `touch` check every Tab stop and hidden control.
 * `touch` goes first: `focus` mounts each date picker's calendar, whose
 * hundreds of hidden days `touch` would then hover one by one.
 */
const SWEEP_RULES: RuleName[] = [...WIDTH_CHECKS, "ring", "touch", "focus"];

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

/**
 * Findings that come and go between runs of the same code, or between
 * Linux (CI) and macOS, by fixture. Each is left out of the comparison
 * and the baseline, with its reason.
 */
/** Focus findings macOS shows and CI's Linux runner doesn't, cause unknown. */
const MACOS_FOCUS =
  "found on macOS, not on Linux in CI; the cause is not known yet";

const UNSTABLE: Record<string, SweepIgnore[]> = {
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
  "tooltip-matrix.html": [
    {
      rule: "focus",
      kind: "focus covered",
      path: 'button[data-testid="ti-left-start"]',
      reason:
        "the tooltip of the trigger before it, closing on a timer, covers it on some runs",
    },
  ],
};

/**
 * Each part's pages by first letter, as its layout-sweep-N.test.ts names
 * them in `@depends-on-each`, so bivium knows which pages each file opens.
 */
const PARTS = ["a-d", "e-m", "n-s", "t-z"];
const SWEPT_NAME = /^[a-z]/;

const fixtures = readdirSync(join(E2E, "fixtures"))
  .filter((file) => file.endsWith(".html") && !(file in SKIP_PAGES))
  .sort();

const unswept = fixtures.filter((file) => !SWEPT_NAME.test(file));
if (unswept.length > 0) {
  throw new Error(
    `No layout sweep part opens ${unswept.join(", ")}: start the name with a-z.`,
  );
}

/**
 * Opens a fixture page. bivium reads only literal URLs, and
 * `@depends-on-each` in each layout-sweep-N.test.ts already names every page this
 * opens.
 */
function open(page: Page, fixture: string) {
  const navigate = page.goto.bind(page);
  return navigate(`/${fixture}`);
}

/** The pages part `part` (1-based) opens: its letters, of bivium's cases. */
function pagesOf(part: number) {
  const letters = new RegExp(`^[${PARTS[part - 1]}]`);
  const cases = biviumCases(`e2e/layout-sweep-${part}.test.ts`);
  return fixtures.filter(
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
        await sweep(page, {
          name: fixture.slice(0, -".html".length),
          rules: SWEEP_RULES,
          variants: VARIANTS,
          open: (opened) => open(opened, fixture),
          ignore: UNSTABLE[fixture],
          // One folder for every part's baselines, named for the sweep.
          testFile: join(E2E, "layout-sweep"),
        });
      });
    }
  });
}
