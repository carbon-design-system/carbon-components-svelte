import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import {
  expectMenuReadsContinuously,
  filterBy,
  isFullyInView,
  readMenuMetrics,
  readOptionBoxes,
  scrollToEnd,
  stepDown,
  testFilteredMenu,
} from "./measured-menu";

const ITEM_COUNT = 300;
/** Options matching either tag: half the list, still above the threshold. */
const MATCH_COUNT = ITEM_COUNT / 2;

function field(page: Page) {
  return page.getByRole("combobox", { name: "Items" });
}

for (const optimizeFastScroll of [false, true]) {
  test.describe(`ComboBox measured item heights${optimizeFastScroll ? ", optimizeFastScroll" : ""}`, () => {
    test.beforeEach(async ({ page }) => {
      // Literal URLs, so CI can tell which fixture this suite loads.
      if (optimizeFastScroll) {
        await page.goto("/combobox-measured.html?optimizeFastScroll");
      } else {
        await page.goto("/combobox-measured.html");
      }
      await field(page).click();
      await expect(page.getByRole("listbox")).toBeVisible();
    });

    testFilteredMenu({
      field,
      itemCount: ITEM_COUNT,
      matchCount: MATCH_COUNT,
    });

    test("the scrollbar spans the real length of the matching options", async ({
      page,
    }) => {
      const unfiltered = await readMenuMetrics(page);

      await filterBy(page, field(page), "Even", MATCH_COUNT);
      const filtered = await readMenuMetrics(page);

      expect(filtered.clientHeight).toBe(300);
      // Taller than any single assumed row height would have produced, and
      // shorter than the whole list: the scrollbar describes the matches alone.
      expect(filtered.scrollHeight).toBeGreaterThan(MATCH_COUNT * 40);
      expect(filtered.scrollHeight).toBeLessThan(unfiltered.scrollHeight);
    });

    test("clearing the filter restores the offsets of the whole list", async ({
      page,
    }) => {
      await filterBy(page, field(page), "Even", MATCH_COUNT);
      const filtered = await readMenuMetrics(page);
      await scrollToEnd(page);
      await filterBy(page, field(page), "", ITEM_COUNT);

      // Well clear of the half-list the filter had narrowed to. Comparing
      // against the reading taken before the filter would prove less than it
      // looks: both are dominated by the estimate for options nobody has
      // scrolled to yet. Reaching the whole list's true last option below is
      // what actually settles it.
      expect((await readMenuMetrics(page)).scrollHeight).toBeGreaterThan(
        filtered.scrollHeight * 1.5,
      );
      await expectMenuReadsContinuously(page);
      await scrollToEnd(page);
      const boxes = await readOptionBoxes(page);
      expect(boxes?.options.at(-1)?.text).toContain(`Even item ${ITEM_COUNT}`);
    });

    // Stepping and jumping are scrolled by different things, and only one of
    // them is this component's own arithmetic. A step lands on an option that is
    // already rendered, so `ListBoxMenu`'s highlight cursor scrolls it exactly,
    // from its real box. A jump lands on one that is not rendered yet, which the
    // cursor has no node for, so the measured path has to carry it. Under a
    // filter both run against heights measured moments earlier for a set of
    // options that had only just come into being.
    test("arrowing through a filtered list scrolls each option fully into view", async ({
      page,
    }) => {
      await filterBy(page, field(page), "Even", MATCH_COUNT);

      const highlighted = page.locator(".bx--list-box__menu-item--highlighted");

      // Far enough to walk past the bottom edge several times over, one option at
      // a time, through matches of all three heights.
      const outOfView: number[] = [];
      for (let step = 0; step < 14; step++) {
        const inView = await stepDown(page, field(page), highlighted);
        if (inView !== true) outOfView.push(step);
      }
      expect(outOfView).toEqual([]);

      await field(page).press("End");
      await expect(highlighted).toContainText(`Even item ${ITEM_COUNT}`);
      expect(await isFullyInView(highlighted)).toBe(true);
    });

    test("filtering down to a single match shows it whole", async ({
      page,
    }) => {
      await filterBy(page, field(page), `item ${ITEM_COUNT}`, 1);

      const options = page.getByRole("option");
      await expect(options).toHaveCount(1);
      await expect(options).toContainText(`Even item ${ITEM_COUNT}`);
      expect(await isFullyInView(options)).toBe(true);
    });

    test("filtering down to no matches leaves an empty menu that recovers", async ({
      page,
    }) => {
      await field(page).fill("no such option");

      await expect(page.getByRole("option")).toHaveCount(0);
      // Still mounted, though an empty menu has nothing to give it a height.
      await expect(page.getByRole("listbox")).toBeAttached();

      // The menu comes back correct rather than stuck at the empty list's
      // offsets, which is the part an empty set could quietly break.
      await filterBy(page, field(page), "Even", MATCH_COUNT);

      await expectMenuReadsContinuously(page);
      await scrollToEnd(page);
      const boxes = await readOptionBoxes(page);
      expect(boxes?.options.at(-1)?.text).toContain(`Even item ${ITEM_COUNT}`);
    });

    test("selecting a filtered option keeps the field and menu consistent", async ({
      page,
    }) => {
      await filterBy(page, field(page), "Even", MATCH_COUNT);
      await scrollToEnd(page);

      await page
        .getByRole("option", {
          name: new RegExp(`Even item ${ITEM_COUNT}`),
        })
        .click();

      await expect(page.getByRole("listbox")).toBeHidden();
      // The field carries the whole label, filler words and all, so this is
      // anchored on the part that names the option rather than repeating it.
      await expect(field(page)).toHaveValue(
        new RegExp(`^Even item ${ITEM_COUNT}\\b`),
      );
    });
  });
}
