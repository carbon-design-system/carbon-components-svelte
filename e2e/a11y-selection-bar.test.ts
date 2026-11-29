import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/host";

async function check(page: Page, theme: string, label: string) {
  await page.evaluate(
    (theme) => document.documentElement.setAttribute("theme", theme),
    theme,
  );
  await expect(page.getByTestId("bar")).toBeVisible();
  const results = await new AxeBuilder({ page }).include("#app").analyze();
  expect.soft(results.violations, label).toEqual([]);
}

test.describe("SelectionBar a11y", () => {
  test("has no detectable accessibility violations, plain or pinned, in each theme", async ({
    page,
  }) => {
    await page.goto("/selection-bar.html");
    await check(page, "white", "plain white");
    await check(page, "g100", "plain g100");
    await page.goto("/selection-bar.html?pinned");
    await check(page, "white", "pinned white");
    await check(page, "g100", "pinned g100");
  });
});
