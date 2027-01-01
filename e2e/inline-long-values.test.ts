import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

const measure = (fields: Locator) =>
  fields.evaluateAll((boxes) =>
    boxes.map((box) => {
      const text = box.querySelector(
        ".bx--list-box__label, .bx--multi-select__names-text--cut bdi, .bx--multi-select__names-text:not(.bx--multi-select__names-text--cut)",
      );
      return {
        right: box.getBoundingClientRect().right,
        cut: !!text && text.scrollWidth > text.clientWidth,
      };
    }),
  );

test("a long value of an inline field is cut where the page ends", async ({
  page,
}) => {
  await page.goto("/inline-long-values.html");
  const fields = page.getByTestId("stack").locator(".bx--list-box");
  for (const width of [1100, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = await measure(fields);
    expect(sizes).toHaveLength(7);
    for (const [index, { right, cut }] of sizes.entries()) {
      expect.soft(right, `field ${index}`).toBeLessThanOrEqual(width);
      expect.soft(cut, `field ${index} at ${width}px`).toBe(width === 320);
    }
  }
});

test("long text beside an inline field in a table doesn't cut its value", async ({
  page,
}) => {
  await page.setViewportSize({ width: 560, height: 900 });
  await page.goto("/inline-long-values.html");
  const sizes = await measure(page.locator("table .bx--list-box"));
  expect(sizes.map(({ cut }) => cut)).toEqual([false, false, false]);
});
