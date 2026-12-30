import { expect, test } from "./helpers/host";
import {
  expectHoverHoldsMenu,
  expectLastOptionShown,
  expectMenuReadsContinuously,
  isFullyInView,
  menuSettled,
  readMenuMetrics,
  readOptionBoxes,
  scrollToEnd,
  stepDown,
} from "./measured-menu";

const ITEM_COUNT = 300;

for (const optimizeFastScroll of [false, true]) {
  test.describe(`Dropdown measured item heights${optimizeFastScroll ? ", optimizeFastScroll" : ""}`, () => {
    test.beforeEach(async ({ page }) => {
      // Literal URLs, so CI can tell which fixture this suite loads.
      if (optimizeFastScroll) {
        await page.goto("/dropdown-measured.html?optimizeFastScroll");
      } else {
        await page.goto("/dropdown-measured.html");
      }
      await page.getByRole("combobox", { name: "Items" }).click();
      await expect(page.getByRole("listbox")).toBeVisible();
    });

    test("options render at unequal heights", async ({ page }) => {
      const boxes = await readOptionBoxes(page);
      const heights = new Set(boxes?.options.map((option) => option.height));

      // Without this the rest of the file would pass against a uniform list.
      expect(heights.size).toBeGreaterThan(1);
    });

    test("the scrollbar spans the real length of the list", async ({
      page,
    }) => {
      const metrics = await readMenuMetrics(page);

      expect(metrics.clientHeight).toBe(300);
      // 300 wrapped options, most of them several lines tall: far taller than
      // any single assumed row height would have produced. The list starts at
      // that estimate and grows as rows are measured, so poll for it.
      await expect
        .poll(async () => (await readMenuMetrics(page)).scrollHeight)
        .toBeGreaterThan(ITEM_COUNT * 40);
    });

    test("scrolling to the end reveals the last option in full", async ({
      page,
    }) => {
      await scrollToEnd(page);

      await expectLastOptionShown(page, `Item ${ITEM_COUNT}`);
    });

    test("the option list reads continuously, with no gaps or overlaps", async ({
      page,
    }) => {
      await scrollToEnd(page);

      await expectMenuReadsContinuously(page);
    });

    test("hovering the option the bottom edge cuts off leaves the menu alone", async ({
      page,
    }) => {
      await expectHoverHoldsMenu(page);
    });

    test("stays correctly laid out when option heights change with the menu open", async ({
      page,
    }) => {
      await scrollToEnd(page);
      // What changing browser zoom does to this list: every option grows, and no
      // render pass says so. Zoom itself is browser chrome that no script can
      // reach, and the root font size drives the same rem-sized text through the
      // same shared observer. Doubling it more than doubles every option.
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      // Let the resize observation land and any scroll correction settle.
      await menuSettled(page);

      // Every rendered option still abuts its neighbours, and between them they
      // still fill the menu: no blank band, no options laid over one another, at
      // heights nothing was measured at.
      await expectMenuReadsContinuously(page);
    });

    // Stepping and jumping are scrolled by different things, and only one of
    // them is this component's own arithmetic. A step lands on an option that is
    // already rendered, so `ListBoxMenu`'s highlight cursor scrolls it exactly,
    // from its real box. A jump lands on one that is not rendered yet, which the
    // cursor has no node for, so the measured path has to carry it. Both cases
    // need a test or the division of labour drifts unnoticed.
    test("arrowing one option at a time keeps each highlight in view", async ({
      page,
    }) => {
      const field = page.getByRole("combobox", { name: "Items" });
      const highlighted = page.locator(".bx--list-box__menu-item--highlighted");
      await menuSettled(page);

      // Far enough to walk past the bottom edge several times over, through
      // options of all three heights.
      const outOfView: number[] = [];
      for (let step = 0; step < 12; step++) {
        const inView = await stepDown(page, field, highlighted);
        if (inView !== true) outOfView.push(step);
      }

      expect(outOfView).toEqual([]);
    });

    test("arrowing to the end of the list keeps the option in view", async ({
      page,
    }) => {
      await page.getByRole("combobox", { name: "Items" }).press("End");

      const highlighted = page.locator(".bx--list-box__menu-item--highlighted");
      await expect(highlighted).toHaveCount(1);
      await expect(highlighted).toContainText(`Item ${ITEM_COUNT}`);

      // The settled position is what is being judged. A jump to the end places
      // the option from the heights known at the time and again once the options
      // it landed among have been measured, so the first frame is not yet the
      // answer, and the option is a different element on either side of it.
      await expect(async () => {
        expect(await isFullyInView(highlighted)).toBe(true);
      }).toPass({ timeout: 2000 });
    });

    test("places the selected option in view on reopen", async ({ page }) => {
      const field = page.getByRole("combobox", { name: "Items" });
      await scrollToEnd(page);
      await page.getByRole("option", { name: /Item 300/ }).click();
      await expect(page.getByRole("listbox")).toBeHidden();

      await field.click();
      await expect(page.getByRole("listbox")).toBeVisible();
      // Reopening re-measures from nothing, so give the placement a chance to
      // settle on the measured position rather than the estimated one.
      await menuSettled(page);

      const selected = page.locator('[role="option"][aria-selected="true"]');
      await expect(selected).toHaveCount(1);

      expect(await isFullyInView(selected)).toBe(true);
    });
  });
}

test("options stay put on the way up from the end", async ({ page }) => {
  await page.goto("/dropdown-measured.html?long");
  await page.getByRole("combobox", { name: "Items" }).click();
  await scrollToEnd(page);

  for (let step = 0; step < 10; step++) {
    const before = await readOptionBoxes(page);
    const anchor = before?.options.find(
      (option) => option.top >= before.menu.top,
    );
    if (!anchor) throw new Error("no option in view");
    await page.getByRole("listbox").evaluate((menu) => {
      menu.scrollTop -= 30;
    });
    await menuSettled(page);
    const after = await readOptionBoxes(page);
    const moved = after?.options.find((option) => option.text === anchor.text);
    const message = `step ${step}, ${anchor.text}`;
    expect(moved, message).toBeDefined();
    expect(
      Math.abs((moved?.top ?? 0) - anchor.top - 30),
      message,
    ).toBeLessThanOrEqual(1);
  }
});
