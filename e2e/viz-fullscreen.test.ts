import { expect, test } from "./helpers/host";

test("a fullscreen chart fits the screen", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "fullscreen is checked on Chromium");
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto("/viz-change.html");
  const chart = page.getByRole("figure", { name: "Operating cost, € million" });
  await chart.getByRole("button", { name: "Show fullscreen" }).click();
  await expect
    .poll(() =>
      chart.evaluate((figure) => ({
        fullscreen: document.fullscreenElement === figure,
        tall:
          (figure.querySelector(".bx--viz-chart__plot") as HTMLElement)
            .offsetHeight > 600,
        scrolls: figure.scrollHeight > figure.clientHeight,
      })),
    )
    .toEqual({ fullscreen: true, tall: true, scrolls: false });
});
