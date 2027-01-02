import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/** The colors of the links in the bubble of one place, in each state. */
async function linkColors(page: Page, place: string) {
  const box = page.getByTestId(place);
  const link = box.getByRole("link", { name: "Show the runs" });
  const visited = box.getByRole("link", { name: "Show the days" });
  const color = (target: typeof link) =>
    target.evaluate((element) => getComputedStyle(element).color);
  await box.getByRole("button").first().click();
  await expect(link).toBeVisible();
  await page.mouse.move(0, 0);
  const atRest = [await color(link), await color(visited)];
  await link.hover();
  const onHover = [await color(link), await color(visited)];
  await page.mouse.move(0, 0);
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  return { atRest, onHover };
}

test.describe("links in a dark bubble", () => {
  for (const kind of ["toggletip", "tooltip", "coachmark"]) {
    test(`keep their colors in a row and a tile: ${kind}`, async ({ page }) => {
      await page.goto(`/bubble-links.html?kind=${kind}`);
      await page.addStyleTag({ content: "* { transition: none !important; }" });
      const onPage = await linkColors(page, "page");
      expect(onPage.atRest[0]).toBe("rgb(120, 169, 255)");
      for (const place of ["row", "selected", "highlighted", "tile"])
        // eslint-disable-next-line no-await-in-loop -- one bubble at a time
        expect.soft(await linkColors(page, place), place).toEqual(onPage);
    });
  }

  for (const kind of ["toggletip", "tooltip", "coachmark"]) {
    test(`keep their forced color in a selected row: ${kind}`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.goto(`/bubble-links.html?kind=${kind}`);
      const onPage = await linkColors(page, "page");
      expect(await linkColors(page, "selected")).toEqual(onPage);
    });
  }
});
