import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz change between columns and ranks", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-change-ranks.html");
    await expect(page.getByTestId("slope")).toBeVisible();
  });

  testAxeInThemes();

  for (const [width, dir] of [
    [1360, "ltr"],
    [390, "ltr"],
    [390, "rtl"],
  ] as const) {
    test(`names stay in the drawing and off each other at ${width}px in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1200 });
      await setDirection(page, dir);
      const faults = () =>
        page.evaluate(() =>
          [...document.querySelectorAll(".bx--viz-traces")].flatMap(
            (drawing) => {
              const room = (
                drawing.closest("svg") as SVGSVGElement
              ).getBoundingClientRect();
              const boxes = [
                ...drawing.querySelectorAll(
                  ".bx--viz-trace__name, .bx--viz-traces__period",
                ),
              ].map((name) => ({
                text: name.textContent?.trim(),
                box: name.getBoundingClientRect(),
              }));
              return boxes.flatMap(({ text, box }, i) => {
                const isOut =
                  box.left < room.left - 1 || box.right > room.right + 1;
                const isCovered = boxes.some(
                  (other, j) =>
                    j > i &&
                    box.left < other.box.right &&
                    other.box.left < box.right &&
                    box.top < other.box.bottom - 4 &&
                    other.box.top < box.bottom - 4,
                );
                return isOut || isCovered ? [text] : [];
              });
            },
          ),
        );
      await expect.poll(faults).toEqual([]);
    });
  }

  test("a focused chart has an outline, and its line stands out", async ({
    page,
  }) => {
    const chart = page.getByTestId("bump");
    await page.getByRole("slider", { name: "Sites by output" }).focus();
    await page.keyboard.press("ArrowDown");
    const found = await chart.evaluate((node) => ({
      outline: getComputedStyle(
        node.querySelector("svg.bx--viz-chart__svg") as Element,
      ).outlineStyle,
      active: node.querySelectorAll(".bx--viz-trace--active").length,
    }));
    expect(found).toEqual({ outline: "solid", active: 1 });
  });

  test("the line between the sides shows in high contrast", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const colors = await page.getByTestId("survey").evaluate((node) => ({
      line: getComputedStyle(
        node.querySelector(".bx--viz-diverging__track") as Element,
        "::after",
      ).backgroundColor,
      page: getComputedStyle(document.body).backgroundColor,
    }));
    expect(colors.line).not.toBe(colors.page);
    await page.emulateMedia({ forcedColors: "none" });
  });
});
