import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/host";

/** The header's inline padding, physical sides, in each direction. */
async function headerPadding(page: Page) {
  const header = page.locator(".bx--modal-header");
  await expect(header).toBeVisible();
  const sides = [];
  for (const dir of ["ltr", "rtl"]) {
    await page.evaluate((value) => {
      document.documentElement.dir = value;
    }, dir);
    sides.push(
      await header.evaluate((el) => {
        const { paddingLeft, paddingRight } = getComputedStyle(el);
        return [document.documentElement.dir, paddingLeft, paddingRight];
      }),
    );
  }
  return sides;
}

test.describe("Modal header with hideCloseButton", () => {
  test("drops the close button's room in Modal", async ({ page }) => {
    await page.goto("/modal-header-room.html");
    expect(await headerPadding(page)).toEqual([
      ["ltr", "16px", "16px"],
      ["rtl", "16px", "16px"],
    ]);
  });

  test("drops the close button's room in ModalHeader", async ({ page }) => {
    await page.goto("/modal-header-room.html?composed");
    expect(await headerPadding(page)).toEqual([
      ["ltr", "16px", "16px"],
      ["rtl", "16px", "16px"],
    ]);
  });

  // The AI label still sits at the inline end and keeps its room.
  test("keeps the decorator's room", async ({ page }) => {
    await page.goto("/modal-header-room.html?decorator");
    expect(await headerPadding(page)).toEqual([
      ["ltr", "16px", "88px"],
      ["rtl", "88px", "16px"],
    ]);
  });
});
