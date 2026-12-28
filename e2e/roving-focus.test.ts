import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const stop = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test.describe("rovingFocus on a canvas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/roving-focus.html");
    await stop(page, "Before").focus();
    await page.keyboard.press("Tab");
  });

  test("is one tab stop with two steps", async ({ page }) => {
    await expect(stop(page, "eye")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await expect(stop(page, "stripes")).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(stop(page, "After")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(stop(page, "stripes")).toBeFocused();
  });

  test("keeps the focus when its item is removed or moved", async ({
    page,
  }) => {
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("f");
    await expect(stop(page, "stripes")).toBeFocused();

    await page.keyboard.press("Delete");
    await expect(stop(page, "bee")).toBeFocused();
    await page.keyboard.press("Delete");
    await expect(stop(page, "antennae")).toBeFocused();
    await page.keyboard.press("Delete");
    await expect(stop(page, "em")).toBeFocused();
  });
});
