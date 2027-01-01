import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/** How far the icon and the text are from the start of each search. */
const searchStarts = (page: Page) =>
  page.locator(".bx--toolbar-content .bx--search").evaluateAll((searches) =>
    searches.map((search) => {
      const input = search.querySelector("input");
      const icon = search.querySelector(".bx--search-magnifier-icon");
      if (!(input && icon)) return [];
      const field = input.getBoundingClientRect();
      const box = icon.getBoundingClientRect();
      const isRtl = getComputedStyle(search).direction === "rtl";
      return [
        Math.round(isRtl ? field.right - box.right : box.left - field.left),
        getComputedStyle(input).paddingInlineStart,
      ];
    }),
  );

test("the search of a toolbar mirrors its icon and text", async ({ page }) => {
  await page.goto("/toolbar-sizes.html");
  const ltr = await searchStarts(page);
  expect(ltr).toHaveLength(4);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await expect.poll(() => searchStarts(page)).toEqual(ltr);
});
