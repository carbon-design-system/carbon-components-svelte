import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

/** The names and values in view in each stage of a run, by its test id. */
const written = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((node) =>
    [...node.querySelectorAll(".bx--viz-stage-compare__bar")].map((bar) =>
      [...bar.querySelectorAll(".bx--viz-stage-compare__segment")].map(
        (segment) => {
          const box = segment.getBoundingClientRect();
          return [
            ...segment.querySelectorAll(
              "b, bdi, .bx--viz-stage-compare__short > span",
            ),
          ]
            .filter((text) => {
              const { top, bottom, left, right } = text.getBoundingClientRect();
              const isInRow = top >= box.top - 1 && bottom <= box.bottom + 1;
              if (isInRow && (left < box.left - 1 || right > box.right + 1))
                throw new Error(`${text.textContent} is cut`);
              return isInRow;
            })
            .map((text) => text.textContent?.trim())
            .join(" ");
        },
      ),
    ),
  );

test.describe("viz stage compare", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto("/viz-stage-compare.html");
    await expect(page.getByTestId("job")).toBeVisible();
  });

  testAxeInThemes();

  test("a name that doesn't fit its stage is left out, never cut", async ({
    page,
  }) => {
    expect(await written(page, "job")).toEqual([
      ["Make 47 min", "", "Send 48 min", "Check 53 min", ""],
      ["Make 38 min", "", "Send 24 min", "Check 55 min", ""],
    ]);
    await page.setViewportSize({ width: 360, height: 900 });
    await expect
      .poll(() => written(page, "job"))
      .toEqual([
        ["Make 47 min", "", "Send 48 min", "Check 53 min", ""],
        ["Make 38 min", "", "", "Check 55 min", ""],
      ]);
    expect((await written(page, "selectable"))[0]).toEqual([
      "Pick",
      "Pack 30 min",
      "",
    ]);
  });

  test("focus shows on a selected stage in high contrast", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const outlines = await page
      .locator("button.bx--viz-stage-compare__segment--selected")
      .first()
      .evaluate((stage: HTMLElement) => {
        const outline = () => {
          const { outlineOffset, outlineStyle, outlineWidth, zIndex } =
            getComputedStyle(stage);
          return `${outlineStyle} ${outlineWidth} ${outlineOffset} ${zIndex}`;
        };
        const selected = outline();
        stage.focus({ focusVisible: true } as FocusOptions);
        const mark = getComputedStyle(stage, "::after").borderTopWidth;
        return { selected, focused: outline(), mark };
      });
    expect(outlines).toEqual({
      selected: "solid 1px -1px 1",
      focused: "solid 2px 2px 2",
      mark: "3px",
    });
  });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`a change stands in its band in ${dir}`, async ({ page }) => {
      await setDirection(page, dir);
      const outside = await page.getByTestId("job").evaluate((node) => {
        const texts = [
          ...node.querySelectorAll(".bx--viz-stage-compare__change bdi"),
        ].filter((text) => {
          const box = text.parentElement?.getBoundingClientRect();
          return box && text.getBoundingClientRect().top < box.bottom;
        });
        return texts.map((text) => {
          const { left, right, top, bottom } = text.getBoundingClientRect();
          const strong = text.parentElement?.className.includes("--strong");
          const bands = [
            [left, top],
            [right, top],
            [left, bottom],
            [right, bottom],
          ].map(([x, y]) =>
            [...node.querySelectorAll("path")].findIndex((band) => {
              const matrix = band.getScreenCTM()?.inverse();
              return band.isPointInFill(
                new DOMPoint(x, y).matrixTransform(matrix),
              );
            }),
          );
          return [text.textContent, strong, new Set(bands).size, bands[0] >= 0];
        });
      });
      expect(outside).toEqual([
        ["−9 min", false, 1, true],
        ["−24 min", true, 1, true],
        ["+2 min", false, 1, true],
      ]);
    });
  }
});
