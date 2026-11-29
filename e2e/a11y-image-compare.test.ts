import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/host";

const divider = (page: Page, testId: string) =>
  page.getByTestId(testId).getByRole("slider");

test.beforeEach(async ({ page }) => {
  await page.goto("/image-compare.html");
  await expect(divider(page, "slider")).toBeVisible();
});

test.describe("ImageCompare a11y", () => {
  test("has no detectable accessibility violations in any mode, theme or direction", async ({
    page,
  }) => {
    const scan = async () =>
      (await new AxeBuilder({ page }).include("#app").analyze()).violations;
    expect.soft(await scan(), "white").toEqual([]);

    await page.evaluate(() =>
      document.documentElement.setAttribute("dir", "rtl"),
    );
    expect.soft(await scan(), "white, rtl").toEqual([]);
    await page.evaluate(() =>
      document.documentElement.setAttribute("theme", "g100"),
    );
    expect.soft(await scan(), "gray 100, rtl").toEqual([]);
    await page.evaluate(() => {
      document.documentElement.removeAttribute("theme");
      document.documentElement.removeAttribute("dir");
    });

    await divider(page, "slider").focus();
    await page.keyboard.press("End");
    await page.getByRole("tab", { name: "Current" }).click();
    // Axe reads colors, so let the fade finish.
    await expect(
      page.getByTestId("toggle").locator(".bx--image-compare__layer--before"),
    ).toBeHidden();
    expect.soft(await scan(), "after moving the divider").toEqual([]);
  });
});
