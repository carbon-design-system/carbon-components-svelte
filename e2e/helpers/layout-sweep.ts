// The layout sweep, which e2e/layout-sweep-{1..4}.test.ts register a
// quarter each of, so `bun test --parallel` can spread it over workers.
// @reads e2e/__plautus__/layout-sweep/**
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type RuleName,
  sweepForcedColors,
  type SweepIgnore,
  type SweepRule,
  sweepRules,
  type SweepVariant,
  sweepWidth,
} from "plautus";
import "./parity";
import type { Page } from "statius/test";
import { test } from "./host";

/**
 * Runs the page-wide layout, focus and touch checks on every fixture page
 * with plautus's `sweepRules`, and holds each page's findings to its baseline in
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
 * In the order they run, layout first, since focus and touch leave the
 * page focused and hovered. `focus` and `touch` check the first `max` Tab
 * stops or hidden controls, 50 by default. A page with more would be cut
 * at a place its layout decides, which can differ between machines, so
 * the limit sits above any fixture's count (200 Tab stops on
 * skeleton-swap.html).
 */
const SWEEP_RULES: SweepRule[] = [
  ...[...WIDTH_CHECKS, "ring" as const].map((rule) => ({ rule })),
  { rule: "focus", options: { max: 500 } },
  { rule: "touch", options: { max: 500 } },
];

/**
 * Each fixture is mounted again for each variant, so a component that
 * measures itself on mount sees the width it is checked at. A variant's
 * name is its axes': `1280`, `672`, `320` and `1280-forced`.
 */
const VARIANTS: SweepVariant[] = [
  // Focus rings and hover-only controls rarely change with width, and
  // tabbing through a page is the sweep's slowest check, so they run at
  // 1280 only.
  { axes: [sweepWidth(1280)], rules: [...WIDTH_CHECKS, "focus", "touch"] },
  { axes: [sweepWidth(672)], rules: WIDTH_CHECKS },
  { axes: [sweepWidth(320)], rules: WIDTH_CHECKS },
  // Forced colors repaint transparent outlines and borders, which can nest
  // edges or add rings. Text and page width do not change. `ring` counts
  // each composite widget (listbox, grid, tablist, menu…) on its own.
  {
    axes: [sweepWidth(1280), sweepForcedColors()],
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
      path: "main > div:nth-of-type(25) > div.bx--edit-in-place.bx--edit-in-place--sm > input.bx--edit-in-place__text-input.bx--text-input",
      reason: MACOS_FOCUS,
    },
    {
      rule: "focus",
      kind: "focus covered",
      path: "div#app > main > button:nth-of-type(12)",
      reason: MACOS_FOCUS,
    },
    {
      rule: "focus",
      kind: "no focus change",
      path: "div.bx--slider-container.bx--slider-container--two-handles > div.bx--slider:nth-of-type(2) > div.bx--slider__thumb-wrapper.bx--slider__thumb-wrapper--lower:nth-of-type(1) > div.bx--slider__thumb.bx--slider__thumb--lower",
      reason: MACOS_FOCUS,
    },
    {
      rule: "focus",
      kind: "no focus change",
      path: "div.bx--slider-container.bx--slider-container--two-handles > div.bx--slider:nth-of-type(2) > div.bx--slider__thumb-wrapper.bx--slider__thumb-wrapper--upper:nth-of-type(2) > div.bx--slider__thumb.bx--slider__thumb--upper",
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
      path: 'div[data-testid="states"] > div:nth-of-type(2) > div.bx--edit-in-place.bx--edit-in-place--sm > input.bx--edit-in-place__text-input.bx--text-input',
      reason: MACOS_FOCUS,
    },
    {
      rule: "focus",
      kind: "faint focus",
      path: 'div[data-testid="states"] > div:nth-of-type(3) > div.bx--edit-in-place.bx--edit-in-place--sm > input.bx--edit-in-place__text-input.bx--text-input',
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

/** The pages bivium lists for this change, or none to run every page. */
const list = process.env.BIVIUM_CASES;
const cases = list && new Set(readFileSync(list, "utf8").split("\n"));

const fixtures = readdirSync(join(E2E, "fixtures"))
  .filter((file) => file.endsWith(".html") && !(file in SKIP_PAGES))
  .filter((file) => !cases || cases.has(`e2e/fixtures/${file}`))
  .sort();

/**
 * Opens a fixture page. bivium reads only literal URLs, and
 * `@depends-on-each` in each layout-sweep-N.test.ts already names every page this
 * opens.
 */
function open(page: Page, fixture: string) {
  const navigate = page.goto.bind(page);
  return navigate(`/${fixture}`);
}

/** Pages a sweep file runs: every `parts`-th page from `part`, 1-based. */
function pagesOf(part: number, parts: number) {
  return fixtures.filter((_, i) => i % parts === part - 1);
}

/** Registers the sweep for part `part` of `parts`. */
export function layoutSweep(part: number, parts: number) {
  test.describe("layout sweep", () => {
    test.beforeAll(({ browserName }) => {
      test.skip(browserName !== "chromium", "the baseline is Chromium's");
    });

    for (const fixture of pagesOf(part, parts)) {
      test(fixture, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: HEIGHT });
        await sweepRules(page, {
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
