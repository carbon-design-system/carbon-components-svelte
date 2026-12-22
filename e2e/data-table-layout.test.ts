import { expect, test } from "./helpers/host";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/data-table-layout.html");
  await expect(page.getByTestId("narrow")).toBeVisible();
});

test("a scrolled table's hidden text doesn't widen the page", async ({
  page,
}) => {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBe(clientWidth);
});
