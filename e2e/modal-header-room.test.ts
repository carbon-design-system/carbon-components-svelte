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

  // The AI label moves into the close button's 48px square at the inline
  // end, centered in it, and the header keeps room for the label only.
  for (const query of ["decorator", "composed&decorator"]) {
    test(`moves the AI label into the close button's place (${query})`, async ({
      page,
    }) => {
      await page.goto(`/modal-header-room.html?${query}`);
      expect(await headerPadding(page)).toEqual([
        ["ltr", "16px", "48px"],
        ["rtl", "48px", "16px"],
      ]);

      const label = page.locator(".bx--modal--inner__decorator button");
      await expect(label).toBeVisible();
      for (const dir of ["ltr", "rtl"]) {
        await page.evaluate((value) => {
          document.documentElement.dir = value;
        }, dir);
        const center = await label.evaluate((el) => {
          const container = el.closest(".bx--modal-container") as HTMLElement;
          const box = container.getBoundingClientRect();
          const inner = {
            left: box.left + container.clientLeft,
            top: box.top + container.clientTop,
            right: box.left + container.clientLeft + container.clientWidth,
          };
          const { left, right, top, height } = el.getBoundingClientRect();
          const rtl = document.documentElement.dir === "rtl";
          // Rounded: the container's width can be fractional.
          return {
            inlineEnd: Math.round(
              rtl
                ? (left + right) / 2 - inner.left
                : inner.right - (left + right) / 2,
            ),
            blockStart: Math.round(top + height / 2 - inner.top),
          };
        });
        expect(center, dir).toEqual({ inlineEnd: 24, blockStart: 24 });
      }
    });
  }
});
