import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz notes", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-notes.html");
    await expect(
      page.getByRole("slider", { name: "Parts per hour" }),
    ).toBeAttached();
  });

  testAxeInThemes();

  test("labels stay inside the chart and off each other", async ({ page }) => {
    const faults = await page
      .locator(".bx--viz-annotations")
      .evaluateAll((groups) =>
        groups.flatMap((group) => {
          const svg = group.closest("svg") as SVGSVGElement;
          const chart = svg.getBoundingClientRect();
          const labels = [...group.querySelectorAll("text")].map((text) => ({
            name: text.textContent?.trim(),
            box: text.getBoundingClientRect(),
          }));
          return labels.flatMap(({ name, box }, i) => [
            ...(box.left < chart.left || box.right > chart.right
              ? [`${name} runs out of the chart`]
              : []),
            ...labels
              .slice(i + 1)
              .filter(
                (other) =>
                  box.left < other.box.right &&
                  other.box.left < box.right &&
                  box.top < other.box.bottom &&
                  other.box.top < box.bottom,
              )
              .map((other) => `${name} covers ${other.name}`),
          ]);
        }),
      );
    expect(faults).toEqual([]);
  });

  test("notes and odd values take the text color in forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const { drawn, text } = await page.evaluate(() => {
      const color = (part: string, name: "stroke" | "fill") =>
        [...document.querySelectorAll(`.bx--viz-${part}`)].map(
          (element) => getComputedStyle(element)[name],
        );
      return {
        drawn: [
          ...color("annotations__point", "stroke"),
          ...color("annotations__label", "fill"),
          ...color("anomalies__marker", "fill"),
        ],
        text: color("axis__label", "fill")[0],
      };
    });
    expect(drawn.length).toBeGreaterThan(10);
    expect([...new Set(drawn)]).toEqual([text]);
  });
});
