import { expect, test } from "./helpers/host";

test.describe("Strips of small marks", () => {
  test("take a press beside a mark, and 24px high", async ({ page }) => {
    await page.goto("/viz-press-strip.html");
    const picked = page.getByTestId("picked");

    for (const [strip, mark, name] of [
      ["uptime", 11, "Nov 12"],
      ["winloss", 3, "Truck 4"],
      ["stacked", 1, "Documents"],
    ] as const) {
      const button = page.getByTestId(strip).getByRole("button").nth(mark);
      await expect(button).toBeVisible();
      // 11px over the middle of the strip, where a low mark doesn't reach.
      const point = await button.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const track = node.parentElement?.getBoundingClientRect() as DOMRect;
        return {
          x: box.left + box.width / 2,
          y: track.top + track.height / 2 - 11,
        };
      });
      await page.mouse.click(point.x, point.y);
      await expect(picked).toHaveText(name);
    }

    const heights = await page
      .getByTestId("spans")
      .locator("tbody tr")
      .evaluateAll((rows) =>
        rows.map((row) => row.getBoundingClientRect().height),
      );
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(24);
  });
});
