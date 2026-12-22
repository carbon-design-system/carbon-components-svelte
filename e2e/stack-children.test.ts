import { expect, test } from "./helpers/host";

test.beforeEach(async ({ page }) => {
  await page.goto("/stack-children.html");
});

test("a Grid fills a vertical Stack", async ({ page }) => {
  expect((await page.getByTestId("grid").boundingBox())?.width).toBe(600);
});

test("a Tag fits its text in a vertical Stack", async ({ page }) => {
  const box = await page.getByTestId("tag").boundingBox();
  expect(box?.width).toBeLessThan(80);
});
