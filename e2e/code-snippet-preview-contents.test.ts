import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const CASES = [
  "copy-input",
  "copy-button",
  "single",
  "multi",
  "title",
  "no-copy",
  "inline",
  "pre",
];

/** Each element's box from its case's corner, and the styles a leak changes. */
const layout = (page: Page, side: string, name: string) =>
  page
    .getByTestId(side)
    .locator(`[data-case="${name}"]`)
    .evaluate((root) => {
      const origin = root.getBoundingClientRect();
      return [root, ...root.querySelectorAll("*")].map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        const box = [x - origin.x, y - origin.y, width, height].map(Math.round);
        return [
          el.tagName.toLowerCase(),
          el.getAttribute("class"),
          `box ${box}`,
          s.position,
          s.font,
          s.whiteSpace,
          `margin ${s.margin}`,
          `padding ${s.padding}`,
        ].join(" | ");
      });
    });

test("a snippet's own styles stay out of the example in its preview", async ({
  page,
}) => {
  await page.goto("/code-snippet-preview-contents.html");
  await page.evaluate(() => document.fonts.ready);

  for (const name of CASES) {
    const alone = await layout(page, "alone", name);
    expect(alone.length).toBeGreaterThan(1);
    expect.soft(await layout(page, "preview", name), name).toEqual(alone);
  }
});
