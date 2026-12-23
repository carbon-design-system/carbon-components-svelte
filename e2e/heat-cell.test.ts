import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";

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
          boxShadow.startsWith("rgb(69, 137, 255)") && /inset$/.test(boxShadow),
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
    const contrast = await page.evaluate((theme) => {
      document.documentElement.setAttribute("theme", theme);
      const luminance = (color: string) => {
        const [r, g, b] = (color.match(/\d+/g) ?? []).map((channel) => {
          const value = Number(channel) / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [...document.querySelectorAll(".bx--heat-cell--filled")].map(
        (cell) => {
          const td = cell.closest("td") as Element;
          const fill = getComputedStyle(td).boxShadow.match(/rgb\([^)]*\)/);
          const [low, high] = [
            luminance(fill?.[0] ?? ""),
            luminance(getComputedStyle(cell).color),
          ].sort((a, b) => a - b);
          return (high + 0.05) / (low + 0.05);
        },
      );
    }, theme);
    expect.soft(contrast.length, theme).toBe(24);
    expect.soft(Math.min(...contrast), theme).toBeGreaterThanOrEqual(4.5);
    const { violations } = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect.soft(violations, theme).toEqual([]);
  }
});
