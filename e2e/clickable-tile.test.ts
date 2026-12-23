import { expect, test } from "./helpers/host";

test.describe("ClickableTile", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/clickable-tile.html");
  });

  test("renders clickable tile", async ({ page }) => {
    await expect(page.getByTestId("clickable-tile")).toBeVisible();
    await expect(page.getByText("Clickable tile content")).toBeVisible();
  });

  test("keeps the text clear of the icon", async ({ page }) => {
    await page.evaluate(() => document.fonts.ready);
    const covered = await page
      .locator("[data-testid^=icon-]")
      .evaluateAll((tiles) =>
        tiles
          .filter((tile) => {
            const icon = tile.querySelector("svg")?.getBoundingClientRect();
            const range = document.createRange();
            if (!icon) throw new Error("no icon");
            const text = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
            while (text.nextNode()) {
              range.selectNodeContents(text.currentNode);
              for (const line of range.getClientRects()) {
                if (line.right > icon.left && line.bottom > icon.top)
                  return true;
              }
            }
            return false;
          })
          .map((tile) => tile.getAttribute("data-testid")),
      );
    expect(covered).toEqual([]);
  });

  test("toggles clicked state when clicked", async ({ page }) => {
    await expect(page.getByTestId("clicked-state")).toHaveText("false");

    await page.getByTestId("clickable-tile").click();
    await expect(page.getByTestId("clicked-state")).toHaveText("true");

    await page.getByTestId("clickable-tile").click();
    await expect(page.getByTestId("clicked-state")).toHaveText("false");
  });
});
