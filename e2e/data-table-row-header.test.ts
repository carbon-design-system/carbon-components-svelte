import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

for (const query of ["", "select&expand&sort"]) {
  test(`row headers have no detectable accessibility violations (${query || "basic"})`, async ({
    page,
  }) => {
    await page.goto(`/data-table-row-header.html?${query}`);
    await expect(page.getByText("Q-2287")).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
}

for (const query of [
  "sort",
  "size=compact",
  "size=short&sort",
  "size=medium",
  "size=tall&sort",
  "highlight",
  "highlight&zebra",
  "zebra",
  "select",
  "select&zebra&highlight",
  "expand&sort",
  "expand&zebra",
  "select&expand&sort&rtl",
]) {
  test(`a row header looks like the other cells (${query})`, async ({
    page,
  }) => {
    const read = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("tbody tr:not([data-child-row])")].map(
          (row) =>
            [...row.children].map((cell) => {
              const style = getComputedStyle(cell);
              const box = cell.getBoundingClientRect();
              return [
                box.x,
                box.y,
                box.width,
                box.height,
                style.padding,
                style.borderTop,
                style.borderBottom,
                style.boxShadow,
                style.background,
                style.color,
                style.font,
                style.letterSpacing,
                style.textAlign,
                style.verticalAlign,
              ].join(" | ");
            }),
        ),
      );
    await page.goto(`/data-table-row-header.html?off&${query}`);
    await expect(page.getByText("Q-2287")).toBeVisible();
    const cells = await read();
    await page.goto(`/data-table-row-header.html?${query}`);
    await expect(page.getByText("Q-2287")).toBeVisible();
    expect(
      await page.evaluate(() => document.querySelectorAll("tbody th").length),
    ).toBe(4);
    expect(await read()).toEqual(cells);
  });
}
