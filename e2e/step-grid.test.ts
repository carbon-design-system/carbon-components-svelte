import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("StepGrid", () => {
  for (const width of [1000, 400]) {
    test(`lines up heads, squares and boxes at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/step-grid.html");
      await expect(page.locator(".bx--step-grid--dense")).toHaveCount(
        width === 1000 ? 0 : 1,
      );

      const grids = await page.locator(".bx--step-grid").evaluateAll((nodes) =>
        nodes.map((grid) => {
          const edges = (node: Element) => {
            const { left, right } = node.getBoundingClientRect();
            return [left, right];
          };
          const squares = [
            ...(grid.querySelector(".bx--step-grid__squares")?.children ?? []),
          ].map(edges);
          const buttons = [...grid.querySelectorAll("button")]
            .map(edges)
            .sort((a, b) => a[0] - b[0]);
          return {
            squares: squares.sort((a, b) => a[0] - b[0]),
            lines: [...grid.querySelectorAll(".bx--step-grid__line")].map(
              edges,
            ),
            boxes: [...grid.querySelectorAll(".bx--step-grid__box")].map(edges),
            overlap: Math.max(
              ...buttons.slice(1).map(([left], i) => buttons[i][1] - left),
            ),
          };
        }),
      );

      expect(grids.map(({ boxes }) => boxes.length)).toEqual([1, 4, 1, 0]);
      for (const { squares, lines, boxes, overlap } of grids) {
        // Browsers round each square to 1/64px, which adds up.
        const tolerance = 0.1 + squares.length / 128;
        for (const [left, right] of [...lines, ...boxes]) {
          expect(
            Math.min(...squares.map(([start]) => Math.abs(start - left))),
          ).toBeLessThan(tolerance);
          expect(
            Math.min(...squares.map(([, end]) => Math.abs(end - right))),
          ).toBeLessThan(tolerance);
        }
        expect(overlap).toBeLessThanOrEqual(0);
      }
      // 23 done and 4 half done shops, up to the first that hasn't begun.
      expect(grids[0].boxes[0][1]).toBeCloseTo(grids[0].squares[26][1], 0);
    });
  }

  test("has no accessibility violations", async ({ page }) => {
    await page.goto("/step-grid.html");
    await expect(
      page.getByRole("group", { name: "Shops", exact: true }),
    ).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
