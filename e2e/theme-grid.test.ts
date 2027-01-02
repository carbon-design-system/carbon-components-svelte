import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";

const THEMES = ["White", "Gray 10", "Gray 80", "Gray 90", "Gray 100"];

test("ThemeGrid: a surface is in line across the themes, which wrap on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/theme-grid.html");

  // The error text wraps in one theme only.
  for (const surface of ["background", "layer-01", "field-01"]) {
    const tops = await page
      .getByRole("group", { name: surface })
      .evaluateAll((cells) =>
        cells.map((cell) => Math.round(cell.getBoundingClientRect().top)),
      );
    expect(tops).toHaveLength(THEMES.length);
    expect(new Set(tops).size).toBe(1);
  }
  const axe = await new AxeBuilder({ page }).include("#app").analyze();
  expect(axe.violations).toEqual([]);

  await page.setViewportSize({ width: 320, height: 900 });
  const lefts = await page
    .locator(".bx--theme-grid__theme")
    .evaluateAll((themes) =>
      themes.map((theme) => theme.getBoundingClientRect().left),
    );
  expect(new Set(lefts).size).toBe(1);
});

test("ThemeGrid: a name keeps its distance from a first surface that isn't the page", async ({
  page,
}) => {
  await page.goto("/theme-grid.html?first=layer");
  const name = page.getByText("White", { exact: true });
  await expect(name).toHaveCSS("padding-bottom", "16px");
  await page.goto("/theme-grid.html");
  await expect(name).toHaveCSS("padding-bottom", "0px");
});

test("ThemeGrid: a field stands out from every surface in every theme", async ({
  page,
}) => {
  await page.goto("/theme-grid.html");
  for (const name of THEMES) {
    const theme = page.getByRole("group", { name, exact: true });
    for (const surface of ["layer-01", "field-01"]) {
      const cell = theme.getByRole("group", { name: surface });
      const background = await cell.evaluate(
        (el) => getComputedStyle(el).backgroundColor,
      );
      await expect(cell.getByLabel("Cluster")).not.toHaveCSS(
        "background-color",
        background,
      );
    }
  }
});

test("ThemeGrid: a menu and a tooltip in a portal keep the theme of their cell", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/theme-grid.html");
  const dark = page.getByRole("group", { name: "Gray 100" });

  await dark.getByRole("combobox", { name: "Region" }).click();
  await expect(page.getByRole("listbox")).toHaveCSS(
    "background-color",
    "rgb(38, 38, 38)",
  );
  await page.keyboard.press("Escape");

  await dark.getByRole("button", { name: "Delete" }).first().hover();
  await expect(page.locator(".bx--tooltip-portal")).toHaveCSS(
    "color",
    "rgb(22, 22, 22)",
  );
});
