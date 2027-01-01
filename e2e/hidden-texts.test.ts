import { expect, test } from "./helpers/host";

test("the hidden texts of a field don't widen the page around a scroll box", async ({
  page,
}) => {
  await page.goto("/hidden-texts.html");
  const overflow = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });
  expect(overflow).toBe(0);
});
