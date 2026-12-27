import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";

test("ThemeGrid: each theme and surface has its own colors, and they wrap on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/theme-grid.html");
  const groups = page.getByRole("group");
  await expect(groups).toHaveCount(5);

  // Gray 100's own values on a White page.
  const dark = page.getByRole("group", { name: "Gray 100" });
  await expect(dark).toHaveCSS("background-color", "rgb(22, 22, 22)");
  await expect(dark.locator(".bx--theme-grid__surface").nth(1)).toHaveCSS(
    "background-color",
    "rgb(38, 38, 38)",
  );
  const axe = await new AxeBuilder({ page }).include("#app").analyze();
  expect(axe.violations).toEqual([]);

  const left = () =>
    groups.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().left),
    );
  expect(new Set(await left()).size).toBeGreaterThan(1);
  await page.setViewportSize({ width: 390, height: 720 });
  expect(new Set(await left()).size).toBe(1);
});
