import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const BARS = [
  ".bx--viz-stacked-bar__segment",
  ".bx--viz-rank-bars__bar",
  ".bx--viz-funnel-bars__bar",
  ".bx--viz-spans__bar",
  ".bx--viz-comparison-bar__bar",
  ".bx--viz-share__fill",
  ".bx--viz-target__measure",
];

const look = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        color: style.color,
        background: style.backgroundColor,
        image: style.backgroundImage,
        line: style.borderTopWidth,
        radius: style.borderTopLeftRadius,
        shadow: style.boxShadow,
      };
    });

test.describe("--ccs-chart-bar-* tokens", () => {
  test("draw every bar in its own color", async ({ page }) => {
    await page.goto("/chart-bar-tokens.html");
    for (const bar of BARS) {
      const style = await look(page, bar);
      expect(style, bar).toMatchObject({ line: "1px", radius: "4px" });
      expect(style.image, bar).toContain("linear-gradient(rgba(255");
      expect(style.shadow, bar).not.toBe("none");
      // `currentcolor` in a token is the color of the bar.
      expect(style.color, bar).toBe(style.background);
    }
  });

  test("round the bars of a chart and set its title", async ({ page }) => {
    await page.goto("/chart-bar-tokens.html");
    const clip = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((bar) => getComputedStyle(bar).clipPath);
    expect(await clip(".bx--viz-bars__bar--top")).toBe(
      "inset(0px 0px -160px round 4px)",
    );
    await expect(page.getByText("Waiting", { exact: true })).toHaveCSS(
      "font-family",
      "Georgia, serif",
    );
  });

  test("clip no bar without a radius", async ({ page }) => {
    await page.goto("/chart-bar-tokens.html?plain");
    await expect(page.locator(".bx--viz-bars__bar").first()).toHaveCSS(
      "clip-path",
      "none",
    );
  });

  test("draw nothing for 0", async ({ page }) => {
    await page.goto("/chart-bar-tokens.html");
    const bars = page.locator(".bx--viz-target__measure");
    await expect(bars.first()).toHaveCSS("opacity", "1");
    await expect(bars.last()).toHaveCSS("opacity", "0");
  });

  test("draw charts in the text color of a selected row", async ({ page }) => {
    await page.goto("/chart-bar-tokens.html");
    const colors = (test: string, parts: string[]) =>
      page.getByTestId(test).evaluate(
        (root, parts) =>
          parts.map((part) => {
            const element = root.querySelector(`.bx--viz-${part}`);
            if (!element) return `no ${part}`;
            const { backgroundColor, fill } = getComputedStyle(element);
            return element.matches("path") ? fill : backgroundColor;
          }),
        parts,
      );
    const marks = [
      ...(await colors("under", ["target__measure", "target__goal"])),
      ...(await colors("charts", [
        "share__fill",
        "stacked-bar__segment",
        "segments__segment--done",
        "range__value",
        "micro-funnel__fill",
        "radial__fill",
      ])),
    ];
    expect(new Set(marks)).toEqual(new Set(["rgb(255, 255, 255)"]));
    const tracks = [
      ...(await colors("under", ["target__track"])),
      ...(await colors("charts", [
        "share__track",
        "stacked-bar__track",
        "segments__segment:last-child",
        "range__box",
        "variance__half",
        "micro-funnel__track",
        "radial__track",
      ])),
    ];
    expect(new Set(tracks)).toEqual(new Set(["color(srgb 1 1 1 / 0.24)"]));
    // A state keeps its color.
    expect(await colors("over", ["target__measure"])).toEqual([
      "rgb(218, 30, 40)",
    ]);
  });

  test("leave the hatch of a failed span", async ({ page }) => {
    await page.goto("/chart-bar-tokens.html");
    const failed = await look(page, ".bx--viz-spans__bar--failed");
    expect(failed.image).toContain("repeating-linear-gradient");
    expect(failed.line).toBe("1px");
  });

  test("draw only the edge in high contrast", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/chart-bar-tokens.html");
    for (const bar of BARS) {
      const { image, line, shadow } = await look(page, bar);
      expect([image, line], bar).toEqual(["none", "1px"]);
      // The critical path keeps its ring, which has no blur.
      expect(shadow, bar).not.toContain("8px");
    }
  });
});
