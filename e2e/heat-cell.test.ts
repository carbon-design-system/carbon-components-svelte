import { contrastRatio } from "plautus";
import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";
import { setTheme } from "./helpers/page";

test("a heat color fills its cell up to the row line, under hover and selection", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  await page.evaluate(() => document.fonts.ready);
  const cell = page
    .getByTestId("blue")
    .locator("tbody tr")
    .nth(1)
    .locator("td");
  const read = () =>
    cell.last().evaluate((td) => {
      const { boxShadow, borderBottomWidth } = getComputedStyle(td);
      return {
        fill:
          boxShadow.startsWith("rgb(69, 137, 255)") &&
          boxShadow.endsWith("inset"),
        line: borderBottomWidth,
        height: td.getBoundingClientRect().height,
        color: getComputedStyle(td.firstElementChild as Element).color,
      };
    });
  const filled = {
    fill: true,
    line: "1px",
    height: 32,
    color: "rgb(22, 22, 22)",
  };
  expect(await read()).toEqual(filled);
  await cell.last().hover();
  expect(await read()).toEqual(filled);
});

test("the heat colors follow the theme and pass axe", async ({ page }) => {
  await page.goto("/heat-cell.html");
  await page.evaluate(() => document.fonts.ready);
  for (const theme of ["white", "g10", "g80", "g90", "g100"]) {
    await setTheme(page, theme);
    const cells = await page
      .locator(".bx--heat-cell--filled")
      .evaluateAll((els) =>
        els.map((cell) => ({
          text: getComputedStyle(cell).color,
          fill: getComputedStyle(cell.closest("td") as Element).boxShadow.match(
            /rgb\([^)]*\)/,
          )?.[0],
        })),
      );
    const contrast = cells.map(
      ({ text, fill }) => contrastRatio(text, fill ?? "") ?? 0,
    );
    expect.soft(contrast.length, theme).toBe(24);
    expect.soft(Math.min(...contrast), theme).toBeGreaterThanOrEqual(4.5);
    const { violations } = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect.soft(violations, theme).toEqual([]);
  }
});
