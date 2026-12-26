import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/** Where the lines, the icon or spinner and the keys are in each button. */
const layout = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll<HTMLElement>(".bx--btn[data-testid]")].map(
        (button) => {
          const box = button.getBoundingClientRect();
          const find = (selector: string) => button.querySelector(selector);
          const label = find(".bx--btn__label") as Element;
          const labels = find(".bx--btn__labels") as Element;
          const secondary = find(".bx--btn__secondary-label") as Element;
          const icon = find(".bx--btn__icon, .bx--btn__loading");
          const spinner = find(".bx--btn__loading")?.getBoundingClientRect();
          const key = find(".bx--kbd__key");
          // IBM Plex Sans has a descent of 0.275em.
          const baseline = (element: Element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const rects = [...range.getClientRects()];
            const size = Number.parseFloat(getComputedStyle(element).fontSize);
            return Math.max(...rects.map((r) => r.bottom)) - 0.275 * size;
          };
          const middle = (element: Element) => {
            const { top, bottom } = element.getBoundingClientRect();
            return (top + bottom) / 2;
          };
          const lines = labels.getBoundingClientRect();
          return [
            button.dataset.testid as string,
            {
              width: box.width,
              height: box.height,
              above: lines.top - box.top,
              below: box.bottom - lines.bottom,
              // From each side of the button to the nearest of its parts.
              inset: [
                ...button.querySelectorAll(
                  ".bx--btn__labels, .bx--btn__icon, .bx--kbd",
                ),
              ]
                .map((part) => part.getBoundingClientRect())
                .reduce(
                  ([left, right], part) => [
                    Math.min(left, part.left - box.left),
                    Math.min(right, box.right - part.right),
                  ],
                  [box.width, box.width],
                ),
              cut: button.scrollWidth > button.clientWidth,
              secondaryLines:
                secondary.getBoundingClientRect().height /
                Number.parseFloat(getComputedStyle(secondary).lineHeight),
              spinner: spinner
                ? (spinner.left + spinner.right) / 2 - box.left
                : 0,
              iconOffset: icon ? middle(icon) - middle(label) : 0,
              keyOffset: key ? baseline(key) - baseline(label) : 0,
            },
          ];
        },
      ),
    ),
  );

test.describe("Button secondaryLabel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/button-secondary-label.html");
    await page.evaluate(() => document.fonts.ready);
  });

  for (const dir of ["ltr", "rtl"]) {
    test(`centers the lines, with the icon and the key on the first (${dir})`, async ({
      page,
    }) => {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, dir);
      const buttons = Object.entries(await layout(page));
      expect(buttons).toHaveLength(35);
      for (const [id, button] of buttons) {
        expect.soft(button.above, id).toBeCloseTo(button.below, 0);
        expect.soft(button.inset[0], id).toBeCloseTo(17, 0);
        expect.soft(button.inset[1], id).toBeCloseTo(17, 0);
        expect.soft(button.cut, id).toBe(false);
        expect.soft(Math.abs(button.iconOffset), id).toBeLessThan(0.5);
        expect.soft(Math.abs(button.keyOffset), id).toBeLessThan(0.5);
        if (id.endsWith("-long")) {
          expect.soft(button.secondaryLines, id).toBeGreaterThan(1);
          expect.soft(button.above, id).toBeCloseTo(13, 0);
        } else {
          expect.soft(button.height, id).toBe(id.endsWith("-end") ? 80 : 64);
        }
      }
    });
  }

  test("the spinner takes the icon's place and nothing moves", async ({
    page,
  }) => {
    const before = await layout(page);
    await page.getByTestId("load").click();
    await expect(page.locator(".bx--btn__loading")).toHaveCount(35);
    const after = await layout(page);
    for (const [
      id,
      { width, height, above, spinner, iconOffset },
    ] of Object.entries(after)) {
      expect.soft({ width, height, above }, id).toEqual({
        width: before[id].width,
        height: before[id].height,
        above: before[id].above,
      });
      // Without an icon or keys to replace, it goes over the hidden lines.
      if (id.endsWith("-text")) {
        expect.soft(spinner, id).toBeCloseTo(width / 2, 0);
      } else {
        expect.soft(Math.abs(iconOffset), id).toBeLessThan(0.5);
      }
    }
  });
});
