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

test("the checkbox column keeps its width in a narrow table", async ({
  page,
}) => {
  const cell = page.getByTestId("narrow").locator("tbody td").first();
  expect((await cell.boundingBox())?.width).toBe(40);
});
