import { expect, test } from "./helpers/host";
import { animationsFinished } from "./helpers/timers";

test("the arrow keys bring the current result into view", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 300 });
  await page.goto("/motion-header-search.html?count=20");
  await page.locator("#results .bx--header-search-button").first().click();
  await expect(page.getByRole("menu")).toBeVisible();
  const scrollTop = () =>
    page.getByRole("menu").evaluate((menu) => menu.scrollTop);

  await animationsFinished(page);
  expect(await scrollTop()).toBe(0);
  await page.keyboard.press("ArrowUp");
  await expect(
    page.getByRole("menuitem", { name: "Result 20" }),
  ).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("ArrowDown");
  await expect.poll(scrollTop).toBe(0);
});
