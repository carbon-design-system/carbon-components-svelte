import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";

const TRACKS = [
  "target__track",
  "bullet__track",
  "share__track",
  "stacked-bar__track",
  "segments__segment",
  "range__box",
  "variance__half",
  "micro-funnel__track",
  "radial__track",
].map((name) => `.bx--viz-${name}`);

test.describe("viz in a table row", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-table-row.html");
    await expect(page.getByTestId("selected")).toBeVisible();
  });

  testAxeInThemes();

  for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
    test(`tracks show in every row in ${theme}`, async ({ page }) => {
      await setTheme(page, theme);
      const lost = await page.evaluate(async (tracks) => {
        // The row fades to the color of the theme.
        const fades = document.getAnimations().map((fade) => fade.finished);
        await Promise.allSettled(fades);
        const missing: string[] = [];
        for (const cell of document.querySelectorAll("[data-testid]")) {
          const td = cell.closest("td");
          if (!td) continue;
          const row = getComputedStyle(td).backgroundColor;
          for (const name of tracks) {
            const track = cell.querySelector(name);
            const style = track && getComputedStyle(track);
            const color = track?.matches("path")
              ? style?.fill
              : style?.backgroundColor;
            if (!color || color === row)
              missing.push(`${cell.getAttribute("data-testid")} ${name}`);
          }
        }
        return missing;
      }, TRACKS);
      expect(lost).toEqual([]);
    });
  }
});
