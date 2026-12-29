import type { Page } from "statius/test";
import { cssColor } from "./helpers/colors";
import { expect, test } from "./helpers/host";

// A color of each text and shape in a cell, with the fill it's drawn on. What
// has a fill of its own, such as `Tag`, keeps its pair and is left out.
const unreadable = (page: Page, fill: string, text: string) =>
  page.evaluate(
    ([fill, text]) => {
      const wrong: string[] = [];
      for (const cell of document.querySelectorAll("td [data-testid]")) {
        for (const el of cell.querySelectorAll("*")) {
          const svg = el.closest("svg");
          const hasText = [...el.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent?.trim(),
          );
          if (el === svg || (!svg && !hasText) || !el.checkVisibility()) {
            continue;
          }
          let surface: Element | null = svg ?? el;
          while (
            surface &&
            getComputedStyle(surface).backgroundColor === "rgba(0, 0, 0, 0)"
          ) {
            surface = surface.parentElement;
          }
          if (surface && getComputedStyle(surface).backgroundColor !== fill) {
            continue;
          }
          const { color, fill: shape, stroke } = getComputedStyle(el);
          const drawn = svg
            ? [shape, stroke].filter(
                (paint) => paint !== "none" && paint !== "rgba(0, 0, 0, 0)",
              )
            : [color];
          // A glyph cut out of an icon has the color of the fill.
          if (drawn.some((paint) => paint !== text && !(svg && paint === fill)))
            wrong.push(
              `${cell.getAttribute("data-testid")} ${el.tagName} ${drawn}`,
            );
        }
      }
      return wrong;
    },
    [fill, text] as const,
  );

test("components in a selected row take its text color in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/data-table-selected-cells.html");
  await page.getByTestId("Toggle").waitFor();
  const fill = await cssColor(page, "Highlight");
  const text = await cssColor(page, "HighlightText");
  expect(await unreadable(page, fill, text)).toEqual([]);
});

test("a menu open in a selected row has a surface of its own in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/data-table-selected-cells.html");
  await page.getByRole("button", { name: "Actions in place" }).click();
  const option = page.getByRole("menuitem", { name: "Copy" });
  await expect(option).toBeVisible();
  expect(await option.evaluate((el) => getComputedStyle(el).color)).toBe(
    await cssColor(page, "CanvasText"),
  );
  expect(
    await page
      .locator(".bx--overflow-menu-options")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe(await cssColor(page, "Canvas"));
});
