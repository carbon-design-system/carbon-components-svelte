import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz charts", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-charts.html");
    await expect(
      page.getByRole("slider", { name: "Revenue by region. USD, net" }),
    ).toBeAttached();
  });

  testAxeInThemes();

  test("forced colors draw a lone series in the text color and keep the colors of several", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const strokes = (scope: string) =>
      page.evaluate((selector) => {
        const chart = document.querySelector(selector) as Element;
        const text = chart.querySelector(".bx--viz-axis__label") as Element;
        const lines = [...chart.querySelectorAll(".bx--viz-line__path")];
        return {
          text: getComputedStyle(text).fill,
          lines: lines.map((line) => getComputedStyle(line).stroke),
        };
      }, scope);
    const lone = await strokes("[data-testid=headless] figure");
    expect(lone.lines).toEqual([lone.text]);
    const several = await strokes("main > figure");
    expect(new Set([several.text, ...several.lines]).size).toBe(4);
  });

  test("a tooltip past the middle stays in a narrow page", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    const plot = page.locator(".bx--viz-chart__plot").first();
    const box = await plot.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height / 2);
    await expect(page.locator(".bx--viz-chart-tooltip")).toBeVisible();
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(over).toBe(0);
  });

  test("label halos have the color of the surface around the chart", async ({
    page,
  }) => {
    const wrong = await page.evaluate(() => {
      const surfaces = [
        "side-panel",
        "tearsheet__container",
        "modal-container",
        "dialog",
        "popover-contents",
        "card",
        "tile",
      ];
      return surfaces.filter((name) => {
        const surface = document.createElement("div");
        surface.className = `bx--${name}`;
        surface.style.transition = "none";
        surface.innerHTML =
          '<svg><text class="bx--viz-labels__label">9</text></svg>';
        document.body.append(surface);
        const halo = getComputedStyle(
          surface.querySelector("text") as SVGTextElement,
        ).stroke;
        const color = getComputedStyle(surface).backgroundColor;
        surface.remove();
        return halo !== color;
      });
    });
    expect(wrong).toEqual([]);
  });

  test("a chart without a title is as tall as its height, zoomed or not", async ({
    page,
  }) => {
    const figure = page.getByTestId("headless").locator("figure");
    const height = () =>
      figure.evaluate((node) => node.getBoundingClientRect().height);
    expect(await height()).toBe(208);

    await figure.getByRole("slider").focus();
    await page.keyboard.press("+");
    await expect(
      figure.getByRole("button", { name: "Reset zoom" }),
    ).toBeVisible();
    expect(await height()).toBe(208);
  });

  test("the slider outlines the plot and shows the tooltip of its point", async ({
    page,
  }) => {
    const figure = page.locator("figure").first();
    await figure
      .getByRole("slider", { name: "Revenue by region. USD, net" })
      .focus();
    await page.keyboard.press("ArrowRight");
    await expect(figure.locator(".bx--viz-chart-tooltip")).toContainText(
      "Jan 1, 2026",
    );
    const outline = await figure
      .locator(".bx--viz-chart__svg")
      .evaluate((node) => getComputedStyle(node).outlineStyle);
    expect(outline).toBe("solid");
  });

  test("a chart is one tab stop", async ({ page }) => {
    const figure = page.getByTestId("headless").locator("figure");
    await figure.getByRole("slider").focus();
    await page.keyboard.press("Tab");
    expect(
      await figure.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(false);
  });

  test("nothing leaves a narrow container", async ({ page }) => {
    const box = page.getByTestId("narrow");
    const { overflow, outside } = await box.evaluate((node) => {
      const figure = node.querySelector("figure") as HTMLElement;
      const edge = node.getBoundingClientRect();
      return {
        overflow: figure.scrollWidth - figure.clientWidth,
        outside: [...figure.querySelectorAll(".bx--viz-axis__label")]
          .filter((label) => {
            const rect = label.getBoundingClientRect();
            return rect.left < edge.left - 0.5 || rect.right > edge.right + 0.5;
          })
          .map((label) => label.textContent),
      };
    });
    expect(overflow).toBe(0);
    expect(outside).toEqual([]);
  });

  test("right to left, tick labels keep their side and their minus sign", async ({
    page,
  }) => {
    await setDirection(page, "rtl");
    const { gaps, minus } = await page
      .locator("figure")
      .first()
      .evaluate((figure) => {
        const line = figure
          .querySelector(".bx--viz-axis--left .bx--viz-axis__line")
          ?.getBoundingClientRect();
        const labels = [
          ...figure.querySelectorAll<SVGTextElement>(
            ".bx--viz-axis--left .bx--viz-axis__label",
          ),
        ];
        const negative = labels.find((label) =>
          /^[-−]/.test(label.textContent ?? ""),
        );
        return {
          gaps: labels.map(
            (label) => (line?.left ?? 0) - label.getBoundingClientRect().right,
          ),
          minus: negative
            ? negative.getStartPositionOfChar(0).x <
              negative.getStartPositionOfChar(1).x
            : null,
        };
      });
    expect(gaps.length).toBeGreaterThan(2);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4);
    expect(minus).toBe(true);
  });
});
