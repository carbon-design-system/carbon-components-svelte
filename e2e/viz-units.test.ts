import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz units", () => {
  test("have no accessibility violations", async ({ page }) => {
    await page.goto("/viz-units.html");
    await expect(page.getByTestId("fill")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("a full row sets the width of its table column", async ({ page }) => {
    await page.goto("/viz-units.html?view=table");
    const svg = page.getByTestId("address").locator("svg");

    // 64 squares of 4px, 2px apart, in 19 rows.
    await expect(svg).toHaveAttribute("width", "382");
    await expect(svg).toHaveAttribute("height", "112");
  });

  test("fewer squares stand in a row where there is less room", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 500, height: 800 });
    await page.goto("/viz-units.html");
    const chart = page.getByTestId("fill");
    const svg = chart.locator("svg");
    const height = async () => Number(await svg.getAttribute("height"));

    await expect(svg).not.toHaveAttribute("width", "200");
    const wide = await height();
    await chart.evaluate((node) => {
      node.style.inlineSize = "130px";
    });

    // Thirteen squares of 8px, with the wider gap after ten.
    await expect(svg).toHaveAttribute("width", "130");
    expect(await height()).toBeGreaterThan(wide);

    await chart.evaluate((node) => {
      node.style.inlineSize = "";
    });
    await expect.poll(height).toBe(wide);
  });

  test("a chart that was hidden shows at its size at once", async ({
    page,
  }) => {
    await page.goto("/viz-units.html");
    const svg = page.getByTestId("fill").locator("svg");
    await expect(svg).not.toHaveAttribute("width", "200");

    const widths = await page.evaluate(async () => {
      const app = document.querySelector<HTMLElement>("#app");
      const drawn = app?.querySelector("[data-testid='fill'] svg");
      if (!app || !drawn) return [];
      const before = drawn.getAttribute("width");
      app.style.display = "none";
      // The size is delivered in the frame after the change.
      for (const _ of [1, 2, 3]) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      app.style.display = "";
      return [before, drawn.getAttribute("width")];
    });
    expect(widths).toHaveLength(2);
    expect(widths[1]).toBe(widths[0]);
  });
});
