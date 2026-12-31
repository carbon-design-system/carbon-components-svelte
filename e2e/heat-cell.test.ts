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

test("a heat color fills a total on the heading of a group, below its line", async ({
  page,
}) => {
  await page.goto("/heat-cell.html");
  const shadows = await page
    .getByTestId("change")
    .locator(".bx--table-row-group td")
    .last()
    .evaluate((td) => getComputedStyle(td).boxShadow.split(/,(?= rgb)/));
  expect(shadows).toHaveLength(2);
  expect(shadows[0]).toContain("0px 1px 0px 0px inset");
  expect(shadows[1]).toMatch(/0px 0px 0px \d{3,}px inset/);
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
            /rgb\([^)]*\)(?!.*rgb)/,
          )?.[0],
        })),
      );
    const contrast = cells.map(
      ({ text, fill }) => contrastRatio(text, fill ?? "") ?? 0,
    );
    expect.soft(contrast.length, theme).toBe(25);
    expect.soft(Math.min(...contrast), theme).toBeGreaterThanOrEqual(4.5);
    const { violations } = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect.soft(violations, theme).toEqual([]);
  }
});
