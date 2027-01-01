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

test("a menu in the batch actions has the colors of the buttons", async ({
  page,
}) => {
  await page.goto("/toolbar-sizes.html");
  const bar = page.getByTestId("toolbar-sm").locator(".bx--action-list");
  const menu = bar.locator(".bx--overflow-menu");
  const button = bar.getByRole("button", { name: "Delete" });
  const color = await button.evaluate((node) => getComputedStyle(node).color);
  const fill = () =>
    menu.locator("svg").evaluate((node) => getComputedStyle(node).fill);
  expect(await fill()).toBe(color);

  const surface = async (node: Element) => {
    await Promise.all(node.getAnimations().map((fade) => fade.finished));
    return getComputedStyle(node).backgroundColor;
  };
  await button.hover();
  const hovered = await button.evaluate(surface);
  await menu.hover();
  expect(await menu.evaluate(surface)).toBe(hovered);

  const outline = (node: Element) => getComputedStyle(node).outlineColor;
  await button.focus();
  const ring = await button.evaluate(outline);
  await menu.focus();
  expect(await menu.evaluate(outline)).toBe(ring);

  // The options open on a light surface, and so is the trigger.
  await menu.click();
  await page.mouse.move(0, 0);
  expect(await fill()).not.toBe(color);
});
