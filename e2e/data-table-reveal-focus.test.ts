import type { Locator } from "@playwright/test";
import { expect, test } from "./helpers/host";

// Chrome doesn't scroll to a focused control that already shows 32px, so the
// table scrolls sideways itself to show the whole cell.

const REGION = ".bx--data-table-content, .bx--data-table_inner-container";

/** Px of the cell around `control` that the scroll region cuts off. */
function hiddenPx(control: Locator) {
  return control.evaluate((el, selector) => {
    const cell = el.closest("th, td");
    const region = el.closest(selector);
    if (!cell || !region) throw new Error("not in a scrolling table");
    const rect = cell.getBoundingClientRect();
    const left = region.getBoundingClientRect().left + region.clientLeft;
    return Math.round(
      Math.max(0, rect.right - (left + region.clientWidth), left - rect.left),
    );
  }, REGION);
}

for (const dir of ["ltr", "rtl"] as const) {
  for (const table of ["plain", "sticky"] as const) {
    test(`shows the whole cell that takes focus: ${table}, ${dir}`, async ({
      page,
    }) => {
      await page.goto("/data-table-reveal-focus.html");
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      const root = page.getByTestId(table);
      const sort = (name: string) => root.getByRole("button", { name });

      await sort("Region").focus();
      await page.keyboard.press("Tab");
      await expect(sort("Q3 actual")).toBeFocused();
      expect(await hiddenPx(sort("Q3 actual"))).toBe(0);

      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(sort("Region")).toBeFocused();
      expect(await hiddenPx(sort("Region"))).toBe(0);

      const field = root.getByRole("textbox", { name: "Actual 0" });
      await root.locator(REGION).evaluate((el) => {
        el.scrollLeft = 0;
      });
      await field.focus();
      expect(await hiddenPx(field)).toBe(0);
    });
  }
}

test("does not scroll a control out from under a press", async ({ page }) => {
  await page.goto("/data-table-reveal-focus.html");
  const root = page.getByTestId("plain");
  const field = root.getByRole("textbox", { name: "Actual 0" });
  const region = root.locator(REGION);
  const box = await field.boundingBox();
  if (!box) throw new Error("no field");
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await expect(field).toBeFocused();
  expect(await region.evaluate((el) => el.scrollLeft)).toBe(0);
  await page.mouse.up();
});
