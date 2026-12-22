import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test("ItemLabel has no detectable accessibility violations", async ({
  page,
}) => {
  await page.goto("/item-label.html");
  await expect(page.getByText("ada@example.com")).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });
});

test("an ItemLabel link wraps, or cuts off on one line with truncate", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/item-label.html");
  const [wrapped, truncated] = await page.evaluate(() =>
    [...document.querySelectorAll(".bx--item-label__title .bx--link")].map(
      (link) => ({
        height: link.getBoundingClientRect().height,
        cutOff: link.scrollWidth > link.clientWidth,
      }),
    ),
  );
  expect(wrapped.cutOff).toBe(false);
  expect(wrapped.height).toBeGreaterThan(18);
  expect(truncated).toEqual({ height: 18, cutOff: true });
});

test("start content stays on the first line of a title that wraps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/item-label.html");
  await page.evaluate(() => document.fonts.ready);
  const offsets = await page.getByTestId("title-only").evaluate((root) =>
    [...root.querySelectorAll(".bx--item-label")].map((label) => {
      const range = document.createRange();
      range.selectNodeContents(
        label.querySelector(".bx--item-label__title") as Element,
      );
      const lines = range.getClientRects();
      const start = label
        .querySelector(".bx--item-label__start > *")
        ?.getBoundingClientRect() as DOMRect;
      return {
        lines: lines.length,
        offset: Math.abs(
          (start.top + start.bottom - lines[0].top - lines[0].bottom) / 2,
        ),
      };
    }),
  );
  // An icon beside three lines, then an avatar taller than its one line in a
  // label that the grid stretches.
  expect(offsets.map(({ lines }) => lines)).toEqual([3, 1]);
  for (const { offset } of offsets) expect(offset).toBeLessThanOrEqual(1);
});
